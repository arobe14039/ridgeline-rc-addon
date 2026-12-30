// Four graphics levels. Physics, network rates and the interface never change.
import * as T from './node_modules/three/build/three.module.js'
import {rich,density} from './weather.js'
import {trimShadow} from './cull.js'
export {order} from './device.js'

// pixels: budget for the 3D buffer. adaptive: lowest scale when frames run slow.
// shadow: map size relative to each light's own, reach: how far shadows spread.
// texture: longest side of a picture on the graphics card.
// crowd: how much is drawn of other drivers' vehicles, see crowd.js.
// ground: from how far the ground is drawn with coarser versions, see distance.js.
// relief: distance factor for fine surface detail. range: desert detail distance.
export const levels={
 low:{name:'Low',note:'For very old computers. Simple lighting, no shadows, lowest resolution.',
  ratio:.75,pixels:960*540,adaptive:.6,shadow:0,post:false,simple:true,relief:0,particles:.35,range:18,texture:1024,ground:[14,40],
  crowd:{near:6,far:16,least:.012,cast:.4}},
 medium:{name:'Medium',note:'For laptops and phones. Adds shadows and reflections.',
  ratio:1,pixels:1600*900,adaptive:.65,shadow:.5,post:false,simple:false,relief:0,particles:.7,range:32,texture:2048,ground:[24,60],
  crowd:{near:8,far:22,least:.008,cast:.4}},
 high:{name:'High',note:'For most desktops. Adds depth of field, glow and surface detail.',
  ratio:1.6,pixels:3840*2160,adaptive:.625,shadow:1,post:true,simple:false,relief:1,particles:1,range:52,texture:4096,ground:[55,130],crowd:{near:15,far:45,least:.004,cast:.2},
  taps:{occlusion:10,bokeh:20,shafts:14}},
 ultra:{name:'Ultra',note:'For powerful graphics cards. Highest resolution, widest shadows and longest views.',
  ratio:2.5,supersample:1.5,pixels:3840*2160,adaptive:.625,shadow:4096,reach:true,post:true,simple:false,relief:2,particles:2,range:95,texture:8192,ground:[1e9,1e9],crowd:{near:34,far:90,least:.002,cast:.1},
  taps:{occlusion:20,bokeh:44,shafts:28}}
}
// What three or four players on one screen get of a level. The processor sets their
// pace: it prepares every view by itself. Each has half the lines, so everything
// that depends on distance starts at half of it and looks the same.
const shared=new Map()
export function share(q,players){
 if(players<3)return q
 if(!shared.has(q))shared.set(q,{...q,particles:q.particles*.7,range:q.range*.7,ground:q.ground.map(n=>n*.55),
   crowd:{near:q.crowd.near*.5,far:q.crowd.far*.5,least:q.crowd.least*2,cast:q.crowd.cast*1.5,joined:true}})
 return shared.get(q)
}
// "laptop" was the only reduced setting before 1.30.0.
export const parse=value=>Object.hasOwn(levels,value??'')?value:value==='laptop'?'low':'high'

export function pixelRatio(q,device,area,split){
 const wanted=Math.max(q.supersample??0,device)
 return Math.min(wanted,q.supersample?q.ratio:split?Math.min(q.ratio,1.2):q.ratio,Math.sqrt(q.pixels/area))
}

// Low swaps scenery to per-vertex-cheap diffuse shading. Vehicles, ropes and
// other moving parts are added after a course loads and keep their materials.
const plain=new WeakMap()
function simplify(m){
 if(plain.has(m))return plain.get(m)
 const a=new T.MeshLambertMaterial({map:m.map,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity,
  depthWrite:m.depthWrite,side:m.side,vertexColors:m.vertexColors,flatShading:m.flatShading,emissiveIntensity:m.emissiveIntensity,reflectivity:0,
  polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits})
 // Shared color objects follow later changes. Bare metal has no diffuse color, so
 // a large sheet of it can name what it looks like with `userData.plain`.
 a.color=m.userData.plain??m.color;a.emissive=m.emissive;a.emissiveMap=m.emissiveMap??null
 if(m.onBeforeCompile!==T.Material.prototype.onBeforeCompile){
   a.onBeforeCompile=m.onBeforeCompile
   const key=m.customProgramCacheKey()
   a.customProgramCacheKey=()=>'plain'+key
 }
 plain.set(m,a)
 return a
}
// A material on both a plain mesh and a repeated one needs two programs, and three.js
// looks the right one up again at every change, about 0.03 ms each time. This gives
// the repeated ones a material of their own that follows every change of the first.
const doubles=new WeakMap()
let doubleIds=1e9
function double(m){
 if(!doubles.has(m)){
   const o=Object.create(m,{id:{value:doubleIds++},uuid:{value:T.MathUtils.generateUUID()},_listeners:{value:undefined,writable:true}})
   m.addEventListener('dispose',()=>o.dispose())
   doubles.set(m,o)
 }
 return doubles.get(m)
}
function separate(list){
 const plain=new Set(list.filter(([o])=>!o.isInstancedMesh).map(([,m])=>m))
 for(const item of list)if(item[0].isInstancedMesh&&plain.has(item[1])&&!item[1].transparent)item[1]=double(item[1])
 return list
}
export function applyScene(scene,q){
 const scenery=scene.userData.scenery??=(()=>{
   const list=[]
   scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)list.push([o,o.material])})
   return separate(list)
 })()
 for(const [mesh,material] of scenery)mesh.material=q.simple?simplify(material):material
 scene.traverse(o=>{
   if(!o.isLight||!o.shadow)return
   const s=o.shadow
   trimShadow(o)
   s.full??={size:s.mapSize.x,normalBias:s.normalBias,near:s.camera.near,edge:s.camera.right}
   if(!q.shadow){s.map?.dispose();s.map=null;return}
   const {size:own,normalBias,near,edge}=s.full,c=s.camera
   const size=q.shadow>1?q.shadow:Math.round(own*q.shadow)
   const wide=q.reach?Math.max(26,edge*1.4):edge
   if(s.mapSize.x===size&&c.right===wide)return
   // Texels may only grow the bias, never shrink it below the tuned value.
   s.normalBias=normalBias*Math.max(1,wide/edge*own/size)
   c.left=c.bottom=-wide;c.right=c.top=wide;c.near=q.reach?-60:near
   c.updateProjectionMatrix()
   s.mapSize.set(size,size)
   s.map?.dispose();s.map=null
 })
}
// three.js scales anything over its texture limit down as it uploads it, so the
// limit doubles as the budget of a level. Pictures already on the card that the
// new limit treats differently are sent again.
export function limitTextures(gl,limit,roots=[]){
 const {capabilities}=gl
 capabilities.realTextureSize??=capabilities.maxTextureSize
 const next=Math.min(capabilities.realTextureSize,limit),old=capabilities.maxTextureSize
 if(next===old)return
 capabilities.maxTextureSize=next
 const seen=new Set()
 for(const root of roots)root.traverse(o=>{
   for(const m of o.material?[o.material].flat():[])for(const map of Object.values(m))
     if(map?.isTexture&&!map.isRenderTargetTexture&&map.image&&!seen.has(map)){
       seen.add(map)
       if(Math.max(map.image.width,map.image.height)>Math.min(old,next))map.dispose()
     }
 })
}
// Sends a picture to the graphics card. `userData.detail`: how many times the
// limit one may take that would lose its lettering. Only matters on Low.
export function sendTexture(gl,map){
 const {capabilities}=gl,limit=capabilities.maxTextureSize,detail=map.userData.detail??1
 if(limit<=1024)capabilities.maxTextureSize=Math.min(capabilities.realTextureSize??limit,limit*detail)
 try{gl.initTexture(map)}finally{capabilities.maxTextureSize=limit}
}
// It also reports each one. Those reports are not news here.
T.setConsoleFunction((type,message,...rest)=>{
 if(type==='warn'&&String(message).includes('Texture has been resized'))return
 console[type]?.(message,...rest)
})
export function applyGlobals(gl,q){
 gl.shadowMap.enabled=q.shadow>0
 rich.value=q.relief
 density.value=q.particles
}
