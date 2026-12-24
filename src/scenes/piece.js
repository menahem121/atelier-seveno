import * as THREE from 'three'
import {U} from '../core/moteur.js'
import {beton, monde} from '../core/matieres.js'
import {doux, lerp, clamp, chaudeJS} from '../core/maths.js'
const V=(x,y,z)=>new THREE.Vector3(x,y,z)
let matBeton; export const murs=()=>matBeton||(matBeton=beton())
const chargeur=new THREE.TextureLoader()
export function texture(url,srgb=true){ return new Promise((ok,ko)=>chargeur.load(url,t=>{ t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.anisotropy=4; t.generateMipmaps=srgb; t.minFilter=srgb?THREE.LinearMipmapLinearFilter:THREE.LinearFilter; ok(t) },undefined,ko)) }

function salle({l,h,z0,z1,f,ep}){ // murs, plafond, mur du fond percé, tableaux de la fenêtre
  const p=[],n=[],q=(a,b,c,d,nn)=>{ for(const v of [a,b,c,a,c,d]){p.push(...v);n.push(...nn)} }
  q([-l,0,z1],[-l,0,z0],[-l,h,z0],[-l,h,z1],[1,0,0]); q([l,0,z1],[l,0,z0],[l,h,z0],[l,h,z1],[-1,0,0]); q([-l,h,z1],[l,h,z1],[l,h,z0],[-l,h,z0],[0,-1,0]); q([-l,0,z0],[l,0,z0],[l,h,z0],[-l,h,z0],[0,0,-1])
  const {x0,x1,y0,y1}=f, z=z1, zb=z1-ep, N=[0,0,1]
  q([-l,0,z],[x0,0,z],[x0,h,z],[-l,h,z],N); q([x1,0,z],[l,0,z],[l,h,z],[x1,h,z],N); q([x0,0,z],[x1,0,z],[x1,y0,z],[x0,y0,z],N); q([x0,y1,z],[x1,y1,z],[x1,h,z],[x0,h,z],N)
  q([x0,y0,z],[x1,y0,z],[x1,y0,zb],[x0,y0,zb],[0,1,0]); q([x0,y1,z],[x1,y1,z],[x1,y1,zb],[x0,y1,zb],[0,-1,0]); q([x0,y0,z],[x0,y1,z],[x0,y1,zb],[x0,y0,zb],[1,0,0]); q([x1,y0,z],[x1,y1,z],[x1,y1,zb],[x1,y0,zb],[-1,0,0])
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2)); return g }

// Une pièce de la galerie : une salle, une fenêtre, une œuvre, et le point exact d'où la photo a été prise.
export class Piece{
  constructor(c){ Object.assign(this,{nom:'',photo:null,W:900,H:1200,f:936,D:12,Dp:15,h:1.7,l:9,haut:10,z0:32,ep:.55,champ:[1,1,1],lumPhoto:[.5,.5,.5],...c})
    this.g=new THREE.Group(); this.g.visible=false; this.fers=[]; this.tmp=V(0,0,0) }
  async charger(){ if(this.photo){ const [a,b]=await Promise.all([texture(`photos/${this.photo}.webp`),texture(`photos/${this.photo}-aura.webp`,false)]); this.tex=a;this.aura=b } }
  px(x,y,Z){ return V((x-this.W/2)/this.f*Z,this.h-(y-this.H/2)/this.f*Z,-Z) } // pixel de la photo → point du monde
  poser(aspect){ this.aspect=aspect; const k=this.cadre(aspect), D=this.D, hC=this.h, w=x=>(x-this.W/2)/this.f*D, y=v=>hC-(v-this.H/2)/this.f*D
    const f=this.fen={x0:w(k[0]),x1:w(k[2]),y1:y(k[1]),y0:y(k[3])}; const l=Math.max(this.l,Math.max(-f.x0,f.x1)+2.2), h=Math.max(this.haut,f.y1+1.6)
    this.lc=l; this.hc=h
    if(this.mSalle){ this.mSalle.geometry.dispose(); this.mSalle.geometry=salle({l,h,z0:this.z0,z1:-D,f,ep:this.ep}) }
    else{ this.mSalle=new THREE.Mesh(salle({l,h,z0:this.z0,z1:-D,f,ep:this.ep}),murs()); this.mSalle.frustumCulled=false; this.g.add(this.mSalle)
      this.mMonde=monde(); this.monde=new THREE.Mesh(new THREE.PlaneGeometry(1,1),this.mMonde); this.monde.frustumCulled=false; this.g.add(this.monde); }
    this.monde.scale.set(90,60,1); this.monde.position.set(0,hC,-this.Dp)
    this.fenC=V((f.x0+f.x1)/2,(f.y0+f.y1)/2,-D-this.ep); this.fenD=new THREE.Vector2((f.x1-f.x0)/2,(f.y1-f.y0)/2); this.verbe?.regler(aspect); this.amenager?.(aspect) }
  // cadrage final : décentrement façon chambre photographique, sans rotation, pour garder les verticales
  visee({kw=.86,kh=.80,ox=0,oy=0}){ const D=this.D,a=this.aspect; const t=Math.max(this.fenD.y/D/kh,this.fenD.x/D/(kw*a)); return {fov:Math.atan(t)*2*180/Math.PI,dx:this.fenC.x/(D*t*a)-ox,dy:(this.fenC.y-this.h)/(D*t)-oy} }
  activer(){ U.uFenC.value.copy(this.fenC); U.uFenD.value.copy(this.fenD); U.uPhoto.value=this.tex||null; U.uAura.value=this.aura||null; U.uProjC.value.set(0,this.h,0); U.uProjK.value.set(this.f/this.W,this.f/this.H); U.uJour.value=0; U.uCiel.value.setRGB(0,0,0); U.uFeuCol.value.setRGB(0,0,0); U.uEclatCol.value.setRGB(0,0,0); U.uFerT.value=20; U.uProj.value=0; U.uRevele.value=0; U.uPapier.value=0; if(this.sol){this.sol.uMouille.value=0;this.sol.uLueur.value=0} }
  // lum : intensité du champ, rev : révélation de la photo, vrai : couleurs réelles
  lumiere({lum=0,rev=0,vrai=0,fonce=1,teinte=this.champ,proj=1}){ U.uChamp.value.setRGB(teinte[0]*lum,teinte[1]*lum,teinte[2]*lum); U.uRevele.value=rev; U.uVrai.value=vrai; U.uFonce.value=fonce; U.uProj.value=proj; this.halo=lerp(.17,.075,rev*vrai)
    const k=rev*.9*fonce, p=this.lumPhoto; U.uFenCol.value.setRGB(lerp(teinte[0]*lum,p[0],k),lerp(teinte[1]*lum,p[1],k),lerp(teinte[2]*lum,p[2],k)) }
  feu(a,b,T,k=1){ U.uFeuA.value.copy(a); U.uFeuB.value.copy(b); const c=chaudeJS(T); U.uFeuCol.value.setRGB(c[0]*k,c[1]*k,c[2]*k) }
}
