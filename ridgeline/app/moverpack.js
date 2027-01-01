// Draws what moves in the Kitchen (movers.js) from kitchen-room-movers.bin, which tools/kitchen-movers makes. One material
// for all: 32 surfaces laid on from three sides, as in roompack.js but fixed to each thing, and plain colors. Every model has
// up to three shapes by distance, and each shape is one draw, however many stand there. Heads and arms turn in the shader.
import * as T from 'three'
import {MeshoptDecoder as meshopt} from './meshopt.js'
import {loadRoom,surfaced,TRUE} from './roompack.js'
import {picture} from './scans.js'
import {isLean} from './pictures.js'
import {slots,puffs,live,open} from './movers.js'
import {openParts} from './moverparts.js'
const {max,min,hypot}=Math
export const PACK='kitchen-room-movers.bin'
function shape(pack,g,v){
 const raw=new Uint8Array(v.n*16),src=([at,long])=>new Uint8Array(pack.buffer,pack.at+at,long),wide=v.n>65535
 meshopt.decodeGltfBuffer(raw,v.n,16,src(v.v),'ATTRIBUTES')
 const index=new (wide?Uint32Array:Uint16Array)(v.i);meshopt.decodeGltfBuffer(new Uint8Array(index.buffer),v.i,wide?4:2,src(v.x),'TRIANGLES')
 const P=new Float32Array(v.n*3),K=new Uint16Array(v.n),N=new Int8Array(v.n*4),C=new Uint8Array(v.n*4),d=new DataView(raw.buffer)
 for(let i=0,b=0;i<v.n;i++,b+=16){for(let e=0;e<3;e++)P[i*3+e]=d.getUint16(b+e*2,true)/g.k+g.o[e];K[i]=d.getUint16(b+6,true);for(let e=0;e<4;e++){N[i*4+e]=raw[b+8+e];C[i*4+e]=raw[b+12+e]}}
 const o=new T.BufferGeometry(),n=new T.BufferAttribute(N,4,true)
 o.setAttribute('position',new T.BufferAttribute(P,3));o.setAttribute('normal',n);o.setAttribute('limb',n);o.setAttribute('made',new T.BufferAttribute(K,1))
 if(g.f==='print')o.setAttribute('uv',new T.BufferAttribute(new Uint16Array(C.buffer),2,true));else o.setAttribute('paint',new T.BufferAttribute(C,4,true))
 o.setIndex(new T.BufferAttribute(index,1));return o
}
// Heads turn about the neck, arms about the shoulder; an egg's sit wider and lower.
const BEND=`attribute vec4 limb,pose;
vec3 bent(vec3 v,float at){
 float part=floor(limb.w*127./32.+.5);if(part<.5)return v;
 if(part<1.5){float c=cos(pose.x),s=sin(pose.x);return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);}
 vec2 j=(pose.w>1.5?vec2(.832,-.026):pose.w>.5?vec2(1.25,.72):vec2(.5,1.86))*at;float a=pose.z;if(part<2.5){j.x=-j.x;a=-pose.y;}
 float c=cos(a),s=sin(a);v.xy-=j;return vec3(c*v.x-s*v.y+j.x,s*v.x+c*v.y+j.y,v.z);
}
`
const bend=s=>{s.vertexShader=BEND+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=bent(transformed,1.);').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=bent(objectNormal,0.);')}
// Roughness, metal and glow of the plain ones, from 32: matte, gloss, glow, brass, satin, paint, iron, metal, ember, lamp, food, red, green, flame.
const PLAIN=[[.82,0,0],[.22,0,0],[.6,0,1.7],[.36,.8,0],[.5,0,0],[.3,0,0],[.5,.35,0],[.26,1,0],[.5,0,3],[.4,0,1.7],[.55,0,0],[.4,0,1.6],[.4,0,1.6],[1,0,1.5]]
const RELIEF=[.004,.0025,.02,.034,.007,.004,.016,.012,.009,.006,.014,.0016,.012,.014,.009,.011,.008,.011,.034,.009,.008,.0015,.012,.004,.006,.010,.0014,.003,.004,.034,.036,.004]
const clock={value:0}
function solid(){
 const material=new T.MeshStandardMaterial({roughness:1,metalness:1}),tiles={uniforms:{},vertexShader:'',fragmentShader:''}
 // The room's own surfaces, whenever their picture has arrived.
 surfaced().onBeforeCompile(tiles)
 material.onBeforeCompile=s=>{
  s.uniforms.tintTiles=tiles.uniforms.tintTiles;s.uniforms.dataTiles=tiles.uniforms.dataTiles;s.uniforms.clock=clock;bend(s)
  s.vertexShader='attribute vec4 paint;attribute float made;varying vec4 vPaint;varying vec3 vPlace,vWay;varying float vMade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPaint=vec4(paint.rgb*paint.rgb,paint.a);vMade=made/1024.;vPlace=position;vWay=normal;')
  s.fragmentShader='varying vec4 vPaint;varying vec3 vPlace,vWay;varying float vMade;uniform mediump sampler2DArray tintTiles,dataTiles;uniform float clock;vec3 madeOf,plain;float layer,size;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
  layer=floor(vMade+.004);size=max(vPaint.a*vPaint.a*63.5,.05);plain=vec3(0.);madeOf=vec3(.5);
  vec3 way=normalize(vWay);${TRUE('way','vPlace')}vec3 wide=pow(abs(way),vec3(5.));wide/=wide.x+wide.y+wide.z;
  vec3 spot=vPlace/size;float sheet=min(layer,31.);
  vec3 tone=texture(tintTiles,vec3(spot.zy,sheet)).rgb*wide.x+texture(tintTiles,vec3(spot.xz,sheet)).rgb*wide.y+texture(tintTiles,vec3(spot.xy,sheet)).rgb*wide.z;
  madeOf=texture(dataTiles,vec3(spot.zy,sheet)).rgb*wide.x+texture(dataTiles,vec3(spot.xz,sheet)).rgb*wide.y+texture(dataTiles,vec3(spot.xy,sheet)).rgb*wide.z;
  if(layer>31.5){vec3 kinds[${PLAIN.length}]=vec3[${PLAIN.length}](${PLAIN.map(p=>`vec3(${p.map(v=>v.toFixed(2)).join()})`).join()});plain=kinds[int(min(layer-32.,${PLAIN.length-1}.))];diffuseColor.rgb=vPaint.rgb;
   // A flame: hot in the middle, red at its rim, torn open by what rises through it.
   if(layer>44.5){float high=vPaint.r,face=abs(dot(normalize(vNormal),normalize(vViewPosition))),up=clock*2.6;
    float torn=.5+.25*sin(vPlace.x*5.+vPlace.y*3.4-up*2.)+.25*sin(vPlace.z*6.-vPlace.y*4.7+up*2.7+sin(vPlace.x*4.+up));
    float body=face*1.5-(high*.95+.12)*(.35+1.1*torn);if(body<.1)discard;
    diffuseColor.rgb=mix(vec3(.9,.09,.01),mix(vec3(1.,.36,.03),vec3(1.,.78,.3),smoothstep(.45,1.1,body-.25*high)),smoothstep(.1,.45,body));}}
  else diffuseColor.rgb=min(tone*2.*vPaint.rgb,1.);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=layer>31.5?plain.x:clamp(madeOf.g*(vMade-layer)/.49,.12,1.);')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=plain.y;')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=(layer>44.5?diffuseColor.rgb:vPaint.rgb)*plain.z;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  ${TRUE('normal','vViewPosition')}
  if(layer<31.5){float relief[32]=float[32](${RELIEF.map(v=>v.toFixed(4)).join()});float near=1.-smoothstep(10.,24.,vViewPosition.z);
   if(near>0.){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float h=madeOf.r*relief[int(layer)]*size*near,hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;
    normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));}}`)}
 material.customProgramCacheKey=()=>'kitchen movers';return material
}
function printed(){
 const map=picture('scan-train.webp',true);map.flipY=false
 const m=new T.MeshStandardMaterial({map,roughness:.4,alphaTest:.5});m.onBeforeCompile=bend;m.customProgramCacheKey=()=>'kitchen movers print';return m
}
// Steam: soft cards that face whoever looks.
function steam(scene){
 const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1),n=puffs.length,a=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=new T.InstancedBufferAttribute(new Float32Array(n*2),2)
 g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('at',a);g.setAttribute('look',b)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
  vertexShader:'attribute vec4 at;attribute vec2 look;varying vec2 p;varying float thick;\n#include <fog_pars_vertex>\nvoid main(){p=uv*2.-1.;thick=look.x;float c=cos(look.y),s=sin(look.y);vec4 mvPosition=viewMatrix*vec4(at.xyz,1.);mvPosition.xy+=mat2(c,s,-s,c)*position.xy*at.w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader:'varying vec2 p;varying float thick;\n#include <fog_pars_fragment>\nvoid main(){float r=length(p),e=.13*sin(p.x*5.+p.y*3.)+.1*sin(p.y*7.-p.x*2.);float a=thick*smoothstep(1.,.25,r+e);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.74,.66,.72),vec3(1.,.95,.88),.5+.5*p.y),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}'})
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=3;mesh.name='train steam';mesh.userData.whole=true;scene.add(mesh)
 return ()=>{let k=0;for(const p of puffs)if(p[4]>.01){a.array.set([p[0],p[1],p[2],p[3]],k*4);b.array[k*2]=p[4];b.array[k*2+1]=p[5];k++}
  g.instanceCount=k;a.needsUpdate=b.needsUpdate=true}
}
// Places everything in the scene. Returns what to call once a picture, with where the players are.
export function placeMovers(scene){
 const pack=loadRoom(PACK).here;if(!pack){console.error('What moves in the Kitchen is missing');return ()=>{}}
 openParts(pack);open();scene.userData.movers=slots
 const kinds={solid:solid(),print:printed()},depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=bend;depth.customProgramCacheKey=()=>'kitchen movers depth'
 const count=new Map();for(const s of slots)count.set(s.n,(count.get(s.n)??0)+1)
 const models=new Map(),v=new T.Vector3()
 for(const o of pack.models){const n=count.get(o.n);if(!n)continue
  let r=0;const sets=o.g.map(g=>{const levels=[];let last=null
   for(const l of g.l){if(!l){levels.push(last);continue}
    const q=shape(pack,g,l),pose=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);q.setAttribute('pose',pose)
    const mesh=new T.InstancedMesh(q,kinds[g.f],n);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.name=o.n
    mesh.castShadow=!/link|bend|bit|wax|flame|spark/.test(o.n);mesh.receiveShadow=true;mesh.customDepthMaterial=depth;mesh.userData.whole=true;mesh.userData.mover=true
    scene.add(mesh);levels.push(last={mesh,pose})}
   for(let i=levels.length;i--;)levels[i]??=levels[i+1]
   for(const c of [0,1,2])v.setComponent(c,max(Math.abs(g.o[c]),Math.abs(g.b[c])));r=max(r,v.length());return levels})
  models.set(o.n,{sets,r})}
 const list=slots.map(s=>({s,o:models.get(s.n)})).filter(q=>q.o),all=[...models.values()].flatMap(o=>[...new Set(o.sets.flat())]).filter(Boolean),wisps=steam(scene)
 // Which shape: by how large it looks. A phone goes over to the plainer ones sooner.
 const planes=new T.Frustum(),M=new T.Matrix4(),ball=new T.Sphere(),eye=new T.Vector3(),own=scene.onBeforeRender
 scene.onBeforeRender=function(gl,s,camera,...more){
  own?.call(this,gl,s,camera,...more);if(!camera.isPerspectiveCamera)return
  planes.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));eye.setFromMatrixPosition(camera.matrixWorld)
  for(const l of all)l.mesh.count=0
  const k=(isLean()?.6:1)*min(2,1.2/Math.tan(camera.fov*Math.PI/360)*.6)
  for(const {s:q,o} of list){if(!q.shown)continue
   const m=q.m,size=hypot(m[0],m[1],m[2]),r=o.r*size,away=hypot(m[12]-eye.x,m[13]-eye.y,m[14]-eye.z)-r;if(away>q.far*(isLean()?.7:1))continue
   ball.center.set(m[12],m[13],m[14]);ball.radius=r+3;if(!planes.intersectsSphere(ball))continue
   const reach=(3+r)*k,step=away<reach*2.6?0:away<reach*10?1:2
   for(const levels of o.sets){const l=levels[step];if(!l)continue;const i=l.mesh.count++;l.mesh.instanceMatrix.array.set(m,i*16);l.pose.array.set(q.pose,i*4)}}
  for(const l of all){const {mesh,pose}=l;if(mesh.visible=mesh.count>0){mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);mesh.instanceMatrix.needsUpdate=true;pose.clearUpdateRanges();pose.addUpdateRange(0,mesh.count*4);pose.needsUpdate=true}}
 }
 let before=performance.now()
 const step=eyes=>{const now=performance.now();clock.value=now/1000%600;live((now-before)/1000,eyes);before=now;wisps()}
 step([{x:0,y:0,z:0}]);return step
}
