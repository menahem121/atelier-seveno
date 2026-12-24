import * as THREE from 'three'
import {Piece} from './piece.js'
import {Fer, courbe, planPhoto, surChemin} from '../geo/fer.js'
import {Verbe} from '../geo/lettres.js'
import {ferChaud} from '../core/matieres.js'
import {murs} from './piece.js'
import {doux,tresDoux,sortie,lerp,clamp,alea,cles,rampe,retenu} from '../core/maths.js'
import {U} from '../core/moteur.js'
import d from '../data/portail.json'
const V=(x,y,z)=>new THREE.Vector3(x,y,z)
const TH=-21.9*Math.PI/180, Z0=6.7

export class Portail extends Piece{
  constructor(){ super({photo:'portail',W:900,H:1200,f:1213,D:16,Dp:21,h:2.3,l:9.5,haut:12.5,z0:34,champ:[2.3,.085,.035],lumPhoto:[.95,1.0,.95],titre:'Le portail aux épines',note:'Des épines pour garder, des volutes pour accueillir.'}) }
  cadre(a){ return [70,18,890,772] }
  construire(){
    const Z=planPhoto({W:900,H:1200,f:1213,x0:490,Z0,theta:TH}); const P=(x,y,av=0)=>Z(x,y,av).add(V(0,this.h,0))
    const dir=V(Math.sin(TH),0,-Math.cos(TH)), org=P(490,600).setY(0), N=V(-Math.cos(TH),0,-Math.sin(TH)).normalize() // vers la gauche, face claire
    if(N.z<0) N.multiplyScalar(-1)
    this.org=org; this.dir=dir
    const sv=(x,y)=>{ const p=P(x,y); return [p.clone().sub(org).dot(dir),p.y] }, Q=(s,y,n=0)=>org.clone().addScaledVector(dir,s).addScaledVector(N,n).setY(y)
    this.Q=Q
    // --- pilier et volute, relevés sur la photo -----------------------------------------------
    const f=new Fer(); const ep=.085
    const vol=courbe(d.volutes[0][0].map(q=>P(q[0]+4,q[1])),.05,4).reverse(); this.volute=vol
    f.barre(vol,{l:.052,e:ep,type:'plat',N,s0:.02,s1:.52,profil:t=>1-.35*Math.pow(Math.abs(t*2-1),6)})
    d.epines.forEach(([p,b,w],i)=>{ const pts=p.map(q=>P(q[0]+3,q[1])), bt=P(b[0]+3,b[1]); const c=courbe([...pts,bt],.05,2); let best=0,bd=1e9; vol.forEach((v,j)=>{const e=v.distanceTo(pts[0]);if(e<bd){bd=e;best=j}}); const s0=.02+.5*best/vol.length+.03
      f.barre(c,{l:.045,e:ep*.8,type:'plat',N,s0,s1:s0+.16,profil:t=>t<.62?1-.15*t:lerp(1.75,.02,Math.pow((t-.62)/.38,.8))*(t<.7?lerp(.55,1,(t-.62)/.08):1)})
      const T=bt.clone().sub(pts[pts.length-1]).normalize(), A=V().crossVectors(N,T).normalize(), o=pts[pts.length-1].clone().lerp(bt,.12) // barbes refendues
      for(const m of [-1,1]) f.barre(courbe([o,o.clone().addScaledVector(A,m*.13).addScaledVector(T,-.06),o.clone().addScaledVector(A,m*.22).addScaledVector(T,-.27)],.04,1),{l:.028,e:.03,type:'plat',N,s0:s0+.12,s1:s0+.2,profil:t=>1-t*.95}) })
    const xs=d.barreauxPilier.map(([x,a,b])=>[sv(x,600)[0],P(x,a).y,P(x,b).y]); const bas=Math.min(...xs.map(a=>a[2])); this.bas=bas
    xs.forEach(([s,a,b],i)=>f.barre(courbe([Q(s,bas-.02),Q(s,a)],.2),{l:.052,e:.06,N,s0:.18+i*.03,s1:.5+i*.03}))
    xs.forEach(([s,a],i)=>{ if(i!==1) f.barre(courbe([Q(s,bas-.02,-.62),Q(s,a,-.62)],.3),{l:.05,e:.055,N,s0:.24+i*.03,s1:.55+i*.03}) }) // la profondeur du pilier
    d.echelons.forEach(([y1,y2],i)=>{ const ya=P(518,(y1+y2)/2).y; for(const n of [0,-.62]) f.barre([Q(xs[0][0],ya,n),Q(xs[2][0],ya,n)],{l:.034,e:.034,N,s0:.42+i*.02,s1:.52+i*.02}) })
    f.barre(courbe([P(500,240),P(515,215),P(525,185),P(526,160),P(520,145),P(513,155),P(516,170)],.04,2),{l:.034,e:ep*.8,type:'plat',N,s0:.5,s1:.62}); f.barre(courbe([P(560,205),P(548,195),P(538,170),P(538,140),P(545,125),P(552,130),P(549,143)],.04,2),{l:.034,e:ep*.8,type:'plat',N,s0:.52,s1:.64})
    const top=P(531,66); f.barre(courbe([Q(xs[1][0],P(531,100).y),Q(xs[1][0],top.y)],.05),{l:.11,e:.11,N,s0:.55,s1:.66,profil:t=>t<.45?.95:1.1-t*.8})
    f.barre(courbe([Q(xs[2][0]-.05,P(610,400).y,-.62),P(723,925)],.3),{l:.05,e:.05,N,s0:.4,s1:.6})
    // le pilier et la volute d'en face, par symétrie
    this.sL=sv(222,600)[0]; const L=this.sL, h=new Fer(), miroir=p=>{ const s=p.clone().sub(org).dot(dir); return Q(L-s,p.y) }
    h.barre(vol.map(miroir),{l:.052,e:ep,type:'plat',N,s0:.1,s1:.6}); d.epines.forEach(([p,b],i)=>h.barre(courbe([...p,b].map(q=>miroir(P(...q))),.08,2),{l:.05,e:ep*.8,type:'plat',N,s0:.3+i*.02,s1:.5+i*.02,profil:t=>t<.62?.8:lerp(1.8,.02,(t-.62)/.38)}))
    xs.forEach(([s,a],i)=>{ for(const n of [0,-.62]) h.barre(courbe([Q(L-s,.02,n),Q(L-s,a,n)],.3),{l:.05,e:.055,N,s0:.2,s1:.5+i*.03}) }); d.echelons.forEach(([y1,y2],i)=>{ const ya=P(518,(y1+y2)/2).y; h.barre([Q(L-xs[0][0],ya),Q(L-xs[2][0],ya)],{l:.034,N,s0:.45,s1:.6}) })
    this.mP=ferChaud({ech:1.3,patine:.8,relief:.9}); for(const x of [f,h]){ const o=new THREE.Mesh(x.geometrie(),this.mP); o.frustumCulled=false; this.g.add(o); (this.fixes||(this.fixes=[])).push(o) }
    // --- les vantaux -----------------------------------------------------------------------------
    const G=d.grille, cour=G.haut.map(q=>sv(...q)).sort((a,b)=>a[0]-b[0]); const cc=new THREE.CatmullRomCurve3(cour.map(([s,y])=>V(s,y,0)),false,'centripetal').getSpacedPoints(160)
    const hy=s=>{ for(let i=1;i<cc.length;i++) if(cc[i].x>=s) return lerp(cc[i-1].y,cc[i].y,clamp((s-cc[i-1].x)/Math.max(1e-4,cc[i].x-cc[i-1].x))); return cc[cc.length-1].y }
    const sm=sv(G.milieu,600)[0], yb=.05, ym=(P(222,667).y+P(480,760).y)/2, s0=.10; this.mG=ferChaud({ech:1.3,patine:.8,relief:.9}); this.vantaux=[]
    for(const [a,b,piv,sens] of [[s0,sm-.03,s0,1],[sm+.03,L-.10,L-.10,-1]]){ const v=new Fer(), n=17, o=Q(piv,0), R=(s,y,z=0)=>Q(s,y,z).sub(o)
      for(let i=0;i<=n;i++){ const s=lerp(a,b,i/n), bord=i===0||i===n, y=hy(s), q=sens>0?i/n:1-i/n, t0=.08+q*.5; v.barre(courbe([R(s,yb),R(s,y+(bord?0:.18))],.35),{l:bord?.045:.021,e:bord?.045:.021,N,s0:t0,s1:t0+.26,type:bord?'carre':'rond'})
        if(!bord) for(const m of [-1,0,1]){ const w=.085; v.barre(m?courbe([R(s,y+.16),R(s+m*w*.7,y+.17),R(s+m*w,y+.25),R(s+m*w*.75,y+.40)],.05,1):courbe([R(s,y+.16),R(s,y+.36)],.1),{l:.014,e:.014,N,s0:t0+.26,s1:t0+.32,profil:t=>1.15-t*1.05}) } }
      const ligneH=(fy,l,q0)=>{ const p=[]; for(let i=0;i<=40;i++){ const s=lerp(a,b,i/40); p.push(R(s,fy(s))) } v.barre(p,{l,e:.045,N,s0:q0,s1:q0+.3}) }; ligneH(hy,.042,.5); ligneH(()=>ym,.032,.42); ligneH(()=>yb+.03,.045,.05)
      const m=new THREE.Mesh(v.geometrie(),this.mG); m.frustumCulled=false; m.position.copy(o); m.userData.sens=sens; this.g.add(m); this.vantaux.push(m) }
    // muret de béton, à la place du muret de pierre
    const bloc=(s0,s1,y,ep)=>{ const g=new THREE.BoxGeometry(Math.abs(s1-s0),y,ep); const m=new THREE.Mesh(g,murs()); m.position.copy(Q((s0+s1)/2,y/2,-.25)); m.rotation.y=Math.atan2(-dir.z,dir.x); m.frustumCulled=false; this.g.add(m) }
    bloc(-.12,-3.1,bas-.0,1.15); bloc(L+.12,L+3.1,bas,1.15)
    // la barre au sol
    const c=new Fer(); this.fil=courbe([V(-1.4,.05,34),V(-.8,.05,24),V(.5,.05,16),V(1.5,.05,10),V(2.6,.05,4),V(3.1,.06,.5),V(2.9,.35,-2.2),vol[0]],.16,3); c.barre(this.fil,{l:.045,N:V(0,1,0)}); this.mFil=ferChaud({ech:2,patine:.4}); const b=new THREE.Mesh(c.geometrie(),this.mFil); b.frustumCulled=false; this.g.add(b); this.barreSol=b
    this.verbe=new Verbe('ENROULER',2,{haut:5.4,petit:.71}); this.verbe.o.position.set(0,.01,16); this.g.add(this.verbe.o)
  }
  maj(t,cam){
    const p=this.mP.u,g=this.mG.u,b=this.mFil.u,v=this.verbe.m.u
    const et=this.aspect<1, tc=et?retenu(t,.065,.12,.25):t; v.uV.value=et?doux(t,.0,.075):doux(t,.005,.115); v.uT0.value=v.uT1.value=cles([[0,1010],[.12,930],[.24,700],[.32,300]],t); v.uLarg.value=Math.pow(et?rampe(t,.125,.212):rampe(t,.075,.2),2.2)*1.5/this.verbe.k
    b.uTrace.value=lerp(.1,1.02,doux(et?t-.10*(1-doux(t,.12,.235)):t,0,.27)); b.uT1.value=1180; b.uT0.value=cles([[0,860],[.28,640],[.45,60]],t); b.uRefroid.value=5; b.uIntens.value=1-doux(t,.55,.62)
    p.uTrace.value=lerp(0,1.04,lerp(tresDoux(t,.24,.52),doux(t,.24,.50),.6)); p.uT1.value=cles([[0,1190],[.49,1130],[.60,20]],t); p.uT0.value=cles([[0,860],[.47,740],[.60,20]],t); p.uRefroid.value=3
    g.uTrace.value=lerp(0,1.04,tresDoux(t,.36,.565)); g.uT1.value=cles([[0,1180],[.54,1080],[.62,20]],t); g.uT0.value=cles([[0,800],[.52,690],[.62,20]],t); g.uRefroid.value=3.4
    const fin=1-doux(t,.855,.885), rev=doux(t,.60,.74)*fin, f=1-doux(t,.68,.76)*(1-doux(t,.845,.87)); for(const u of [p,g]) u.uFondu.value=f; this.mP.transparent=this.mG.transparent=f<1; for(const o of [...this.fixes,...this.vantaux]) o.visible=f>.01; this.barreSol.visible=f>.01||t<.7
    this.vantaux.forEach(m=>m.rotation.y=m.userData.sens*-1.42*tresDoux(t,.865,.945))
    this.lumiere({lum:doux(t,.44,.585)*lerp(1,1.15,doux(t,.9,1)),rev,vrai:doux(t,.67,.77)*(1-doux(t,.845,.87))}); U.uCiel.value.setRGB(.5,.30,.28).multiplyScalar(lerp(.2,.9,doux(t,.44,.6)))
    const k=doux(t,.17,.25); if(k<1){ const w=this.verbe.largeur*this.verbe.m.uniforms.uTaille.value*.5; this.feu(V(-w,2.4,15.9),V(w,2.4,15.9),v.uT0.value,(1-k)*1.5) } else { const s=b.uTrace.value,q=doux(t,.24,.30); const A=surChemin(this.fil,s-.1),B=surChemin(this.fil,s),n=clamp(p.uTrace.value/.52); const A2=surChemin(this.volute,n-.35),B2=surChemin(this.volute,n).lerp(this.Q(3.7,2.2),doux(t,.36,.46)); this.feu(A.lerp(A2,q),B.lerp(B2,q),lerp(1100,cles([[0,1100],[.5,980],[.6,300]],t),q),lerp(.8,1.1,q)*k) }
    const vis=this.visee(this.aspect>1?{kw:.9,kh:.98,ox:.16,oy:-.10}:{kw:1.12,kh:.62,oy:.12}), a=doux(t,.45,.60), ex=doux(t,.875,.90)
    const pos=cles([[0,[.2,1.7,30]],[.18,[0,1.6,17]],[.29,[-1.3,1.6,6.2]],[.385,[-3.3,2.25,-2.3]],[.455,[-3.7,2.7,-2.9]],[.60,[0,this.h,0]],[.875,[0,this.h,0]],[.93,[-3.1,2.1,-7.2]],[.965,[-1.15,2.1,-10.6]],[1,[.1,3.2,-17.6]]],tc)
    const po=this.aspect<1?doux(t,.29,.385)*(1-doux(t,.455,.585)):0; pos[0]-=po*1.5; pos[2]+=po*.5; cam.pos.set(...pos); cam.fov=lerp(lerp(this.aspect<1?60:48,vis.fov,a),this.aspect<1?62:50,ex); cam.dx=vis.dx*a*(1-ex); cam.dy=vis.dy*a*(1-ex)
    cam.yaw=cles([[0,0],[.18,0],[.29,-.22],[.385,-1.10],[.455,-1.16],[.585,0],[.88,0],[.925,-.30],[.96,-.62],[.985,-.1],[1,0]],tc); cam.yaw+=po*.13; cam.pitch=cles([[0,.03],[.18,.10],[.29,.07],[.385,.05],[.455,.03],[.585,0],[.92,.08],[1,.05]],tc); cam.libre=1-doux(t,.5,.62)*(1-doux(t,.87,.9)); cam.roulis=0
    this.voile=[doux(t,.968,1),[2.4,.07,.03]]; this.cartel=doux(t,.755,.78)*(1-doux(t,.835,.855)); this.degre=cles([[0,860],[.3,800],[1,620]],t)
  }
}
