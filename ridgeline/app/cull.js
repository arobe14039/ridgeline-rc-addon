// Leaves out what cannot be seen. Large meshes are cut into squares, so that what is
// out of view, or outside the shadow, is not drawn. The pieces share the vertices of
// the whole and look exactly the same.
import * as T from './node_modules/three/build/three.module.js'
// Things whose shadow falls outside the view are left out of the shadow map. The
// picture stays the same: a thing goes only if the path of its shadow, from where it
// is to the far end of the light, misses the view. Tested by tests/crowd.test.mjs.
const SOFT=.4
export function trimShadow({shadow}){
 if(shadow.trimmed||!shadow.isDirectionalLightShadow)return
 shadow.trimmed=true
 const lit=shadow.getFrustum(),view=new T.Frustum(),clip=new T.Matrix4(),along=new T.Vector3()
 const {updateMatrices}=shadow,slope=new Float64Array(6)
 shadow.updateMatrices=function(light,lens){
   updateMatrices.call(this,light,lens)
   view.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse),lens.coordinateSystem,lens.reversedDepth)
   this.camera.getWorldDirection(along)
   view.planes.forEach((p,i)=>{slope[i]=p.normal.dot(along)})
 }
 const both=Object.create(lit)
 both.intersectsSphere=ball=>{
   if(!lit.intersectsSphere(ball))return false
   // planes[4] is the far end of the light.
   const reach=Math.max(0,lit.planes[4].distanceToPoint(ball.center)+ball.radius),r=ball.radius+SOFT
   for(let i=0;i<6;i++){
     const d=view.planes[i].distanceToPoint(ball.center)
     if(d<-r&&d+slope[i]*reach<-r)return false
   }
   return true
 }
 shadow.getFrustum=()=>both
}
// Pieces of a geometry by where each triangle's middle is, x and z. Neighbors
// with few triangles stay together, because every piece is a draw of its own.
export function divide(geometry,cell,least=0){
 const p=geometry.attributes.position
 const a=geometry.index?.array??Uint32Array.from({length:p.count},(_,i)=>i),P=p.array,squares=new Map(),count=a.length/3,of=new Uint32Array(count),sizes=[]
 for(let i=0;i<count;i++){
   const [u,v,w]=[a[i*3]*3,a[i*3+1]*3,a[i*3+2]*3]
   const key=Math.floor((P[u]+P[v]+P[w])/3/cell)*4096+Math.floor((P[u+2]+P[v+2]+P[w+2])/3/cell)
   let n=squares.get(key)
   if(n===undefined){squares.set(key,n=sizes.length);sizes.push(0)}
   of[i]=n;sizes[n]+=3
 }
 if(least)join(squares,sizes,of,least)
 if(sizes.length<2)return [geometry]
 const lists=sizes.map(n=>new a.constructor(n)),at=sizes.map(()=>0)
 for(let i=0;i<count;i++){const n=of[i],list=lists[n];for(let k=0;k<3;k++)list[at[n]++]=a[i*3+k]}
 const box=new T.Box3(),q=new T.Vector3()
 return lists.map(list=>{
   const g=new T.BufferGeometry()
   for(const [name,attribute] of Object.entries(geometry.attributes))g.setAttribute(name,attribute)
   g.setIndex(new T.BufferAttribute(list,1))
   // Measured from its own corners. By itself three.js would measure them all.
   box.makeEmpty()
   for(const i of list)box.expandByPoint(q.fromBufferAttribute(p,i))
   g.boundingBox=box.clone()
   const ball=g.boundingSphere=new T.Sphere();box.getCenter(ball.center)
   let r=0
   for(const i of list)r=Math.max(r,ball.center.distanceToSquared(q.fromBufferAttribute(p,i)))
   // Room for shaders and bridges that move the corners a little.
   ball.radius=Math.sqrt(r)+1
   box.expandByScalar(1);g.boundingBox.copy(box)
   return g
 })
}
// Four squares become one, and so on, while they have fewer than `least` triangles.
function join(squares,sizes,of,least){
 let open=[...squares].map(([key,n])=>({x:Math.floor((key+2048)/4096),z:key-Math.floor((key+2048)/4096)*4096,list:[n],size:sizes[n]/3}))
 const done=[]
 for(let i=0;i<5&&open.length>1;i++){
   const parents=new Map()
   for(const o of open){
     const x=o.x>>1,z=o.z>>1,key=x+','+z
     if(!parents.has(key))parents.set(key,{x,z,list:[],size:0,parts:[]})
     const up=parents.get(key);up.size+=o.size;up.list.push(...o.list);up.parts.push(o)
   }
   open=[]
   for(const up of parents.values())if(up.parts.length<2||up.size<=least)open.push(up);else done.push(...up.parts)
 }
 const all=[...done,...open],to=[]
 all.forEach(({list},i)=>{for(const n of list)to[n]=i})
 for(let i=0;i<of.length;i++)of[i]=to[of[i]]
 sizes.length=0;for(const {size} of all)sizes.push(size*3)
}
// Replaces a mesh that stands still by its pieces. Works before and after the
// graphics level has been applied to the scene.
export function split(mesh,cell,least=3000){
 const pieces=divide(mesh.geometry,cell,least)
 if(pieces.length<2)return
 let root=mesh
 while(root.parent)root=root.parent
 const list=root.userData.scenery,own=list?.find(([o])=>o===mesh)?.[1]
 mesh.geometry=pieces[0]
 for(const g of pieces.slice(1)){
   const part=new T.Mesh(g,mesh.material)
   part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
   part.renderOrder=mesh.renderOrder;part.visible=mesh.visible
   part.position.copy(mesh.position);part.quaternion.copy(mesh.quaternion);part.scale.copy(mesh.scale)
   mesh.parent.add(part)
   if(own)list.push([part,own])
 }
}
// Every large mesh of a finished course. Smaller ones cost less than the extra draws.
export function splitLarge(scene,cell=24,least=9000){
 const large=[]
 scene.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.isBatchedMesh||o.isSkinnedMesh||!o.geometry.attributes.position||!o.frustumCulled)return
   const g=o.geometry
   if((g.index?.count??g.attributes.position.count)/3<least)return
   g.boundingSphere??(g.computeBoundingSphere(),0)
   if(g.boundingSphere.radius>cell*.7)large.push(o)
 })
 // The walls of a room are far away, cost little to paint and throw no shadow: few, large
 // pieces. In squares of 24 they were 71 draws of one race track view.
 for(const o of large)o.name==='room'?split(o,64,16000):split(o,cell)
}
