import * as THREE from 'three'
import {Piece} from './piece.js'
import {Verbe} from '../geo/lettres.js'
import {vapeur} from '../core/matieres.js'
import {doux,tresDoux,lerp,clamp,alea,cles,rampe} from '../core/maths.js'
import {U,qualite} from '../core/moteur.js'
const V=(x,y,z)=>new THREE.Vector3(x,y,z), Zv=6
const h=(a,b)=>{ const x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x) }

export class Trempe extends Piece{
  constructor(){ super({photo:null,W:900,H:1200,f:1000,D:16,Dp:18,h:1.7,l:9,haut:12,z0:34,champ:[2.4,1.25,.40]}) }
  cadre(a){ return [418,-60,482,706] }
  construire(){
    this.verbe=new Verbe('TREMPER',5,{haut:5.4}); this.verbe.o.position.set(0,.0,Zv); this.g.add(this.verbe.o); this.verbe.m.u.uBrut.value=.6
    const n=qualite.mobile?30:54, r=alea(12), A=new Float32Array(n*4); for(let i=0;i<n;i++) A.set([r()*2-1,r(),r()*2-1,r()],i*4)
    const g=new THREE.InstancedBufferGeometry(); const p=new THREE.PlaneGeometry(1,1); g.index=p.index; g.setAttribute('position',p.attributes.position); g.setAttribute('normal',p.attributes.normal); g.setAttribute('uv',p.attributes.uv); g.setAttribute('aG',new THREE.InstancedBufferAttribute(A,4)); g.instanceCount=n
    this.mVap=vapeur(); this.vap=new THREE.Mesh(g,this.mVap); this.vap.position.set(0,0,Zv); this.vap.frustumCulled=false; this.vap.renderOrder=5; this.g.add(this.vap)
    this.chutes=Array.from({length:7},(_,i)=>{ const k=i-3; return {k,t:(k+3)/6*.55+h(k,2)*.06+.13} }).sort((a,b)=>a.t-b.t) // l'instant où chaque lettre touche l'eau
  }
  maj(t,cam,time){
    const v=this.verbe.m.u, s=rampe(t,.30,.66); v.uV.value=s; v.uT0.value=v.uT1.value=cles([[0,1120],[.6,1060]],t); v.uLarg.value=0; this.verbe.o.visible=s<.999
    const L=this.verbe.largeur*this.verbe.m.uniforms.uTaille.value*.5; let q=null,n=0; for(const c of this.chutes) if(s>=c.t){ q=c; n++ }
    this.impact=n; const reste=1-n/7, coule=n?Math.exp(-(s-q.t)*4):0
    const lit=doux(t,0,.06); this.feu(V(-L*lerp(1,.5,1-reste),lerp(2.6,.9,s),Zv),V(L,lerp(2.6,.9,s),Zv),1060,(.25+reste*1.5)*(1-doux(t,.62,.72)))
    if(this.sol){ this.sol.uMouille.value=1; this.sol.uLueur.value=clamp(n/3)*(1-doux(t,.62,.80))*.9; const x=q?q.k/3*L*.86:0; this.sol.uOndeP.value.set(x,Zv,q?(s-q.t)*14+.05:0,q?1.5:0) }
    this.mVap.u.uAge.value=n?doux(t,.34,.66):0; this.mVap.u.uDens.value=n?.62*doux(t,.35,.44):0; this.mVap.u.uLarge.value=L*1.15; const bl=doux(t,.70,.95); this.mVap.u.uTeinte.value.setRGB(lerp(.05,1.6,bl),lerp(.05,1.62,bl),lerp(.055,1.66,bl)); this.vap.visible=n>0
    this.lumiere({lum:lerp(.9,0,doux(t,.0,.13)),teinte:[2.4,1.25,.40]}); if(t>.68){ const w=doux(t,.70,.93)*2.2; this.lumiere({lum:w,teinte:[1,1.03,1.08]}) } U.uCiel.value.setRGB(.5,.5,.55).multiplyScalar(.2)
    cam.pos.set(...cles([[0,[0,1.5,31]],[.30,[0,1.25,20.5]],[.52,[-.5,1.0,16.5]],[.70,[0,.95,12.5]],[1,[0,1.5,-6]]],t)); this.vap.position.z=Math.min(Zv,cam.pos.z-5.5); cam.fov=this.aspect<1?64:50; cam.dx=0; cam.dy=0; cam.yaw=cles([[0,0],[.3,0],[.52,-.05],[.7,0]],t); cam.pitch=cles([[0,.05],[.3,.09],[.55,.03],[.75,.10],[1,.12]],t); cam.roulis=0; cam.libre=1
    this.voile=[doux(t,.90,1),[2.5,2.55,2.6]]; this.cartel=0; this.degre=cles([[0,230],[.05,230],[.12,1060],[.34,1040],[.70,20]],t); this.halo=.17
  }
}
