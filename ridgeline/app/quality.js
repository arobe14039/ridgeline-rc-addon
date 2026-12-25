// Four graphics levels. Physics, network rates and the interface never change.
import * as T from './node_modules/three/build/three.module.js'
import {rich,density} from './weather.js'

// pixels: budget for the 3D buffer. adaptive: lowest scale when frames run slow.
// shadow: map size relative to each light's own, reach: how far shadows spread.
// relief: distance factor for fine surface detail. range: desert detail distance.
export const levels={
 low:{name:'Low',note:'For very old computers. Simple lighting, no shadows, lowest resolution.',
  ratio:.75,pixels:960*540,adaptive:.6,shadow:0,post:false,simple:true,relief:0,particles:.35,range:18},
 medium:{name:'Medium',note:'For laptops and phones. Adds shadows and reflections.',
  ratio:1,pixels:1600*900,adaptive:.65,shadow:.5,post:false,simple:false,relief:0,particles:.7,range:32},
 high:{name:'High',note:'For most desktops. Adds depth of field, glow and surface detail.',
  ratio:1.6,pixels:Infinity,adaptive:0,shadow:1,post:true,simple:false,relief:1,particles:1,range:52,
  taps:{occlusion:10,bokeh:20,shafts:14}},
 ultra:{name:'Ultra',note:'For powerful graphics cards. Highest resolution, widest shadows and longest views.',
  ratio:2.5,supersample:1.5,pixels:3840*2160,adaptive:0,shadow:4096,reach:true,post:true,simple:false,relief:2,particles:2,range:95,
  taps:{occlusion:20,bokeh:44,shafts:28}}
}
export const order=Object.keys(levels)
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
 // Shared color objects follow later changes. Bare metal has no diffuse color.
 a.color=m.color;a.emissive=m.emissive;a.emissiveMap=m.emissiveMap??null
 if(Object.hasOwn(m,'onBeforeCompile')){
   a.onBeforeCompile=m.onBeforeCompile
   const key=m.customProgramCacheKey()
   a.customProgramCacheKey=()=>'plain'+key
 }
 plain.set(m,a)
 return a
}
export function applyScene(scene,q){
 const scenery=scene.userData.scenery??=(()=>{
   const list=[]
   scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)list.push([o,o.material])})
   return list
 })()
 for(const [mesh,material] of scenery)mesh.material=q.simple?simplify(material):material
 scene.traverse(o=>{
   if(!o.isLight||!o.shadow)return
   const s=o.shadow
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
export function applyGlobals(gl,q){
 gl.shadowMap.enabled=q.shadow>0
 rich.value=q.relief
 density.value=q.particles
}
