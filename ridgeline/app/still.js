// Draws small things that stand still together: one mesh for all that share a
// material, or one for each part of the course if those are many. A course has about 850 of them, and every
// separate draw costs a phone's processor time. Each thing stays in the scene as
// it was, only not drawn. As soon as one moves, hides or changes, it is taken out
// of the shared mesh and drawn by itself again, so nothing else has to know.
// Tested by tests/still.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
// The largest thing taken, the triangles from which a group is halved, the smallest
// part it is halved into, and how many things make a parent worth keeping.
const MOST=3000,HEAVY=6000,CELL=20,CROWD=40
// Our own shader code that places its pattern in the world, not on the shape.
const worldly=/^(plain)?((planks|pools)[\d.,e-]+)*(grain[\d.,-]+(true|false)|photo[\d.]+,[\d.]+,(true|false),(true|false))$/
const triangles=g=>(g.index?.count??g.attributes.position.count)/3
// Whether it needs to know where each corner is in a picture. `photo` hides its own.
const pictured=m=>Object.hasOwn(m,'onBeforeCompile')&&/photo/.test(m.customProgramCacheKey())||Object.values(m).some(v=>v?.isTexture&&!v.isCubeTexture)
function fits(o){
 const m=o.material,g=o.geometry,a=g?.attributes
 if(!o.isMesh||o.isInstancedMesh||o.isBatchedMesh||o.isSkinnedMesh||Array.isArray(m)||!o.layers.mask||!o.frustumCulled||o.renderOrder)return false
 if(o.customDepthMaterial||o.customDistanceMaterial||Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onAfterRender'))return false
 if(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial&&!m.isMeshBasicMaterial)return false
 if(m.transparent||m.transmission||!m.visible||m.wireframe||m.displacementMap)return false
 if(Object.hasOwn(m,'onBeforeCompile')&&!worldly.test(m.customProgramCacheKey()))return false
 if(!a.position||!a.normal||a.tangent||a.uv1||g.userData.coarser||Object.keys(g.morphAttributes).length||g.drawRange.start||g.drawRange.count!==Infinity)return false
 if(Object.keys(a).some(k=>!['position','normal','uv','color'].includes(k)))return false
 if(m.vertexColors&&!a.color)return false
 return triangles(g)<=MOST
}
const seen=(o,root)=>{for(let p=o;p!==root;p=p.parent)if(!p||!p.visible)return false;return true}
const box=new T.Box3(),ball=new T.Sphere(),v=new T.Vector3(),normal=new T.Matrix3(),local=new T.Matrix4()
// The corners a shape really uses, and its triangles in terms of those. Pieces of
// a large mesh (cull.js) share the corners of the whole.
function corners({index,attributes:{position:p}}){
 if(!index)return {use:Uint32Array.from({length:p.count},(_,i)=>i),turn:Uint32Array.from({length:p.count},(_,i)=>i)}
 const place=new Map(),use=[]
 const turn=Uint32Array.from(index.array,v=>{let k=place.get(v);if(k===undefined){place.set(v,k=use.length);use.push(v)}return k})
 return {use,turn}
}
function merge(list,root){
 const {mesh:first}=list[0],{material}=first,shapes=new Map()
 let total=0,count=0
 for(const {mesh:{geometry:g}} of list){
   if(!shapes.has(g))shapes.set(g,corners(g))
   total+=shapes.get(g).use.length;count+=shapes.get(g).turn.length
 }
 const uv=pictured(material)?new Float32Array(total*2):null
 const size=material.vertexColors?first.geometry.attributes.color.itemSize:0
 const P=new Float32Array(total*3),N=new Float32Array(total*3),C=size?new Float32Array(total*size):null
 const index=total>65535?new Uint32Array(count):new Uint16Array(count),back=new T.Matrix4().copy(root.matrixWorld).invert()
 let at=0,from=0
 box.makeEmpty()
 for(const item of list){
   const {mesh}=item,g=mesh.geometry,{position:p,normal:n,uv:t,color:c}=g.attributes,{use,turn}=shapes.get(g)
   local.multiplyMatrices(back,mesh.matrixWorld);normal.getNormalMatrix(local)
   for(let i=0;i<use.length;i++){
     const from=use[i],to=at+i
     v.fromBufferAttribute(p,from).applyMatrix4(local);box.expandByPoint(v);v.toArray(P,to*3)
     v.fromBufferAttribute(n,from).applyMatrix3(normal).normalize().toArray(N,to*3)
     if(uv){uv[to*2]=t.getX(from);uv[to*2+1]=t.getY(from)}
     for(let k=0;k<size;k++)C[to*size+k]=c.getComponent(from,k)
   }
   // A mirrored shape turns its triangles around.
   const mirrored=local.determinant()<0
   for(let i=0;i<turn.length;i++)index[from+i]=at+turn[mirrored?i-i%3+2-i%3:i]
   item.from=from;item.count=turn.length
   at+=use.length;from+=turn.length
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3))
 if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2))
 if(C)g.setAttribute('color',new T.BufferAttribute(C,size))
 g.setIndex(new T.BufferAttribute(index,1))
 g.boundingBox=box.clone();g.boundingSphere=box.getBoundingSphere(new T.Sphere())
 const whole=new T.Mesh(g,material)
 whole.name='still';whole.castShadow=first.castShadow;whole.receiveShadow=first.receiveShadow
 root.add(whole);whole.updateWorldMatrix(false,false)
 return whole
}
// Parts of a group that are worth leaving out of the picture on their own.
function halve(list){
 let size=0,x0=Infinity,x1=-x0,z0=x0,z1=x1
 for(const o of list){size+=o.size;x0=Math.min(x0,o.x);x1=Math.max(x1,o.x);z0=Math.min(z0,o.z);z1=Math.max(z1,o.z)}
 const wide=x1-x0>z1-z0,middle=wide?(x0+x1)/2:(z0+z1)/2
 if(size<HEAVY||Math.max(x1-x0,z1-z0)<CELL)return [list]
 const side=o=>(wide?o.x:o.z)<middle
 return [...halve(list.filter(side)),...halve(list.filter(o=>!side(o)))]
}
// For a finished course that already has its graphics level (applyScene).
export function gatherStill(scene){
 scene.updateMatrixWorld(true)
 const levels=new Map(scene.userData.scenery),groups=new Map(),ids=new Map(),id=o=>ids.get(o)??(ids.set(o,ids.size),ids.size-1)
 for(const top of [...scene.children]){
   const list=[]
   top.traverseVisible(o=>{if(fits(o)&&seen(o,scene))list.push(o)})
   // A large part of the course that is hidden as a whole keeps its own.
   const root=list.length>CROWD?top:scene
   for(const mesh of list){
     const {geometry:g,material:m}=mesh
     g.boundingSphere??g.computeBoundingSphere()
     ball.copy(g.boundingSphere).applyMatrix4(mesh.matrixWorld)
     if(pictured(m)&&!g.attributes.uv)continue
     const key=[id(root),id(m),levels.has(mesh),mesh.castShadow,mesh.receiveShadow,m.vertexColors&&g.attributes.color.itemSize,ball.radius>CELL].join()
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push({mesh,root,x:ball.center.x,z:ball.center.z,size:triangles(g)})
   }
 }
 const still=scene.userData.still=[]
 for(const list of [...groups.values()].flatMap(halve)){
   if(list.length<2)continue
   const whole=merge(list,list[0].root)
   const own=levels.get(list[0].mesh)
   if(own)scene.userData.scenery.push([whole,own])
   for(const item of list){
     const {mesh}=item
     Object.assign(item,{whole,at:mesh.matrixWorld.clone(),shape:mesh.geometry,corners:mesh.geometry.attributes.position.version,mask:mesh.layers.mask})
     mesh.layers.mask=0
     still.push(item)
   }
 }
}
const changed=({mesh,root,whole,at,shape,corners})=>mesh.geometry!==shape||shape.attributes.position.version!==corners||mesh.material!==whole.material||mesh.castShadow!==whole.castShadow||mesh.receiveShadow!==whole.receiveShadow||!mesh.matrixWorld.equals(at)||!seen(mesh,root)
// Once a frame, before drawing.
export function releaseMoved(scene){
 const still=scene.userData.still
 if(!still)return
 let kept=0
 for(const item of still){
   if(!changed(item)){still[kept++]=item;continue}
   const {mesh,whole,from,count,mask}=item,{index}=whole.geometry
   mesh.layers.mask=mask
   // Triangles without a surface draw nothing.
   index.array.fill(index.array[from],from,from+count)
   index.addUpdateRange(from,count);index.needsUpdate=true
 }
 still.length=kept
}
