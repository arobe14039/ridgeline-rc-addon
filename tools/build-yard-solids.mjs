// Cuts the Backyard's objects into upright discs, so that what is solid follows what
// is drawn. Writes app/yardsolids.js; yard.js puts the discs in place.
//   GAME_URL=http://localhost:3100 CHROMIUM=/path node tools/build-yard-solids.mjs [name ...]
// Scans come from scans.bin. Things built in code (`yardSites` in yard.js) are read
// off the running course. Run it after changing either, or its place in the yard.
import fs from 'node:fs'
import {registerHooks,createRequire} from 'node:module'
import {pack} from './build-solids.mjs'
import {solidParts} from './scan-parts.mjs'
const app=new URL('../ridgeline/app/',import.meta.url),three=new URL('node_modules/three/build/three.module.js',app).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const T=await import(three),{scenery,solidKey,yardSites}=await import(new URL('yard.js',app)),{yardShapes}=await import(new URL('yardsolids.js',app))
const {gardenNames,gardenShape}=await import(new URL('gardenkit.js',app))
const only=process.argv.slice(2),wanted=key=>!only.length||only.includes(key.split('@')[0]),shapes={}
// How high a vehicle on the ground reaches: exact below, coarse above.
const HEAD=3
// Open things that enclose nothing.
const slim=new Set(['chair','table','bench','ladder','handtruck','campstool','planterTall','handsaw','lantern','spade','broom'])
function cut(key,mesh,size,name=key,from=-1e9){
 if(!mesh.index.length)return console.log(key,'has nothing solid')
 const full=!slim.has(name),low=size===1?[.15,.15,.32]:[.11,.13,.24],high=[.3,.3,.5],part=([cell,out,gap],more)=>pack(mesh,{cell:cell/size,out:out/size,gap:gap/size,full,...more})
 const list=[...part(low,{from,to:(from>0?from+3:HEAD)/size}),...part(high,{from:(from>0?from+3:HEAD)/size})]
 console.log(key.padEnd(18),String(list.length).padStart(4),'discs',mesh.index.length/3,'triangles')
 shapes[key]=list
}
const bin=fs.readFileSync(new URL('scans.bin',app)),buffer=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length),seen=new Map()
for(const o of scenery)if(!(o.y>3)&&!(seen.get(solidKey(o))?.s>o.s))seen.set(solidKey(o),o)
for(const [key,o] of seen){
 if(!wanted(key)){shapes[key]=yardShapes[key];continue}
 const turn=new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx??0,0,o.rz??0,'YXZ')),v=new T.Vector3(),positions=[],index=[],under=(o.sink??.04)/o.s
 // Leaves give way; the pot does not.
 const parts=gardenNames.includes(o.scan)?[{positions:gardenShape(o.scan).attributes.position.array,index:gardenShape(o.scan).index.array}]:solidParts(buffer,o.scan)
 for(const p of parts){
   if(p.cut&&/plant|ivy/.test(o.scan))continue
   const first=positions.length/3
   for(let i=0;i<p.positions.length;i+=3){v.set(p.positions[i],p.positions[i+1],p.positions[i+2]).applyMatrix4(turn);positions.push(v.x,v.y-under,v.z)}
   for(let i=0;i<p.index.length;i+=3){
     const t=[0,1,2].map(k=>p.index[i+k]+first)
     if(!t.every(k=>positions[k*3+1]<-.6/o.s))index.push(...t)
   }
 }
 cut(key,{positions,index},o.s,o.scan)
}
const sites=yardSites.filter(o=>wanted(o.name))
for(const o of yardSites)if(!sites.includes(o))shapes[o.name]=yardShapes[o.name]
if(sites.length){
 const open=createRequire(import.meta.url)('./course-page.cjs'),{browser,page}=await open(4,`
window.around=sites=>{
 const lists=sites.map(()=>[])
 triangles((name,soft,...t)=>{
   if(soft||name.startsWith('ground')||/x\\d+$/.test(name))return
   sites.forEach((o,i)=>{const x=(t[0]+t[3]+t[6])/3-o.x,z=(t[2]+t[5]+t[8])/3-o.z,y=Math.max(t[1],t[4],t[7]);if((o.wide?Math.abs(x*Math.cos(o.a)-z*Math.sin(o.a))<o.wide&&Math.abs(x*Math.sin(o.a)+z*Math.cos(o.a))<o.reach:Math.hypot(x,z)<o.reach)&&y>o.y+(o.from>0?o.from-3:-.5)&&y<o.y+o.top)lists[i].push(...t)})
 })
 return lists
}`)
 const lists=await page.evaluate(s=>around(s),sites);await browser.close()
 sites.forEach((o,i)=>{const positions=lists[i].map((v,k)=>v-[o.x,o.y,o.z][k%3]);cut(o.name,{positions,index:positions.filter((v,k)=>k%3===0).map((v,k)=>k)},1,o.name,o.from)})
}
fs.writeFileSync(new URL('yardsolids.js',app),`// Made by tools/build-yard-solids.mjs: [x, z, radius, bottom, top] above the ground.\n// Scans have a longest side of 1; things built in code have their own size and heading.\nexport const yardShapes={\n${Object.entries(shapes).filter(([,list])=>list).map(([key,list])=>` '${key}':${JSON.stringify(list)}`).join(',\n')}\n}\n`)
