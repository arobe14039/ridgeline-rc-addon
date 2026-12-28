// What is solid on Red Rock Pass, cut from the shapes that desertkit.js draws.
// Run it after changing one of them: node tools/build-desert-tops.mjs
//   app/deserttops.js    seen from above: what wheels roll over
//   app/desertsolids.js  upright discs: what stops a vehicle
import fs from 'node:fs'
import {registerHooks} from 'node:module'
import {fill} from './build-solids.mjs'
const app=new URL('../ridgeline/app/',import.meta.url),three=new URL('node_modules/three/build/three.module.js',app).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
// The modules make pictures as they load, which nobody looks at here.
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(_,k)=>k==='createImageData'||k==='getImageData'?(w,h)=>({data:new Uint8ClampedArray((w||1)*(h||1)*4)}):()=>({addColorStop(){}}),set:()=>true})})}
const {kitShape}=await import(new URL('desertkit.js',app)),{archShape,camperShape}=await import(new URL('landmarkscape.js',app)),{mergeGeometries}=await import(new URL('node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',app))
// How many samples along the longer side.
const names={log:72,lump:44,block:48,pillars:60,branch:34,branchB:34,fire:60}
const lines=Object.entries(names).map(([name,cells])=>{
 const g=kitShape(name),p=g.attributes.position,faces=g.index.array,points=Array.from({length:p.count},(_,i)=>({x:p.getX(i),y:p.getY(i),z:p.getZ(i)}))
 const span=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))],[x0,x1]=span('x'),[z0,z1]=span('z'),[y0,y1]=span('y')
 const wide=Math.max(x1-x0,z1-z0)/(cells-1),cols=Math.ceil((x1-x0)/wide)+3,rows=Math.ceil((z1-z0)/wide)+3,X=x0-wide,Z=z0-wide,grid=new Float64Array(cols*rows).fill(-1)
 // Four looks between two samples, so that nothing thin slips through.
 const pitch=wide/4
 for(let f=0;f<faces.length;f+=3){
   const [a,b,c]=[0,1,2].map(k=>points[faces[f+k]]),area=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z)
   if(!area)continue
   for(let j=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)-Z)/pitch));j<=(Math.max(a.z,b.z,c.z)-Z)/pitch;j++)for(let i=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-X)/pitch));i<=(Math.max(a.x,b.x,c.x)-X)/pitch;i++){
     const x=X+i*pitch,z=Z+j*pitch,u=((x-a.x)*(c.z-a.z)-(c.x-a.x)*(z-a.z))/area,v=((b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z))/area
     if(u<0||v<0||u+v>1)continue
     const k=Math.round(j/4)*cols+Math.round(i/4);grid[k]=Math.max(grid[k],a.y+u*(b.y-a.y)+v*(c.y-a.y)-y0)
   }
 }
 // 0 is outside; everything else is at least 1.
 const bytes=Buffer.from(Array.from(grid,h=>h<0?0:Math.max(1,Math.round(h/(y1-y0)*255))))
 return ` ${name}:[${cols},${rows},${[wide,X,Z,y0,y1-y0].map(v=>+v.toFixed(5))},'${bytes.toString('base64')}']`
})
fs.writeFileSync(new URL('deserttops.js',app),`// Written by tools/build-desert-tops.mjs. For each shape: samples across and along,
// their distance, the first one's x and z, the lowest point, the height, and one
// byte for the top at each sample. 0 is outside.
export const desertTops={
${lines.join(',\n')}
}
`)
// The rocks and the stones round the fire are here too: loose things meet the discs.
const rock={most:7,left:.12,differ:.35,cell:1/60},gear={most:10,left:.08,differ:.4,cell:1/60},boxy={...gear,most:18}
const discs={block:rock,lump:rock,pillars:{...rock,most:10},log:{most:12,left:.12,differ:.6,cell:1/80},fire:{most:16,left:.1,differ:.7,cell:1/70},
 // A trunk is exact as far up as a truck reaches; the crown is for planes.
 quiverA:{fine:.3,most:6,left:.25,differ:.2,cell:1/80},quiverB:{fine:.4,most:7,left:.2,differ:.12,cell:1/80},
 stool:{...gear,most:14,differ:.7},hat:gear,lamp:{...gear,differ:.5},jerrycan:gear,crate:boxy,barrel:gear,oldcan:{...gear,most:5,differ:.8,cell:1/24},generator:{...boxy,differ:.5},chest:boxy,pump:gear,
 // These two are cut at their real size. The mat before the camper's door is flat.
 arch:{shape:archShape,cell:.25,most:9,left:.1,differ:.14},camper:{shape:()=>{const {body,cloth}=camperShape();return mergeGeometries([body,cloth])},cell:.11,most:26,left:.06,differ:.08,above:.3}}
fs.writeFileSync(new URL('desertsolids.js',app),`// Written by tools/build-desert-tops.mjs: [x, z, radius, bottom, top] for shapes of
// size 1. The arch is where it stands, the camper around its own middle.
export const desertSolids={
${Object.entries(discs).map(([name,{shape=()=>kitShape(name),...options}])=>{const g=shape(),p=g.attributes.position,list=fill({positions:p.array,index:g.index?.array??Array.from({length:p.count},(_,i)=>i)},options).filter(d=>!options.above||d[4]>options.above);console.log(name,list.length,'discs');return ` ${name}:${JSON.stringify(list)}`}).join(',\n')}
}
`)
