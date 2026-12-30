// What stands on the worktops along the Kitchen's walls, where the mega ramp's wood goes on to: big square things as
// boxes, the rest as upright discs.
//   node tools/build-wall-counters.mjs      writes app/wallcounters.js, in a few seconds
// Run it again after changing the west or the north wall in kitchenroom.js.
import fs from 'node:fs'
import path from 'node:path'
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {fill} from './build-solids.mjs'
const app=path.join(path.dirname(fileURLToPath(import.meta.url)),'../ridgeline/app'),of=file=>pathToFileURL(path.join(app,file)).href,three=of('node_modules/three/build/three.module.js')
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
// Pictures are painted on canvases. Only the shapes matter here.
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({addColorStop(){},data:new Uint8ClampedArray(4*1024*1024)}),set:(t,k,v)=>(t[k]=v,true)})
globalThis.document={createElement:()=>({getContext:()=>ctx,style:{}}),getElementById:()=>null,body:{classList:{contains:()=>false}}};globalThis.window=globalThis
const out=path.join(app,'wallcounters.js'),save=(boxes,discs)=>fs.writeFileSync(out,`// Made by tools/build-wall-counters.mjs from kitchenroom.js: what stands on the worktops along the window and the stove.
// Boxes: x0, x1, z0, z1, bottom, top. Discs: x, z, radius, bottom, top.
export const boxes=${JSON.stringify(boxes).replaceAll('],','],\n')}
export const discs=${JSON.stringify(discs).replaceAll('],','],\n')}
`)
if(!fs.existsSync(out))save([],[])
const T=await import(three),{kitchenRoom}=await import(of('kitchenroom.js')),{dinnerLamps}=await import(of('pizzascape.js')),{table}=await import(of('pizzeria.js')),{north}=await import(of('offroad.js')),{tableWidth}=await import(of('tabletop.js')),{cardRun}=await import(of('megaramp.js'))
const {abs,min,max,round,hypot}=Math,scene=new T.Scene()
kitchenRoom(scene,{x0:-tableWidth/2,x1:tableWidth/2,z0:north,z1:99},{east:table.x1,lamps:dinnerLamps,run:cardRun})
scene.updateMatrixWorld(true)
// Every closed piece by itself: triangles that share a corner.
const pieces=[]
scene.traverse(o=>{
 const g=o.geometry,P=g?.attributes.position;if(!o.isMesh||o.isInstancedMesh||!g.index)return
 const up=[],ids=new Map(),points=[],v=new T.Vector3(),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},id=[]
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);const p=v.toArray(),k=p.map(n=>round(n*500)).join();let n=ids.get(k);if(n===undefined){n=points.length;ids.set(k,n);points.push(p);up.push(n)}id.push(n)}
 const I=g.index.array;for(let i=0;i<I.length;i+=3)for(const j of [1,2])up[find(id[I[i+j]])]=find(id[I[i]])
 const all=new Map(),get=i=>{const r=find(i);if(!all.has(r))all.set(r,{points:[],faces:[]});return all.get(r)}
 points.forEach((p,i)=>get(i).points.push(p));for(let i=0;i<I.length;i+=3)get(id[I[i]]).faces.push([0,1,2].map(k=>points[id[I[i+k]]]))
 for(const q of all.values()){q.lo=[0,1,2].map(k=>min(...q.points.map(p=>p[k])));q.hi=[0,1,2].map(k=>max(...q.points.map(p=>p[k])));pieces.push(q)}
})
const r=v=>round(v*100)/100,boxes=[],discs=[]
for(const {lo,hi,points,faces} of pieces){
 const size=hi.map((h,k)=>h-lo[k]),mid=hi.map((h,k)=>(h+lo[k])/2),west=mid[0]<-119&&mid[0]>-141,northern=mid[2]<-171&&mid[2]>-196&&mid[0]>-119
 // The walls are guards of their own. Leaves and curtains give way.
 if(!west&&!northern||hi[1]<.5||lo[1]>5||max(...size)>78||size[1]<.9||min(size[0],size[2])<.7||size[1]>40&&size[0]<4)continue
 // The cardboard run is ground, only its legs are not.
 if(northern&&lo[2]>-185.4&&hi[2]<-176.5&&lo[0]>cardRun[0][0]-3&&hi[0]<cardRun.at(-1)[0]+3&&abs(size[0]-3.2)>.1)continue
 // Square: a corner of it comes close to that of the space it takes. A board that leans on the wall is not.
 const flat=min(size[0],size[2]),corners=min(...points.map(p=>hypot(min(p[0]-lo[0],hi[0]-p[0]),min(p[2]-lo[2],hi[2]-p[2]))))<flat*.13&&!(size[1]>12&&flat<3.5)
 if(corners&&flat>3)boxes.push([lo[0],hi[0],lo[2],hi[2],lo[1],hi[1]].map(r))
 else if(lo[1]<4){const positions=[];for(const f of faces)for(const p of f)positions.push(...p);for(const d of fill({positions,index:positions.map((_,i)=>i).filter(i=>i<positions.length/3)},{cell:max(...size)>8?.2:.12,most:6,differ:.3,left:.12}))if(d[2]>.5)discs.push(d.map(r))}
}
save(boxes,discs);console.log(boxes.length,'boxes,',discs.length,'discs');if(process.env.LIST)console.log(boxes.map(b=>b.join(' ')).join('\n'),'\n\n'+discs.map(b=>b.join(' ')).join('\n'))
