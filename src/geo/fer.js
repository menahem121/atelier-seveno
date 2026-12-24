import * as THREE from 'three'
const V=(x,y,z=0)=>new THREE.Vector3(x,y,z)

// Courbe lissée passant (presque) par les points, rééchantillonnée à pas régulier.
export function courbe(pts,pas=.05,lisse=0){
  let p=pts.map(q=>Array.isArray(q)?V(q[0],q[1],q[2]||0):q.clone())
  if(p.length===2){ const n=Math.max(1,Math.ceil(p[0].distanceTo(p[1])/pas)); return Array.from({length:n+1},(_,i)=>p[0].clone().lerp(p[1],i/n)) }
  const c=new THREE.CatmullRomCurve3(p,false,'centripetal'); c.arcLengthDivisions=Math.max(200,p.length*24)
  const n=Math.max(6,Math.ceil(c.getLength()/pas)); let q=c.getSpacedPoints(n)
  for(let k=0;k<lisse;k++){ const r=q.map(a=>a.clone()); for(let i=1;i<q.length-1;i++) r[i].copy(q[i-1]).add(q[i+1]).multiplyScalar(.25).addScaledVector(q[i],.5); q=r }
  return q
}
export const longueur=p=>{let l=0;for(let i=1;i<p.length;i++)l+=p[i].distanceTo(p[i-1]);return l}

// Section : carré chanfreiné, rond, ou plat.
function section(type){
  if(type==='rond') return Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return [Math.cos(a),Math.sin(a),Math.cos(a),Math.sin(a)]})
  const c=type==='plat'?.86:.78, o=[]
  for(const [x,y] of [[1,-c],[1,c],[c,1],[-c,1],[-1,c],[-1,-c],[-c,-1],[c,-1]]) o.push([x,y])
  return o
}

export class Fer{ // accumulateur de géométrie : positions, normales, axe, ordre de forge
  constructor(){ this.p=[];this.n=[];this.c=[];this.s=[];this.i=[];this.chemins=[] }
  get nb(){ return this.p.length/3 }
  // pts : axe ; l : demi-largeur (dans le plan) ; e : demi-épaisseur (le long de N) ; s0→s1 : moment de la forge
  barre(pts,{l=.03,e=l,type='carre',N=null,s0=0,s1=1,profil=null,torsade=0,bouts=true}={}){
    const m=pts.length, sec=section(type), k=sec.length, L=longueur(pts)||1; let d=0; const base=this.nb
    let nor=N?N.clone():null, prev=null; const plat=type!=='rond'
    for(let i=0;i<m;i++){
      const T=pts[Math.min(m-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize(); if(i) d+=pts[i].distanceTo(pts[i-1]); const t=d/L
      let B; if(N){ B=N.clone().addScaledVector(T,-N.dot(T)).normalize() } else { if(!prev){ prev=Math.abs(T.y)>.9?V(1,0,0):V(0,1,0) } B=prev.clone().addScaledVector(T,-prev.dot(T)).normalize(); prev=B }
      let A=V().crossVectors(B,T).normalize()
      const w=l*(profil?profil(t):1), h=e*(profil&&!N?profil(t):profil&&N?Math.max(.35,Math.min(1,profil(t)*1.6)):1)
      if(torsade){ const a=torsade(t); const c=Math.cos(a),s=Math.sin(a),A2=A.clone().multiplyScalar(c).addScaledVector(B,s),B2=B.clone().multiplyScalar(c).addScaledVector(A,-s); A=A2;B=B2 }
      for(let j=0;j<k;j++){ const [x,y]=sec[j]; const q=pts[i]
        this.p.push(q.x+A.x*x*w+B.x*y*h,q.y+A.y*x*w+B.y*y*h,q.z+A.z*x*w+B.z*y*h); this.c.push(q.x,q.y,q.z); this.s.push(s0+(s1-s0)*t)
        let nx,ny; if(plat){ const r=[[1,0],[1,0],[0,1],[0,1],[-1,0],[-1,0],[0,-1],[0,-1]][j]; nx=r[0]*.92+x*.12;ny=r[1]*.92+y*.12 } else { nx=x;ny=y }
        const nn=A.clone().multiplyScalar(nx).addScaledVector(B,ny).normalize(); this.n.push(nn.x,nn.y,nn.z) }
      if(i) for(let j=0;j<k;j++){ const a=base+(i-1)*k+j,b=base+(i-1)*k+(j+1)%k,c=a+k,e2=b+k; this.i.push(a,c,b,b,c,e2) }
    }
    if(bouts) for(const i of [0,m-1]){ const o=base+i*k; for(let j=1;j<k-1;j++) this.i.push(o,o+j,o+j+1) }
    this.chemins.push({pts,s0,s1}); return this
  }
  // feuille forgée : pli central, pointe, légère ondulation
  feuille(a,b,larg,{N=V(0,0,1),s0=0,s1=1,pli=.32,ep=.012,cambre=.12}={}){
    const T=b.clone().sub(a), L=T.length(); T.normalize(); const A=V().crossVectors(N,T).normalize(), n=14, base=this.nb
    for(let f=0;f<2;f++) for(let i=0;i<=n;i++){ const t=i/n, w=larg*.5*Math.pow(Math.sin(Math.PI*Math.pow(t,.62)),.85)*(1-t*.12)+.0008
      for(let j=-2;j<=2;j++){ const u=j/2, z=(Math.abs(u)*w*pli*2-w*.3)+Math.sin(t*Math.PI)*L*cambre*(f?1:1)+(f?-ep:ep)*(1-u*u*.7)
        const q=a.clone().addScaledVector(T,t*L).addScaledVector(A,u*w).addScaledVector(N,z); this.p.push(q.x,q.y,q.z)
        const c=a.clone().addScaledVector(T,t*L); this.c.push(c.x,c.y,c.z); this.s.push(s0+(s1-s0)*t)
        const nn=N.clone().addScaledVector(A,-Math.sign(u)*pli*1.6).addScaledVector(T,-Math.cos(t*Math.PI)*cambre*2).normalize().multiplyScalar(f?-1:1); this.n.push(nn.x,nn.y,nn.z) } }
    for(let f=0;f<2;f++) for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const o=base+f*(n+1)*5+i*5+j; this.i.push(o,o+5,o+1,o+1,o+5,o+6) }
    return this
  }
  // collier : quelques spires serrées autour de la barre
  collier(c,axe,{r=.05,fil=.014,spires=4,s=1,N=V(0,0,1)}={}){
    const A=axe.clone().normalize(),B=N.clone(),C=V().crossVectors(A,B).normalize(); const pts=[]; const n=spires*12
    for(let i=0;i<=n;i++){ const a=i/12*Math.PI*2, d=(i/n-.5)*spires*fil*2.3; pts.push(c.clone().addScaledVector(A,d).addScaledVector(B,Math.cos(a)*r).addScaledVector(C,Math.sin(a)*r)) }
    return this.barre(pts,{l:fil,type:'rond',s0:s,s1:s+.02})
  }
  surface(fn,nu,nv,{s0=0,s1=1}={}){ // surface paramétrée fn(u,v)->Vector3
    const base=this.nb, e=1e-3
    for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const u=i/nu,v=j/nv,p=fn(u,v),a=fn(Math.min(1,u+e),v).sub(fn(Math.max(0,u-e),v)),b=fn(u,v+e).sub(fn(u,v-e)),n=a.cross(b).normalize(); this.p.push(p.x,p.y,p.z); this.n.push(n.x||0,n.y||0,n.z||1); this.c.push(p.x,p.y,p.z); this.s.push(s0+(s1-s0)*u) }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const o=base+i*(nv+1)+j; this.i.push(o,o+nv+1,o+1,o+1,o+nv+1,o+nv+2) }
    return this
  }
  geometrie(){ const g=new THREE.BufferGeometry(), f=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n)
    g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('aC',f(this.c,3));g.setAttribute('aS',f(this.s,1));g.setIndex(this.i);return g }
}
// position de la pointe chaude sur un chemin
export function surChemin(pts,t,out=V()){ const x=Math.max(0,Math.min(.99999,t))*(pts.length-1),i=x|0; return out.copy(pts[i]).lerp(pts[i+1],x-i) }

// Plan vertical retrouvé dans la photo : direction = angle par rapport à l'axe optique, profondeur connue en un point.
export function planPhoto({W,H,f,x0,Z0,theta}){
  const cx=W/2,cy=H/2, X0=(x0-cx)/f*Z0, dx=Math.sin(theta), dz=Math.cos(theta)
  return (x,y,avance=0)=>{ const u=(x-cx)/f, s=(u*Z0-X0)/(dx-u*dz); let X=X0+s*dx, Z=Z0+s*dz; const r=1-avance/Z; Z*=r; return V(u*Z,-(y-cy)/f*Z,-Z) }
}
export const rayon=({W,H,f})=>(x,y,Z)=>V((x-W/2)/f*Z,-(y-H/2)/f*Z,-Z)
