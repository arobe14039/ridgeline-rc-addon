// Other drivers' vehicles from further away, in far fewer draws. A vehicle has
// about 100 parts and most are plain: one color, no picture. Those that hang on
// the same moving piece become one mesh here, which keeps the color, gloss and
// metal of each part in its corners. crowd.js decides when. The parts themselves
// stay as they are, only not drawn. Tested by tests/crowd.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
const finish=side=>{
 const m=new T.MeshStandardMaterial({vertexColors:true,side})
 m.onBeforeCompile=s=>{
   s.vertexShader='attribute vec2 finish;varying vec2 finishAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n finishAt=finish;')
   s.fragmentShader='varying vec2 finishAt;\n'+s.fragmentShader
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=finishAt.x;')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=finishAt.y;')
 }
 m.customProgramCacheKey=()=>'bundle'
 return m
}
const finishes=new Map([T.FrontSide,T.DoubleSide].map(side=>[side,finish(side)]))
// One of each, for the loading screen: rivals join when a race is already open.
export function bundleSamples(){
 const g=new T.PlaneGeometry(.01,.01),n=g.attributes.position.count
 g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('finish',new T.Float32BufferAttribute(new Float32Array(n*2).fill(1),2))
 return [...finishes.values()].map(m=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o})
}
const lit=m=>m.emissiveIntensity>0&&m.emissive.r+m.emissive.g+m.emissive.b>0
function plain(mesh){
 const m=mesh.material
 return mesh.visible&&!mesh.isInstancedMesh&&!mesh.isBatchedMesh&&!mesh.isSkinnedMesh&&!mesh.morphTargetInfluences?.length&&!mesh.renderOrder&&
   m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&finishes.has(m.side)&&!m.transparent&&!m.alphaTest&&m.visible&&!m.flatShading&&!m.wireframe&&m.envMapIntensity===1&&
   !lit(m)&&!Object.values(m).some(v=>v?.isTexture)&&
   // The fine grain of the dirt bike's plastic cannot be seen from here.
   (!Object.hasOwn(m,'onBeforeCompile')||m.customProgramCacheKey()==='kdx-grain')&&
   (!m.vertexColors||mesh.geometry.attributes.color)&&mesh.geometry.attributes.normal
}
const look=m=>({r:m.color.r,g:m.color.g,b:m.color.b,rough:m.roughness,metal:m.metalness})
const same=(m,{r,g,b,rough,metal})=>m.color.r===r&&m.color.g===g&&m.color.b===b&&m.roughness===rough&&m.metalness===metal&&!m.transparent&&m.visible
const v=new T.Vector3(),normal=new T.Matrix3(),box=new T.Box3()
function* join(parts,side){
 let corners=0,count=0
 const list=[]
 for(const {mesh,shape:g} of parts){
   const p=g.attributes.position,at=new Map(),use=[],n=g.index?.count??p.count,turn=new Uint32Array(n)
   for(let i=0;i<n;i++){const c=g.index?g.index.getX(i):i;let k=at.get(c);if(k===undefined){at.set(c,k=use.length);use.push(c)}turn[i]=k}
   corners+=use.length;count+=n
   list.push({mesh,g,use,turn})
   yield
 }
 const P=new Float32Array(corners*3),N=new Float32Array(corners*3),C=new Float32Array(corners*3),F=new Float32Array(corners*2),index=corners>65535?new Uint32Array(count):new Uint16Array(count)
 let from=0,first=0
 box.makeEmpty()
 for(const {mesh,g,use,turn} of list){
   const {position:p,normal:n,color}=g.attributes,m=mesh.material,tint=m.vertexColors&&color
   normal.getNormalMatrix(mesh.matrix)
   use.forEach((c,i)=>{
     const k=from+i
     v.fromBufferAttribute(p,c).applyMatrix4(mesh.matrix);box.expandByPoint(v);v.toArray(P,k*3)
     v.fromBufferAttribute(n,c).applyMatrix3(normal).normalize().toArray(N,k*3)
     C[k*3]=m.color.r*(tint?color.getX(c):1);C[k*3+1]=m.color.g*(tint?color.getY(c):1);C[k*3+2]=m.color.b*(tint?color.getZ(c):1)
     F[k*2]=m.roughness;F[k*2+1]=m.metalness
   })
   // A mirrored part turns its triangles around.
   const mirrored=mesh.matrix.determinant()<0
   for(let i=0;i<turn.length;i++)index[first+i]=from+turn[mirrored?i-i%3+2-i%3:i]
   from+=use.length;first+=turn.length
   yield
 }
 const g=new T.BufferGeometry()
 for(const [name,array,size] of [['position',P,3],['normal',N,3],['color',C,3],['finish',F,2]])g.setAttribute(name,new T.BufferAttribute(array,size))
 g.setIndex(new T.BufferAttribute(index,1))
 g.boundingBox=box.clone();g.boundingSphere=box.getBoundingSphere(new T.Sphere())
 const whole=new T.Mesh(g,finishes.get(side))
 whole.userData.bundle=true;whole.receiveShadow=true
 return whole
}
// Takes some 50 ms in all, so it pauses after every part and the caller shares it
// out over frames. The last step returns the bundle.
// `parts`: {mesh, shape, small, cast}. `small` ones are left out: too small to see.
export function* createBundle(parts,moving){
 const groups=new Map(),members=[]
 for(const part of parts){
   const {mesh}=part
   if(moving.has(mesh)||!plain(mesh))continue
   mesh.updateMatrix()
   members.push({mesh,at:mesh.matrix.clone(),material:mesh.material,full:part.full})
   if(part.small)continue
   const key=mesh.parent.id+','+mesh.material.side
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(part)
 }
 const wholes=[],looks=new Map(members.map(({material:m})=>[m,look(m)])),inside=new Set(members.map(o=>o.mesh))
 for(const list of groups.values()){
   const whole=yield* join(list,list[0].mesh.material.side)
   whole.castShadow=list.some(p=>p.cast);whole.visible=false
   wholes.push(whole)
 }
 wholes.forEach((whole,i)=>[...groups.values()][i][0].mesh.parent?.add(whole))
 return {
   has:mesh=>inside.has(mesh),
   show(on){for(const w of wholes)w.visible=on},
   // Whether it still shows what is there.
   current(){
     let fine=true
     for(const o of members){
       const {mesh}=o
       // It moves, blinks or lights up, and will again.
       if(!mesh.visible||lit(o.material)||!mesh.matrix.equals(o.at)){moving.add(mesh);fine=false}
       else if(!mesh.parent||mesh.material!==o.material||mesh.userData.crowd.full!==o.full)fine=false
     }
     for(const [m,was] of looks)fine&&=same(m,was)
     return fine
   },
   dispose(){for(const w of wholes){w.removeFromParent();w.geometry.dispose()}}
 }
}
