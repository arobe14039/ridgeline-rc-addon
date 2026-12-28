// What a vehicle picks up on the way: mud in the Backyard, flour in the Kitchen.
// It builds up from the sills, on top of the paint, and comes off again.
import * as T from './node_modules/three/build/three.module.js'
import {noise} from './weather.js'
export const muck={value:0},muckAt={value:new T.Vector3()}
const tint={value:new T.Color()},coated=new WeakSet()
const kinds={mud:[.105,.058,.028],flour:[.86,.78,.72]}
let on=null
export function washTruck(){muck.value=0}
// Only one course is driven on at a time. Nothing is carried over to another.
export function pickUp(kind){
 if(kind===on)return
 on=kind;muck.value=0;tint.value.setRGB(...kinds[kind])
}
export function coat(rig){
 // Joined parts (bundle.js) have materials of their own, with and without this.
 rig.p.traverse(o=>{if(o.isMesh&&!o.userData.bundle&&o.material?.isMeshStandardMaterial&&!o.material.transparent)soil(o.material)})
}
export const soiled=m=>coated.has(m)
export function soil(m){
   if(coated.has(m))return
   coated.add(m)
   const before=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.onBeforeCompile=(s,gl)=>{
     before.call(m,s,gl)
     Object.assign(s.uniforms,{muck,muckAt,muckTint:tint,muckNoise:noise})
     s.vertexShader='varying vec3 muckLocal;varying float muckHigh;uniform vec3 muckAt;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       muckLocal=position;muckHigh=(modelMatrix*vec4(position,1.)).y-muckAt.y;`)
     s.fragmentShader='varying vec3 muckLocal;varying float muckHigh;uniform float muck;uniform vec3 muckTint;uniform sampler2D muckNoise;float muckCover=0.;\n'+s.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
       float muckSpot=texture2D(muckNoise,muckLocal.xz*.31+muckLocal.y*.23).r*.6+texture2D(muckNoise,muckLocal.zy*1.3+.4).r*.4;
       muckCover=smoothstep(.0,.16,muck*1.25-.8*smoothstep(-.5,.9,muckHigh)-(1.-muckSpot)*.75+.04*muck)*step(.01,muck);
       diffuseColor.rgb=mix(diffuseColor.rgb,muckTint*(.7+.7*muckSpot),muckCover*.94);`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(roughnessFactor,.5+.4*muckSpot,muckCover);`)
       .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
       metalnessFactor*=1.-muckCover;`)
   }
   m.customProgramCacheKey=()=>key+'muck'
   m.needsUpdate=true
}
