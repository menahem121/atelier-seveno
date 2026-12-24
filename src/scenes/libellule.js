import * as THREE from 'three'
import {Piece} from './piece.js'
import {Fer, courbe, longueur} from '../geo/fer.js'
import {Verbe} from '../geo/lettres.js'
import {ferChaud} from '../core/matieres.js'
import {doux,tresDoux,lerp,clamp,alea,cles,rampe,retenu} from '../core/maths.js'
import {U} from '../core/moteur.js'
import d from '../data/libellule.json'
const V=(x,y,z)=>new THREE.Vector3(x,y,z), Zp=6.4, N=V(0,0,1)

export class Libellule extends Piece{
  constructor(){ super({photo:'libellule',W:576,H:1024,f:1100,D:9.5,Dp:12.5,h:4.05,l:8.5,haut:11,z0:32,champ:[.62,.10,1.65],lumPhoto:[1.0,.62,.36],titre:'La libellule',note:'Elle garde une fenêtre.'}) }
  cadre(){ return [14,12,562,964] }
  construire(){
    const e=Zp/this.f, P=(x,y,a=0)=>this.px(x,y,Zp-a)
    const f=new Fer(); f.barre([...courbe([P(309,1010),P(309,912)],.1).slice(0,-1),...courbe(d.tige.slice().reverse().map(q=>P(...q)),.06,2)],{l:9*e,type:'rond',N,s0:0,s1:.5,profil:t=>lerp(1.5,.62,Math.pow(t,.6))})
    d.traverses.forEach(([a,b,w],i)=>f.barre(courbe([P(...a),P(...b)],.2),{l:w*.5*e,N,s0:.05+i*.03,s1:.5}))
    d.rameaux.forEach((p,i)=>f.barre(courbe(p.map((q,j)=>P(q[0],q[1],.03+.012*j)),.05,2),{l:4.2*e,type:'rond',N,s0:.5+i*.012,s1:.78+i*.012,profil:t=>1.1-.55*t}))
    d.feuilles.forEach(([a,b,w],i)=>f.feuille(P(...a,.08),P(...b,.13),w*1.15*e*1.35,{N,s0:.78+i*.012,s1:.90+i*.012,cambre:.10}))
    this.fer=ferChaud({ech:1.1,patine:.42,relief:.75}); this.fer.u.uRevenuVar.value=34; this.oeuvre=new THREE.Mesh(f.geometrie(),this.fer); this.oeuvre.frustumCulled=false; this.g.add(this.oeuvre)
    // --- la libellule, montée comme dans la réalité : un corps, une queue annelée, quatre ailes
    const O=P(300,520,.10); this.O=O; const loc=(x,y,a=0)=>P(x,y,.10+a).sub(O); this.lib=new THREE.Group(); this.lib.position.copy(O); this.g.add(this.lib)
    this.mL=ferChaud({ech:1.5,patine:.38,relief:.9}); this.mL.u.uRevenuVar.value=42
    const c=new Fer(), corps=courbe(d.corps.map(q=>loc(...q)),.02,1), queue=courbe(d.queue.map(q=>loc(...q)),.012,2)
    c.barre(corps,{l:15*e,type:'rond',s0:0,s1:.4,profil:t=>t<.2?.62+.25*Math.sin(t/.2*Math.PI):.55+.55*Math.sin(Math.min(1,(t-.2)/.8)*Math.PI*.86)}); const an=9
    c.barre(queue,{l:7.6*e,type:'rond',s0:.4,s1:1,profil:t=>(.62+.38*Math.pow(Math.abs(Math.sin(t*an*Math.PI)),.45))*(1.12-.42*t)})
    for(const m of [-1,1]){ const o=loc(335,489), T=loc(336,487).sub(loc(322,497)).normalize(), A=V(-T.y,T.x,0); c.surface((u,v)=>{ const a=u*Math.PI,b=v*Math.PI*2; return o.clone().addScaledVector(A,m*7*e).add(V(Math.cos(a),Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b)).multiplyScalar(6.5*e)) },8,10,{s0:.02,s1:.05}) }
    const mc=new THREE.Mesh(c.geometrie(),this.mL); mc.frustumCulled=false; this.lib.add(mc)
    this.axe=loc(275,552).sub(loc(336,487)).normalize(); this.ailes=[]
    d.ailes.forEach((p,i)=>{ const w=new Fer(), base=p[0], fin=p[p.length-1], b=loc((base[0]+fin[0])/2,(base[1]+fin[1])/2); let k=0,m=0; p.forEach((q,j)=>{ const l=Math.hypot(q[0]-base[0],q[1]-base[1]); if(l>m){m=l;k=j} })
      const S=[p.slice(0,k+1),p.slice(k).reverse()].map(a=>{ const c=new THREE.CatmullRomCurve3(a.map(q=>loc(q[0],q[1]).sub(b)),false,'centripetal'); return t=>c.getPointAt(clamp(t)) }), av=i<2?.05:.09
      const nap=(u,v)=>S[0](u).lerp(S[1](u),v).add(V(0,0,av+Math.sin(v*Math.PI)*Math.sin(Math.min(1,u*1.05)*Math.PI)*.075+u*u*.10))
      w.surface((u,v)=>nap(u,v),40,8,{s0:0,s1:.9}); w.surface((u,v)=>nap(u,1-v).add(V(0,0,-.022)),40,8,{s0:0,s1:.9})
      const bord=[]; for(let j=0;j<=36;j++) bord.push(nap(j/36,0)); for(let j=35;j>=0;j--) bord.push(nap(j/36,1)); w.barre(bord,{l:3.2*e,type:'rond',s0:.1,s1:1})
      for(let j=1;j<8;j++){ const v=j/8,q=[]; for(let s=0;s<=22;s++){ const u=s/22; q.push(nap(u*(.97-.1*Math.abs(v-.5)),lerp(.5,v,Math.min(1,u*2.4)))) } w.barre(q,{l:1.5*e,e:1.8*e,type:'rond',s0:.02,s1:.95,profil:t=>1.2-.8*t}) } // nervures au burin
      const g=new THREE.Group(); g.position.copy(b); const M=new THREE.Mesh(w.geometrie(),this.mL); M.frustumCulled=false; g.add(M); this.lib.add(g); this.ailes.push(g) })
    // le vol : elle quitte sa tige, tourne autour de nous et sort par la fenêtre
    this.vol=new THREE.CatmullRomCurve3([O,O.clone().add(V(.15,.35,.9)),V(1.5,5.0,-3.4),V(2.6,5.5,-1.9),V(1.0,5.3,-2.6),V(-1.1,4.8,-5.6),V(-.5,4.9,-9.5),V(.6,5.6,-15)],false,'centripetal')
    this.verbe=new Verbe('REVENIR',4,{haut:5,petit:.9}); this.verbe.o.position.set(0,.01,16); this.g.add(this.verbe.o); this.verbe.m.u.uPatine.value=.12; this.verbe.m.u.uRevenuVar.value=46
  }
  maj(t,cam,time=0){
    const u=this.fer.u,l=this.mL.u,v=this.verbe.m.u
    const et=this.aspect<1, tc=et?retenu(t,.065,.12,.25):t; v.uV.value=et?rampe(t,0,.08):rampe(t,0,.15); v.uRevenu.value=cles([[0,302],[.12,256],[.22,226]],t); v.uLarg.value=Math.pow(et?rampe(t,.125,.21):rampe(t,.09,.215),2.2)*1.5/this.verbe.k
    u.uTrace.value=lerp(0,1.06,tresDoux(t,.15,.46)); l.uTrace.value=lerp(0,1.03,tresDoux(t,.33,.53)); const R=cles([[0,205],[.35,226],[.50,262],[.62,288],[.86,300],[1,230]],t); u.uRevenu.value=R; l.uRevenu.value=R+6
    const pT=cles([[0,760],[.44,640],[.56,20]],t); u.uT1.value=pT; l.uT1.value=cles([[0,820],[.5,720],[.60,20]],t); u.uT0.value=l.uT0.value=20; u.uRefroid.value=9; l.uRefroid.value=5
    const fin=1-doux(t,.835,.875), rev=doux(t,.61,.74)*fin, F=1-doux(t,.69,.76)*(1-doux(t,.83,.86)); for(const m of [this.fer,this.mL]){ m.u.uFondu.value=F; m.transparent=F<1 } this.oeuvre.visible=this.lib.visible=F>.01
    this.lumiere({lum:lerp(.12,1,doux(t,.24,.54)),rev,vrai:doux(t,.68,.77)*(1-doux(t,.82,.86)),proj:.9,teinte:cles([[0,[.62,.10,1.65]],[.84,[.62,.10,1.65]],[1,[2.0,.95,.22]]],t)})
    U.uCiel.value.setRGB(1.1,1.0,1.15).multiplyScalar(lerp(.6,1.5,doux(t,.1,.5)))
    // le vol
    const vt=doux(t,.875,.995), env=doux(t,.852,.885); const p=this.vol.getPoint(vt); this.lib.position.copy(p); this.lib.rotation.set(-1.0*doux(vt,.04,.3),lerp(0,1.1,Math.sin(clamp(vt)*Math.PI)),lerp(0,1,doux(vt,.0,.35))*(.5+Math.sin(vt*7)*.4),'YXZ'); this.lib.scale.setScalar(lerp(1,.62,doux(vt,.05,.4)))
    const pli=1-doux(t,.42,.56), fr=doux(t,.845,.86)
    this.ailes.forEach((a,i)=>{ const cote=i<2?1:-1; const bat=Math.sin(time*(env>.02?38:3)+i*.7)*(fr*.10+env*.62)+env*.12; a.quaternion.setFromAxisAngle(this.axe,cote*(bat+pli*1.25)) })
    const k=1-doux(t,.17,.26), w=this.verbe.largeur*this.verbe.m.uniforms.uTaille.value*.5; if(k>0){ const z=et?19.2:21, y=et?3.6:4.8, f=et?k*2.1:k; this.feu(V(-w*.8,y,z),V(w*.8,y,z),1030,0); U.uFeuCol.value.setRGB(3.4*f,3.3*f,3.6*f) } else { const a=doux(t,.26,.4)*(1-doux(t,.62,.68)); this.feu(V(-1.6,5.8,-2.2),V(1.2,6.6,-2.6),900,a*.55) }
    const vis=this.visee(this.aspect>1?{kw:.9,kh:.95,oy:0}:{kw:.92,kh:.69,oy:.17}), a=doux(t,.34,.60), ex=doux(t,.86,.93)
    cam.pos.set(...cles([[0,[.2,1.7,30]],[.20,[0,1.7,16]],[.33,[1.5,2.0,6.0]],[.46,[-1.1,3.4,-1.2]],[.61,[0,this.h,0]],[.86,[0,this.h,0]],[.93,[.2,4.4,1.2]],[1,[.2,4.9,-12.6]]],tc))
    cam.fov=lerp(lerp(this.aspect<1?62:46,vis.fov,a),this.aspect<1?66:54,ex); cam.dx=vis.dx*a*(1-ex); cam.dy=vis.dy*a*(1-ex)
    cam.yaw=cles([[0,0],[.20,0],[.33,.20],[.46,-.18],[.60,0],[.88,0],[.93,-.10],[1,0]],tc); cam.pitch=cles([[0,.04],[.2,.12],[.33,.15],[.46,.03],[.6,0],[.88,0],[.94,.06],[1,.03]],tc); cam.roulis=0; cam.libre=1-doux(t,.5,.62)*(1-doux(t,.86,.9))
    this.voile=[doux(t,.965,1),[2.5,1.35,.42]]; this.cartel=doux(t,.755,.78)*(1-doux(t,.815,.835)); this.degre=cles([[0,290],[.3,260],[1,230]],t)
  }
}
