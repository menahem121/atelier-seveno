// Banc d'essai : ?s=herbes&t=0.5 — une image fixe, sans interface.
import * as THREE from 'three'
import {Moteur,U,qualite} from './core/moteur.js'
import {solPoli} from './core/matieres.js'
const q=new URLSearchParams(location.search), mods=import.meta.glob('./scenes/*.js')
const m=new Moteur(document.querySelector('canvas')); m.fixe=true
const sol=new THREE.Mesh(new THREE.PlaneGeometry(120,160).rotateX(-Math.PI/2),solPoli()); sol.frustumCulled=false; m.scene.add(sol); m.horsReflet.push(sol); sol.material.u.uReflet.value=m.rtR.texture
const nom=q.get('s'), C=Object.values(await mods[`./scenes/${nom}.js`]())[0]; const s=new C(); await s.charger(); s.construire(); m.scene.add(s.g); s.g.visible=true; s.sol=sol.material.u; s.solO=sol
const cam={pos:new THREE.Vector3(),fov:40,dx:0,dy:0,yaw:0,pitch:0,roulis:0,libre:0}
m.taille(); s.poser(m.aspect); s.activer()
window.__s=s; window.__m=m; window.__forge=(coups,d,T=1250)=>{ s.temp=T; s.coups=0; s.tCoup=[]; s.tNom=undefined; s.enCours=null; let time=10; for(let i=0;i<coups;i++){ s.frapper(time); s.avancer(time+.2); time+=1.2; s.enCours=null } const base=(coups?time-1.2+.2:time); return __rendre(0,base+d) }
window.__rendre=(t,time=3)=>{ U.uTime.value=time; const z=new THREE.Vector2(-1,-1); m.chalumeau(z,z,0,.016); s.maj(t,cam,time); const c=m.cam; c.position.copy(cam.pos); c.rotation.set(cam.pitch,cam.yaw,cam.roulis,'YXZ'); c.fov=cam.fov; m.decal.set(cam.dx,cam.dy); m.fin.u.voileA.value=s.voile?.[0]||0; m.fin.u.voile.value.setRGB(...(s.voile?.[1]||[0,0,0])); m.fin.u.halo.value=s.halo??.16; m.rendre(); return new Promise(r=>requestAnimationFrame(r)) }
await __rendre(+(q.get('t')||0)); window.__pret=true
