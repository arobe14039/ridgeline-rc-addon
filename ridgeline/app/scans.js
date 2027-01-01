// Photographed 3D scans from Poly Haven (CC0), packed by tools/pack-scans.mjs.
// scans.bin holds the Backyard's shapes and scans-desert.bin those of Red Rock
// Pass; scan-*.webp hold the surfaces.
import {foldAway} from './debris.js'
import * as T from 'three'
import {picture as paint,isPacked} from './pictures.js'
import {SOFT} from './surface.js'
import {openSolid,roomIsOpen} from './roomsolid.js'
import {loadRoom} from './roompack.js'
import {loadRoamModels,loadJobModels} from './roammodels.js'
import {pots,gardenNames,gardenShape,gardenMaterial} from './gardenkit.js'
const loaded=new Map(),models=new Map()
// Two files can use one name for different things, such as the Backyard's crate
// and the desert's. The course that is being built puts its own on top. The
// Kitchen's files are laid out in another way and read by scanSet().
const file=list=>{for(const [name,model] of list)models.set(name,model)}
const load=name=>globalThis.boot.data(name).then(b=>{
 if(!loaded.has(name)){
   const {head,at,buffer}=read(b)
   loaded.set(name,Object.entries(head).filter(([,model])=>model.parts).map(([id,model])=>[id,{...model,at,buffer,pot:name==='scans.bin'?pots[id]:null}]))
   // Some of the garden's things are built by hand and take the place of a scan.
   if(name==='scans.bin')loaded.set(name,[...loaded.get(name).filter(([id])=>!gardenNames.includes(id)||id in pots),...gardenNames.filter(id=>!(id in pots)).map(id=>[id,{made:id}])])
 }
 file(loaded.get(name))
})
function read(buffer){
 const size=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),at=4+size
 return {head,at,buffer}
}
const pictures=new Map(),materials=new Map(),shapes=new Map()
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
 for(const [name,m] of materials)if(m.map===map||m.normalMap===map)materials.delete(name)
 for(const [name,list] of shapes)if(list.some(({material:m})=>m.map===map||m.normalMap===map))shapes.delete(name)
}
// Seconds on the course's clock. Plants bend in the wind by it.
export const breeze={value:0}
// Light leaves the same from both sides. `up` turns them towards the sky.
// `bend`: how far a plant one unit tall leans, for scans that stand on y = 0.
export function leafy(m,up=0,bend=0){
 m.onBeforeCompile=s=>{
   if(bend){
     s.uniforms.breeze=breeze
     s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       #ifdef USE_INSTANCING
       {vec3 root=instanceMatrix[3].xyz;float tall=max(0.,position.y);
        float gust=.6+.4*sin(breeze*.37+root.x*.03+root.z*.05);
        transformed.xz+=${bend.toFixed(3)}*gust*tall*(vec2(.8,.5)*sin(breeze*1.5+root.x*.21+root.z*.17)+vec2(-.3,.45)*sin(breeze*3.7+root.z*.6+position.x*5.)+.25*vec2(sin(breeze*8.+position.z*30.),cos(breeze*7.+position.x*30.)));}
       #endif`)
   }
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+SOFT('1.',bend?1.1:1.5)).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   normal=normalize(normal*faceDirection+${up.toFixed(2)}*(viewMatrix*vec4(0.,1.,0.,0.)).xyz);`)
 }
 m.customProgramCacheKey=()=>'leafy'+up+'/'+bend
 // Leaves between the lens and the driver's own vehicle fold away.
 return foldAway(m)
}
function surface(p){
 const key=[p.map,p.cut,p.two].join()
 if(!materials.has(key)){
   const m=new T.MeshStandardMaterial({map:p.map?picture('scan-'+p.map+'.webp',true):null,normalMap:p.bumps?picture('scan-'+p.map+'-n.webp'):null,
   roughness:p.rough??.8,metalness:p.metal??0,alphaTest:p.cut?.5:0,side:p.cut||p.two?T.DoubleSide:T.FrontSide,color:new T.Color().setScalar(p.cut?1.5:1)})
   materials.set(key,p.cut?leafy(m,0,.07):m)
 }
 return materials.get(key)
}
// Parts of a scan as {geometry, material}. The longest side is 1. The origin
// is under the middle, or at the middle for things that roll or lie about.
export function parts(name){
 const model=models.get(name)
 if(model.made)return [{geometry:gardenShape(model.made),material:gardenMaterial()}]
 const pot=model.pot&&{geometry:gardenShape(name),material:gardenMaterial()}
 if(shapes.has(model))return pot?[pot,...shapes.get(model)]:shapes.get(model)
 const {at,buffer,parts}=model,list=parts.map(p=>{
   const P=new Int16Array(buffer,at+p.p,p.verts*3),N=new Int8Array(buffer,at+p.n,p.verts*3),U=new Uint16Array(buffer,at+p.u,p.verts*2),I=new (p.wide?Uint32Array:Uint16Array)(buffer,at+p.i,p.count),g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(Float32Array.from(P,v=>v/32000),3))
   g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(N,v=>v/127),3))
   g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(U,(v,i)=>p.uv[i%2]+v/65535*p.uv[2+i%2]),2))
   // Thin leaves glow with the light behind them, whichever way they face.
   if(p.cut){const n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i);v.y=Math.abs(v.y)+.9;v.normalize();n.setXYZ(i,v.x,v.y,v.z)}}
   // Of a plant in a pot only what grows out of the soil.
   g.setIndex(new T.BufferAttribute(model.pot&&!p.cut?I.filter((_,i)=>[0,1,2].some(k=>P[I[i-i%3+k]*3+1]>(model.pot.soil+.02)*32000)):I,1))
   return {geometry:g,material:surface(p)}
 })
 shapes.set(model,list)
 return pot?[pot,...list]:list
}
// Runs `fill` once the shapes are here: at once when this course was the first
// one loaded, a moment later after a change of course.
export function whenScanned(fill,name='scans.bin'){loaded.has(name)?(file(loaded.get(name)),fill()):load(name).then(fill).catch(e=>console.error('Scans unavailable',e))}
// Unpacks the shapes a course needs before it is built, so that they are part
// of its scenery from the start: simple shading on Low, split where large.
export const scansFor=course=>Promise.allSettled((globalThis.boot.parcels?.[course]??[]).map(name=>name==='kitchen-solid.bin'?roomIsOpen()||globalThis.boot.data(name).then(openSolid):/^kitchen-(room|ways|larder)/.test(name)?loadRoom(name):name==='roam-kitchen.bin'?loadJobModels():name.startsWith('roam-')?loadRoamModels():load(name)))
// Highest point of a scan once it stands at a place, for what sits on top.
export function peak(name,{x,y,z,s,a=0,rx=0,rz=0}){
 const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,a,rz,'YXZ')),new T.Vector3(s,s,s)),v=new T.Vector3(),best=new T.Vector3(0,-1e9,0)
 for(const {geometry} of parts(name))for(let i=0;i<geometry.attributes.position.count;i++)if(v.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(m).y>best.y)best.copy(v)
 return best.toArray()
}
// Copies of a scan standing about: [{x, y, z, s, a, rx, rz}], s is the longest side.
const SQUARE=48
export function stand(scene,name,places,{shadow=true}={}){
 const o=new T.Object3D(),tone=new T.Color();o.rotation.order='YXZ'
 // One mesh for each square of the course, so what is out of view is not drawn.
 const squares=new Map()
 for(const place of places){
   const key=Math.floor(place.x/SQUARE)+','+Math.floor(place.z/SQUARE)
   squares.get(key)?.push(place)??squares.set(key,[place])
 }
 return parts(name).flatMap(({geometry,material})=>[...squares.values()].map(places=>{
   const mesh=new T.InstancedMesh(geometry,material,places.length)
   places.forEach(({x,y,z,s,a=0,rx=0,rz=0,tint},i)=>{o.position.set(x,y,z);o.rotation.set(rx,a,rz);o.scale.setScalar(s);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(places.some(p=>p.tint))mesh.setColorAt(i,tone.set(tint??0xffffff))})
   mesh.castShadow=shadow;mesh.receiveShadow=true;scene.add(mesh)
   return mesh
 }))
}
// The same as loose pieces for drawDebris, turned and moved into place.
export function loose(name,s,{rx=0,ry=0,rz=0,y=0}={}){
 const m=new T.Matrix4().compose(new T.Vector3(0,y,0),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(s,s,s))
 return parts(name).map(({geometry,material})=>({geometry:geometry.clone().applyMatrix4(m),material}))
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
