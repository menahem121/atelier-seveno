import * as THREE from 'three'
import {matiere, U} from './moteur.js'

export function ferChaud(o={}){
  const u={uTrace:{value:1},uT0:{value:20},uT1:{value:20},uRefroid:{value:6},uEch:{value:o.ech??1},uRelief:{value:o.relief??1},uPatine:{value:o.patine??.55},uRevenu:{value:20},uRevenuVar:{value:0},uFondu:{value:1},uGrossit:{value:1},uDecalage:{value:new THREE.Vector3()},uV:{value:0},uVerbe:{value:o.verbe??0},uLarg:{value:1},uBrut:{value:o.brut??.5},uIntens:{value:1},uCreux:{value:0}}
  const m=matiere({uniforms:u,vertexShader:/* glsl */`
    ${o.lettre?'':'in vec3 aC; in float aS;'}
    ${o.inst?'in vec4 aI; in vec3 aJ;':''}
    uniform float uTrace,uGrossit,uV,uVerbe,uLarg; uniform vec3 uDecalage;
    out vec3 vP,vN,vL; out float vS,vH;
    ${o.vert||''}
    void main(){ vec3 p=position,n=normal; float s=0.; vH=0.;
      ${o.lettre?'':`s=aS; float g=smoothstep(0.,.03,uTrace-aS); p=mix(aC,p,mix(.45,1.,g)*uGrossit);`}
      vL=p; ${o.corps||''}
      vS=s; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:/* glsl */`
    in vec3 vP,vN,vL; in float vS,vH;
    uniform float uTrace,uT0,uT1,uRefroid,uEch,uRelief,uPatine,uRevenu,uRevenuVar,uFondu,uBrut,uIntens,uCreux;
    void main(){
      if(vS>uTrace) discard;
      float h=texture(uChalumeau,gl_FragCoord.xy/uRes).r;
      float T=uT0+(uT1-uT0)*exp(-(uTrace-vS)*uRefroid)+vH;
      const mat3 M1=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60), M2=mat3(.60,0.,.80,.48,.80,-.36,-.64,.60,.48);
      vec3 q=vL*uEch; vec4 a=bruit(q*.43); q+=a.xyz*.13; vec4 b=bruit(M1*q*1.55+.37); q+=b.xyz*.025; vec4 c=bruit(M2*q*5.7+.11);
      float loin=1./(1.+fwidth(vL.x+vL.y+vL.z)*uEch*24.); vec4 g=bruit(M1*q*17.+.5)*loin;
      vec3 V=normalize(uOeil-vP); vec3 Ng=normalize(vN); if(dot(Ng,V)<0.) Ng=-Ng;
      vec3 N=normalize(Ng+(a.xyz*.10+b.xyz*.13+c.xyz*.12+g.xyz*.07)*uRelief); vec3 R=reflect(-V,N); float nv=max(dot(N,V),0.), ng=max(dot(Ng,V),0.);
      float cal=a.a*.55+b.a*.62+c.a*.42+g.a*.16-.10; float ecaille=smoothstep(.0,.10,cal), lisere=exp(-pow((cal-.02)*18.,2.));
      T+=(a.a*70.+b.a*45.)*smoothstep(400.,900.,T); T=max(T,mix(T,1240.,smoothstep(.04,.95,h)));
      float rug=mix(.20,.46,sat(.5+b.a*.7+c.a*.5+g.a*.4))+uPatine*.10;
      float Tr=uRevenu+uRevenuVar*(a.a*1.9+b.a*.28)+h*120.;
      vec3 acier=mix(vec3(.52,.51,.50),vec3(.030,.029,.030),uPatine); acier*=mix(1.,.55,ecaille*uBrut); acier*=mix(vec3(1.),revenu(Tr)*1.25,step(150.,uRevenu));
      vec3 F=acier+(1.-acier)*pow(1.-nv,5.)*.55;
      vec3 sp; vec3 E=ligne(vP,N,R,rug,1.,sp);
      vec3 col=acier*mix(.22,.5,uPatine)*(uFenCol*fenetreDiffuse(vP,N)+E*.9+uCiel*.10*sat(N.y*.5+.5)+uJour*(.35+.5*sat(N.y*.5+.5)));
      col+=F*(uFenCol*fenetreReflet(vP,R,rug)+sp*.5+uCiel*cielReflet(R,rug)+uFenCol*.018+uJour*mix(.35,1.1,smoothstep(-.4,.7,R.y)));
      if(uCreux>0.&&!gl_FrontFacing) col*=mix(1.,.06+.94*pow(smoothstep(.12,.86,vS),2.2),uCreux); float chaudk=smoothstep(480.,760.,T); col*=1.-.75*chaudk;
      float To=T-ecaille*uBrut*330.*(1.-.45*smoothstep(1080.,1250.,T))-(1.-ng)*90.; // calamine : des écailles plus froides, ourlées de métal vif
      col+=chaude(To)*uIntens*mix(.42,1.06,pow(ng,.8))*(1.+lisere*.30*uBrut+c.a*.22);
      float d=length(vP-uOeil); col=brume(col,d); sortie=vec4(col,uFondu); }`})
  m.u=u; return m
}

export function beton(){ return matiere({fragmentShader:/* glsl */`
  in vec3 vP,vN; in vec2 vUv;
  void main(){ vec3 N=normalize(vN),V=normalize(uOeil-vP); if(dot(N,V)<0.) N=-N;
    vec2 m=abs(N.y)>.5?vP.xz:(abs(N.x)>.5?vP.zy:vP.xy);
    vec2 pan=vec2(3.6,1.8), g=m/pan; vec2 id=floor(g), q=(fract(g)-.5)*pan; vec2 e=pan*.5-abs(q); vec2 fw=fwidth(m)+1e-4;
    float joint=1.-smoothstep(.006,.006+max(fw.x,fw.y)*1.2,min(e.x,e.y)); joint*=1./(1.+max(fw.x,fw.y)*30.);
    vec2 t=abs(q)-vec2(pan.x*.5-.62,pan.y*.5-.45); float r=length(t); float trou=1.-smoothstep(.035,.04+fw.x,r); trou*=1./(1.+fw.x*18.);
    float net=1./(1.+max(fw.x,fw.y)*26.); vec4 a=bruit(vP*.21), b=bruit(vP*vec3(1.1,.75,1.1)), c=bruit(vP*4.1)*net;
    float ton=.30*(1.+(hash(id+N.xz*7.)-.5)*.22+a.a*.32+b.a*.22+c.a*.12); ton=mix(ton,.33,sat(uJour)*.62); ton*=1.-joint*.72*(1.-.45*sat(uJour)); ton*=1.-trou*.8;
    N=normalize(N+(a.xyz*.02+b.xyz*.04+c.xyz*.05)); vec3 R=reflect(-V,N), sp; vec3 E=ligne(vP,N,R,.55,.05,sp);
    vec3 col=ton*(uFenCol*fenetreDiffuse(vP,N)*1.35+E*1.8+uCiel*.05*exp(-max(9.-vP.y,0.)*.22)+vec3(uJour)*(1.9+.35*N.y+.3*N.x))+sp*.2;
    vec4 ph=photo(vP); col=mix(col,ph.rgb*mix(.46+ton*1.1,.90+ton*.12,uVrai*smoothstep(.55,1.,uRevele))*(1.-joint*mix(.35,.07,uVrai*smoothstep(.55,1.,uRevele))),ph.a*uProj);
    col=brume(col,length(vP-uOeil)); sortie=vec4(mix(col,PAPIER,uPapier),1.); }`}) }

export function solPoli(){ const u={uReflet:{value:null},uRMip:{value:5},uMouille:{value:0},uOndeP:{value:new THREE.Vector4()},uLueur:{value:0}}
  const m=matiere({uniforms:u,fragmentShader:/* glsl */`
  in vec3 vP,vN; uniform sampler2D uReflet; uniform float uMouille; uniform vec4 uOndeP; uniform float uLueur;
  void main(){ vec3 N=vec3(0,1,0),V=normalize(uOeil-vP); float d=length(uOeil-vP);
    vec2 fw=fwidth(vP.xz)+1e-4; float net=1./(1.+max(fw.x,fw.y)*40.); vec4 a=bruit(vP*.17), b=bruit(vP*.83+.2), c=bruit(vP*vec3(6.,1.,6.))*net;
    vec2 pan=vec2(4.,4.); vec2 q=abs(fract(vP.xz/pan)-.5)*pan; float joint=(1.-smoothstep(.006,.006+fw.y*1.3,min(pan.x*.5-q.x,pan.y*.5-q.y)))/(1.+max(fw.x,fw.y)*28.);
    float nv=max(dot(N,V),0.), F=mix(.055,1.,pow(1.-nv,4.2)); F=mix(F,mix(.03,1.,pow(1.-nv,4.6)),uMouille);
    float rug=mix(.30,.55,sat(.5+b.a*1.1+c.a*.35)); rug=mix(rug,.05,uMouille);
    vec2 uv=gl_FragCoord.xy/uRes; vec2 on=vec2(0.);
    if(uMouille>.0){ vec4 w1=bruit(vec3(vP.xz*.32,uTime*.05)),w2=bruit(vec3(vP.zx*.9,uTime*.09)); on=(w1.xy*.8+w2.xy*.35)*.03*uMouille; vec2 dd=vP.xz-uOndeP.xy; float r=length(dd),t=uOndeP.z; float w=sin((r-t*3.2)*5.)*exp(-abs(r-t*3.2)*.9)*exp(-t*.55)*uOndeP.w; on+=dd/max(r,.01)*w*.10; }
    uv+=on*vec2(1.,2.2)/(1.+d*.05)*smoothstep(46.,14.,d)+c.xy*.0025*(1.-uMouille);
    float lod=rug*6.4*mix(.5,1.,sat(d*.05));
    vec3 rf=textureLod(uReflet,uv,lod).rgb*.62+textureLod(uReflet,uv+vec2(0.,.012),lod+1.4).rgb*.38;
    vec3 R=reflect(-V,N),sp; vec3 E=ligne(vP,N,R,.4,.0,sp);
    float ton=.155*(1.+a.a*.5+b.a*.35+c.a*.18)*(1.-joint*.7); ton*=1.-uMouille*.9;
    ton=mix(ton,.17*(1.-joint*.4),sat(uJour)*.6*(1.-uMouille)); vec3 col=ton*(uFenCol*fenetreDiffuse(vP,N)*1.3+E+uCiel*.04+vec3(uJour)*2.1);
    col+=rf*F*mix(.95,1.,uMouille)*(1.-joint*.5);
    vec4 ph=photo(vP); col=mix(col,ph.rgb*mix(.52+ton*1.6,.84+ton*.3,uVrai*smoothstep(.55,1.,uRevele))+rf*F*.25,ph.a*uProj);
    if(uLueur>.0){ vec3 ab=uFeuB-uFeuA; vec2 h=vP.xz+on*18.; float k=sat(dot(h-uFeuA.xz,ab.xz)/max(dot(ab.xz,ab.xz),1e-4)); float e=length((h-uFeuA.xz-ab.xz*k)*vec2(1.,.8)); col+=chaude(1010.)*uLueur*(exp(-e*e*1.1)*.55+exp(-e*.8)*.16)*(.55+.9*sat(.5+b.a+a.a*.6)); }
    col=brume(col,d); sortie=vec4(mix(col,PAPIER,uPapier),1.); }`}); m.u=u; return m }

// Derrière la fenêtre : un pur champ de couleur, puis la vraie photographie qui s'allume autour du fer.
export function monde(){ return matiere({fragmentShader:/* glsl */`
  in vec3 vP; void main(){ if(vP.y<0.) discard; vec2 q=clamp((vP.xy-uFenC.xy)/max(uFenD,vec2(.01)),-1.6,1.6); vec4 n=bruit(vec3(vP.xy*.06,uTime*.02));
    vec3 champ=uChamp*mix(vec3(1.08,1.45,1.6),vec3(.92,.68,.55),smoothstep(-1.1,1.2,q.y+n.a*.35))*(1.05-.16*dot(q,q)*.5)*mix(1.,.05,uVrai*smoothstep(.6,1.,uRevele));
    vec4 ph=photo(vP); sortie=vec4(mix(mix(champ,ph.rgb,ph.a),PAPIER,uPapier),1.); }`}) }

// Vapeur : nappes de brume lumineuse, éclairées par le fer qui s'éteint.
export function vapeur(){ const u={uAge:{value:0},uDens:{value:0},uTeinte:{value:new THREE.Color(1,1,1)},uLarge:{value:8}}
  const m=matiere({uniforms:u,transparent:true,depthWrite:false,vertexShader:`in vec4 aG; uniform float uAge,uLarge; out vec2 vUv; out float vA,vG; out vec3 vP;
    void main(){ float cyc=fract(uTime*.035*(.6+aG.w)+aG.y); float mont=cyc*(1.5+aG.w*3.5); vec3 c=vec3(aG.x*uLarge,.15+mont+aG.z*.5,aG.z*1.6); vec4 w=modelMatrix*vec4(c,1.); vec4 v=viewMatrix*w; float r=(1.3+aG.w*1.5)*(.55+cyc*1.1); float a=aG.y*40.+uTime*.05*(aG.w-.5); vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy; v.xy+=q*r*2.; vP=w.xyz; vUv=position.xy; vG=aG.y; vA=smoothstep(0.,.18,cyc)*smoothstep(1.,.45,cyc)*smoothstep(aG.w*.5-.05,aG.w*.5+.15,uAge)*smoothstep(.6,2.6,-v.z); gl_Position=projectionMatrix*v; }`,
  fragmentShader:`in vec2 vUv; in float vA,vG; in vec3 vP; uniform float uDens; uniform vec3 uTeinte;
    void main(){ float r=length(vUv)*2.; float n=fbm(vec3(vUv*1.1+vG*7.,uTime*.03+vG*3.)); float a=smoothstep(1.,.1,r+n*.75)*(.55+n*.9); a=clamp(a*vA*uDens,0.,1.)*smoothstep(.02,.9,vP.y); float l=exp(-vP.y*.35); sortie=vec4(uTeinte*(.35+.9*l)+uFeuCol*.5*(.25+l),a); }`}); m.u=u; return m }
// La feuille : son dessin au crayon, puis la main, hachurée comme un croquis.
export function feuille(){ const u={uDessin:{value:null},uCrayon:{value:0},uBalaye:{value:1}}
  const m=matiere({uniforms:u,transparent:true,depthWrite:false,fragmentShader:`in vec2 vUv; in vec3 vP; uniform sampler2D uDessin; uniform float uCrayon,uBalaye;
    void main(){ vec3 p=texture(uDessin,vUv).rgb; float l=dot(p,vec3(.33)); l=mix(l,smoothstep(.16,.86,l),.65); float g=bruit(vP*3.1).a*.5+bruit(vP*9.).a*.5; vec2 e=min(vUv,1.-vUv); float b=smoothstep(0.,.03,min(e.x,e.y));
      float encre=pow(1.-l,.72)*1.35*(.85+.4*g); encre*=smoothstep(0.,.12,uBalaye*1.25-(vUv.x*.6+(1.-vUv.y)*.4)-.0+g*.05); sortie=vec4(vec3(.035,.034,.04),clamp(encre*1.12,0.,1.)*uCrayon*b); }`}); m.u=u; return m }
export function croquis(){ const u={uImage:{value:null},uTire:{value:0},uEchelle:{value:1},uFlash:{value:0}}
  const m=matiere({uniforms:u,transparent:true,depthWrite:false,fragmentShader:`in vec2 vUv; in vec3 vP; uniform sampler2D uImage; uniform float uTire,uFlash;
    float trait(vec2 p,float a,float f,float d){ vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float n=bruit(vec3(q*vec2(.35,2.2),a)).a; float s=abs(fract(q.y*f+n*.55)-.5)*2.; float w=clamp(d,0.,1.); return smoothstep(1.-w*.95,1.-w*.95+.35,s+n*.18)*smoothstep(-.35,.25,d+bruit(vec3(q*vec2(.9,6.),a+2.)).a*.4); }
    void main(){ vec3 p=texture(uImage,vUv).rgb; float l=dot(p,vec3(.3,.59,.11)); float d=1.-pow(l,.62); vec2 q=vUv*vec2(3.,4.); float g=fbm(vec3(q*.8,1.)); vec2 e=min(vUv*vec2(.75,1.),(1.-vUv)*vec2(.75,1.)); float tr=bruit(vec3(mat2(.81,-.58,.58,.81)*q*vec2(.55,7.),3.)).a; float bord=smoothstep(.0,.13,min(e.x,e.y)+tr*.10);
      float av=uTire*1.75; float k1=smoothstep(.15,.55,av+g*.25-(1.-d)*.5), k2=smoothstep(.45,.85,av+g*.2-(1.-d)*.4), k3=smoothstep(.7,1.1,av+g*.2-(1.-d)*.3);
      float ink=trait(q,.62,9.,d*1.15)*k1*.55; ink=max(ink,trait(q,-.75,10.,d*1.2-.28)*k2*.7); ink=max(ink,trait(q,.12,12.,d*1.4-.62)*k3*.85); ink*=bord;
      float ph=smoothstep(1.02,1.6,av+g*.25); vec3 vrai=-log(1.-clamp(p,0.,.95)); float bp=smoothstep(.03,.075,min(e.x,e.y)+tr*.075);
      vec3 c=mix(vec3(.045,.043,.05),vrai+uFlash*vec3(2.2,1.2,.4)*l,ph); float a=mix(ink*.92,bp,ph); sortie=vec4(c,a); }`}); m.u=u; return m }

// Étincelles : traits de lumière balistiques, qui rebondissent et s'éteignent.
export function etincelles(n){ const A=new Float32Array(n*4),B=new Float32Array(n*4); let s=917; const r=()=>{s=(s*16807)%2147483647;return s/2147483647}; for(let i=0;i<n;i++){ A.set([r(),r(),r(),r()],i*4); B.set([r(),r(),r(),r()],i*4) }
  const g=new THREE.InstancedBufferGeometry(), p=new THREE.PlaneGeometry(1,1); g.index=p.index; g.setAttribute('position',p.attributes.position); g.setAttribute('aA',new THREE.InstancedBufferAttribute(A,4)); g.setAttribute('aB',new THREE.InstancedBufferAttribute(B,4)); g.instanceCount=n
  const u={uAge:{value:99},uOrig:{value:new THREE.Vector3()},uForce:{value:1},uCone:{value:new THREE.Vector3(0,.35,0)},uSol:{value:0},uEpais:{value:.011}}
  const m=matiere({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`in vec4 aA,aB; uniform float uAge,uForce,uSol,uEpais; uniform vec3 uOrig,uCone; out vec2 vUv; out float vT;
    vec3 pos(float t){ float an=aA.x*6.2832; float v=(1.2+7.5*aA.y*aA.y)*uForce; vec3 d=normalize(vec3(cos(an),aA.z*.9-.12,sin(an))+uCone); float k=1.6+aB.x*1.8; vec3 p=uOrig+d*v*(1.-exp(-k*t))/k; p.y-=2.6*t*t; float b=p.y-uSol; if(b<0.) p.y=uSol+abs(sin(b*2.2))*.28*exp(b*.9); return p; }
    void main(){ float vie=.35+aB.y*aB.y*1.9; float t=uAge*(1.+aB.z*.15); float x=t/vie; vec3 a=pos(max(t-.028-.02*aA.y,0.)),b=pos(t); vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.); vec2 d=B.xy-A.xy; float l=length(d); d=l>1e-5?d/l:vec2(1,0); vec2 nn=vec2(-d.y,d.x); float e=uEpais*(.5+aB.w)*(1.-x*.6);
      vec4 p=mix(A,B,position.x+.5); p.xy+=nn*position.y*e*2.+d*position.x*e*2.; vUv=position.xy; vT=x; gl_Position=(x>1.||uAge<=0.)?vec4(2.,2.,2.,1.):projectionMatrix*p; }`,
    fragmentShader:`in vec2 vUv; in float vT; void main(){ float a=smoothstep(.5,.1,abs(vUv.y))*smoothstep(-.5,.3,vUv.x); sortie=vec4(chaude(mix(1330.,820.,vT))*2.1*a*(1.-vT*vT),1.); }`})
  m.u=u; const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=6; return {o,u} }
export function bois(){ return matiere({vertexShader:'out vec3 vP,vN,vL; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vL=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`in vec3 vP,vN,vL; void main(){ vec3 N=normalize(vN),V=normalize(uOeil-vP); if(dot(N,V)<0.) N=-N; vec3 q=vec3(vL.xy*5.5,vL.z*.32); q.xy+=bruit(q*.4).xy*.3; float f=bruit(q).a*.6+bruit(q*vec3(2.6,2.6,1.6)).a*.5; vec3 a=mix(vec3(.13,.066,.03),vec3(.30,.185,.10),sat(.5+f)); vec3 sp; vec3 E=ligne(vP,N,reflect(-V,N),.42,.06,sp); sortie=vec4(a*(E*1.1+uCiel*.12)+sp*.2+uCiel*.02*pow(1.-max(dot(N,V),0.),3.),1.); }`}) }
