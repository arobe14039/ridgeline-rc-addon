// Real groceries, crockery and toys from 3D scans, packed by
// tools/build-larder.mjs. One picture, so everything that stands still is one
// mesh and everything loose is another. Cars, dinosaurs and the castle are built
// in toybox.js and come out of here under the same names.
import * as T from './node_modules/three/build/three.module.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
import {seeThrough} from './debris.js'
import {blockScale,lying} from './clutter.js'
import {built,gatherToys,toyMaterial} from './toybox.js'
const {PI}=Math
const up=new T.Vector3(0,1,0),flat=new T.Vector3(1,1,1)
// These photos are almost black. Lift them.
const tints={avocado:new T.Color(4.2,4.6,3),carrotcake:new T.Color(1.15,1.5,1.6)}
// Some fruit was scanned on its end. This lays it on its side.
function laid(shapes,id){
 const g=shapes.get(id)
 if(!g.boundingBox)g.computeBoundingBox()
 return new T.Matrix4().makeRotationX(PI/2).setPosition(0,lying[id],-g.boundingBox.max.y/2)
}
// A course built in steps passes `placed`, a promise for when it has asked for
// everything. The scans may be here before that. `set`: which pack to open.
export function openLarder(scene,shadow,placed,set='larder'){
 const scans=scanSet(set,{relief:false}),fixed=[],held=[],wait=[],patches=[]
 const blot=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 const mesh=new T.Mesh(new T.BufferGeometry(),scans.material)
 mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh)
 let paint=null
 const toys=()=>paint??=toyMaterial(),skin=id=>built(id)?toys():scans.material
 const shape=(shapes,item)=>built(item.id)?gatherToys([item]):gather(shapes,[item])
 // `keep` can leave out part of a scan: it gets the middle of each triangle.
 const model=(id,matrix,keep)=>{
   const o=new T.Mesh(new T.BufferGeometry(),skin(id))
   o.castShadow=o.receiveShadow=true;o.visible=false
   held.push([o,id,matrix??new T.Matrix4(),keep])
   return o
 }
 Promise.all([scans.ready,placed]).then(([shapes])=>{
   for(const o of fixed){o.tint=tints[o.id];if(lying[o.id])o.matrix.multiply(laid(shapes,o.id))}
   mesh.geometry=gather(shapes,fixed.filter(o=>!built(o.id)));mesh.visible=true;split(mesh,24)
   const own=fixed.filter(o=>built(o.id))
   if(own.length){const o=new T.Mesh(gatherToys(own),toys());o.castShadow=o.receiveShadow=true;scene.add(o);split(o,24)}
   for(const [o,id,matrix,keep] of held){
     const g=o.geometry=shape(shapes,{id,matrix});o.visible=true
     if(!keep)continue
     const {array:P}=g.attributes.position,I=g.index.array,mid=k=>i=>(P[I[i]*3+k]+P[I[i+1]*3+k]+P[I[i+2]*3+k])/3,axes=[mid(0),mid(1),mid(2)],left=[]
     for(let i=0;i<I.length;i+=3)if(keep(...axes.map(f=>f(i))))left.push(I[i],I[i+1],I[i+2])
     g.setIndex(left)
   }
   for(const fill of wait)fill(shapes)
 }).catch(e=>console.error('Scans unavailable',e))
 return {
   // size: [wide, tall, deep] as factors of the real size.
   stand(id,x,y,z,turn=0,size=[1,1,1],tilt=0){
     fixed.push({id,matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,turn,0,'YXZ')),new T.Vector3(...size))})
   },
   // One object of its own, for whoever moves it.
   model,
   // Many of one kind that move by themselves.
   crowd(id,count){
     const o=new T.InstancedMesh(new T.BufferGeometry(),skin(id),count)
     o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.visible=false
     held.push([o,id,new T.Matrix4()])
     return o
   },
   // The room server rolls these. They stand upright around their middle.
   carry(group,id,turn,size,drop,x,z,r){
     group.add(model(id,new T.Matrix4().compose(new T.Vector3(0,-drop,0),new T.Quaternion().setFromAxisAngle(up,turn),new T.Vector3(...size))))
     const patch=new T.Mesh(blot,shadow);patch.position.set(x,.013,z);patch.scale.set(r*3.4,1,r*3.4);patch.renderOrder=1;scene.add(patch);patches.push([group,patch,drop,r])
   },
   // Pieces for debris.js, drawn together. `place`: how the scan sits in the piece.
   loose(specs,height){
     const matrix=new T.Matrix4(),drawn=material=>{
       const o=new T.BatchedMesh(specs.length,3,3,seeThrough(material.clone()))
       o.frustumCulled=false;o.sortObjects=false;o.castShadow=o.receiveShadow=true;o.visible=false;scene.add(o);return o
     }
     const batches=[false,true].map(own=>specs.some(o=>built(o.id)===own)?drawn(own?toys():scans.material):null),batchOf=id=>batches[+built(id)]
     // Hardly any light gets under an object, so a soft dark patch goes with it.
     const under=new T.InstancedMesh(blot,shadow,specs.length),spot=new T.Vector3(),size=new T.Vector3(),turn=new T.Quaternion(),face=new T.Vector3()
     under.frustumCulled=false;under.renderOrder=1;scene.add(under)
     const items=specs.map((spec,i)=>({spec,p:null,q:null,slot:-1,draw(p,q){
       this.p=p;this.q=q
       const {wide,lift}=spec,ground=height(p.x,p.z),s=Math.min(1,Math.max(0,1-(p.y-ground-(lift>.6?0:lift))/1.2)),long=spec.shapes[0][0]==='box'?spec.shapes[0][1]:null
       face.set(0,0,1).applyQuaternion(q)
       size.set((long?long[0]*2.6:wide*2.5)*s||1e-6,1,(long?long[2]*2.6:wide*2.5)*s||1e-6)
       under.setMatrixAt(i,matrix.compose(spot.set(p.x,ground+.014,p.z),turn.setFromAxisAngle(up,Math.atan2(face.x,face.z)),size));under.instanceMatrix.needsUpdate=true
       if(this.slot>=0)batchOf(spec.id).setMatrixAt(this.slot,matrix.compose(p,q,flat))
     }}))
     wait.push(shapes=>{
       const ids=new Map()
       for(const {spec:{id}} of items)if(!ids.has(id)){
         const s=id.startsWith('block')?blockScale:1,m=new T.Matrix4().makeScale(s,s,s)
         if(lying[id])m.copy(laid(shapes,id))
         const own=items.find(o=>o.spec.id===id).spec.place;if(own)m.copy(own)
         ids.set(id,shape(shapes,{id,matrix:m,tint:tints[id]}))
       }
       for(const batch of batches)if(batch){
         const mine=[...ids].filter(([id])=>batchOf(id)===batch)
         batch.setGeometrySize(mine.reduce((n,[,g])=>n+g.attributes.position.count,0),mine.reduce((n,[,g])=>n+g.index.count,0))
         for(const [id,g] of mine)ids.set(id,batch.addGeometry(g))
         batch.visible=true
       }
       for(const item of items){const batch=batchOf(item.spec.id);item.slot=batch.addInstance(ids.get(item.spec.id));if(item.p)batch.setMatrixAt(item.slot,matrix.compose(item.p,item.q,flat))}
     })
     return items
   },
   settle(height){
     for(const [group,patch,drop,r] of patches){
       const {x,y,z}=group.position,ground=height(x,z),size=1-(y-drop-ground)/1.1
       patch.visible=size>.05;patch.position.set(x,ground+.013,z)
       const w=Math.min(1,Math.max(.01,size))*r*3.4;patch.scale.set(w,1,w)
     }
   }
 }
}
