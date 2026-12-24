// Extrait les contours de Six Caps pour en faire des lettres de fer.
import opentype from 'opentype.js'
import {readFileSync,writeFileSync} from 'node:fs'
const b=readFileSync('node_modules/@fontsource/six-caps/files/six-caps-latin-400-normal.woff')
const f=opentype.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)); const k=1/f.charToGlyph('I').getBoundingBox().y2
const out={}; const r=v=>Math.round(v*k*1e4)/1e4
for(const c of new Set('ÉTIRERENROULERASSEMBLERREVENIRTREMPERFLEURIR')){
  const g=f.charToGlyph(c); out[c]={a:r(g.advanceWidth),d:g.path.commands.map(m=>m.type==='Z'?['Z']:m.type==='Q'?['Q',r(m.x1),r(m.y1),r(m.x),r(m.y)]:m.type==='C'?['C',r(m.x1),r(m.y1),r(m.x2),r(m.y2),r(m.x),r(m.y)]:[m.type,r(m.x),r(m.y)])}
}
writeFileSync('src/data/lettres.json',JSON.stringify(out)); console.log(Object.keys(out).join(''),JSON.stringify(out.I))
