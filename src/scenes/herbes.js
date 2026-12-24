import * as THREE from 'three'
import {Piece} from './piece.js'
import {Fer, courbe, planPhoto, surChemin} from '../geo/fer.js'
import {Verbe} from '../geo/lettres.js'
import {ferChaud} from '../core/matieres.js'
import {doux,tresDoux,sortie,lerp,clamp,alea,cles,rampe} from '../core/maths.js'
import {qualite,U} from '../core/moteur.js'
import d from '../data/herbes.json'
const V=(x,y,z)=>new THREE.Vector3(x,y,z)

export class Herbes extends Piece{
  constructor(){ super({photo:'herbes',W:900,H:1200,f:936,D:12.5,Dp:16,h:.62,l:10,haut:10,champ:[2.7,.62,.055],lumPhoto:[1.05,1.0,.95],titre:'Les herbes hautes',note:'Un garde-corps où le vent passe encore.'}) }
  cadre(a){ return a>1?[8,40,892,565]:[8,40,892,640] }
  construire(){
    const Z=planPhoto({W:900,H:1200,f:936,x0:68,Z0:7.2,theta:74.7*Math.PI/180}); const P=(x,y,av=0)=>Z(x,y,av).add(V(0,this.h,0))
    const f=new Fer(), N=V(.26,0,1).normalize(), ech=(x)=>-Z(x,600).z/936
    const lisses=d.barres.map(([a,b,w],i)=>{ const l=w*.5*ech((a[0]+b[0])/2); return {pts:courbe([P(...a),P(...b)],.2),l} })
    lisses.forEach((b,i)=>f.barre(b.pts,{l:b.l,e:b.l,N,s0:i<3?[.0,.12,.05][i]:.2+i*.02,s1:i<3?[.3,.42,.35][i]:.34+i*.02}))
    const r=alea(41); this.brins=d.brins.map(([p,w],i)=>{ const x=p[0][0], l=w*.5*ech(x)*1.12; const pts=courbe(p.map(q=>P(q[0]+2,q[1],.03+(i%3)*.018)),.09,2); const s0=.3+(x/900)*.34+r()*.06; f.barre(pts,{l,e:.011,type:'plat',N,s0,s1:s0+.26,profil:t=>Math.pow(1-Math.pow(t,1.55),.9)+.015}); return {p,w} })
    this.fer=ferChaud({ech:1.2,patine:.8,relief:.8}); this.oeuvre=new THREE.Mesh(f.geometrie(),this.fer); this.oeuvre.frustumCulled=false; this.g.add(this.oeuvre); this.lisse=lisses[2].pts

    // la prairie : les mêmes brins, relevés sur la pièce, plantés dans le sol de la salle
    const h=new Fer(), r2=alea(7); const n=qualite.mobile?230:420
    this.prairie=[]
    for(let i=0;i<n;i++){ const b=d.brins[(r2()*d.brins.length)|0], [p,w]=b, o=p[0], ht=p[0][1]-p[p.length-1][1]; let x,z; do{ z=lerp(9.5,-10.6,Math.pow(r2(),.9)); x=(r2()*2-1)*(z>2?8.5:9.2) }while(Math.abs(x-cles([[-10,.4],[-7,.55],[-3.4,-.75],[0,0]],-z))<(z>5?1.0:z>-3?2.1:.9)+r2()*.5)
      const k=(.9+r2()*1.5)/Math.max(ht,60)*(z<-6?.9:1), a=(r2()-.5)*1.4, ca=Math.cos(a),sa=Math.sin(a), m=r2()>.5?1:-1
      const pts=courbe(p.map((q,j)=>{ const dx=(q[0]-o[0])*k*m, dy=(o[1]-q[1])*k; return V(x+dx*ca,dy-.16,z+dx*sa+dy*dy*.05*(r2()-.5)) }),qualite.mobile?.22:.15,1)
      const s0=clamp((9.5-z)/22,0,1)*.62+r2()*.08; h.barre(pts,{l:w*.5*k*1.05,e:.008,type:'plat',N:V(-sa,0,ca),s0,s1:s0+.3,profil:t=>Math.pow(1-Math.pow(t,1.5),.9)+.02,bouts:false}) }
    this.mHerbe=ferChaud({ech:1.6,patine:.75,relief:.7,corps:'float vent=sin(uTime*.7+aC.x*.6+aC.z*.4)*.5+sin(uTime*1.3+aC.x*1.7)*.25; p.x+=vent*p.y*p.y*.012; p.y-=uV*3.2*(.6+.4*hash(floor(aC.xz*2.)));'}); this.herbe=new THREE.Mesh(h.geometrie(),this.mHerbe); this.herbe.frustumCulled=false; this.g.add(this.herbe)

    // la barre qui court au sol
    const c=new Fer(); this.fil=courbe([V(1.6,.05,32),V(1.0,.05,24),V(-.2,.05,17),V(.5,.05,12),V(-.9,.05,7),V(-3.2,.05,1),V(-4.6,.06,-4.6),V(-4.75,.9,-6.6),P(66,367)],.16,3); c.barre(this.fil,{l:.045,e:.045,N:V(0,1,0)})
    this.mFil=ferChaud({ech:2,patine:.4}); this.barre=new THREE.Mesh(c.geometrie(),this.mFil); this.barre.frustumCulled=false; this.g.add(this.barre)
    this.verbe=new Verbe('ÉTIRER',1,{haut:4.6}); this.verbe.o.position.set(0,.01,14.5); this.g.add(this.verbe.o)
  }
  maj(t,cam){
    const u=this.fer.u,h=this.mHerbe.u,b=this.mFil.u,v=this.verbe.m.u
    // le verbe
    v.uV.value=sortie(t,.0,.13); v.uT0.value=v.uT1.value=cles([[0,1180],[.06,1080],[.14,960],[.24,740],[.34,300]],t); v.uLarg.value=Math.pow(rampe(t,.08,.215),2.2)*1.25
    // la barre au sol, puis l'herbe qui en jaillit
    b.uTrace.value=lerp(.12,1.02,doux(t,0,.42)); b.uT1.value=1240; b.uT0.value=cles([[0,980],[.3,700],[.5,120]],t); b.uRefroid.value=5; b.uIntens.value=1-doux(t,.62,.7)
    h.uTrace.value=tresDoux(t,.11,.44)*1.04; h.uT1.value=cles([[0,1240],[.38,1180],[.52,20]],t); h.uT0.value=cles([[0,760],[.36,640],[.5,20]],t); h.uRefroid.value=4.2; h.uV.value=doux(t,.60,.72)
    // l'œuvre
    u.uTrace.value=tresDoux(t,.27,.52)*1.03; u.uT1.value=cles([[0,1250],[.5,1180],[.62,20]],t); u.uT0.value=cles([[0,860],[.48,740],[.62,20]],t); u.uRefroid.value=3.2
    const rev=doux(t,.63,.77)*(1-doux(t,.885,.935)); u.uFondu.value=1-doux(t,.70,.78)*(1-doux(t,.885,.92)); this.fer.transparent=u.uFondu.value<1; this.oeuvre.visible=u.uFondu.value>.01; this.herbe.visible=h.uV.value<.99
    const lum=doux(t,.42,.60)*lerp(1,.0,0)
    this.lumiere({lum:lum*lerp(1,1.25,doux(t,.9,1)),rev,vrai:doux(t,.70,.80)*(1-doux(t,.87,.92))})
    U.uCiel.value.setRGB(.5,.42,.36).multiplyScalar(lerp(.25,1,doux(t,.4,.6)))
    // lumière du fer : le verbe d'abord, puis la pointe
    const k=doux(t,.18,.26); if(k<1){ const w=this.verbe.largeur*this.verbe.m.uniforms.uTaille.value*.5, y=1.6*v.uV.value+.1; this.feu(V(-w,y,14.4),V(w,y,14.4),v.uT0.value,(1-k)*1.15) } else { const s=b.uTrace.value, q=doux(t,.36,.46); const A=surChemin(this.fil,s-.12),B=surChemin(this.fil,s), A2=this.px(120,250,7.2),B2=this.px(800,330,8.6); this.feu(A.lerp(A2,q),B.lerp(B2,q),lerp(1100,cles([[0,1100],[.5,1000],[.62,300]],t),q),lerp(.8,.9,q)*k) }
    // la marche : à hauteur d'herbe
    const vis=this.visee(this.aspect>1?{kw:.88,kh:.80,ox:0,oy:.03}:{kw:.92,kh:.74,oy:.06}); const a=doux(t,.34,.64), ex=doux(t,.90,1)
    const pos=cles([[0,[.25,1.55,28]],[.20,[.12,1.35,15.4]],[.30,[.55,.80,8.2]],[.42,[-.75,.60,3.6]],[.64,[0,this.h,0]],[.90,[0,this.h,0]],[1,[0,2.9,-14.2]]],t)
    cam.pos.set(...pos); cam.fov=lerp(lerp(this.aspect<1?58:46,vis.fov,a),vis.fov*1.05,ex); cam.dx=vis.dx*a*(1-ex); cam.dy=lerp(vis.dy*a,0,ex); cam.yaw=cles([[0,.0],[.2,0],[.30,.16],[.42,-.14],[.60,0]],t); cam.pitch=cles([[0,.03],[.2,.10],[.34,.14],[.6,0]],t); cam.roulis=0; cam.libre=1-doux(t,.55,.68)*(1-ex)
    this.voile=[doux(t,.965,1),this.champ.map(c=>c*1.25)]; this.cartel=doux(t,.775,.80)*(1-doux(t,.875,.895)); this.degre=cles([[0,1150],[.3,1050],[1,870]],t)
  }
}
