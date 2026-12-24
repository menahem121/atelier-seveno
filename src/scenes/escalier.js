import * as THREE from 'three'
import {Piece} from './piece.js'
import {Fer, courbe} from '../geo/fer.js'
import {Verbe} from '../geo/lettres.js'
import {ferChaud} from '../core/matieres.js'
import {doux,tresDoux,lerp,clamp,alea,cles,rampe,retenu} from '../core/maths.js'
import {U,qualite} from '../core/moteur.js'
import d from '../data/escalier.json'
const V=(x,y,z)=>new THREE.Vector3(x,y,z)

// Anamorphose : chaque barreau est à une profondeur différente. D'un seul endroit, ils font l'escalier.
export class Escalier extends Piece{
  constructor(){ super({photo:'escalier',W:1200,H:1018,f:982,D:13,Dp:17,h:4.6,l:9.5,haut:12,z0:34,champ:[.04,.145,2.3],lumPhoto:[1.0,.98,.94],titre:'L’escalier en suspens',note:'Il faut être au bon endroit pour que tout tienne.'}) }
  cadre(a){ return a>1?[250,62,1072,836]:[345,62,1060,836] }
  construire(){
    const f=new Fer(), r=alea(99), I=[],J=[]; this.soud=[]; const n0=d.barres.length
    const pousse=(a,b,l,lock,loin)=>{ const av=f.nb; f.barre([a,a.clone().lerp(b,.06),a.clone().lerp(b,.5),a.clone().lerp(b,.94),b],{l,e:l*1.15,N:V(0,0,1)}); const dir=V((r()-.5)*2,(r()-.35)*1.5,(r()-.5)*1.4).normalize().multiplyScalar(loin*(.5+r())), m=a.clone().lerp(b,.5)
      for(let i=av;i<f.nb;i++){ I.push(dir.x,dir.y,dir.z,lock); J.push(m.x,m.y,m.z) } this.soud.push([lock,r()>.5?a:b]) }
    d.barres.forEach(([x1,y1,x2,y2,w],i)=>{ const Z=i<2?7.5+i*1.6:lerp(3.1,11.6,Math.pow(r(),.85)); const k=i<18?.6:1; pousse(this.px(x1,y1,Z*k+(1-k)*8),this.px(x2,y2,Z*k+(1-k)*8),w*.5*(Z*k+(1-k)*8)/982*1.04,.30+.62*(i/n0)*.8+r()*.1,5) })
    // le couloir de barres que l'on traverse avant
    const n=qualite.mobile?84:130
    for(let i=0;i<n;i++){ const z=lerp(13,.8,(i+r())/n), vert=r()<.56, L=.6+r()*2.6; let x=(r()*2-1)*6.4,y=.3+r()*9.4; const cy=lerp(1.7,4.6,doux(z,13,2)); if(Math.abs(x)<1.25&&Math.abs(y-cy)<1.5) x+=Math.sign(x||1)*1.9
      const a=V(x,y,z),b=vert?V(x,y+L,z):V(x+L*Math.sign(x||1),y,z); pousse(a,b,[.018,.034,.046][(r()*3)|0],lerp(.02,.42,1-(z/13))+r()*.08,3.5) }
    this.fer=ferChaud({ech:1.4,patine:.8,relief:.7,inst:true,corps:/* glsl */`
      float k=1.-smoothstep(aI.w-.16,aI.w,uV); k=k*k*(3.-2.*k); float an=k*(2.+aI.x*3.); vec3 ax=normalize(aI.yzx+.01); vec3 q=p-aJ; float c=cos(an),si=sin(an);
      q=q*c+cross(ax,q)*si+ax*dot(ax,q)*(1.-c); n=n*c+cross(ax,n)*si+ax*dot(ax,n)*(1.-c); p=aJ+q+aI.xyz*k; p.y+=sin(uTime*.6+aI.x*9.)*.10*k;
      float age=uV-aI.w; float bout=smoothstep(.35,.5,abs(aS-.5)); vH=age>0.?1150.*exp(-age*26.)*mix(.35,1.,bout):0.;`})
    const g=f.geometrie(); g.setAttribute('aI',new THREE.Float32BufferAttribute(I,4)); g.setAttribute('aJ',new THREE.Float32BufferAttribute(J,3)); this.soud.sort((a,b)=>a[0]-b[0])
    this.oeuvre=new THREE.Mesh(g,this.fer); this.oeuvre.frustumCulled=false; this.g.add(this.oeuvre)
    this.verbe=new Verbe('ASSEMBLER',3,{haut:5.2,petit:.70}); this.verbe.o.position.set(0,.01,17); this.g.add(this.verbe.o); this.verbe.m.u.uPatine.value=.05; this.verbe.m.u.uRevenu.value=296; this.verbe.m.u.uRevenuVar.value=22
  }
  maj(t,cam){
    const u=this.fer.u,v=this.verbe.m.u
    const et=this.aspect<1, tc=et?retenu(t,.065,.12,.25):t; v.uV.value=et?doux(t,.0,.08):doux(t,.0,.13); const Tv=cles([[0,980],[.10,800],[.19,560],[.26,300]],t); v.uT0.value=v.uT1.value=Tv; v.uLarg.value=Math.pow(et?rampe(t,.125,.212):rampe(t,.09,.22),2.2)*1.5/this.verbe.k
    u.uV.value=rampe(t,.10,.56)*1.02; u.uT0.value=u.uT1.value=20; u.uTrace.value=2
    const s=u.uV.value; let q=null; for(const x of this.soud){ if(x[0]<=s) q=x; else break }
    if(q){ const e=Math.exp(-(s-q[0])*30)*(.7+.3*Math.sin(t*900)); U.uEclatP.value.copy(q[1]); U.uEclatCol.value.setRGB(3.2*e,3.4*e,5.2*e) } else U.uEclatCol.value.setRGB(0,0,0); this.eclair=q?q[0]:0
    const fin=1-doux(t,.855,.89), rev=doux(t,.61,.75)*fin; u.uFondu.value=1-doux(t,.69,.77)*(1-doux(t,.845,.875)); this.fer.transparent=u.uFondu.value<1; this.oeuvre.visible=u.uFondu.value>.01
    this.lumiere({lum:lerp(.10*doux(t,0,.1),lerp(1,1.2,doux(t,.9,1)),doux(t,.22,.56)),rev,vrai:doux(t,.68,.78)*(1-doux(t,.845,.875)),proj:.55}); U.uCiel.value.setRGB(.34,.46,.8).multiplyScalar(lerp(.35,1,doux(t,.2,.6)))
    const k=1-doux(t,.16,.25); const w=this.verbe.largeur*this.verbe.m.uniforms.uTaille.value*.5; this.feu(V(-w,2.4,16.9),V(w,2.4,16.9),Math.max(Tv,480),k*1.6)
    const vis=this.visee(this.aspect>1?{kw:.9,kh:.92,oy:0}:{kw:1.05,kh:.62,oy:.10}), a=doux(t,.36,.60), ex=doux(t,.87,.93)
    cam.pos.set(...cles([[0,[-.2,1.7,31]],[.20,[0,1.7,17]],[.32,[-.5,2.6,10.5]],[.45,[.55,3.9,4.2]],[.61,[0,this.h,0]],[.865,[0,this.h,0]],[.94,[-1.5,5.2,-5.5]],[1,[0,5.4,-15.5]]],tc))
    cam.fov=lerp(lerp(this.aspect<1?62:52,vis.fov,a),this.aspect<1?60:52,ex); cam.dx=vis.dx*a*(1-ex); cam.dy=vis.dy*a*(1-ex)
    cam.yaw=cles([[0,0],[.20,0],[.32,-.16],[.45,.20],[.60,0],[.87,0],[.94,-.2],[1,0]],tc); cam.pitch=cles([[0,.03],[.2,.12],[.32,.16],[.45,.04],[.6,0]],tc); cam.roulis=cles([[0,0],[.2,0],[.32,.05],[.45,-.05],[.6,0],[.87,0],[.94,.06],[1,0]],tc); cam.libre=1-doux(t,.5,.62)*(1-doux(t,.86,.9))
    this.voile=[doux(t,.965,1),[.05,.17,2.7]]; this.cartel=doux(t,.765,.79)*(1-doux(t,.835,.855)); this.degre=cles([[0,620],[.25,330],[1,290]],t)
  }
}
