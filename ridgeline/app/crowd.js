// Other drivers' vehicles, drawn with only the detail that can be seen from
// here. Every vehicle is about 100 meshes and 150,000 triangles, and a race has
// eight. Close up nothing changes. Tested by tests/crowd.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
import {createBundle} from './bundle.js'
const {floor,round,max,hypot}=Math
// The same vertices with fewer triangles: corners closer together than `cell`
// that face the same way become one. `picture`: also only from the same place in
// the picture, for parts that wear one.
export function thin(geometry,cell,picture=true){
 const {position:p,normal:n,uv,color}=geometry.attributes
 const count=geometry.index?.count??p.count,corner=geometry.index?i=>geometry.index.getX(i):i=>i
 const P=p.array,first=new Map(),to=new Uint32Array(p.count).fill(0xffffffff),index=[]
 const plain=!p.isInterleavedBufferAttribute&&!p.normalized
 const q=new T.Vector3()
 const pick=v=>{
   if(to[v]!==0xffffffff)return to[v]
   if(plain)q.set(P[v*3],P[v*3+1],P[v*3+2]);else q.fromBufferAttribute(p,v)
   let side=0
   if(n)side=round(n.getX(v)*2)*25+round(n.getY(v)*2)*5+round(n.getZ(v)*2)
   let key=floor(q.x/cell)+','+floor(q.y/cell)+','+floor(q.z/cell)+','+side
   if(uv&&picture)key+=','+floor(uv.getX(v)*48)+','+floor(uv.getY(v)*48)
   if(color)key+=','+floor(color.getX(v)*6)+','+floor(color.getY(v)*6)+','+floor(color.getZ(v)*6)
   const kept=first.get(key)??(first.set(key,v),v)
   return to[v]=kept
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
   const mark=mesh.userData.crowd??={mask:mesh.layers.mask,cast:mesh.castShadow,full:mesh.geometry,now:mesh.geometry}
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
// over its distance, cast: smallest part of a far vehicle with a shadow}
export function createCrowd(){
 const known=new WeakMap()
 let clock=0,until=0
 // The plain parts as one, once every thinner shape it needs is there. Takes a
 // few milliseconds a frame until it is ready.
 function bundled(entry,near,beyond,least,cast){
   const k=entry.step-1,old=entry.bundles[k]
   if(old?.current())return old
   if(old){old.dispose();entry.bundles[k]=null}
   if(performance.now()>until)return null
   if(entry.making?.k!==k){
     if(entry.parts.some(({mark,heavy})=>heavy&&!thinned.get(mark.full)?.[k]))return null
     const smallest=least*[near,beyond][k]
     entry.making={k,steps:createBundle(entry.parts.map(({mesh,mark,radius,heavy})=>({mesh,full:mark.full,shape:heavy?thinned.get(mark.full)[k]:mark.full,small:radius<smallest,cast:mark.cast&&radius>cast})),entry.moving)}
   }
   let step
   do step=entry.making.steps.next();while(!step.done&&performance.now()<until)
   if(!step.done)return null
   entry.making=null
   // What changed in the meantime shows here.
   return (entry.bundles[k]=step.value).current()?step.value:null
 }
 function apply(rig,distance,{near,far:beyond,least,cast}){
   let entry=known.get(rig)
   // Parts change with every build, so look again now and then.
   if(!entry||clock-entry.at>45){entry={at:clock-(entry?0:floor(Math.random()*20)),step:entry?.step??0,bundles:entry?.bundles??[],moving:entry?.moving??new Set(),making:entry?.making,parts:survey(rig)};known.set(rig,entry)}
   // A little slack, so a car at the edge does not flicker.
   const {step}=entry,slack=k=>step>k?.9:1
   entry.step=distance>beyond*slack(1)?2:distance>near*slack(0)?1:0
   const far=entry.step>0,limit=far?least*distance:0,bundle=far?bundled(entry,near,beyond,least,cast):null
   entry.bundles.forEach(b=>b?.show(b===bundle))
   for(const {mesh,mark,radius,scale,heavy} of entry.parts){
     mesh.layers.mask=radius<limit||bundle?.has(mesh)?0:mark.mask
     mesh.castShadow=mark.cast&&radius>(far?cast:cast/3)
     if(!heavy)continue
     // Another part was fitted since the last frame.
     if(mesh.geometry!==mark.now)mark.full=mark.now=mesh.geometry
     let shape=mark.full
     if(far){
       const made=thinned.get(mark.full)??[],k=entry.step-1
       if(!made.length)thinned.set(mark.full,made)
       // A few milliseconds a frame. Another version stands in until then.
       if(!made[k]&&performance.now()<until)made[k]=thin(mark.full,CELLS[k]/scale,pictured(mesh.material))
       shape=made[k]??made[1-k]??mark.full
     }
     mesh.geometry=mark.now=shape
   }
 }
 return {
   // `own` is always whole. Only its bolts and brackets cast no shadow of their own.
   update(rigs,eye,level,own=null){
     clock++;until=performance.now()+3
     if(own)apply(own,0,level)
     for(const rig of rigs){
       const at=rig.shown?rig.p.position:rig.proxy?.p??rig.p.position
       apply(rig,hypot(at.x-eye.x,at.y-eye.y,at.z-eye.z),level)
     }
   }}
}
