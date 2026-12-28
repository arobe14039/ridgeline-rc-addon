import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {gatherStill,releaseMoved} from '../ridgeline/app/still.js'
import {divide} from '../ridgeline/app/cull.js'
const paint=new T.MeshStandardMaterial()
const course=(n,material=paint)=>{
 const scene=new T.Scene(),list=[]
 for(let i=0;i<n;i++){const m=new T.Mesh(new T.BoxGeometry(),material);m.position.set(i*2,1,0);m.rotation.y=i;scene.add(m);list.push(m)}
 scene.userData.scenery=list.map(m=>[m,m.material])
 return {scene,list}
}
const wholes=scene=>{const l=[];scene.traverse(o=>{if(o.name==='still')l.push(o)});return l}
// Triangles with a surface: middle and direction of each.
const faces=(meshes)=>meshes.flatMap(m=>{
 const p=m.geometry.attributes.position,I=m.geometry.index,out=[],[a,b,c]=[0,1,2].map(()=>new T.Vector3())
 for(let i=0;i<I.count;i+=3){
   for(const [k,v] of [a,b,c].entries())v.fromBufferAttribute(p,I.getX(i+k)).applyMatrix4(m.matrixWorld)
   const mid=a.clone().add(b).add(c).divideScalar(3),n=b.sub(a).cross(c.sub(a))
   // three.js turns the triangles of a mirrored mesh around itself.
   if(m.matrixWorld.determinant()<0)n.negate()
   if(n.length()>1e-6)out.push([...mid.toArray(),...n.toArray()].map(x=>(Math.round(x*1e3)/1e3+0).toFixed(3)).join())
 }
 return out
}).sort()
test('Still things are drawn together, exactly where they were',()=>{
 const {scene,list}=course(12)
 list[3].scale.x=-1;list[4].scale.set(2,1,.5)
 scene.updateMatrixWorld(true)
 const before=faces(list)
 gatherStill(scene)
 const [whole,...more]=wholes(scene)
 assert.equal(more.length,0)
 assert.deepEqual(faces([whole]),before)
 assert(list.every(m=>m.layers.mask===0))
 assert.equal(scene.userData.scenery.at(-1)[0],whole,'the graphics level must reach it')
})
test('What moves, hides, changes or leaves is drawn by itself again',()=>{
 const {scene,list}=course(12)
 gatherStill(scene)
 const [whole]=wholes(scene)
 releaseMoved(scene);assert(list.every(m=>m.layers.mask===0))
 list[0].position.y=3;list[1].visible=false;list[2].material=new T.MeshStandardMaterial();scene.remove(list[3]);list[4].castShadow=true;list[5].geometry=new T.SphereGeometry()
 scene.updateMatrixWorld(true);releaseMoved(scene)
 assert.deepEqual(list.map(m=>m.layers.mask),[1,1,1,1,1,1,0,0,0,0,0,0])
 assert.deepEqual(faces([whole]),faces(list.slice(6)))
 // The rest can still go later.
 list[11].position.y=9;scene.updateMatrixWorld(true);releaseMoved(scene)
 assert.deepEqual(faces([whole]),faces(list.slice(6,11)))
})
test('A change of graphics level swaps the material of all and releases nothing',()=>{
 const {scene,list}=course(5)
 gatherStill(scene)
 const plain=new T.MeshLambertMaterial()
 for(const [mesh] of scene.userData.scenery)mesh.material=plain
 releaseMoved(scene)
 assert(list.every(m=>m.layers.mask===0))
})
test('A part that is hidden as a whole keeps its own',()=>{
 const {scene}=course(5),part=new T.Group()
 for(let i=0;i<60;i++){const m=new T.Mesh(new T.BoxGeometry(),paint);m.position.set(i,0,9);part.add(m)}
 part.position.x=100;scene.add(part)
 gatherStill(scene)
 assert.deepEqual(wholes(scene).map(w=>w.parent).sort((a,b)=>a.id-b.id),[scene,part])
 part.visible=false;releaseMoved(scene)
 assert.equal(scene.userData.still.length,65)
})
test('Transparent, bending and animated things are left alone',()=>{
 const bend=new T.MeshStandardMaterial();bend.onBeforeCompile=()=>{}
 for(const m of [new T.MeshStandardMaterial({transparent:true}),bend,new T.ShaderMaterial()]){
   const {scene}=course(5,m);gatherStill(scene);assert.equal(wholes(scene).length,0)
 }
})
test('Pieces that share the corners of a large shape bring only their own',()=>{
 const scene=new T.Scene(),big=new T.PlaneGeometry(100,100,100,100).rotateX(-Math.PI/2)
 for(const g of divide(big,24).slice(0,3))scene.add(new T.Mesh(g,paint))
 gatherStill(scene)
 for(const w of wholes(scene))assert(w.geometry.attributes.position.count<=w.geometry.index.count)
 assert(wholes(scene).reduce((n,w)=>n+w.geometry.attributes.position.count,0)<big.attributes.position.count/2)
})
test('Pieces with few triangles stay together, and none are lost',()=>{
 const g=new T.PlaneGeometry(200,200,60,60).rotateX(-Math.PI/2),fine=divide(g,20),few=divide(g,20,1000)
 const count=list=>list.reduce((n,p)=>n+p.index.count,0)
 assert(few.length<fine.length/2&&few.length>3)
 assert.equal(count(few),g.index.count)
 assert(few.every(p=>p.index.count/3<=1000))
})
