// Other drivers' vehicles, drawn with only the detail that can be seen from
// here. Every vehicle is about 100 meshes and 150,000 triangles, and a race has
// eight. Close up nothing changes. Tested by tests/crowd.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
import {createBundle,createTable} from './bundle.js'
const {floor,round,max,hypot}=Math
// The same vertices with fewer triangles: corners closer together than `cell`
// that face the same way become one. `picture`: also only from the same place in
// the picture, for parts that wear one.
export function thin(geometry,cell,picture=true){
 const {position:p,normal:n,uv,color}=geometry.attributes
 const count=geometry.index?.count??p.count,corner=geometry.index?i=>geometry.index.getX(i):i=>i
 const P=p.array,to=new Int32Array(p.count).fill(-1),index=[],colored=!!color,seen=uv&&picture
 const table=createTable(4+(seen?2:0)+(colored?3:0),p.count),{row}=table,kept=new Int32Array(p.count)
 const plain=!p.isInterleavedBufferAttribute&&!p.normalized
 const q=new T.Vector3()
 const pick=v=>{
   if(to[v]>=0)return to[v]
   if(plain)q.set(P[v*3],P[v*3+1],P[v*3+2]);else q.fromBufferAttribute(p,v)
   row[0]=floor(q.x/cell);row[1]=floor(q.y/cell);row[2]=floor(q.z/cell)
   row[3]=n?round(n.getX(v)*2)*25+round(n.getY(v)*2)*5+round(n.getZ(v)*2):0
   let i=4
   if(seen){row[i++]=floor(uv.getX(v)*48);row[i++]=floor(uv.getY(v)*48)}
   if(colored){row[i++]=floor(color.getX(v)*6);row[i++]=floor(color.getY(v)*6);row[i++]=floor(color.getZ(v)*6)}
   const before=table.count,k=table.find()
   if(k===before)kept[k]=v
   return to[v]=kept[k]
 }
 for(let i=0;i<count;i+=3){
   const a=pick(corner(i)),b=pick(corner(i+1)),c=pick(corner(i+2))
   if(a!==b&&b!==c&&c!==a)index.push(a,b,c)
 }
 // Little gained, or nothing left of a small part: keep the whole.
 if(!index.length||index.length>count*.9)return geometry
 const g=new T.BufferGeometry()
 for(const [name,attribute] of Object.entries(geometry.attributes))g.setAttribute(name,attribute)
 g.setIndex(new T.BufferAttribute(p.count>65535?new Uint32Array(index):new Uint16Array(index),1))
 geometry.boundingSphere??geometry.computeBoundingSphere()
 g.boundingSphere=geometry.boundingSphere
 return g
}
const thinned=new WeakMap(),CELLS=[.04,.09],FEW=500
const size=new T.Vector3()
export const pictured=material=>[material].flat().some(m=>m.map||m.normalMap||m.bumpMap||m.alphaMap||m.roughnessMap||m.emissiveMap)
function survey(rig){
 const list=[]
 rig.p.updateWorldMatrix(true,true)
 rig.p.traverse(mesh=>{
   if(!mesh.isMesh||mesh.userData.bundle)return
   const mark=mesh.userData.crowd??={mask:mesh.layers.mask,cast:mesh.castShadow&&![mesh.material].flat().every(sticker),full:mesh.geometry,now:mesh.geometry}
   // The build changed: this is a new part.
   if(mesh.geometry!==mark.now)mark.full=mark.now=mesh.geometry
   const g=mark.full
   if(mesh.isInstancedMesh)mesh.boundingSphere??mesh.computeBoundingSphere();else g.boundingSphere??g.computeBoundingSphere()
   const scale=size.setFromMatrixScale(mesh.matrixWorld),radius=(mesh.boundingSphere??g.boundingSphere).radius*max(scale.x,scale.y,scale.z)
   list.push({mesh,mark,radius,scale:max(scale.x,scale.y,scale.z),
     heavy:!mesh.isInstancedMesh&&!mesh.isBatchedMesh&&!mesh.morphTargetInfluences?.length&&(g.index?.count??g.attributes.position?.count??0)/3>FEW})
 })
 return list
}
// level: {near: full detail within, far: least detail from, least: smallest part drawn, as its radius
// over its distance, cast: smallest part of a far vehicle with a shadow,
// whole: join the plain parts of near ones and the own too, for more memory}
// A sticker is part of the panel under it: its shadow would be that of the whole
// sheet, clear edges too.
const sticker=m=>m.transparent&&!!m.map&&!m.alphaTest
export function createCrowd(){
 const known=new WeakMap()
 let clock=0,until=0,busy=false
 // Which level of the plain parts as one to show, -1 for none: once every thinner shape it needs is there. Takes a
 // few milliseconds a frame until it is ready.
 function bundled(entry,{near,far:beyond,least,cast,whole}){
   const k=entry.step
   // Something changed, or another graphics level was picked.
   if(entry.near!==!!whole||entry.whole&&!entry.whole.current()){entry.whole?.dispose();entry.whole=entry.making=null;entry.near=!!whole}
   if(entry.whole?.ready(k))return k
   // Until then a finer or coarser one, but nothing coarse close up.
   const meanwhile=()=>k&&entry.whole?.current()?[k-1,3-k].find(entry.whole.ready)??-1:-1
   if(performance.now()>until){busy=true;return meanwhile()}
   const thinner=!entry.parts.some(({mark,heavy})=>heavy&&!(thinned.get(mark.full)?.[0]&&thinned.get(mark.full)[1]))
   if(!entry.whole){
     if(!entry.making&&!thinner){busy=true;return -1}
     entry.making??={steps:createBundle(entry.parts.map(({mesh,mark,heavy})=>({mesh,full:mark.full,shapes:[...whole||!heavy?[mark.full]:[],...heavy?thinned.get(mark.full):[]]})),entry.moving,whole?3:2)}
   }
   else if(entry.making?.k!==k){
     if(!thinner){busy=true;return meanwhile()}
     const smallest=least*[0,near,beyond][k],shapes=new Map()
     for(const {mesh,mark,radius,heavy} of entry.parts)if(entry.whole.has(mesh,k)&&radius>=smallest)
       shapes.set(mesh,{shape:heavy&&k?thinned.get(mark.full)[k-1]:mark.full,cast:mark.cast&&radius>(k?cast:cast/3)})
     entry.making={k,steps:entry.whole.make(k,shapes)}
   }
   let step
   do step=entry.making.steps.next();while(!step.done&&performance.now()<until)
   busy=true
   if(!step.done)return meanwhile()
   const level=entry.making.k
   entry.making=null
   if(level===undefined)entry.whole=step.value
   // What changed in the meantime shows here.
   return level===k&&entry.whole.current()?k:meanwhile()
 }
 function apply(rig,distance,level){
   const {near,far:beyond,least,cast,whole}=level
   let entry=known.get(rig)
   // Parts change with every build, so look again now and then.
   if(!entry||clock-entry.at>45){entry={at:clock-(entry?0:floor(Math.random()*20)),step:entry?.step??0,whole:entry?.whole,near:entry?.near,moving:entry?.moving??new Set(),making:entry?.making,parts:survey(rig)};known.set(rig,entry)}
   // A little slack, so a car at the edge does not flicker.
   const {step}=entry,slack=k=>step>k?.9:1
   entry.step=distance>beyond*slack(1)?2:distance>near*slack(0)?1:0
   const far=entry.step>0,limit=far?least*distance:0,joined=far||whole?bundled(entry,level):-1
   entry.whole?.show(joined)
   for(const {mesh,mark,radius,scale,heavy} of entry.parts){
     mesh.layers.mask=radius<limit||joined>=0&&entry.whole.has(mesh,joined)?0:mark.mask
     mesh.castShadow=mark.cast&&radius>(far?cast:cast/3)
     if(!heavy)continue
     // Another part was fitted since the last frame.
     if(mesh.geometry!==mark.now)mark.full=mark.now=mesh.geometry
     let shape=mark.full
     if(far||whole){
       const made=thinned.get(mark.full)??[],k=max(0,entry.step-1)
       if(!made.length)thinned.set(mark.full,made)
       // A few milliseconds a frame. Another version stands in until then.
       for(const i of [k,1-k])if(!made[i]&&performance.now()<until)made[i]=thin(mark.full,CELLS[i]/scale,pictured(mesh.material))
       if(far)shape=made[k]??made[1-k]??mark.full
     }
     mesh.geometry=mark.now=shape
   }
 }
 return {
   // `own` is always whole. Only its bolts and brackets cast no shadow of their own.
   // `time`: how long it may prepare, in ms.
   update(rigs,eye,level,own=null,time=3){
     clock++;until=performance.now()+time;busy=false
     if(own)apply(own,0,level)
     for(const rig of rigs){
       const at=rig.shown?rig.p.position:rig.proxy?.p??rig.p.position
       apply(rig,hypot(at.x-eye.x,at.y-eye.y,at.z-eye.z),level)
     }
   },
   // Whether something is still being prepared.
   get busy(){return busy}}
}
