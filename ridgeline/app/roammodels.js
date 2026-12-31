// The things of the free roam games: butter, candies, doily, jam, crown, hat, podium. Made for the Unreal version and packed by
// tools/pack-roam.mjs. One material draws them all: plain paint and metal by corner, and the Kitchen's surfaces (roompack.js)
// where a course has them.
import * as T from 'three'
import {MeshoptDecoder as meshopt} from './meshopt.js'
import {surfaces} from './roompack.js'
const FILE='roam-models.bin'
let shapes=null,job=null
export const loadRoamModels=()=>job??=Promise.all([globalThis.boot.data(FILE),meshopt.ready]).then(([b])=>{
 const size=new DataView(b).getUint32(0,true),{models}=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,size)))
 shapes=Object.fromEntries(models.map(m=>[m.name,m.l.map(l=>shape(b,4+size,m,l))]));return shapes
}).catch(e=>{job=null;throw e})
function shape(buffer,at,m,l){
 const raw=new Uint8Array(l.n*16),index=new Uint16Array(l.i),src=([a,long])=>new Uint8Array(buffer,at+a,long)
 meshopt.decodeGltfBuffer(raw,l.n,16,src(l.v),'ATTRIBUTES');meshopt.decodeGltfBuffer(new Uint8Array(index.buffer),l.i,2,src(l.x),'TRIANGLES')
 const v=new DataView(raw.buffer),P=new Float32Array(l.n*3),N=new Int8Array(l.n*4),C=new Uint8Array(l.n*4),W=new Float32Array(l.n*2)
 for(let i=0;i<l.n;i++){const b=i*16,kind=raw[b+11],w=v.getUint16(b+6,true)
   for(let e=0;e<3;e++){P[i*3+e]=v.getUint16(b+e*2,true)/m.k+m.o[e];N[i*4+e]=v.getInt8(b+8+e)}
   C.set(raw.subarray(b+12,b+16),i*4)
   // First what it is made of, -1 paint and -2 metal, then its gloss or roughness.
   W[i*2]=kind?-kind:Math.floor(w/2048+.004);W[i*2+1]=kind?w/65535:w/2048-W[i*2]}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('paint',new T.BufferAttribute(C,4,true));g.setAttribute('made',new T.BufferAttribute(W,2))
 g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();g.computeBoundingBox()
 return g
}
// Plain grey instead of the surfaces, for courses without them.
const blank=()=>{const t=new T.DataArrayTexture(new Uint8Array(4*32).fill(128),1,1,32);t.needsUpdate=true;return t}
const tint={value:null},data={value:null}
let none=null
export function dressed(kitchen){none??=[blank(),blank()];const s=kitchen?surfaces():null;tint.value=s?s.tint.value:none[0];data.value=s?s.data.value:none[1]}
let stuff=null
export function roamMaterial(){
 if(stuff)return stuff
 dressed(false)
 stuff=new T.MeshStandardMaterial({roughness:1,metalness:1})
 stuff.onBeforeCompile=s=>{
   s.uniforms.tintTiles=tint;s.uniforms.dataTiles=data
   s.vertexShader='attribute vec4 paint;attribute vec2 made;varying vec4 vPaint;varying vec3 vSpot,vWay;varying vec2 vMade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPaint=vec4(paint.rgb*paint.rgb,paint.a);vMade=made;vSpot=position;vWay=normal;')
   s.fragmentShader='varying vec4 vPaint;varying vec3 vSpot,vWay;varying vec2 vMade;uniform mediump sampler2DArray tintTiles,dataTiles;float rough,metal;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   rough=vMade.y;metal=vMade.x<-1.5?1.:0.;
   vec3 tone=vec3(.5);
   if(vMade.x>-.5){
    float layer=floor(vMade.x+.5),size=max(vPaint.a*vPaint.a*63.5,.05);
    vec3 way=normalize(vWay),wide=pow(abs(way),vec3(5.));wide/=wide.x+wide.y+wide.z;vec3 spot=vSpot/size;
    tone=texture(tintTiles,vec3(spot.zy,layer)).rgb*wide.x+texture(tintTiles,vec3(spot.xz,layer)).rgb*wide.y+texture(tintTiles,vec3(spot.xy,layer)).rgb*wide.z;
    float g=texture(dataTiles,vec3(spot.zy,layer)).g*wide.x+texture(dataTiles,vec3(spot.xz,layer)).g*wide.y+texture(dataTiles,vec3(spot.xy,layer)).g*wide.z;
    rough=g*vMade.y/.49;
   }
   diffuseColor.rgb*=min(tone*2.*vPaint.rgb,1.);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rough,.1,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=metal*.8;')
   // Metal catches some light by itself, so that it is never black in a course without a reflection.
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vPaint.rgb*metal*.14;')
 }
 stuff.customProgramCacheKey=()=>'roam things'
 return stuff
}
export const roamShape=(name,step=0)=>shapes?.[name]?.[step]
export function roamModel(name){
 const g=roamShape(name);if(!g)return null
 const o=new T.Mesh(g,roamMaterial());o.name='roam '+name;o.castShadow=o.receiveShadow=true;o.userData.item=true
 return o
}
export function roamCrowd(name,count){
 const g=roamShape(name);if(!g)return null
 const o=new T.InstancedMesh(g,roamMaterial(),count);o.name='roam '+name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.userData.item=true
 return o
}
