import * as THREE from 'three'
import {Fer, courbe, longueur, surChemin} from '../geo/fer.js'
import {ferChaud, etincelles, bois} from '../core/matieres.js'
import {doux,tresDoux,sortie,lerp,clamp,alea,cles,rampe,amorti} from '../core/maths.js'
import {U,qualite} from '../core/moteur.js'
import nom from '../data/nom.json'
const V=(x,y,z)=>new THREE.Vector3(x,y,z), Y=2.7, XC=[.42,-.12,-.62] // les trois impacts

// 1250°. Une barre, une enclume, et la main du visiteur.
export class Forge{
  constructor(){ this.g=new THREE.Group(); this.g.visible=false; this.coups=0; this.tCoup=[]; this.temp=20; this.nomA=0; this.main=V(0,0,0); this.champ=[0,0,0]; this.haut=0 }
  async charger(){}
  poser(aspect){ this.aspect=aspect }
  construire(){
    const e=new THREE.Group(); e.position.y=Y; this.enclume=e; this.g.add(e)
    // l'enclume, bigornes ronde et carrée
    const f=new Fer(), bloc=(x0,x1,y0,y1,z,c=.03)=>{ const s=[[-z+c,y1],[z-c,y1],[z,y1-c],[z,y0+c],[z-c,y0],[-z+c,y0],[-z,y0+c],[-z,y1-c]]; for(let i=0;i<8;i++){ const a=s[i],b=s[(i+1)%8], n=V(0,b[0]-a[0]?0:0,0); const no=V(0,-(b[0]-a[0])*-1,(b[1]-a[1])*-1).normalize(); if(no.dot(V(0,(a[1]+b[1])/2-(y0+y1)/2,(a[0]+b[0])/2))<0) no.negate(); const o=f.nb; for(const [x,q] of [[x0,a],[x1,a],[x1,b],[x0,b]]){ f.p.push(x,q[1],q[0]); f.n.push(no.x,no.y,no.z); f.c.push(x,q[1],q[0]); f.s.push(0) } f.i.push(o,o+1,o+2,o,o+2,o+3) }
      for(const [x,n] of [[x0,-1],[x1,1]]){ const o=f.nb; for(const q of s){ f.p.push(x,q[1],q[0]); f.n.push(n,0,0); f.c.push(x,q[1],q[0]); f.s.push(0) } for(let j=1;j<7;j++) f.i.push(o,o+j,o+j+1) } }
    bloc(-1.7,1.35,-.62,0,.52,.035)
    f.surface((u,v)=>{ const a=v*Math.PI*2,r=.50*Math.pow(1-u,.62)+.012; return V(1.33+u*1.9,-.04-r+Math.sin(a)*r+u*.13,Math.cos(a)*r) },26,22,{s0:0,s1:0})
    f.surface((u,v)=>{ const r=.5*(1-u*.86); const k=v*4,i=Math.min(3,k|0),q=k-i; const c=[[-1,1],[1,1],[1,-1],[-1,-1],[-1,1]]; const y=lerp(c[i][1],c[i+1][1],q),z=lerp(c[i][0],c[i+1][0],q); return V(-1.7-u*1.7,-.02+(y>0?0:-.6*(1-u*.8))*1,z*r) },10,24,{s0:0,s1:0})
    f.surface((u,v)=>{ const a=v*Math.PI*2, t=u; const rx=lerp(1.35,.72,Math.sin(Math.min(1,t*1.5)*Math.PI/2))+Math.pow(Math.max(0,t-.55)/.45,2)*.75, rz=lerp(.50,.36,Math.sin(Math.min(1,t*1.5)*Math.PI/2))+Math.pow(Math.max(0,t-.55)/.45,2)*.34; const c=Math.cos(a),s=Math.sin(a),p=.35; return V(-.18+Math.sign(c)*Math.pow(Math.abs(c),p)*rx,-.60-t*1.75,Math.sign(s)*Math.pow(Math.abs(s),p)*rz) },22,40,{s0:0,s1:0})
    this.mE=ferChaud({ech:1.5,patine:.50,relief:.45,brut:.35}); const oe=new THREE.Mesh(f.geometrie(),this.mE); oe.frustumCulled=false; e.add(oe)
    // la barre : trois méplats que le visiteur va creuser
    const b=new Fer(), L=.165; b.barre(courbe([V(-7,L,.05),V(1.02,L,0)],.035),{l:L,e:L,N:V(0,1,0),s0:0,s1:1}); for(let i=0;i<b.s.length;i++) b.s[i]=(b.c[i*3]+7)/8.02
    this.mB=ferChaud({ech:2.3,patine:.4,relief:1.15,brut:.95,vert:'uniform vec3 uProf;',corps:/* glsl */`
      float ch=0.; vec3 xc=vec3(${XC.map(x=>x.toFixed(2)).join(',')}); float av=0.; for(int i=0;i<3;i++){ float d=(aC.x-xc[i])/.30; float k=uProf[i]*exp(-d*d*d*d); ch+=k; av+=uProf[i]*.09*smoothstep(xc[i]-.3,xc[i]+.3,aC.x); } ch=min(ch,1.15); float bout=smoothstep(.80,1.02,aC.x);
      float y0=p.y; p.y*=1.-.56*ch; p.z*=1.+.95*ch+bruit(vec3(aC.x*1.3,0.,sign(position.z))).a*.35*ch; p.x+=av; p.z*=1.-.10*bout; vH=ch*45.; float ar=smoothstep(.3,1.,ch); n=normalize(mix(n,vec3(n.x,n.y,n.z*.6),ar));`})
    this.mB.uniforms.uProf={value:V(0,0,0)}; const ob=new THREE.Mesh(b.geometrie(),this.mB); ob.frustumCulled=false; e.add(ob); this.barre=ob
    // le marteau
    const m=new Fer(), H=.95; m.barre(courbe([V(0,0,0),V(0,.07,0),V(0,.30,0),V(0,.42,0),V(0,.58,0),V(0,.80,0),V(0,H,0)],.04),{l:.235,e:.235,N:V(0,0,1),s0:0,s1:0,profil:t=>t<.05?.90+t*2:t<.32?1:t<.46?lerp(1,.80,(t-.32)/.14):t<.62?.82:lerp(.82,.44,(t-.62)/.38)})
    this.mM=ferChaud({ech:2.2,patine:.34,relief:.45,brut:.4}); const om=new THREE.Mesh(m.geometrie(),this.mM); om.frustumCulled=false
    const q=new Fer(); q.barre(courbe([V(0,.50,-.30),V(0,.50,.3),V(0,.47,1.6),V(0,.42,2.9),V(0,.40,4.4)],.12,1),{l:.085,e:.125,type:'rond',N:V(0,1,0),profil:t=>.92+.22*Math.sin(t*3.0)+.12*t}); const oq=new THREE.Mesh(q.geometrie(),bois()); oq.frustumCulled=false
    this.marteau=new THREE.Group(); const bras=new THREE.Group(); bras.position.set(0,-.5,-4.2); bras.add(om,oq); this.marteau.add(bras); e.add(this.marteau) // pivot : le poignet
    this.gerbes=[0,1,2].map(()=>{ const s=etincelles(qualite.mobile?230:420); s.u.uEpais.value=.0065; s.u.uSol.value=Y+.01; this.g.add(s.o); return s })
    // le nom, d'un seul trait
    const chem=courbe(nom.p.map(([x,y],i)=>V((x-4.1)*1.05,y*1.05+.02,x>-.4&&x<8.4?Math.sin(i*.9)*.09:x<=-.4?(-.4-x)*.22:(x-8.4)*.18)),.045,2); this.nom=chem
    let s1=0,s2=1; const LN=longueur(chem); let l=0; for(let i=1;i<chem.length;i++){ l+=chem[i].distanceTo(chem[i-1]); if(chem[i].x<-4.4&&l<LN*.5) s1=l/LN; if(chem[i].x<5.6) s2=l/LN } this.s1=s1;this.s2=s2
    const n=new Fer(); n.barre(chem,{l:.062,e:.062,type:'rond'}); this.mN=ferChaud({ech:1.6,patine:.4,relief:.9,brut:.7}); this.oN=new THREE.Mesh(n.geometrie(),this.mN); this.oN.frustumCulled=false; this.oN.position.y=1.15; this.g.add(this.oN)
    this.fusee=etincelles(qualite.mobile?90:160); this.fusee.u.uForce.value=.55; this.g.add(this.fusee.o); this.fusee2=etincelles(qualite.mobile?90:160); this.fusee2.u.uForce.value=.55; this.g.add(this.fusee2.o)
  }
  activer(){ U.uFenC.value.set(0,-50,-400); U.uFenD.value.set(1,1); U.uFenCol.value.setRGB(0,0,0); U.uProj.value=0; U.uRevele.value=0; U.uJour.value=0; U.uPapier.value=0; U.uChamp.value.setRGB(0,0,0); U.uFerT.value=20; U.uEclatCol.value.setRGB(0,0,0); if(this.sol){ this.sol.uMouille.value=.55; this.sol.uLueur.value=0; this.sol.uOndeP.value.set(0,0,0,0) } }
  // un coup de marteau ; renvoie le numéro du coup
  frapper(time){ if(this.coups>=3||this.temp<1100) return 0; if(this.enCours){ this.file=true; return 0 } this.enCours={t:time,i:this.coups}; return this.coups+1 }
  avancer(time){ const c=this.enCours; if(c&&!c.touche&&time-c.t>=.105){ c.touche=true; this.tCoup[c.i]=time; this.coups=c.i+1; const s=this.gerbes[c.i]; s.u.uOrig.value.set(XC[c.i],Y+.12,.1); s.t=time; this.onImpact?.(this.coups); if(this.coups===3) this.tNom=time } if(c&&time-c.t>.56){ this.enCours=null; if(this.file){ this.file=false; this.frapper(time) } } }
  maj(t,cam,time=0){
    this.avancer(time); const p=this.mB.uniforms.uProf.value, T=this.temp, nomOn=this.tNom!==undefined&&time-this.tNom>.10
    for(let i=0;i<3;i++){ const d=this.tCoup[i]===undefined?-1:time-this.tCoup[i]; p.setComponent(i,d<0?0:(1-Math.exp(-d*60))*(1+.10*Math.exp(-d*14)*Math.cos(d*50))) ; const g=this.gerbes[i]; g.u.uAge.value=g.t===undefined?99:time-g.t }
    const dc=this.tCoup.length?time-this.tCoup[this.tCoup.length-1]:9, choc=Math.exp(-dc*9)
    this.enclume.visible=!nomOn; this.oN.visible=nomOn; for(const g of this.gerbes) g.o.visible=!nomOn&&g.u.uAge.value<3
    const u=this.mB.u; u.uT0.value=T-160; u.uT1.value=T; u.uRefroid.value=2.6; u.uTrace.value=1.001; u.uBrut.value=.95-.24*this.coups; u.uIntens.value=1+choc*.35
    // le marteau suit la main, puis tombe
    const c=this.enCours, i=c?c.i:Math.min(2,this.coups); const cible=V(XC[i]+(c?0:this.main.x*.5),0,(c?0:this.main.y*-.25)); this._m=this._m||cible.clone(); this._m.lerp(cible,c?.6:.12); let an=(this.aspect<1?.40:.235)+.03*Math.sin(time*1.1)+this.main.y*.10, rebond=0
    if(c){ const d=time-c.t; an=d<.105?lerp(this._an??an,0,Math.pow(d/.105,2.2)):lerp(0,an,1-Math.pow(1-clamp((d-.105)/.515),2.4)) } else this._an=an; const la=1.12+(this._m.x-XC[i])*.10; this.marteau.position.set(this._m.x+Math.sin(la)*4.2,.20+.5,this._m.z+Math.cos(la)*4.2); this.marteau.rotation.set(an,la,0,'YXZ'); this.marteau.visible=T>900; this.hautM=doux(T,900,1150); this.marteau.position.y+=(1-this.hautM)*2.5
    if(!nomOn){
      const k=Math.pow(clamp((T-420)/830),1.6); U.uFeuA.value.set(-3.2,Y+.3,.25); U.uFeuB.value.set(1.0,Y+.3,.25); U.uFeuCol.value.setRGB(3.2*k,1.35*k*k,.30*k*k*k).multiplyScalar(.62*(1+choc*1.3)); U.uEclatP.value.set(XC[Math.max(0,this.coups-1)],Y+.55,.7); const e=Math.exp(-dc*13)*9; U.uEclatCol.value.setRGB(e*1.2,e*.7,e*.3); U.uCiel.value.setRGB(.42,.5,.62).multiplyScalar(.55)
      const po=this.aspect<1, r=time*.10, s=choc*.035, av=doux(T,20,1250); if(this.solO) this.solO.visible=false
      const px=(po?1.35:1.55)+Math.sin(r)*.10+Math.sin(time*91)*s, py=(po?2.35:1.42)+Math.cos(time*83)*s, pz=(po?5.6:3.35)-av*.35, lx=po?.12:.10, ly=po?.35:.28 // on regarde la frappe d'en haut, de trois quarts
      cam.pos.set(px,Y+py,pz); cam.fov=po?44:42; cam.dx=0; cam.dy=0; cam.yaw=Math.atan2(px-lx,pz); cam.pitch=-Math.atan2(py-ly,Math.hypot(px-lx,pz))+Math.sin(time*70)*s*.05; cam.roulis=choc*.006*Math.sin(time*60); cam.libre=.45
    } else {
      if(this.solO) this.solO.visible=true; const d=time-this.tNom-.10, a=tresDoux(d,1.75,4.7), s=lerp(this.s1*.5,this.s2+.012,a); this.tracé=a; const n=this.mN.u; n.uTrace.value=t>0?lerp(s,1,doux(t,0,.8)):s; n.uT1.value=1280; n.uT0.value=lerp(1130,lerp(870,740,doux(d,7,16)),doux(d,2,7)); n.uRefroid.value=9; n.uIntens.value=1-doux(t,.8,1)
      const tip=surChemin(this.nom,s); tip.y+=1.15; const ph=(time*1.1)%1; [this.fusee,this.fusee2].forEach((f,i)=>{ const x=(time*1.25+i*.5); const q=Math.floor(x); if(f.q!==q){ f.q=q; f.ok=a>.02&&a<.985; f.u.uOrig.value.copy(tip); f.u.uCone.value.set(-1.2,.4,.4); f.u.uSol.value=0 } f.u.uAge.value=f.ok?(x-q)/1.25+.001:99; f.o.visible=f.ok })
      const A=surChemin(this.nom,Math.max(this.s1,s-.28)); A.y+=1.6; tip.y+=.3; U.uFeuA.value.copy(A); U.uFeuB.value.copy(tip); const e=doux(d,1.6,2.6)*lerp(1,.62,doux(d,5,10))*(1-doux(t,.5,1)); U.uFeuCol.value.setRGB(3.4*e,1.15*e,.22*e); U.uEclatP.value.copy(tip); const w=doux(a,0,.03)*(1-doux(a,.96,1))*2.2; U.uEclatCol.value.setRGB(w*1.3,w*.75,w*.3); U.uCiel.value.setRGB(.1,.1,.1)
      const f=(this.aspect<1?50:34)*Math.PI/360, dist=Math.max(10.6/2/(Math.tan(f)*this.aspect),9.5), z=lerp(dist*1.04,dist,doux(d,1.2,7)); cam.pos.set(lerp(-.6,0,doux(d,1.2,6)),lerp(1.35,1.7,doux(d,1.2,6)),z); cam.fov=f*360/Math.PI; cam.yaw=0; cam.pitch=.02; cam.dx=0; cam.dy=this.aspect<1?-.10:-.20; cam.roulis=0; cam.libre=1
      const v=tresDoux(t,0,1); cam.pos.z=lerp(cam.pos.z,-1.2,v); cam.pos.y=lerp(cam.pos.y,1.25,v); cam.pos.x=lerp(cam.pos.x,.35,v); cam.dy*=1-v
    }
    const fl=this.tNom===undefined?0:Math.exp(-Math.max(0,time-this.tNom-.10)*4.6)*(time>this.tNom?1:0); const f1=this.coups<3?choc*.008:0
    this.voile=t>.68?[doux(t,.68,1),[0,0,0]]:[clamp(Math.max(fl*1.0,f1)),[4.6,2.7,1.0]]; this.cartel=0; this.degre=nomOn?lerp(1250,1180,doux(t,0,1)):T; this.halo=.17
  }
}
