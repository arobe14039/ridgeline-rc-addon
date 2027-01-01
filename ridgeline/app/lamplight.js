// The small lamps of the Kitchen in its evening: over the dinner table, along the worktops and The High Line, round the
// Helter-Skelter, at the Crumb Bowl and so on (lampdata.js, from the Unreal version). Eighty real lights would be far too many
// for a phone, so what they shed is added up once in a coarse box of 4 m cells: how much arrives, and from where. Every
// surface then looks up one place in it, whatever the number of lamps. By day it costs nothing.
import * as T from './node_modules/three/build/three.module.js'
import {lamps} from './lampdata.js'
const CELL=4,LOW=[-144,-30,-200],SIZE=[97,27,96],MOST=8
// Lux into light: one that fits what the moon gives, .95 lux in Unreal.
const LUX=.3
let box=null
// The sum as a picture: red, green, blue the way to the light, alpha the square root of its strength.
export function lampBox(){
 if(box)return box
 const [W,H,D]=SIZE,sum=new Float32Array(W*H*D*4)
 for(const [x,y,z,candela,reach] of lamps){
   const from=[x,y,z].map((v,i)=>Math.max(0,Math.ceil((v-reach-LOW[i])/CELL-.5))),to=[x,y,z].map((v,i)=>Math.min(SIZE[i]-1,Math.floor((v+reach-LOW[i])/CELL-.5)))
   for(let k=from[2];k<=to[2];k++)for(let j=from[1];j<=to[1];j++)for(let i=from[0];i<=to[0];i++){
     const dx=x-LOW[0]-(i+.5)*CELL,dy=y-LOW[1]-(j+.5)*CELL,dz=z-LOW[2]-(k+.5)*CELL,d2=dx*dx+dy*dy+dz*dz,far=d2/(reach*reach);if(far>=1)continue
     const edge=(1-far*far)**2,lux=candela*edge/(d2+6),l=Math.sqrt(d2)||1,at=(i+W*(j+H*k))*4
     sum[at]+=lux*dx/l;sum[at+1]+=lux*dy/l;sum[at+2]+=lux*dz/l;sum[at+3]+=lux
   }
 }
 const data=new Uint8Array(sum.length)
 for(let i=0;i<sum.length;i+=4){const all=sum[i+3]
   for(let k=0;k<3;k++)data[i+k]=Math.round(127.5+127.5*(all?sum[i+k]/all:0))
   data[i+3]=Math.round(255*Math.min(1,Math.sqrt(all*LUX/MOST)))}
 box=new T.Data3DTexture(data,W,H,D);box.minFilter=box.magFilter=T.LinearFilter;box.unpackAlignment=1;box.needsUpdate=true
 return box
}
// What arrives at p on a surface that faces n. Cells are four metres, so p is asked a little before the surface.
const code=`uniform mediump sampler3D lampBox;
vec3 lampLight(vec3 p,vec3 n){
 vec4 l=texture(lampBox,(p+n*1.5-vec3(${LOW.map(v=>v.toFixed(1))}))/vec3(${SIZE.map(v=>(v*CELL).toFixed(1))}));
 return vec3(1.,.72,.42)*(l.a*l.a*${MOST}.*(.3*(1.-length(l.rgb*2.-1.)*.6)+max(0.,dot(n,l.rgb*2.-1.))*.8));
}
`
// scene: whose materials get it. rooms: those that work out their own light. Call it when everything stands.
export function lampLight(scene,rooms){
 const night={value:0},map={value:null},done=new Set(rooms)
 for(const m of rooms){
   m.uniforms.lampBox=map;m.uniforms.lampNight=night
   m.fragmentShader=m.fragmentShader.replace('void main(){',()=>'uniform float lampNight;\n'+code+'void main(){').replace(' c=c*light+',()=>' if(lampNight>0.)light+=lampLight(at,n)*lampNight;\n c=c*light+')
 }
 scene.traverse(o=>{for(const m of [o.material].flat()){
   if(!m||done.has(m)||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial))continue
   done.add(m);const before=Object.hasOwn(m,'onBeforeCompile')?m.onBeforeCompile:null,key=Object.hasOwn(m,'customProgramCacheKey')||before?m.customProgramCacheKey():''
   m.onBeforeCompile=(s,gl)=>{
     before?.call(m,s,gl);s.uniforms.lampBox=map;s.uniforms.lampNight=night
     s.fragmentShader='uniform float lampNight;\n'+code+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     if(lampNight>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*lampLight(cameraPosition-vViewPosition*mat3(viewMatrix),inverseTransformDirection(normal,viewMatrix))*lampNight;`)
   }
   m.customProgramCacheKey=()=>key+' lamplight'
 }})
 // The box is added up when somebody asks for the evening first.
 map.value=new T.Data3DTexture(new Uint8Array([128,128,128,0]),1,1,1);map.value.needsUpdate=true
 return value=>{if(value&&map.value!==box)map.value=lampBox();night.value=value*value*(3-2*value)}
}
