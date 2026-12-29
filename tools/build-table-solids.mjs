// Cuts what stands on the Kitchen's dinner table into upright discs.
//   node tools/build-table-solids.mjs      writes app/pizzasolids.js
import fs from 'node:fs'
import path from 'node:path'
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {pack} from './build-solids.mjs'
const app=path.join(path.dirname(fileURLToPath(import.meta.url)),'../ridgeline/app'),three=pathToFileURL(path.join(app,'node_modules/three/build/three.module.js')).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const {dish,dishes}=await import(pathToFileURL(path.join(app,'trattoria.js')))
// Cell, how far a disc may stand out and how much may be left open.
const how={wheel:{cell:.16,out:.12,gap:.3},colander:{cell:.16,out:.12,gap:.35},cutter:{cell:.12,out:.1,gap:.25},chair:{cell:.25,out:.12,gap:.3,from:0},cook:{cell:.12,out:.1,gap:.25},bread:{cell:.14,out:.12,gap:.3},candle:{cell:.14,out:.1,gap:.25,full:true},pasta:{cell:.14,out:.12,gap:.3},napkin:{cell:.1,out:.08,gap:.22},basil:{cell:.12,out:.1,gap:.4}}
const lines=Object.keys(dishes).filter(id=>!['fork','flour','pastasheet'].includes(id)).map(id=>{
 const g=dish(id),list=pack({positions:g.attributes.position.array,index:g.index.array},how[id]??{cell:.11,out:.08,gap:.22})
 g.computeBoundingBox();console.log(id,list.length,'discs',g.index.count/3,'triangles',g.boundingBox.min.toArray().map(n=>n.toFixed(1)).join(' '),'to',g.boundingBox.max.toArray().map(n=>n.toFixed(1)).join(' '))
 return ` ${id}:${JSON.stringify(list)}`
})
fs.writeFileSync(path.join(app,'pizzasolids.js'),`// Made by tools/build-table-solids.mjs: [x, z, radius, bottom, top] of the models in\n// trattoria.js. standing.js puts them in place.\nexport const pizzaSolids={\n${lines.join(',\n')}\n}\n`)
