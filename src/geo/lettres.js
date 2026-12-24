import * as THREE from 'three'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import donnees from '../data/lettres.json'
import {ferChaud} from '../core/matieres.js'

function glyphe(c){ const P=new THREE.ShapePath(); for(const [t,...a] of donnees[c].d){ if(t==='M')P.moveTo(...a); if(t==='L')P.lineTo(...a); if(t==='Q')P.quadraticCurveTo(...a); if(t==='C')P.bezierCurveTo(...a) } return P.toShapes(true) }
const cache={}
function lettre(c,fin){ const id=c+fin; if(cache[id]) return cache[id]
  let g=new THREE.ExtrudeGeometry(glyphe(c),{depth:.045,bevelEnabled:true,bevelSize:.0035,bevelThickness:.0045,bevelSegments:1,curveSegments:5}); g.deleteAttribute('uv'); if(c==='É'){ const p=g.attributes.position; for(let i=0;i<p.count;i++) if(p.getY(i)>1.02) p.setY(i,1.045+(p.getY(i)-1.02)*.55) } if(g.index) g=g.toNonIndexed(); g.clearGroups()
  g=new TessellateModifier(fin?.09:.3,fin?6:3).modify(g); return cache[id]=g }

// Un verbe dressé en fer : chaque lettre est une plaque découpée, le mot subit l'action qu'il nomme.
export class Verbe{
  constructor(mot,mode,{haut=4.4,petit=1}={}){
    this.petit=petit; this.k=1; this.mot=mot; const gs=[]; let x=0; const n=mot.length
    for(let i=0;i<n;i++){ const c=mot[i],g=lettre(c,mode===2||mode===5).clone(), w=donnees[c].a, m=g.attributes.position.count, k=new Float32Array(m*3), p=g.attributes.position.array
      for(let v=0;v<m;v+=3){ const cy=(p[v*3+1]+p[v*3+4]+p[v*3+7])/3; for(let q=0;q<3;q++){ k[(v+q)*3]=i-(n-1)/2; k[(v+q)*3+1]=x+w/2; k[(v+q)*3+2]=cy } }
      for(let v=0;v<m;v++){ p[v*3]+=x; p[v*3+2]-=.0225 }
      g.setAttribute('aK',new THREE.BufferAttribute(k,3)); gs.push(g); x+=w }
    const g=mergeGeometries(gs); g.translate(-x/2,0,0); const k=g.attributes.aK.array; for(let v=0;v<k.length;v+=3) k[v+1]-=x/2
    this.largeur=x; this.haut=haut
    this.m=ferChaud({lettre:true,ech:1.0,relief:.8,patine:.35,brut:.8,verbe:mode,vert:'in vec3 aK; uniform float uTaille;',corps:/* glsl */`
      float H=uTaille; float e=uV; float cx=aK.y; p.x-=cx; float ouv=uLarg;
      if(uVerbe<1.5){ p.y*=mix(.012,1.,e); p.x*=mix(1.5,1.,e); p.z*=mix(2.2,1.,e); }
      else if(uVerbe<2.5){ float yc=e*1.25; float d=max(p.y-yc,0.); if(d>0.){ float r=.055*(1.-min(d*.55,.72)); float an=d/.055*(1.+d*.6); p.y=yc+r*sin(an); p.z=p.z*.5+.055-r*cos(an); n=vec3(0.,cos(an)*.2,1.); } }
      else if(uVerbe<3.5){ float h1=hash(vec2(aK.x,3.)),h2=hash(vec2(aK.x,9.)); float k=1.-smoothstep(h1*.4,.6+h1*.4,e); k*=k; float an=k*(h1-.5)*5.,bn=k*(h2-.3)*4.; p.y-=.5; float cc=cos(an),ss=sin(an); p.xy=mat2(cc,-ss,ss,cc)*p.xy; n.xy=mat2(cc,-ss,ss,cc)*n.xy; cc=cos(bn);ss=sin(bn); p.xz=mat2(cc,-ss,ss,cc)*p.xz; n.xz=mat2(cc,-ss,ss,cc)*n.xz; p.y+=.5+k*(h2*.9); p.x+=(h2-.5)*3.*k; p.z+=(h1-.6)*4.*k; }
      else if(uVerbe<4.5){ float an=(1.-smoothstep(0.,1.,clamp(e*1.6-(aK.x+3.)*.1,0.,1.)))*3.14159*1.5; float cc=cos(an),ss=sin(an); p.xz=mat2(cc,-ss,ss,cc)*p.xz; n.xz=mat2(cc,-ss,ss,cc)*n.xz; }
      else if(uVerbe<5.5){ float t0=(aK.x+3.)/6.*.55+hash(vec2(aK.x,2.))*.06; float k=clamp((uV-t0)/.32,0.,1.); p.y+=.24+.02*sin(uTime*.8+aK.x)-k*k*1.75; vH=-hash(vec2(aK.x,4.))*90.+mix(60.,-60.,position.y); }
      else { float t0=abs(aK.x)*.09; float k=1.-smoothstep(t0,t0+.7,uV); float an=k*1.62; float cc=cos(an),ss=sin(an); float z0=p.z; p.z=p.y*ss+z0*cc; p.y=p.y*cc-z0*ss*.0; n.yz=vec2(n.y*cc-n.z*ss,n.y*ss+n.z*cc); p.y-=k*.04; }
      vH=(mix(110.,-150.,clamp(position.y,0.,1.))+(hash(vec2(aK.x,5.))-.5)*110.)*step(uVerbe,5.5); p.x+=cx*(1.+0.*ouv)+sign(aK.x+.001)*ouv+aK.x*ouv*.16; vL=vec3(p.x,p.y,p.z)*H; p*=H; `})
    this.m.uniforms.uTaille={value:haut}
    this.o=new THREE.Mesh(g,this.m); this.o.frustumCulled=false
  }
  regler(aspect){ // le mot tient toujours dans le champ
    this.k=aspect<1?this.petit:1 // plus petit en hauteur d'écran étroite, pour être lu en entier
    this.m.uniforms.uTaille.value=this.haut*this.k*Math.min(1,.42+aspect*.55) }
}
