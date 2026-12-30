// Other drivers' vehicles from further away, in far fewer draws. A vehicle has
// about 100 parts and most are plain: one color, no picture. Those that hang on
// the same moving piece become one mesh here, which keeps the color, gloss and
// metal of each part in its corners. crowd.js decides when. The parts themselves
// stay as they are, only not drawn. Tested by tests/crowd.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
import {soil,soiled} from './muck.js'
const finish=(side,dirt)=>{
 const m=new T.MeshStandardMaterial({vertexColors:true,side})
 m.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 finishAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float both=floor(color.a*65535.+.5);finishAt=vec2(floor(both/256.),mod(both,256.))/255.;')
   s.fragmentShader='varying vec2 finishAt;\n'+s.fragmentShader
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=finishAt.x;')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=finishAt.y;')
 }
 m.customProgramCacheKey=()=>'bundle'
 if(dirt)soil(m)
 return m
}
const finishes=new Map([T.FrontSide,T.DoubleSide].flatMap(side=>[false,true].map(dirt=>[side+','+dirt,finish(side,dirt)])))
const finishFor=m=>finishes.get(m.side+','+soiled(m))
// Shaders of their own say more than a bundle can. The fine grain of the dirt
// bike's plastic cannot be seen from away, and dirt the bundle has too.
const NONE=new T.Material().customProgramCacheKey()
const simple=m=>[NONE,'nettlewasp-grain'].includes(m.customProgramCacheKey().replace(/muck$/,''))
// One of each, for the loading screen: rivals join when a race is already open.
export function bundleSamples(){
 const g=new T.PlaneGeometry(.01,.01),n=g.attributes.position.count
 g.setAttribute('color',new T.BufferAttribute(new Uint16Array(n*4),4,true));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(n*4).fill(127),4,true))
 return [...finishes.values()].map(m=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o})
}
const lit=m=>m.emissiveIntensity>0&&m.emissive.r+m.emissive.g+m.emissive.b>0
// Bolts and lugs, drawn many times over. More corners than this stay as they are.
const REPEATED=24000
const copies=mesh=>mesh.isInstancedMesh?mesh.count:1
function plain(mesh){
 const m=mesh.material
 return mesh.visible&&(!mesh.isInstancedMesh||mesh.count>0&&mesh.count*mesh.geometry.attributes.position.count<REPEATED&&!mesh.geometry.attributes.color)&&!mesh.isBatchedMesh&&!mesh.isSkinnedMesh&&!mesh.morphTargetInfluences?.length&&!mesh.renderOrder&&
   m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&finishFor(m)&&!m.transparent&&!m.alphaTest&&m.visible&&!m.flatShading&&!m.wireframe&&m.envMapIntensity===1&&
   !lit(m)&&!Object.values(m).some(v=>v?.isTexture)&&
   simple(m)&&
   (!m.vertexColors||mesh.geometry.attributes.color)&&mesh.geometry.attributes.normal
}
const look=m=>({r:m.color.r,g:m.color.g,b:m.color.b,rough:m.roughness,metal:m.metalness})
const same=(m,{r,g,b,rough,metal})=>m.color.r===r&&m.color.g===g&&m.color.b===b&&m.roughness===rough&&m.metalness===metal&&!m.transparent&&m.visible
// Corners between two pauses.
const AT_ONCE=4000
const v=new T.Vector3(),one=new T.Matrix4()
const byte=n=>Math.round(Math.min(1,Math.max(0,n))*255),word=n=>Math.round(Math.min(1,Math.max(0,n))*65535)
// Where the copies are, and their colors.
const changes=new WeakMap()
const edits=mesh=>mesh.isInstancedMesh?mesh.count+','+mesh.instanceMatrix.version+','+(mesh.instanceColor?.version??-1):''
// Finds corners that are alike. `row` holds what makes one, as whole numbers, and
// `find` returns the number of the first one like it.
export function createTable(width,most){
 const size=2**Math.ceil(Math.log2(Math.max(8,most*1.6))),slots=new Int32Array(size).fill(-1),kept=new Int32Array(most*width),row=new Int32Array(width)
 let count=0
 return {row,get count(){return count},find(){
   let h=0
   for(let i=0;i<width;i++){h=Math.imul(h^row[i],0x9e3779b1);h^=h>>>15}
   for(let at=h&size-1;;at=at+1&size-1){
     const k=slots[at]
     if(k<0){slots[at]=count;kept.set(row,count*width);return count++}
     let i=0
     while(i<width&&kept[k*width+i]===row[i])i++
     if(i===width)return k
   }
 }}
}
// The corners of all parts of a group, once for every level of detail: 24 bytes
// each. Roughness and metal share the fourth number of the color.
function* gather(list){
 // Its own, because several vehicles are joined at the same time.
 const box=new T.Box3(),normal=new T.Matrix3()
 let corners=0
 for(const part of list){
   // Only those that a level uses, and one for all that are the same.
   const {position:p,normal:n,color:c}=part.full.attributes,to=new Int32Array(p.count).fill(-1),tint=part.mesh.material.vertexColors&&c
   let used=0,steps=0
   for(const {index} of part.shapes){
     if(!index){to.fill(-2);used=p.count;break}
     for(let i=0;i<index.count;i++){const c=index.getX(i);if(to[c]===-1){to[c]=-2;used++}}
     yield
   }
   const table=createTable(tint?9:6,used),row=new Float32Array(table.row.buffer)
   for(let i=0;i<p.count;i++){
     if(to[i]===-1)continue
     // Adding 0 turns -0 into 0.
     row[0]=p.getX(i)+0;row[1]=p.getY(i)+0;row[2]=p.getZ(i)+0;row[3]=n.getX(i)+0;row[4]=n.getY(i)+0;row[5]=n.getZ(i)+0
     if(tint){row[6]=c.getX(i);row[7]=c.getY(i);row[8]=c.getZ(i)}
     to[i]=table.find()
     if(++steps%AT_ONCE===0)yield
   }
   part.from=corners;part.corners=table.count;part.to=to
   corners+=part.corners*copies(part.mesh)
   yield
 }
 const P=new Float32Array(corners*3),N=new Int8Array(corners*4),C=new Uint16Array(corners*4)
 for(const {mesh,full:g,to,from,corners:size} of list){
   const {position:p,normal:n,color}=g.attributes,m=mesh.material,tint=m.vertexColors&&color,shade=mesh.instanceColor,whole=mesh.matrix.clone(),finish=byte(m.roughness)*256+byte(m.metalness),done=new Uint32Array(size)
   for(let copy=0;copy<copies(mesh);copy++){
     const at=whole.clone(),first=from+copy*size
     if(mesh.isInstancedMesh){mesh.getMatrixAt(copy,one);at.multiply(one)}
     normal.getNormalMatrix(at)
     for(let c=0;c<p.count;c++){
       if(c%AT_ONCE===AT_ONCE-1)yield
       if(to[c]<0||done[to[c]]===copy+1)continue
       done[to[c]]=copy+1
       const k=first+to[c]
       v.fromBufferAttribute(p,c).applyMatrix4(at);box.expandByPoint(v);v.toArray(P,k*3)
       v.fromBufferAttribute(n,c).applyMatrix3(normal).normalize()
       N[k*4]=Math.round(v.x*127);N[k*4+1]=Math.round(v.y*127);N[k*4+2]=Math.round(v.z*127)
       C[k*4]=word(m.color.r*(tint?color.getX(c):shade?shade.getX(copy):1));C[k*4+1]=word(m.color.g*(tint?color.getY(c):shade?shade.getY(copy):1));C[k*4+2]=word(m.color.b*(tint?color.getZ(c):shade?shade.getZ(copy):1))
       C[k*4+3]=finish
     }
     if(copy%16===15)yield
   }
   yield
 }
 return {attributes:{position:new T.BufferAttribute(P,3),normal:new T.BufferAttribute(N,4,true),color:new T.BufferAttribute(C,4,true)},corners,box,sphere:box.getBoundingSphere(new T.Sphere())}
}
// The triangles of one level.
function* weave(list,{corners},shapes){
 let count=0
 for(const {mesh} of list){const s=shapes.get(mesh);if(s)count+=(s.shape.index?.count??s.shape.attributes.position.count)*copies(mesh)}
 const index=corners>65535?new Uint32Array(count):new Uint16Array(count)
 let first=0
 for(const {mesh,to,from,corners:size} of list){
   const s=shapes.get(mesh);if(!s)continue
   const {index:turn,attributes:{position}}=s.shape,n=turn?.count??position.count
   for(let copy=0;copy<copies(mesh);copy++){
     let mirrored=mesh.matrix.determinant()<0
     if(mesh.isInstancedMesh){mesh.getMatrixAt(copy,one);mirrored=mirrored!==one.determinant()<0}
     const start=from+copy*size
     for(let i=0;i<n;i++){
       // A mirrored part turns its triangles around.
       const j=mirrored?i-i%3+2-i%3:i,c=turn?turn.getX(j):j
       index[first+i]=start+to[c]
       if(i%AT_ONCE===AT_ONCE-1)yield
     }
     first+=n
     if(copy%16===15)yield
   }
   yield
 }
 return index
}
// Takes some 50 ms in all, so it pauses after every part and the caller shares it
// out over frames. The last step returns the bundle, still without any level.
// `parts`: {mesh, full, shapes}, full: its shape close up, shapes: those that the
// levels will use, which share its corners. `count`: how many levels there will be.
export function* createBundle(parts,moving,count=2){
 const groups=new Map(),members=[]
 for(const {mesh,full,shapes} of parts){
   if(moving.has(mesh)||!plain(mesh))continue
   mesh.updateMatrix()
   const dirty=soiled(mesh.material)
   members.push({mesh,at:mesh.matrix.clone(),material:mesh.material,dirty,edits:edits(mesh),full})
   const key=mesh.parent.id+','+mesh.material.side+','+dirty
   if(!groups.has(key))groups.set(key,{list:[],levels:[],parent:mesh.parent,material:finishFor(mesh.material)})
   groups.get(key).list.push({mesh,full,shapes})
 }
 const all=[...groups.values()],looks=new Map(members.map(({material:m})=>[m,look(m)])),inside=new Set(members.map(o=>o.mesh)),ready=new Set()
 for(const group of all)group.whole=yield* gather(group.list)
 return {
   has:mesh=>inside.has(mesh),
   ready:k=>ready.has(k),
   // `shapes`: mesh to {shape, cast} for all it shows at this level.
   *make(k,shapes){
     for(const {list,levels,whole,parent,material} of all){
       const index=yield* weave(list,whole,shapes)
       if(!index.length)continue
       const g=new T.BufferGeometry()
       for(const [name,a] of Object.entries(whole.attributes))g.setAttribute(name,a)
       g.setIndex(new T.BufferAttribute(index,1));g.boundingBox=whole.box;g.boundingSphere=whole.sphere
       const o=levels[k]=new T.Mesh(g,material)
       o.userData.bundle=true;o.receiveShadow=true;o.visible=false
       o.castShadow=list.some(p=>shapes.get(p.mesh)?.cast)
       parent.add(o)
     }
     ready.add(k)
     if(ready.size===count)for(const {list} of all)for(const part of list)part.to=part.shapes=null
   },
   // null: none.
   show(k){for(const {levels} of all)levels.forEach((o,i)=>o.visible=i===k)},
   // Whether it still shows what is there.
   current(){
     let fine=true
     for(const o of members){
       const {mesh}=o
       // It moves, blinks or lights up, and will again.
       if(!mesh.visible||lit(o.material)||!mesh.matrix.equals(o.at)){moving.add(mesh);fine=false}
       else if(!mesh.parent||mesh.material!==o.material||soiled(o.material)!==o.dirty||mesh.userData.crowd.full!==o.full||edits(mesh)!==o.edits||!same(o.material,looks.get(o.material))){
         // Once is a new build or new paint. What keeps changing stays out, or all
         // is joined again and again, which costs more than it saves.
         const times=(changes.get(mesh)??0)+1
         changes.set(mesh,times);if(times>2)moving.add(mesh)
         fine=false
       }
     }
     return fine
   },
   dispose(){for(const {levels} of all)levels.forEach(o=>{o.removeFromParent();o.geometry.dispose()})}
 }
}
