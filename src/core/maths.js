export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const rampe=(x,a,b)=>clamp((x-a)/(b-a))
export const doux=(x,a=0,b=1)=>{const t=rampe(x,a,b);return t*t*(3-2*t)}
// Sur téléphone, la caméra retient son pas devant le mot : elle prend jusqu'à r de retard au moment a, puis le rattrape en b.
export const retenu=(t,r,a,b)=>t-r*doux(t,0,a)*(1-doux(t,a,b))
export const tresDoux=(x,a=0,b=1)=>{const t=rampe(x,a,b);return t*t*t*(t*(t*6-15)+10)}
export const sortie=(x,a=0,b=1)=>1-Math.pow(1-rampe(x,a,b),3)
export const entree=(x,a=0,b=1)=>Math.pow(rampe(x,a,b),3)
export const alea=s=>()=>{s=(s*16807)%2147483647;return s/2147483647}
export const amorti=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt))
// interpolation douce entre clés [[t,v],…] (v nombre ou tableau)
export function cles(k,t){ if(t<=k[0][0]) return k[0][1]; for(let i=1;i<k.length;i++) if(t<=k[i][0]){ const a=k[i-1],b=k[i],u=doux(t,a[0],b[0]); return Array.isArray(a[1])?a[1].map((v,j)=>lerp(v,b[1][j],u)):lerp(a[1],b[1],u) } return k[k.length-1][1] }
export function chaudeJS(T){ const x=Math.max(T-470,0)/830; return [6.4*x**1.35,3.5*x**2.75,1.7*x**5.2] }
