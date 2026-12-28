// Cuts what stands in Geyser Basin into upright discs, from the shapes that are drawn.
//   node tools/build-basin-solids.mjs      writes app/basinsolids.js
import fs from 'node:fs'
import {registerHooks} from 'node:module'
import {pack} from './build-solids.mjs'
const app=new URL('../ridgeline/app/',import.meta.url),out=new URL('basinsolids.js',app),three=new URL('node_modules/three/build/three.module.js',app).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
if(!fs.existsSync(out))fs.writeFileSync(out,'export const basinSolids={}\n')
const {basinShape}=await import(new URL('basinkit.js',app))
const how={station:{cell:.12,out:.1,gap:.16},signpost:{cell:.08},watertower:{cell:.09},windpump:{cell:.07,to:5},derrick:{cell:.12,to:12.4},pumpjack:{cell:.08},tank:{cell:.09}}
const lines=Object.entries(how).map(([name,o])=>{
 const g=basinShape(name),p=g.attributes.position,discs=pack({positions:p.array,index:g.index?.array??Array.from({length:p.count},(_,i)=>i)},{out:.07,gap:.14,from:0,...o})
 console.log(name,discs.length);return ` ${name}:[${discs.map(d=>`[${d.map(v=>+v.toFixed(2)).join()}]`).join()}]`
})
fs.writeFileSync(out,`// Made by tools/build-basin-solids.mjs from basinkit.js: [x, z, r, y0, y1].\nexport const basinSolids={\n${lines.join(',\n')}\n}\n`)
