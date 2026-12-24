import * as THREE from 'three'
import {Piece, texture} from './piece.js'
import {Fer, courbe, longueur} from '../geo/fer.js'
import {Verbe} from '../geo/lettres.js'
import {ferChaud, feuille, croquis} from '../core/matieres.js'
import {doux,tresDoux,lerp,clamp,alea,cles,rampe,retenu} from '../core/maths.js'
import {U,qualite} from '../core/moteur.js'
import a from '../data/arum.json'
import des from '../data/dessin.json'
const V=(x,y,z)=>new THREE.Vector3(x,y,z), Zp=5.5, N=V(0,0,1), EC=.028, B0=[402,744]

export class Arum extends Piece{
  constructor(){ super({photo:'arum',W:900,H:1200,f:1100,D:7.8,Dp:10.5,h:3.15,l:9,haut:11,z0:28,champ:[2.3,2.36,2.42],lumPhoto:[1.7,1.85,1.6],titre:'L’arum',note:'Il ne fanera pas.'}) }
  async charger(){ await super.charger(); [this.tDessin,this.tMain]=await Promise.all([texture('photos/dessin.webp'),texture('photos/main.webp')]) }
  cadre(){ return [18,14,884,1036] }
  D2(x,y,z=0){ const o=this.o0; return V(o.x+(x-91)*EC,o.y-(y-97)*EC,o.z+z) } // le dessin, à l'échelle du fer
  construire(){
    const e=Zp/this.f, P=(x,y,av=0)=>this.px(x,y,Zp-av); this.o0=P(...B0)
    // la tige : d'abord l'anneau de la photo, puis, en s'ouvrant, la grande courbe du dessin
    const A=courbe([P(...B0),...a.anneau.slice().reverse().map(q=>P(...q)),P(700,1300),P(640,1420)],.03,3), B=courbe(des.main[0].map(q=>this.D2(q[0],q[1])),.05,3), LB=longueur(B); let l=0,iB=B.length-1; for(let i=1;i<B.length;i++){ l+=B[i].distanceTo(B[i-1]); if(l>LB*.46){iB=i;break} }
    const Bm=B.slice(0,iB+1), sm=l/LB; this.sm=sm; const at=(c,u)=>{ const x=clamp(u)*(c.length-1),i=Math.min(c.length-2,x|0); return c[i].clone().lerp(c[i+1],x-i) }
    // correspondance douce des deux courbes : la boucle reste une boucle
    const f=new Fer(), n=B.length, cor=u=>u; f.barre(B,{l:.072,type:'rond',N,s0:0,s1:1,profil:t=>lerp(1.12,.62,t)}); const k=f.nb/n; const J=new Float32Array(f.nb*3), I=new Float32Array(f.nb*4); const fin=A[A.length-1]
    for(let i=0;i<n;i++){ const s=f.s[i*k], b=B[i], q=s<sm?at(A,cor(s/sm)):fin; const T=at(A,clamp(s/sm+.004)).sub(at(A,clamp(s/sm-.004))).normalize(), T2=B[Math.min(n-1,i+1)].clone().sub(B[Math.max(0,i-1)]).normalize(), rot=Math.atan2(T.y,T.x)-Math.atan2(T2.y,T2.x), c=Math.cos(rot),sn=Math.sin(rot)
      for(let j=0;j<k;j++){ const v=i*k+j, dx=f.p[v*3]-b.x,dy=f.p[v*3+1]-b.y,g=1.18; J[v*3]=q.x+(dx*c-dy*sn)*g; J[v*3+1]=q.y+(dx*sn+dy*c)*g; J[v*3+2]=q.z+(f.p[v*3+2]-b.z)*g; I[v*4]=q.x; I[v*4+1]=q.y; I[v*4+2]=q.z } }
    const g=f.geometrie(); g.setAttribute('aJ',new THREE.BufferAttribute(J,3)); g.setAttribute('aI',new THREE.BufferAttribute(I,4))
    this.mT=ferChaud({ech:1.1,patine:.86,relief:.7,inst:true,corps:'float gg=mix(.45,1.,smoothstep(0.,.03,uTrace-aS)); p=mix(mix(aI.xyz,aJ,gg),p,uV);'}); this.tige=new THREE.Mesh(g,this.mT); this.tige.frustumCulled=false; this.g.add(this.tige)
    // la fleur : une seule tôle, roulée
    const c=new Fer(), lev=a.levre.slice(0,-1).map(q=>P(...q)); const Lc=new THREE.CatmullRomCurve3(lev,true,'centripetal'), cy=P(460,640), pied=P(384,880)
    const lp=v=>{ const q=Lc.getPointAt(((v%1)+1)%1); q.z+=-(q.y-cy.y)*.62-(q.x-cy.x)*.15; return q }, dep=v=>{ const q=lp(v),x=Math.atan2(q.z-cy.z,q.x-cy.x); return pied.clone().add(V(Math.cos(x)*.085,0,Math.sin(x)*.085)) }
    const nap=(u,v)=>{ const q=lp(v),b=dep(v),w=Math.pow(u,1.7); const r=b.lerp(q,u); const cx=lerp(pied.x,cy.x,u); r.x=lerp(cx+(r.x-cx)*(.35+.65*Math.pow(u,.8)),r.x,Math.pow(u,3)); if(u>.86){ const o=(u-.86)/.14; r.add(q.clone().sub(cy).setY(0).normalize().multiplyScalar(o*o*.07)); r.y-=o*o*.03 } return r }
    c.surface(nap,30,48,{s0:0,s1:.8}); const bord=[]; for(let i=0;i<=80;i++) bord.push(nap(1,i/80)); c.barre(bord,{l:.013,type:'rond',s0:.8,s1:1}); c.barre(courbe([pied,...a.spadice.map((q,i)=>P(q[0],q[1],.10-i*.03))],.03,2),{l:.05,type:'rond',s0:0,s1:.5,profil:t=>t>.9?Math.sqrt(1-Math.pow((t-.9)/.1,2))*.95+.05:.75+.3*t})
    this.mF=ferChaud({ech:1.6,patine:.80,relief:.5,corps:'float gf=pow(clamp(1.-aS/.8,0.,1.),1.6)*uV; p+=uDecalage*gf;',vert:''}); let ib=0,lb=0; while(ib<B.length-2&&lb<.62){ lb+=B[ib].distanceTo(B[ib+1]); ib++ } this.pied=B[ib].clone().sub(pied); this.mF.u.uCreux.value=1; this.fleur=new THREE.Mesh(c.geometrie(),this.mF); this.fleur.frustumCulled=false; this.g.add(this.fleur)
    // tout le reste du dessin pousse à partir de cette tige
    const d=new Fer(), rA=alea(5); const xs=(q)=>{ let b=0,m=1e9; B.forEach((p,i)=>{ const e=p.distanceTo(q); if(e<m){m=e;b=i} }); return b/B.length }
    const naiss=[], TG=des.tiges.map((p,i)=>courbe(p.map((v,j)=>this.D2(v[0],v[1],.02+(i%3)*.035)),.06,2)); const deb=TG.map(()=>9), fn=TG.map(()=>9), dur=q=>.09+longueur(q)*.02 // chaque tige attend que sa mère passe
    const plat=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y), B2=B.map((p,i)=>[p,.10+.60*i/B.length])
    for(let k=0;k<5;k++) TG.forEach((q,i)=>{ let m=deb[i]; for(const [p,s] of B2) if(plat(p,q[0])<.16) m=Math.min(m,s); TG.forEach((r,j)=>{ if(j!==i&&deb[j]<9) r.forEach((p,u)=>{ if(plat(p,q[0])<.22) m=Math.min(m,lerp(deb[j],fn[j],u/r.length)) }) }); deb[i]=m; fn[i]=Math.min(.94,m+dur(q)) })
    TG.forEach((q,i)=>{ if(deb[i]>=9){deb[i]=.7;fn[i]=.85} d.barre(q,{l:.048,type:'rond',N,s0:deb[i],s1:fn[i],profil:t=>1-.45*t}); naiss.push([q[q.length-1],fn[i]]) })
    des.racines.forEach(p=>{ const q=courbe(p.map(v=>this.D2(v[0],v[1],.03)),.07,1); const s0=.15+.6*xs(q[0]); d.barre(q,{l:.032,type:'rond',N,s0,s1:s0+.16,profil:t=>1-.85*t}) })
    this.feuilles=[]; des.feuilles.forEach(([b,t,w],i)=>{ const p=this.D2(b[0],b[1],.09); let s0=.8; for(const [q,s] of naiss) if(q.distanceTo(p)<.35) s0=s; d.feuille(p,this.D2(t[0],t[1],.13),w*EC*1.35,{N,s0,s1:Math.min(.99,s0+.06),cambre:.08}); this.feuilles.push(this.D2((b[0]+t[0])/2,(b[1]+t[1])/2,.1)) })
    des.arums.slice(1).forEach(([b,t,w],i)=>{ const p=this.D2(b[0],b[1],.09); d.feuille(p,this.D2(t[0],t[1],.16),w*EC*1.5,{N,s0:.86,s1:.96,cambre:.2,pli:.5}); this.feuilles.push(this.D2((b[0]+t[0])/2,(b[1]+t[1])/2,.1)) })
    des.colliers.forEach(([x,y,r])=>{ const q=this.D2(x,y); d.collier(q,r?V(0,1,0):V(1,0,0),{r:.085,fil:.02,spires:4,s:.55+.4*xs(q)}) })
    const C=des.cadre.map(q=>this.D2(...q,-.05)); for(let i=0;i<4;i++) d.barre(courbe([C[i],C[(i+1)%4]],.4),{l:.05,N,s0:.80+i*.04,s1:.88+i*.04})
    this.mD=ferChaud({ech:1.1,patine:.88,relief:.7}); this.reste=new THREE.Mesh(d.geometrie(),this.mD); this.reste.frustumCulled=false; this.g.add(this.reste)
    // la feuille de papier et la main
    this.mP=feuille(); this.mP.u.uDessin.value=this.tDessin; this.papier=new THREE.Mesh(new THREE.PlaneGeometry(697*EC,768*EC),this.mP); this.papier.position.copy(this.D2(348.5,384,-.2)); this.papier.renderOrder=3; this.papier.frustumCulled=false; this.g.add(this.papier)
    this.mC=croquis(); this.mC.u.uImage.value=this.tMain; this.main=new THREE.Mesh(new THREE.PlaneGeometry(6,8),this.mC); this.main.renderOrder=4; this.main.frustumCulled=false; this.g.add(this.main)
    this.cP=this.D2(181,193.5); this.cF=this.papier.position.clone()
    this.verbe=new Verbe('FLEURIR',6,{haut:4.6,petit:.9}); this.verbe.o.position.set(0,.01,9); this.g.add(this.verbe.o); this.verbe.m.u.uPatine.value=.93
  }
  // la part de l'écran que les coordonnées laissent à la photo, en format téléphone
  poser(aspect){ super.poser(aspect); const f=document.querySelector('#fin'); this.libreHaut=f?f.getBoundingClientRect().top/innerHeight:.62 }
  // distance pour cadrer un rectangle (en unités du dessin)
  recul(l,h,fov,m=1.08){ const t=Math.tan(fov*Math.PI/360); return Math.max(h*EC*m/2/t,l*EC*m/2/(t*this.aspect)) }
  maj(t,cam){
    const v=this.verbe.m.u,m=this.mT.u,f=this.mF.u,r=this.mD.u,po=this.aspect<1
    const tc=po?retenu(t,.025,.06,.12):t; v.uV.value=po?rampe(t,.0,.042):rampe(t,.004,.07); v.uT0.value=v.uT1.value=20; v.uLarg.value=Math.pow(po?rampe(t,.066,.108):rampe(t,.05,.105),2.2)*1.6/this.verbe.k; this.verbe.o.visible=t<.15
    const papier=doux(t,.375,.45); U.uPapier.value=papier; const J=t<.36?1.35:1.35; U.uJour.value=J; U.uCiel.value.setRGB(1.1,1.15,1.2)
    m.uV.value=f.uV.value=tresDoux(t,.375,.50); f.uDecalage.value.copy(this.pied); m.uTrace.value=t<.37?lerp(0,this.sm+.04,tresDoux(t,.075,.185)):lerp(this.sm+.04,1.05,tresDoux(t,.40,.53)); f.uTrace.value=lerp(0,1.05,tresDoux(t,.155,.21)); r.uTrace.value=lerp(0,1.04,doux(t,.425,.575))
    const rouge=c=>1-doux(t,c,c+.05); for(const u of [m,f]){ u.uT1.value=cles([[0,20],[.07,760],[.17,700],[.21,20]],t); u.uT0.value=20; u.uRefroid.value=11 } r.uT0.value=20; r.uT1.value=cles([[0,820],[.55,760],[.59,20]],t); r.uRefroid.value=14; if(t>.37&&t<.6) m.uT1.value=cles([[.37,20],[.42,800],[.52,760],[.56,20]],t)
    const rev=doux(t,.215,.285)*(1-doux(t,.345,.38)), F=1-doux(t,.25,.285)*(1-doux(t,.335,.36)), cray=doux(t,.685,.74); m.uFondu.value=f.uFondu.value=F*(1-cray); r.uFondu.value=1-cray; for(const x of [this.mT,this.mF,this.mD]) x.transparent=x.u.uFondu.value<1
    this.tige.visible=this.fleur.visible=m.uFondu.value>.01; this.reste.visible=t>.4&&cray<.99
    this.lumiere({lum:1,rev,vrai:1,proj:.92}); U.uFeuCol.value.setRGB(0,0,0)
    const vide=papier>=1; this.mSalle.visible=this.monde.visible=!vide; if(this.solO) this.solO.visible=!vide
    this.papier.visible=t>.66&&t<.93; this.mP.u.uCrayon.value=cray*lerp(1,.13,doux(t,.765,.80))*(1-doux(t,.875,.905)); this.mP.u.uBalaye.value=1
    // cadrages
    const vis=this.visee(po?{kw:1.02,kh:.66,oy:.16}:{kw:.92,kh:.90,oy:0}), a1=doux(t,.12,.20), fo=po?46:36, fv=lerp(lerp(po?62:48,vis.fov,a1),fo,doux(t,.355,.46))
    const dp=this.recul(352,322,fo,po?1.10:1.16), df=this.recul(697,768,fo,po?1.04:1.06)
    const g1=[this.cP.x,this.cP.y,this.cP.z+dp], g2=[this.cF.x,this.cF.y,this.cF.z+df]
    cam.pos.set(...cles([[0,[0,1.7,25]],[.09,[0,1.7,11]],[.13,[1.6,2.0,3.8]],[.20,[0,this.h,0]],[.355,[0,this.h,0]],[.50,g1],[.68,g1],[.77,g2]],tc)); cam.fov=fv; const q=1-doux(t,.355,.46); cam.dx=vis.dx*a1*q; cam.dy=vis.dy*a1*q
    cam.yaw=cles([[0,0],[.09,0],[.13,.22],[.195,0]],tc); cam.pitch=cles([[0,.03],[.09,.07],[.13,.12],[.195,0]],tc); cam.roulis=0; cam.libre=t>.5?(1-doux(t,.66,.70))*.6:1-doux(t,.17,.21)
    // la main
    const H=2*df*Math.tan(fo*Math.PI/360), hp=Math.min(this.libreHaut-.045,.92*this.aspect/.75), h=(po?hp:.92*Math.min(1,this.aspect/1.5))*H; // sur téléphone, la photo occupe ce que les coordonnées laissent libre
    this.main.visible=t>.88; this.main.scale.setScalar(h/8); this.main.position.set(this.cF.x+(po?0:h*.36),this.cF.y+(po?H*(.5-.02-(this.libreHaut-.02)/2):0),this.cF.z+.2); this.mC.u.uTire.value=rampe(t,.885,.975)
    this.voile=[0,[2.5,2.55,2.6]]; this.cartel=doux(t,.285,.295)*(1-doux(t,.325,.338)); this.degre=20; this.halo=lerp(.03,.012,papier)
    this.phase=t; this.galerie=t>.575&&t<.685
  }
}
