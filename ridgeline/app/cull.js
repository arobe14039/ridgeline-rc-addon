// Cuts large meshes into squares, so that what is out of view, or outside the
// shadow, is not drawn. The pieces share the vertices of the whole and look
// exactly the same.
import * as T from './node_modules/three/build/three.module.js'
// Pieces of a geometry by where each triangle's middle is, x and z.
export function divide(geometry,cell){
 const p=geometry.attributes.position
 const a=geometry.index?.array??Uint32Array.from({length:p.count},(_,i)=>i),P=p.array,squares=new Map(),count=a.length/3,of=new Uint32Array(count),sizes=[]
 for(let i=0;i<count;i++){
   const [u,v,w]=[a[i*3]*3,a[i*3+1]*3,a[i*3+2]*3]
   const key=Math.floor((P[u]+P[v]+P[w])/3/cell)*4096+Math.floor((P[u+2]+P[v+2]+P[w+2])/3/cell)
   let n=squares.get(key)
   if(n===undefined){squares.set(key,n=sizes.length);sizes.push(0)}
   of[i]=n;sizes[n]+=3
 }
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
// Replaces a mesh that stands still by its pieces. Works before and after the
// graphics level has been applied to the scene.
export function split(mesh,cell){
 const pieces=divide(mesh.geometry,cell)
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
 for(const o of large)split(o,cell)
}

// Ground made by tiles() in world.js, with fewer triangles far away: every
// second or fourth vertex, while the rim keeps them all so that no gap opens
// between two tiles. Each camera picks its own level as the tile is drawn.
// across: cells in a row of the whole ground, side: cells in a tile.
const FROM=[0,28,52],SLIP=.0016
export function thinGround(mesh,across,side=60){
 const g=mesh.geometry,P=g.attributes.position.array,full=g.index.array,first=full[0],wide=across+1,at=(r,c)=>first+r*wide+c,y=(r,c)=>P[at(r,c)*3+1]
 const levels=[[0,full.length,0]],all=[full];let total=full.length
 for(const s of [2,4]){
   const list=[]
   let slip=0
   for(let r=0;r<side;r+=s)for(let c=0;c<side;c+=s){
     for(let i=0;i<=s;i++)for(let j=0;j<=s;j++){
       const u=i/s,v=j/s,flat=(y(r,c)*(1-u)+y(r+s,c)*u)*(1-v)+(y(r,c+s)*(1-u)+y(r+s,c+s)*u)*v
       slip=Math.max(slip,Math.abs(y(r+i,c+j)-flat))
     }
     const rim=[c===0,r+s===side,c+s===side,r===0]
     if(!rim.some(Boolean)){const a=at(r,c),b=at(r+s,c),d=at(r+s,c+s),e=at(r,c+s);list.push(a,b,e,b,d,e);continue}
     const round=[],mid=at(r+s/2,c+s/2)
     for(let k=0;k<4;k++)for(let i=0;i<s;i+=rim[k]?1:s)round.push([at(r+i,c),at(r+s,c+i),at(r+s-i,c+s),at(r,c+s-i)][k])
     round.forEach((v,i)=>list.push(mid,v,round[(i+1)%round.length]))
   }
   levels.push([total,list.length,slip]);all.push(new full.constructor(list));total+=list.length
 }
 const joined=new full.constructor(total);let n=0
 for(const part of all){joined.set(part,n);n+=part.length}
 g.setIndex(new T.BufferAttribute(joined,1));g.setDrawRange(0,full.length)
 // tiles() gives every tile room for a tall cliff. This one is measured.
 const box=new T.Box3(),spot=new T.Vector3()
 for(const i of full)box.expandByPoint(spot.fromArray(P,i*3))
 const ball=g.boundingSphere=box.getBoundingSphere(new T.Sphere());ball.radius+=.5
 const pick=camera=>{
   const d=Math.max(0,spot.setFromMatrixPosition(camera.matrixWorld).distanceTo(ball.center)-side*.3*.71)
   let k=2
   while(k&&(d<FROM[k]||levels[k][2]>d*SLIP))k--
   g.setDrawRange(levels[k][0],levels[k][1])
 }
 // The shadow must fall from the same shape the camera sees.
 mesh.onBeforeRender=(gl,scene,camera)=>pick(camera)
 mesh.onBeforeShadow=(gl,object,camera)=>pick(camera)
}
