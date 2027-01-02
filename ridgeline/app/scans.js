// Photographed 3D scans from Poly Haven (CC0), packed by tools/pack-scans.mjs.
// scans-*.bin hold the shapes and scan-*.webp the surfaces.
import * as T from 'three'
import {picture as paint,isPacked} from './pictures.js'
import {openSolid,roomIsOpen} from './roomsolid.js'
import {loadRoom} from './roompack.js'
import {loadRoamModels,loadJobModels} from './roammodels.js'
const pictures=new Map()
// Scans keep the glTF convention: the picture's first row is v = 0. Kept apart
// for each kind, because a change of graphics level changes which one is used.
// The labels of nearly everything on sale are in these two pictures.
const labels=file=>/^scan-(larder|kitchen)-color\./.test(file)
const kindOf=file=>isPacked(file)?'packed ':''
export function picture(file,color=false){
 const key=kindOf(file)+file
 if(!pictures.has(key)){
   const map=paint(file,{color,flip:false,sharp:4,fine:labels(file)?2:1})
   pictures.set(key,map)
   map.addEventListener('dispose',()=>forget(key,map))
 }
 return pictures.get(key)
}
// Freed with its course: let go of everything that would keep it in memory. What
// is still drawn holds its own references.
function forget(key,map){
 if(pictures.get(key)===map)pictures.delete(key)
}
// Unpacks the shapes a course needs before it is built, so that they are part
// of its scenery from the start: simple shading on Low, split where large.
export const scansFor=course=>Promise.allSettled((globalThis.boot.parcels?.[course]??[]).map(name=>name==='kitchen-solid.bin'?roomIsOpen()||globalThis.boot.data(name).then(openSolid).then(()=>globalThis.boot.spent(name)):/^kitchen-(room|ways|larder)/.test(name)?loadRoom(name):name==='roam-kitchen.bin'?loadJobModels():name.startsWith('roam-')?loadRoamModels():globalThis.boot.data(name)))
function read(buffer){
 const size=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),at=4+size
 return {head,at,buffer}
}
// ---- Shared sets ------------------------------------------------------------------
// Scans that share one picture merge into one mesh, however many there are.
// Written by tools/build-kitchen-scans.mjs, in game units, standing on y = 0.
function unpack(buffer){
 const {head,at}=read(buffer),shapes=new Map()
 for(const [id,{size,vertices:n,indices,p,n:q,u,c,i}] of Object.entries(head)){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(buffer,at+p,n*3),(v,k)=>v/32767*size[k%3]),3))
   g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(new Int8Array(buffer,at+q,n*3),v=>v/127),3))
   g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(new Uint16Array(buffer,at+u,n*2),v=>v/65535),2))
   // Models of tools/wares are painted on their corners, stored as square roots.
   if(c!==undefined)g.setAttribute('color',new T.BufferAttribute(Float32Array.from(new Uint8Array(buffer,at+c,n*3),v=>(v/255)**2),3))
   g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,at+i,indices),1))
   shapes.set(id,g)
 }
 return shapes
}
// `ready` resolves to the shapes by id. The material can be used before that.
export function scanSet(name,{relief=true}={}){
 const at=part=>picture('scan-'+name+'-'+part+'.webp',part==='color'),gloss=at('gloss')
 if(labels('scan-'+name+'-color.webp'))at('color').userData.detail=1.5
 const material=new T.MeshStandardMaterial({map:at('color'),normalMap:relief?at('relief'):null,roughnessMap:gloss,metalnessMap:gloss,roughness:1,metalness:1,vertexColors:true})
 return {material,ready:globalThis.boot.data('scans-'+name+'.bin').then(unpack)}
}
// One geometry from many placed copies: [{id, matrix, tint}].
export function gather(shapes,list){
 let points=0,corners=0
 for(const {id} of list){const g=shapes.get(id);points+=g.attributes.position.count;corners+=g.index.count}
 const pos=new Float32Array(points*3),nor=new Float32Array(points*3),uv=new Float32Array(points*2),col=new Float32Array(points*3).fill(1),index=new Uint32Array(corners)
 const v=new T.Vector3(),m=new T.Matrix3()
 let at=0,k=0
 for(const {id,matrix,tint} of list){
   const g=shapes.get(id),{position:P,normal:N,uv:U,color:C}=g.attributes
   m.getNormalMatrix(matrix);uv.set(U.array,at*2);if(C)col.set(C.array,at*3)
   for(let i=0;i<P.count;i++){
     v.fromBufferAttribute(P,i).applyMatrix4(matrix).toArray(pos,(at+i)*3)
     v.fromBufferAttribute(N,i).applyMatrix3(m).normalize().toArray(nor,(at+i)*3)
     if(tint){const k=(at+i)*3;col[k]*=tint.r;col[k+1]*=tint.g;col[k+2]*=tint.b}
   }
   for(let i=0;i<g.index.count;i++)index[k++]=at+g.index.array[i]
   at+=P.count
 }
 const out=new T.BufferGeometry()
 for(const [name,data,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])out.setAttribute(name,new T.BufferAttribute(data,n))
 out.setIndex(new T.BufferAttribute(index,1))
 return out
}
