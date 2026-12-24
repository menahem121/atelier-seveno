// Briques GLSL partagées : couleurs du fer chaud, lumière de la fenêtre, lumière du fer, béton.
export const communs = /* glsl */`
precision highp float; precision highp sampler3D;
#define PI 3.14159265
uniform float uTime; uniform vec2 uRes; uniform vec3 uOeil;
uniform sampler3D uBruit; uniform sampler2D uChalumeau;
uniform vec3 uFenC; uniform vec2 uFenD; uniform vec3 uFenCol;      // fenêtre : centre, demi-dimensions, radiance
uniform vec3 uFeuA, uFeuB, uFeuCol; uniform vec3 uEclatP, uEclatCol; // le fer chaud éclaire la salle
uniform vec3 uCiel; uniform float uJour,uPapier;
#define PAPIER vec3(2.62,2.52,2.34)
uniform sampler2D uPhoto,uAura; uniform vec3 uProjC,uChamp; uniform vec2 uProjK; uniform float uProj,uRevele,uVrai,uFonce,uFerT; // la photo, projetée depuis l'endroit exact où elle a été prise
                              // fente zénithale, lumière du jour
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec4 bruit(vec3 p){return texture(uBruit,p)*2.-1.;}
float fbm(vec3 p){return bruit(p).a*.55+bruit(p*2.13+.31).a*.28+bruit(p*4.4+.7).a*.17;}

// couleurs de chaude : 500° noir → 800° cerise → 1050° orangé → 1300° blanc
vec3 chaude(float T){ float x=max(T-470.,0.)/830.;
  return vec3(6.4*pow(x,1.35), 3.5*pow(x,2.75), 1.7*pow(x,5.2)); }
// couleurs de revenu : paille → bronze → pourpre → violet → bleu → gris
vec3 revenu(float T){
  vec3 c=vec3(.78,.77,.75);
  c=mix(c,vec3(1.,.80,.42),smoothstep(195.,225.,T)); c=mix(c,vec3(.80,.45,.20),smoothstep(228.,248.,T));
  c=mix(c,vec3(.62,.16,.42),smoothstep(250.,268.,T)); c=mix(c,vec3(.30,.16,.78),smoothstep(270.,286.,T));
  c=mix(c,vec3(.10,.30,.95),smoothstep(288.,302.,T)); c=mix(c,vec3(.42,.58,.70),smoothstep(306.,335.,T)); c=mix(c,vec3(.34,.35,.37),smoothstep(340.,420.,T)); return c; }

// éclairement exact d'un rectangle lumineux (facteur de forme polygonal)
vec3 bord(vec3 a,vec3 b){ float c=clamp(dot(a,b),-.9999,.9999); float t=acos(c); return cross(a,b)*(t/max(sin(t),1e-4)); }
float fenetreDiffuse(vec3 p,vec3 n){
  vec3 q=p+n*.05; q.z=max(q.z,uFenC.z+.02);
  vec3 a=normalize(uFenC+vec3(-uFenD.x,-uFenD.y,0)-q), b=normalize(uFenC+vec3(uFenD.x,-uFenD.y,0)-q),
       c=normalize(uFenC+vec3(uFenD.x,uFenD.y,0)-q), d=normalize(uFenC+vec3(-uFenD.x,uFenD.y,0)-q);
  vec3 F=bord(a,b)+bord(b,c)+bord(c,d)+bord(d,a); float f=dot(F,n)*.5/PI;
  return max(abs(length(F))*.5/PI*.04, f); }
float fenetreReflet(vec3 p,vec3 r,float rug){
  if(r.z>-.001) return 0.; float t=(uFenC.z-p.z)/r.z; vec3 h=p+r*t; vec2 e=uFenD-abs(h.xy-uFenC.xy);
  float s=max(rug*t*.9,.02); vec2 k=clamp(.5+e/(2.*s),0.,1.); return k.x*k.y; }
// barre chaude vue comme une ligne de lumière
vec3 ligne(vec3 p,vec3 n,vec3 r,float rug,float ks,out vec3 spec){
  vec3 ab=uFeuB-uFeuA; float l2=max(dot(ab,ab),1e-5); vec3 q=uFeuA+ab*sat(dot(p-uFeuA,ab)/l2); vec3 d=q-p; float d2=dot(d,d)+.03; vec3 L=d/sqrt(d2);
  float len=sqrt(l2); float g=sat(dot(n,L)*.75+.25); vec3 E=uFeuCol*g*(1.+len*.5)/(d2+len*.35*sqrt(d2)+.12);
  float a=max(rug*rug,.02); float rl=max(dot(r,L),0.); spec=uFeuCol*ks*pow(rl,2./a)*(.35/a)/(d2*2.+.6);
  vec3 d3=uEclatP-p; float e2=dot(d3,d3)+.04; vec3 L3=d3/sqrt(e2); E+=uEclatCol*sat(dot(n,L3)*.8+.2)/e2; spec+=uEclatCol*ks*pow(max(dot(r,L3),0.),2./a)*(.3/a)/(e2*2.+.5);
  return E; }
float cielReflet(vec3 r,float rug){ return smoothstep(.12+rug,0.,abs(r.x*.9+r.z*.1-.12))*smoothstep(.25,.75,r.y+rug*.3); }
#ifdef FRAG
vec4 photo(vec3 P){ // rgb : lumière de la photo, a : présence
  vec3 d=P-uProjC; if(d.z>-.05||uRevele<.001) return vec4(0.); vec2 uv=.5+vec2(d.x,d.y)/(-d.z)*uProjK; vec2 i=min(uv,1.-uv); if(min(i.x,i.y)<0.) return vec4(0.);
  vec4 a=textureLod(uAura,uv,0.); vec3 p=texture(uPhoto,uv).rgb; float n=bruit(vec3(uv*2.4,uTime*.02)).a;
  float dedans=smoothstep(0.,mix(.10,.035,uVrai),min(i.x,i.y)); float front=uRevele*1.4-.2; float lit=smoothstep(front+.18,front-.12,a.g+n*.06);
  float h=texture(uChalumeau,gl_FragCoord.xy/uRes).r; vec3 vrai=-log(1.-clamp(p,0.,.97)); float l=dot(p,vec3(.3,.59,.11));
  vec3 ph=mix(uChamp*l*1.7,vrai,uVrai)*uFonce; float bande=exp(-pow((a.g-front)/.085,2.))*(1.-smoothstep(.75,1.,uRevele)); ph+=uChamp*bande*(.25+l);
  float chaudM=a.r*smoothstep(.02,.35,h+smoothstep(480.,900.,uFerT)); ph=mix(ph,ph*.2+chaude(mix(uFerT,1240.,smoothstep(.03,.9,h))),chaudM); ph+=chaude(1080.)*h*exp(-a.g*9.)*.10*(1.-a.r);
  return vec4(ph,lit*dedans); }
#endif
vec3 brume(vec3 col,float dist){ float k=1.-exp(-dist*.012); return mix(col,uFenCol*.085+uFeuCol*.0025+vec3(uJour)*.42*(1.-uPapier),k*(1.-uPapier*.8)); }
`
export const vertBase = /* glsl */`
out vec3 vP; out vec3 vN; out vec2 vUv;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vUv=uv; gl_Position=projectionMatrix*viewMatrix*w; }`
