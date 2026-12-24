import * as THREE from 'three'
import {communs, vertBase} from './glsl.js'

const mobile = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth,innerHeight) < 560
export const qualite = {mobile, dprMax: mobile ? 2 : 1.5, reflet: mobile ? .42 : .5, msaa: 4}

export const PAPIER=[2.62,2.52,2.34]
// --- uniforms partagés par toutes les matières -------------------------------------------------
export const U = {
  uTime:{value:0}, uRes:{value:new THREE.Vector2(1,1)}, uOeil:{value:new THREE.Vector3()},
  uBruit:{value:null}, uChalumeau:{value:null},
  uFenC:{value:new THREE.Vector3(0,2,-12)}, uFenD:{value:new THREE.Vector2(4,3)}, uFenCol:{value:new THREE.Color(0,0,0)},
  uFeuA:{value:new THREE.Vector3()}, uFeuB:{value:new THREE.Vector3()}, uFeuCol:{value:new THREE.Color(0,0,0)},
  uEclatP:{value:new THREE.Vector3()}, uEclatCol:{value:new THREE.Color(0,0,0)},
  uCiel:{value:new THREE.Color(0,0,0)}, uJour:{value:0}, uPapier:{value:0},
  uPhoto:{value:null}, uAura:{value:null}, uProjC:{value:new THREE.Vector3()}, uProjK:{value:new THREE.Vector2(1,1)}, uProj:{value:0}, uRevele:{value:0}, uVrai:{value:0}, uFonce:{value:1}, uFerT:{value:20}, uChamp:{value:new THREE.Color(0,0,0)},
}
export function matiere(o){
  return new THREE.ShaderMaterial({glslVersion:THREE.GLSL3, side:THREE.DoubleSide, ...o,
    uniforms:{...U, ...(o.uniforms||{})},
    vertexShader:communs+(o.vertexShader||vertBase),
    fragmentShader:'#define FRAG\n'+communs+'layout(location=0) out vec4 sortie;\n'+o.fragmentShader})
}

function bruit3D(n=48){ // gradient (rgb) + valeur (a), périodique
  const v=new Float32Array(n*n*n); const P=[4,8], G=P.map((p,k)=>{const g=new Float32Array(p*p*p*3); let s=77+k*991; const r=()=>{s=(s*16807)%2147483647;return s/2147483647}
    for(let i=0;i<p*p*p;i++){const z=r()*2-1,a=r()*6.2832,q=Math.sqrt(1-z*z);g[i*3]=q*Math.cos(a);g[i*3+1]=q*Math.sin(a);g[i*3+2]=z}return g})
  const f=t=>t*t*t*(t*(t*6-15)+10)
  for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++){let s=0
    for(let k=0;k<2;k++){const p=P[k],g=G[k],X=x/n*p,Y=y/n*p,Z=z/n*p,ix=X|0,iy=Y|0,iz=Z|0,fx=X-ix,fy=Y-iy,fz=Z-iz,u=f(fx),w=f(fy),q=f(fz);let a=0
      for(let c=0;c<8;c++){const dx=c&1,dy=c>>1&1,dz=c>>2&1,j=(((iz+dz)%p)*p*p+((iy+dy)%p)*p+(ix+dx)%p)*3;a+=(g[j]*(fx-dx)+g[j+1]*(fy-dy)+g[j+2]*(fz-dz))*(dx?u:1-u)*(dy?w:1-w)*(dz?q:1-q)}
      s+=a*(k?.45:1)}
    v[i]=s}
  const d=new Uint8Array(n*n*n*4), at=(x,y,z)=>v[((z+n)%n)*n*n+((y+n)%n)*n+(x+n)%n], c=a=>Math.max(0,Math.min(255,Math.round((a*.5+.5)*255)))
  for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i+=4){d[i]=c((at(x+1,y,z)-at(x-1,y,z))*3.4);d[i+1]=c((at(x,y+1,z)-at(x,y-1,z))*3.4);d[i+2]=c((at(x,y,z+1)-at(x,y,z-1))*3.4);d[i+3]=c(at(x,y,z)*1.35)}
  const t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RGBAFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t
}

const tri=new THREE.BufferGeometry(); tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3))
export class Passe{ constructor(frag,uniforms){ this.m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms,
    vertexShader:'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'precision highp float;in vec2 vUv;out vec4 o;\n'+frag}); this.q=new THREE.Mesh(tri,this.m); this.q.frustumCulled=false; this.s=new THREE.Scene(); this.s.add(this.q); this.c=new THREE.Camera(); this.u=uniforms }
  rendre(r,cible){ r.setRenderTarget(cible); r.render(this.s,this.c) } }

export class Moteur{
  constructor(canvas){
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false,depth:false})
    r.autoClear=false; r.outputColorSpace=THREE.LinearSRGBColorSpace; r.toneMapping=THREE.NoToneMapping; r.setClearColor(0x000000,1)
    this.scene=new THREE.Scene(); this.cam=new THREE.PerspectiveCamera(40,1,.03,400); this.miroir=new THREE.PerspectiveCamera(); this.miroir.matrixAutoUpdate=false; this.miroir.matrixWorldAutoUpdate=false
    this.cam.matrixAutoUpdate=true; this.decal=new THREE.Vector2(); this.horsReflet=[]
    U.uBruit.value=bruit3D()
    const h=(w,hh,o={})=>new THREE.WebGLRenderTarget(w,hh,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o})
    this.rt=h(2,2,{samples:qualite.msaa,depthBuffer:true}); this.rtR=h(2,2,{depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter})
    this.chaine=Array.from({length:7},()=>h(2,2)); this.remonte=Array.from({length:6},()=>h(2,2))
    this.ch=[h(160,100),h(160,100)]
    this.pDown=new Passe(`uniform sampler2D t;uniform vec2 px;uniform float premier;
      vec3 s(vec2 d){vec3 c=texture(t,vUv+d*px).rgb;return min(c,vec3(24.));}
      void main(){vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));vec3 b=s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2));vec3 d=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2));vec3 c=s(vec2(0));
      vec3 r=a*.125+c*.125+b*.0625+d*.03125;o=vec4(r,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},premier:{value:0}})
    this.pUp=new Passe(`uniform sampler2D t,bas;uniform vec2 px;uniform float k;
      void main(){vec3 r=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;r+=texture(bas,vUv+vec2(x,y)*px).rgb*w;}o=vec4(mix(texture(t,vUv).rgb,r,k),1.);}`,{t:{value:null},bas:{value:null},px:{value:new THREE.Vector2()},k:{value:.62}})
    this.pChaleur=new Passe(`uniform sampler2D t;uniform vec2 a,b;uniform float force,perte,asp,ray;
      void main(){vec2 p=vUv,ab=b-a;vec2 q=p-a;ab.x*=asp;q.x*=asp;float h=clamp(dot(q,ab)/max(dot(ab,ab),1e-6),0.,1.);float d=length(q-ab*h);float v=texture(t,vUv).r*perte;o=vec4(min(v+force*exp(-d*d/(ray*ray)),1.),0,0,1);}`,
      {t:{value:null},a:{value:new THREE.Vector2()},b:{value:new THREE.Vector2()},force:{value:0},perte:{value:.97},asp:{value:1},ray:{value:.045}})
    this.fin=new Passe(`uniform sampler2D t,bloom;uniform float uTime,voileA,halo,grain,expo,mire;uniform vec3 voile;uniform vec2 res;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec2 uv=vUv; vec3 b0=texture(bloom,uv).rgb; float chaud=clamp((b0.r-b0.b*1.4)*.35,0.,1.);
        uv+=vec2(sin(uv.y*90.+uTime*7.)+sin(uv.y*41.-uTime*9.+uv.x*30.),cos(uv.x*60.+uTime*6.))*.00045*chaud*mire;
        vec3 c=texture(t,uv).rgb; vec3 b=texture(bloom,uv).rgb; c=mix(c,b,halo);
        vec2 q=vUv-.5; c*=1.-dot(q,q)*.55;
        c=mix(c,voile,voileA); c=1.-exp(-max(c,0.)*expo);
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); float l=dot(c,vec3(.3,.59,.11));
        c+=(h(floor(vUv*res)+fract(uTime*7.)*97.)-.5)*grain*(.35+l)*(1.15-l); o=vec4(c,1.);}`,
      {t:{value:null},bloom:{value:null},uTime:U.uTime,voile:{value:new THREE.Color()},voileA:{value:0},halo:{value:.16},grain:{value:.055},expo:{value:1},mire:{value:1},res:U.uRes})
    this.dpr=this.dpr0=Math.min(devicePixelRatio,qualite.dprMax); this.taille()
  }
  taille(){ // la toile garde sa définition ; seules les images intermédiaires suivent la finesse, car redimensionner la toile fige l'affichage
    const w=innerWidth,h=innerHeight,r=this.r; const cw=Math.round(w*this.dpr0),ch=Math.round(h*this.dpr0); if(this.cw!==cw||this.ch0!==ch){ this.cw=cw; this.ch0=ch; r.setSize(cw,ch,false) }
    const W=Math.max(2,Math.round(w*this.dpr)),H=Math.max(2,Math.round(h*this.dpr)); this.W=W;this.H=H; U.uRes.value.set(W,H)
    this.rt.setSize(W,H); this.rtR.setSize(Math.round(W*qualite.reflet),Math.round(H*qualite.reflet))
    let a=W>>1,b=H>>1; for(let i=0;i<7;i++){this.chaine[i].setSize(Math.max(2,a),Math.max(2,b));if(i<6)this.remonte[i].setSize(Math.max(2,a),Math.max(2,b));a>>=1;b>>=1}
    this.cam.aspect=w/h; this.aspect=w/h
  }
  chalumeau(a,b,force,dt,ray=.05){ const p=this.pChaleur,u=p.u; u.t.value=this.ch[0].texture; u.a.value.copy(a);u.b.value.copy(b);u.force.value=force;u.perte.value=Math.exp(-dt*1.05);u.asp.value=this.aspect;u.ray.value=ray
    p.rendre(this.r,this.ch[1]); this.ch.reverse(); U.uChalumeau.value=this.ch[0].texture }
  rendre(refletActif=true){
    const r=this.r,c=this.cam; c.updateProjectionMatrix(); c.projectionMatrix.elements[8]+=this.decal.x; c.projectionMatrix.elements[9]+=this.decal.y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld()
    this.scene.updateMatrixWorld()
    if(refletActif){ const m=this.miroir; m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse)
      const S=this._S||(this._S=new THREE.Matrix4().makeScale(1,-1,1)); m.matrixWorld.multiplyMatrices(S,c.matrixWorld); m.matrixWorldInverse.multiplyMatrices(c.matrixWorldInverse,S)
      const vis=this.horsReflet.map(o=>o.visible); this.horsReflet.forEach(o=>o.visible=false); U.uOeil.value.setFromMatrixPosition(m.matrixWorld)
      r.setRenderTarget(this.rtR); r.clear(); r.render(this.scene,m); this.horsReflet.forEach((o,i)=>o.visible=vis[i]) }
    U.uOeil.value.setFromMatrixPosition(c.matrixWorld)
    const pa=U.uPapier.value>=1?1:0; r.setClearColor(new THREE.Color(PAPIER[0]*pa,PAPIER[1]*pa,PAPIER[2]*pa),1); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene,c); r.setClearColor(0x000000,1)
    let src=this.rt; for(const [i,d] of this.chaine.entries()){ this.pDown.u.t.value=src.texture; this.pDown.u.px.value.set(1/src.width,1/src.height); this.pDown.rendre(r,d); src=d }
    let bas=this.chaine[6]; for(let i=5;i>=0;i--){ this.pUp.u.t.value=this.chaine[i].texture; this.pUp.u.bas.value=bas.texture; this.pUp.u.px.value.set(1/bas.width,1/bas.height); this.pUp.rendre(r,this.remonte[i]); bas=this.remonte[i] }
    this.fin.u.t.value=this.rt.texture; this.fin.u.bloom.value=this.remonte[0].texture; this.fin.rendre(r,null)
  }
  // la définition s'adapte à la machine : la fluidité passe avant tout
  adapter(dt,discret=true){ if(this.fixe||dt>.12) return; this.moy=(this.moy??.016)*.94+dt*.06; this.n=(this.n||0)+1; if(this.n<70||!discret&&this.n<420) return // on attend un moment où le changement ne se verra pas
    const bas=qualite.mobile?1:.9
    if(this.avant){ if(this.moy>this.avant.moy*.93){ this.dpr=this.avant.dpr; this.fixe=true; this.taille(); return } this.avant=null } // baisser n'a rien changé : la limite est ailleurs (économie d'énergie), on garde la finesse
    if(this.moy>1/46&&this.dpr>bas){ this.avant={moy:this.moy,dpr:this.dpr}; this.dpr=Math.max(bas,this.dpr*.84); this.n=0; this.moy=.016; this.taille() } }
}
