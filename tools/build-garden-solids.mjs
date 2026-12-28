// Cuts the vegetable garden's models into upright discs, so that what is solid
// follows what is drawn. Writes app/gardensolids.js; allotment.js puts them in place.
//   node tools/build-garden-solids.mjs [name ...]
// Run it after changing glasshouse.js, henhouse.js, gardenlife.js, beanstalk.js or crops.js.
import fs from 'node:fs'
import {registerHooks} from 'node:module'
import {pack} from './build-solids.mjs'
const app=new URL('../ridgeline/app/',import.meta.url),three=new URL('node_modules/three/build/three.module.js',app).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const T=await import(three)
// Pictures are not needed here, only something that takes the brush.
const brush=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:9}):()=>brush,set:(o,k,v)=>{o[k]=v;return true}})
const canvas=()=>({width:1,height:1,style:{},getContext:()=>brush,addEventListener(){}})
globalThis.document??={createElement:canvas,createElementNS:canvas};globalThis.window??=globalThis;globalThis.Path2D??=class{moveTo(){}lineTo(){}}
globalThis.boot??={url:n=>n,texture:()=>canvas()}
const {RoundedBoxGeometry}=await import(new URL('node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js',app))
const load=name=>import(new URL(name,app)),[glass,hens,life,crops,{gardenShapes:old},{beanstalk}]=await Promise.all(['glasshouse.js','henhouse.js','gardenlife.js','crops.js','gardensolids.js','beanstalk.js'].map(load))
const mat=(color,o={})=>new T.MeshStandardMaterial({color,...o}),paint=()=>new T.Texture(),wooden=c=>mat(c)
let seed=77
const kit={T,mat,paint,wooden,RoundedBoxGeometry,rand:()=>(seed=seed*16807%2147483647)/2147483647,scene:new T.Scene()}
// All triangles of a model. `keep(x, y, z, mesh)` picks them by their middle.
function read(root,keep=()=>true){
 const positions=[],v=[0,1,2].map(()=>new T.Vector3()),e=new T.Matrix4()
 root.updateMatrixWorld(true)
 root.traverse(o=>{
   if(!o.isMesh||[o.material].flat()[0].transparent||[o.material].flat()[0].alphaTest)return
   const P=o.geometry.attributes.position,I=o.geometry.index
   for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
     if(o.isInstancedMesh){o.getMatrixAt(n,e);e.premultiply(o.matrixWorld)}else e.copy(o.matrixWorld)
     for(let i=0,all=I?I.count:P.count;i<all;i+=3){
       v.forEach((p,k)=>p.fromBufferAttribute(P,I?I.getX(i+k):i+k).applyMatrix4(e))
       const [x,y,z]=['x','y','z'].map(k=>(v[0][k]+v[1][k]+v[2][k])/3)
       if(max(v[0].y,v[1].y,v[2].y)>-.3&&keep(x,y,z,o))for(const p of v)positions.push(p.x,p.y,p.z)
     }
   }
 })
 return {positions,index:positions.filter((p,i)=>i%3===0).map((p,i)=>i)}
}
const {abs,max,hypot}=Math
const HEAD=3,LOW=[.17,.17,.36],HIGH=[.4,.4,.8]
const models={
 coop:()=>[read(hens.coop(kit)),{high:[.55,.5,1]}],
 waterwheel:()=>{const g=glass.waterwheel(kit);return [read(g,(x,y,z,o)=>o.name!=='fall')]},
 footbridge:()=>[read(glass.footbridge(kit),(x,y,z)=>abs(x)>6.3||y<glass.bridgeTop(z)-.6),{low:[.15,.16,.4],high:[.18,.18,.5]}],
 scarecrow:()=>[read(life.scarecrow(kit),(x,y)=>y>.45),{high:[.7,.7,1.2]}],
 beanstalk:()=>[read(beanstalk(kit),(x,y,z,o)=>o.name==='stem'&&y>.6),{low:[.12,.12,.14],high:[.4,.4,1.2]}],
 barrow:()=>[read(glass.barrow(kit))],butt:()=>[read(glass.butt(kit)),{high:[.2,.2,.5]}],coldframe:()=>[read(glass.coldframe(kit)),{high:[.25,.25,.5]}],
 feeder:()=>[read(hens.feeder(kit),(x,y,z)=>y>.3)],drinker:()=>[read(hens.drinker(kit))],
 rake:()=>[read(life.rake(kit))],fork:()=>[read(life.fork(kit)),{high:[.18,.18,.6]}],
 // Walls and roof are boxes and slopes, see allotment.js. This is what stands inside
 // and the doors that lean against the ends.
 glasshouse:()=>[read(glass.glasshouse(kit),(x,y,z)=>y<24&&(abs(x)<21.6&&abs(z)<31.6||abs(z)>33.4||abs(x)>23.4)),{high:[.3,.32,.7]}],
 tray:()=>[read(glass.trays({...kit,list:[{x:0,y:0,z:0,a:0}]}),(x,y)=>y<1.15&&y>.02)],hill:()=>[read(life.mole(kit).getObjectByName('hill'),(x,y)=>y>.25),{low:[.15,.15,.25]}],
 bale:()=>[read(life.bales({...kit,list:[{x:0,y:0,z:0,a:0}]}),(x,y,z)=>abs(x)<7.3&&abs(z)<4.3&&y>.3),{high:[.2,.2,.5]}],
 tractor:()=>[read(life.tractor(kit)),{low:[.3,.3,.6]}],wagon:()=>[read(life.wagon(kit)),{low:[.3,.3,.6]}],
 ...Object.fromEntries(['cabbage','redcabbage','lettuce','carrot','corn','tomato','beans','melon','onion'].map(kind=>[kind,()=>[read(new T.Mesh(crops.shapes[kind]().solid,mat(0))),{low:kind==='corn'||kind==='tomato'||kind==='beans'?[.12,.12,.5]:[.15,.15,.3]}]]))
}
const only=process.argv.slice(2),shapes={...old}
for(const [name,make] of Object.entries(models)){
 if(only.length&&!only.includes(name))continue
 const [m,{low=LOW,high=HIGH}={}]=make(),part=([cell,out,gap],more)=>pack(m,{cell,out,gap,full:true,...more})
 // Exact as high as a vehicle reaches, coarse above.
 shapes[name]=[...part(low,{to:HEAD}),...part(high,{from:HEAD})]
 console.log(name.padEnd(12),String(shapes[name].length).padStart(5),'discs',m.index.length/3,'triangles')
}
fs.writeFileSync(new URL('gardensolids.js',app),`// Made by tools/build-garden-solids.mjs: [x, z, radius, bottom, top] above the ground.\nexport const gardenShapes={\n${Object.entries(shapes).map(([k,l])=>` ${k}:${JSON.stringify(l)}`).join(',\n')}\n}\n`)
