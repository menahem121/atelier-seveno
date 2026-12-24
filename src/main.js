import './style.css'
import * as THREE from 'three'
import {Moteur,U,qualite} from './core/moteur.js'
import {solPoli} from './core/matieres.js'
import {clamp,lerp,doux,rampe,amorti,chaudeJS} from './core/maths.js'
import {Forge} from './scenes/forge.js'
import {Herbes} from './scenes/herbes.js'
import {Portail} from './scenes/portail.js'
import {Escalier} from './scenes/escalier.js'
import {Libellule} from './scenes/libellule.js'
import {Trempe} from './scenes/trempe.js'
import {Arum} from './scenes/arum.js'
import {murs} from './scenes/piece.js'
import {son} from './son.js'

const $=s=>document.querySelector(s), corps=document.body, calme=matchMedia('(prefers-reduced-motion:reduce)').matches
const PIECES=[[40,'Le même dessin, une fois en place'],[33,'Les barres, sur le trait de craie'],[34,'Le panneau devant la fenêtre'],[43,'La pergola aux roses'],[54,'Le portillon sous l’arche'],[61,'La grille en éventail'],[41,'La porte cintrée'],[7,'L’escalier au limon ajouré'],[9,'L’escalier pendu à ses barres'],[106,'Le pli'],[141,'Une feuille à porter'],[143,'L’arbre à bijoux'],[73,'Deux lianes'],[74,'La frise de l’escalier'],[10,'Le palier aux barres croisées'],[53,'Le portillon aux herbes'],[20,'Les tiges au feu'],[5,'La mezzanine']]

function secours(){ corps.className=''; const s=$('#secours'); s.hidden=false; s.innerHTML='<p>Le fer, le savoir-faire, ne me reste plus qu’à vous le faire savoir.</p>'+['herbes','portail','escalier','libellule','arum'].map(n=>`<img loading="lazy" src="photos/${n}.webp" alt="Œuvre de l’Atelier Seveno">`).join('')+PIECES.map(([n,t])=>`<img loading="lazy" src="pieces/${n}.webp" alt="${t}">`).join('')+'<p>Atelier Seveno, Pleurtuit</p>' }

async function visite(){
  const M=new Moteur($('#scene')); M.taille()
  const sol=new THREE.Mesh(new THREE.PlaneGeometry(140,170).rotateX(-Math.PI/2),solPoli()); sol.frustumCulled=false; sol.material.u.uReflet.value=M.rtR.texture; M.scene.add(sol); M.horsReflet.push(sol)
  // la visite : chaque salle a sa longueur, en hauteurs d'écran
  const forge=new Forge(), S=[[forge,1.35],[new Herbes(),5],[new Portail(),5.8],[new Escalier(),4.8],[new Libellule(),4.8],[new Trempe(),3.4],[new Arum(),12]].map(([s,l])=>({s,l})); let tot=0; for(const x of S){ x.a=tot; tot+=x.l; x.s.sol=sol.material.u; x.s.solO=sol }
  const plus=[]; const dans=(s,fn)=>plus.push([temps+s,fn]) // les rendez-vous se prennent sur l'horloge de la scène, pas sur celle du mur
  const cam={pos:new THREE.Vector3(),fov:40,dx:0,dy:0,yaw:0,pitch:0,roulis:0,libre:0}
  let i=0, pos=0, but=0, pret=false, verrou=true, temps=0, dernier=performance.now(), vit=0, coupFinal=-1, dejaFin=false
  const ech=$('#echelle'), nav=[[1,'Les herbes hautes',.80],[2,'Le portail aux épines',.79],[3,'L’escalier en suspens',.80],[4,'La libellule',.79],[6,'L’arum',.31],[6,'Le dessin',.62]].map(([k,n,t])=>{ const b=document.createElement('button'); b.type='button'; const p=S[k].a+t*S[k].l; b.style.top=p/tot*100+'%'; b.innerHTML=`<span>${n}</span>`; b.setAttribute('aria-label',n); b.onclick=()=>aller(p); ech.append(b); return {b,p} })
  let saut=null; function aller(p){ if(verrou) return; const d=Math.abs(p-pos); if(d<2.2) but=p; else saut={p,t:temps,fait:false} } // au-delà, on ferme les yeux un instant
  const borne=v=>clamp(v,0,tot)
  function entrer(k){ S[i].s.g.visible=false; i=k; const s=S[i].s; s.g.visible=true; sol.visible=true; s.activer(); if(k&&pret) son.grave(.34); dernierImpact=s.impact||0; dernierEclair=s.eclair||0 }
  let dernierImpact=0, dernierEclair=0, charge=0

  // --- la frappe -----------------------------------------------------------------------------------------------------
  const bF=$('#frappe'), mots=[...document.querySelectorAll('#mots p')]; for(const p of mots){ const t=p.innerHTML; for(const c of ['orange','blanc']){ const e=document.createElement('i'); e.className=c; e.setAttribute('aria-hidden','true'); e.innerHTML=t; p.append(e) } }
  const coup=()=>{ son.demarrer(); forge.frapper(temps) }; bF.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse') coup() }); bF.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') coup() }); addEventListener('pointerup',()=>son.reprendre()); bF.addEventListener('click',e=>{ if(e.detail===0)coup() })
  forge.onImpact=n=>{ son.frappe([.62,.8,1][n-1],[1,1.06,.94][n-1]); mots[n-1].classList.add('dit'); bF.classList.remove('pret'); if(navigator.vibrate) navigator.vibrate(n===3?[40,30,70]:28); if(n===3){ son.grave(.7); corps.classList.add('vu'); dans(1.55,()=>{ bF.hidden=true }); dans(1.9,()=>$('#mots').classList.add('tait')); dans(4.3,()=>{ verrou=false }); dans(5.2,()=>$('#suivre').classList.add('la')) } }
  $('#encore').addEventListener('click',()=>{ if(coupFinal>0) return; son.demarrer(); son.frappe(1,.94); son.grave(.7); coupFinal=temps })

  // --- la marche : molette, doigt, clavier -----------------------------------------------------------------------------
  const pousser=d=>{ if(!verrou&&!saut&&!piece.ouverte) but=borne(clamp(but+d,pos-1.1,pos+1.1)) }
  addEventListener('wheel',e=>{ e.preventDefault(); if(piece.ouverte){ if(Math.abs(e.deltaY)>30) piece.fermer(); return } pousser(e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1)/innerHeight*1.5) },{passive:false})
  const pt={x:-1,y:-1,px:-1,py:-1,nx:0,ny:0,sx:0,sy:0,bouge:0}; let doigt=null, elan=0
  addEventListener('pointermove',e=>{ pt.x=e.clientX/innerWidth; pt.y=1-e.clientY/innerHeight; pt.nx=pt.x*2-1; pt.ny=pt.y*2-1; pt.bouge=temps; if(doigt&&e.pointerId===doigt.id){ const dy=doigt.y-e.clientY, t=performance.now(); doigt.y=e.clientY; const d=dy/innerHeight*2.3; pousser(d); doigt.v=lerp(doigt.v,d/Math.max(8,t-doigt.t)*1000,.35); doigt.t=t } })
  addEventListener('pointerdown',e=>{ pt.px=pt.x=e.clientX/innerWidth; pt.py=pt.y=1-e.clientY/innerHeight; pt.bouge=temps; elan=0; if(e.pointerType!=='mouse'&&!e.target.closest('#piece')) doigt={id:e.pointerId,y:e.clientY,v:0,t:performance.now()} })
  const leve=e=>{ if(doigt&&e.pointerId===doigt.id){ if(performance.now()-doigt.t<90) elan=clamp(doigt.v,-3.2,3.2); doigt=null; if(e.pointerType==='touch'){ pt.x=pt.y=pt.px=pt.py=-1 } } }; addEventListener('pointerup',leve); addEventListener('pointercancel',leve); document.addEventListener('pointerleave',()=>{ pt.x=pt.px=-1; pt.y=pt.py=-1 })
  addEventListener('keydown',e=>{ if(piece.ouverte){ if(e.key==='Escape') piece.fermer(); if(e.key==='ArrowRight') piece.suivante(); return } const p={ArrowDown:.42,ArrowUp:-.42,PageDown:1,PageUp:-1,' ':.8}[e.key]; if(p&&!(e.key===' '&&e.target.closest('button'))){ e.preventDefault(); pousser(p) } if(e.key==='Home') aller(0) })
  addEventListener('contextmenu',e=>{ if(e.target.closest('#scene,#frappe')) e.preventDefault() }); let lx=innerWidth,ly=innerHeight; addEventListener('resize',()=>{ if(qualite.mobile&&innerWidth===lx&&Math.abs(innerHeight-ly)<120&&innerHeight<ly) return; lx=innerWidth; ly=innerHeight; M.taille(); S.forEach(x=>{ if(x.s.g.parent) x.s.poser(M.aspect) }); S[i].s.activer() })
  const bS=$('#son'); bS.onclick=()=>{ son.demarrer(); bS.setAttribute('aria-pressed',son.basculer()) }

  // --- les feuilles du dessin ------------------------------------------------------------------------------------------
  const boite=$('#feuilles'), feuilles=PIECES.map(([n,t],k)=>{ const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label',t); b.onclick=()=>piece.ouvrir(k,b._x,b._y); boite.append(b); return b })
  const dP=$('#piece'), dI=dP.querySelector('img'), dT=dP.querySelector('p'); const piece={ouverte:false,k:0,async montrer(k){ this.k=(k+PIECES.length)%PIECES.length; const [n,t]=PIECES[this.k]; dI.classList.add('attend'); const im=new Image(); im.src=`pieces/${n}.webp`; try{ await im.decode() }catch(e){} if(PIECES[this.k][0]!==n) return; dI.src=im.src; dI.alt=t; dT.textContent=t; dI.classList.remove('attend') },
    ouvrir(k,x,y){ son.demarrer(); son.feuille(); this.ouverte=true; this.source=document.activeElement; dP.style.setProperty('--x',x+'px'); dP.style.setProperty('--y',y+'px'); dP.hidden=false; this.montrer(k); requestAnimationFrame(()=>requestAnimationFrame(()=>dP.classList.add('la'))); dP.querySelector('.suite').focus({preventScroll:true}) },
    suivante(){ son.feuille(); this.montrer(this.k+1) }, fermer(){ if(!this.ouverte) return; this.ouverte=false; dP.classList.remove('la'); const b=feuilles[this.k]; dP.style.setProperty('--x',b._x+'px'); dP.style.setProperty('--y',b._y+'px'); setTimeout(()=>{ if(!this.ouverte) dP.hidden=true },760); this.source?.focus?.({preventScroll:true}) } }
  dP.querySelector('.suite').onclick=()=>piece.suivante(); dP.querySelector('.fermer').onclick=()=>piece.fermer(); dI.onclick=()=>piece.suivante()

  // --- chaque image ------------------------------------------------------------------------------------------------------
  const D=$('#degre b'), cart=$('#cartel'), cH=cart.querySelector('h2'), cP=cart.querySelector('p'), consigne=$('#consigne'), traits=[...document.querySelectorAll('#trait p')], fin=$('#fin'), suivre=$('#suivre'), v3=new THREE.Vector3(), za=new THREE.Vector2(), zb=new THREE.Vector2(); let dAff='', cAff=-1, tApp=20, braise={k:0,t:0}
  const op=(e,v)=>{ v=Math.round(v*100)/100; if(e._o!==v){ e._o=v; e.style.opacity=v } }, cl=(e,c,v)=>{ if(e['_'+c]!==v){ e['_'+c]=v; e.classList.toggle(c,v) } }
  function boucle(n){ requestAnimationFrame(boucle); const brut=(n-dernier)/1000; dernier=n; image(Math.min(Math.max(brut,0),.07),brut) }
  function image(dt,brut=dt){
    temps+=dt; U.uTime.value=temps; for(let j=plus.length;j--;) if(temps>=plus[j][0]) plus.splice(j,1)[0][1]()
    if(!pret){ forge.temp=amorti(forge.temp,20+1230*charge,charge>=1?2.6:1.5,dt); if(charge>=1&&forge.temp>1236){ forge.temp=1250; pret=true; corps.classList.remove('chauffe'); bF.hidden=false; setTimeout(()=>bF.classList.add('pret'),500) } }
    if(pret&&verrou&&!forge.enCours&&forge.coups>0&&forge.coups<3&&temps-forge.tCoup[forge.coups-1]>2.6) cl(bF,'pret',true)
    if(elan){ pousser(elan*dt); elan*=Math.exp(-dt*2.4); if(Math.abs(elan)<.02) elan=0 }
    const av=pos; pos=amorti(pos,but,3.6,dt); if(Math.abs(but-pos)<1e-4) pos=but; vit=amorti(vit,Math.abs(pos-av)/Math.max(dt,.001),8,dt)
    let noir=0; if(saut){ const d=temps-saut.t; noir=doux(d,0,.42)*(1-doux(d,.55,1.15)); if(d>.46&&!saut.fait){ saut.fait=true; pos=but=saut.p } if(d>1.15) saut=null }
    let blanc=0; if(coupFinal>0){ const d=temps-coupFinal; blanc=Math.exp(-d*9)*.5+doux(d,.10,.5); if(d>.55){ coupFinal=-1; pos=but=0; forge.coups=3; forge.tNom=temps-1.5; suivre.classList.remove('la'); verrou=true; dans(2.6,()=>{ verrou=false }); dans(3.7,()=>suivre.classList.add('la')) } }
    let k=S.findIndex(x=>pos<x.a+x.l); if(k<0) k=S.length-1; if(!S[k].s.g.parent) k=0; if(k!==i) entrer(k)
    const x=S[i], s=x.s, t=clamp((pos-x.a)/x.l)
    // le doigt ou la souris réchauffent le fer ; au repos, une feuille du dessin rougeoie pour dire qu'elle est vivante
    if(pt.x>=0&&temps-pt.bouge<.12&&!piece.ouverte){ za.set(pt.px<0?pt.x:pt.px,pt.py<0?pt.y:pt.py); zb.set(pt.x,pt.y); M.chalumeau(za,zb,10*dt,dt) } else if(s.galerie&&!piece.ouverte){ if(temps-braise.t>1.1){ braise.t=temps; braise.k=(braise.i=((braise.i||0)+7)%feuilles.length) } const b=feuilles[braise.k]; if(b._x){ za.set(b._x/innerWidth,1-b._y/innerHeight); M.chalumeau(za,za,temps-braise.t<.55?2.3*dt:0,dt,M.aspect<1?.013:.017) } } else M.chalumeau(za.set(-1,-1),za,0,dt); pt.px=pt.x; pt.py=pt.y
    forge.main.set(pt.x<0?.1:pt.nx,pt.y<0?0:pt.ny,0)
    s.maj(t,cam,temps)
    pt.sx=amorti(pt.sx,pt.x<0?0:pt.nx,2.2,dt); pt.sy=amorti(pt.sy,pt.y<0?0:pt.ny,2.2,dt); const li=cam.libre*(calme?.3:1), C=M.cam, fl=calme?0:1
    C.position.copy(cam.pos); C.position.x+=(pt.sx*.30+Math.sin(temps*.31)*.05*fl)*li; C.position.y=Math.max(sol.visible?.35:-1e3,C.position.y+(pt.sy*.13+Math.sin(temps*.43)*.025*fl)*li); C.rotation.set(cam.pitch+pt.sy*.022*li,cam.yaw-pt.sx*.040*li,(calme?0:cam.roulis)-pt.sx*.006*li,'YXZ'); C.fov=cam.fov; M.decal.set(cam.dx,cam.dy)
    // passage d'une salle à l'autre : un bain de la couleur que l'on vient de traverser
    let [va,vc]=s.voile||[0,[0,0,0]]; if(i>1){ const p=S[i-1].s.voile?.[1]||[0,0,0], e=1-doux(t,.004,i===6?.03:.05); if(e>va){ va=e; vc=p } } else if(i===1){ const e=1-doux(t,0,.05); if(e>va){ va=e; vc=[0,0,0] } }
    if(noir>0){ va=Math.max(va,noir); vc=vc.map((c,j)=>lerp(c,0,noir)) } if(blanc>0){ va=Math.max(va,clamp(blanc)); vc=[4.6,2.7,1] } if(calme){ const m=Math.max(...vc); if(m>1.1) vc=vc.map(c=>c*1.1/m) } M.fin.u.voileA.value=va; M.fin.u.voile.value.setRGB(...vc); M.fin.u.halo.value=s.halo??.16; M.fin.u.mire.value=calme?0:1
    M.rendre(sol.visible&&!(i===6&&U.uPapier.value>.6)); if(pret&&!verrou&&!document.hidden) M.adapter(brut,va>.7||vit<.004)

    // interface
    tApp=amorti(tApp,s.degre,6,dt); const T=String(Math.round(tApp/(tApp>300?10:1))*(tApp>300?10:1)); const TT=T.length>3?T[0]+'\u2009'+T.slice(1):T; if(TT!==dAff){ dAff=TT; D.textContent=TT; const c=chaudeJS(Math.max(tApp,700)), h=clamp((tApp-420)/500), papier=i===6||i===5&&t>.92; corps.style.setProperty('--chaud',papier?'24,23,26':[lerp(235,255,h),lerp(228,60+Math.min(1,c[1]/2)*165,h),lerp(218,20+Math.min(1,c[2])*120,h)].map(v=>v|0).join(',')) }
    cl(corps,'papier',i===6||i===5&&t>.92); cl(corps,'final',i===6&&t>.88); ech.style.setProperty('--k',(pos/tot).toFixed(4)); for(const e of nav) cl(e.b,'ici',Math.abs(pos-e.p)<.5)
    if(s.titre&&cAff!==i){ cAff=i; cH.textContent=s.titre; cP.textContent=s.note } op(cart,s.cartel||0); cart.style.transform=`translateY(${((1-(s.cartel||0))*14).toFixed(1)}px)`; if(i===0) op(suivre,suivre.classList.contains('la')?1-doux(t,.05,.35):0); else op(suivre,0)
    const g=!!s.galerie; cl(boite,'la',g); op(consigne,i===6?doux(t,.565,.585)*(1-doux(t,.675,.69)):0)
    if(g){ const P=[s.o0,...s.feuilles]; feuilles.forEach((b,j)=>{ v3.copy(P[j]); if(!j){ v3.x+=.25; v3.y+=.5 } v3.project(C); b._x=(v3.x*.5+.5)*innerWidth; b._y=(.5-v3.y*.5)*innerHeight; b.style.transform=`translate(${b._x.toFixed(1)}px,${b._y.toFixed(1)}px)` }) }
    const tr=i===6?t:0; [[.775,.812],[.815,.850],[.853,.888]].forEach(([a,b],j)=>{ const o=doux(tr,a,a+.009)*(1-doux(tr,b-.008,b)); op(traits[j],o); if(o>0) traits[j].style.transform=`scale(${lerp(1.0,1.035,rampe(tr,a,b)).toFixed(4)})` }); const f=doux(tr,.965,.99); op(fin,f); cl(fin,'la',f>.02)
    // sons de la visite
    if(s.impact!==undefined&&s.impact!==dernierImpact){ if(s.impact>dernierImpact) son.trempe(.55+.45*Math.random()); dernierImpact=s.impact } if(s.eclair&&s.eclair!==dernierEclair){ if(s.eclair>dernierEclair&&temps-(son.dt||0)>.045){ son.tic(); son.dt=temps } dernierEclair=s.eclair }
    if((S[i].n=(S[i].n||0)+1)%4===0) son.regler({degre:tApp,vitesse:clamp(vit*.9),crayon:i===6?clamp(vit*2)*(doux(t,.69,.72)*(1-doux(t,.76,.78))+doux(t,.885,.90)*(1-doux(t,.955,.975))):0,vol:i===4?doux(t,.85,.88)*(1-doux(t,.97,1)):0,jour:i===6?1:0,eau:i===5?1:0})
  }
  window.__visite={M,S,cam,tot,get pos(){return pos},get i(){return i},poser(p){ verrou=false; pos=but=borne(p) },scene(k,t){ verrou=false; if(k>0||t>0){ forge.coups=3; if(forge.tNom===undefined) forge.tNom=temps-8; corps.classList.add('vu'); corps.classList.remove('chauffe'); bF.hidden=true } pos=but=S[k].a+t*S[k].l },get pret(){return pret},forge,piece,son,get but(){return but}}

  // --- chargement : la barre chauffe pendant que les salles se construisent ------------------------------------------
  forge.construire(); M.scene.add(forge.g); forge.poser(M.aspect); entrer(0); requestAnimationFrame(boucle)
  const souffle=()=>new Promise(r=>setTimeout(r,24)); await souffle(); son.preparer(); await souffle(); await prechauffer(forge)
  const imgs=S.slice(1).map(x=>x.s.charger().then(()=>{charge+=.06})); const police=Promise.race([Promise.all([document.fonts.load('40px "Six Caps"'),document.fonts.load('20px "EB Garamond Variable"'),document.fonts.load('italic 20px "EB Garamond Variable"')]),new Promise(r=>setTimeout(r,4000))])
  for(const [k,x] of S.entries()){ if(!k) continue; await imgs[k-1]; await souffle(); x.s.construire(); M.scene.add(x.s.g); x.s.poser(M.aspect); await souffle(); await prechauffer(x.s); charge+=.095 }
  await police; await amorcer(); charge=1
  // Le navigateur prépare ses programmes d'affichage la première fois qu'un texte paraît, ce qui peut figer l'image à froid.
  // On fait donc paraître tous les textes une fois pendant la chauffe : presque transparents, puis opaques mais réduits à un filet noir au bas de l'écran.
  async function amorcer(){ const images=n=>new Promise(r=>{ const f=()=>n--?requestAnimationFrame(f):r(); f(); setTimeout(r,1200) }), b=document.createElement('div'); b.className='amorce'; b.setAttribute('aria-hidden','true')
    for(const q of ['#mots','#cartel','#suivre','#consigne','#trait','#fin','#echelle','#son','#piece']){ const e=$(q).cloneNode(true); e.hidden=false; e.classList.add('la'); if(q==='#echelle') e.children[0]?.classList.add('ici'); if(q==='#mots') [...e.children].forEach(p=>p.classList.add('dit')); if(q==='#cartel'){ e.children[0].textContent='Les herbes hautes'; e.children[1].textContent='Un garde-corps où le vent passe encore.' } e.querySelectorAll('button').forEach(x=>x.tabIndex=-1); b.append(e) }
    corps.append(b); await images(6); b.classList.add('filet'); await images(6); b.classList.add('mi'); await images(4); b.remove() }
  // compile les matières, envoie la géométrie et fait un vrai rendu de la salle (reflet, matière, lueur) avant l'arrivée du visiteur
  async function prechauffer(s){
    const tout=[], fg=forge.g.visible, C=M.cam; s.g.traverse(o=>tout.push([o,o.visible,o.frustumCulled]))
    const montrer=v=>{ tout.forEach(([o,w,f])=>{ o.visible=v||w; o.frustumCulled=v?false:f }); if(s!==forge){ s.g.visible=v; forge.g.visible=v?false:fg } } // la salle n'est visible que le temps d'un appel, jamais pendant une attente : rien ne transparaît dans la forge
    montrer(true); let prete; try{ prete=M.r.compileAsync(M.scene,C) }catch(e){} montrer(false); try{ await prete }catch(e){}
    for(const t of [s.tex,s.aura,s.tDessin,s.tMain]) t&&M.r.initTexture(t)
    const mats=new Set(); s.g.traverse(o=>{ if(o.material&&o.material!==murs()) mats.add(o.material) }); const sv=sol.visible
    for(const inverse of [false,true]){ montrer(true); sol.visible=true; if(inverse) mats.forEach(m=>m.transparent=!m.transparent); C.position.set(0,3,30); C.rotation.set(0,0,0); C.fov=100; M.decal.set(0,0); M.rendre(true); if(inverse) mats.forEach(m=>m.transparent=!m.transparent); sol.visible=sv; montrer(false); await souffle() } }

}
let ok=false; try{ ok=!!document.createElement('canvas').getContext('webgl2') }catch(e){} ok?visite().catch(e=>{ console.error(e); secours() }):secours()
