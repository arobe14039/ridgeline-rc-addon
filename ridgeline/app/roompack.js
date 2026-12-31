// The Kitchen's room: walls, furniture, food and the courses along the walls. It is modelled for the Unreal version and
// comes ready made: tools/kitchen-room cuts it into squares of 48 metres, each in four versions by distance, and packs it.
// kitchen-room.bin holds three of them, for every device. The finest one, kitchen-room-fine.bin, comes later and only on
// High and Ultra. Three materials draw it all: the room's own light (roomshade.js), 32 surfaces laid on from three
// sides (food, cloth, wood, yarn), and one picture with everything printed.
import * as T from 'three'
import {MeshoptDecoder as meshopt} from './meshopt.js'
import {picture} from './scans.js'
import {isLean} from './pictures.js'
import {noise} from './weather.js'
import shade from './roomshade.js'
// Far versions have fewer corners, and some faces keep only the normals of their neighbours round an edge. Shaded with those,
// a face is all speckle. Where a normal lies nearly in the face itself, the face's own direction is used.
export const TRUE=(n,at,least='.15')=>`{vec3 own=cross(dFdx(${at}),dFdy(${at}));float size0=length(own);if(size0>0.){own/=size0;if(abs(dot(${n},own))<${least})${n}=own;}}`
const loaded=new Map()
// Reads a pack: {cells:[{f: family, o: corner, k: steps in a metre, s: ball, l: versions}], ...}
export function loadRoom(file){
 if(!loaded.has(file)){
   const job=Promise.all([globalThis.boot.data(file),meshopt.ready]).then(([b])=>{const size=new DataView(b).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,size)));job.here={...head,at:4+size,buffer:b};return job.here})
   loaded.set(file,job);job.catch(()=>loaded.delete(file))
 }
 return loaded.get(file)
}
// From how far each coarser version is used on High, metres from the edge of its square.
const FROM=[16,60,150]
function shape(pack,cell,v){
 const n=v.n,raw=new Uint8Array(n*16),wide=n>65535,src=([at,long])=>new Uint8Array(pack.buffer,pack.at+at,long)
 meshopt.decodeGltfBuffer(raw,n,16,src(v.v),'ATTRIBUTES')
 const index=new (wide?Uint32Array:Uint16Array)(v.i);meshopt.decodeGltfBuffer(new Uint8Array(index.buffer),v.i,wide?4:2,src(v.x),'TRIANGLES')
 const P=new Uint16Array(n*4),N=new Int8Array(n*4),C=new Uint8Array(n*4),w=new Uint32Array(raw.buffer),p=new Uint32Array(P.buffer),q=new Uint32Array(N.buffer),c=new Uint32Array(C.buffer)
 for(let i=0,j=0;i<n;i++){p[i*2]=w[j++];p[i*2+1]=w[j++];q[i]=w[j++];c[i]=w[j++]}
 const g=new T.BufferGeometry(),at=new T.BufferAttribute(P,4)
 // The fourth number of a place is what it is made of.
 g.setAttribute('position',at);g.setAttribute('more',at);g.setAttribute('normal',new T.BufferAttribute(N,4,true))
 if(cell.f==='print')g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(C.buffer),2,true));else g.setAttribute('paint',new T.BufferAttribute(C,4,true))
 g.setIndex(new T.BufferAttribute(index,1))
 const [x,y,z,r]=cell.s,o=cell.o,k=cell.k;g.boundingSphere=new T.Sphere(new T.Vector3((x-o[0])*k,(y-o[1])*k,(z-o[2])*k),(r+.6)*k)
 g.boundingBox=new T.Box3().setFromBufferAttribute(at)
 return g
}
// ---- Materials ---------------------------------------------------------------------
const vertexShader=`
attribute vec4 more,paint;varying vec3 at,facing,tint;varying float kind;uniform float time;
#include <fog_pars_vertex>
void main(){
 kind=more.w/256.;tint=paint.rgb*paint.rgb;
 vec4 p=modelMatrix*vec4(position,1.);
 // Curtains breathe a little.
 if(kind>7.5&&kind<8.5)p.xyz+=normal*sin(time*.9+p.y*.09+(p.x+p.z)*.13)*.5*smoothstep(50.,8.,p.y);
 at=p.xyz;facing=normalize(mat3(modelMatrix)*normal);
 vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;
 // Far corners stay in the picture beyond the end of the camera's range.
 gl_Position.z=min(gl_Position.z,gl_Position.w*.99995);
 #include <fog_vertex>
}`
// The surfaces: color (128 is the paint as it is) and height, roughness, light inside.
let tiles=null
export function surfaces(){
 if(tiles)return tiles
 const S=256,make=()=>{const t=new T.DataArrayTexture(new Uint8Array(4*32).fill(128),1,1,32);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
 tiles={tint:{value:make()},data:{value:make()}}
 const fill=image=>{const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0)
   for(const [k,u] of [tiles.tint,tiles.data].entries()){const all=new Uint8Array(S*S*4*32);for(let t=0;t<32;t++)all.set(x.getImageData(t%8*S,k*1024+(t>>3)*S,S,S).data,t*S*S*4)
     const old=u.value,n=make();n.image={data:all,width:S,height:S,depth:32};n.needsUpdate=true;u.value=n;old.dispose()}
   c.width=c.height=0}
 const image=globalThis.boot.texture('room-tiles.webp');image.complete&&image.naturalWidth?fill(image):image.addEventListener('load',()=>fill(image),{once:true})
 return tiles
}
// Height of each surface's relief as a part of its size.
const RELIEF=[.004,.0025,.02,.034,.007,.004,.016,.012,.009,.006,.014,.0016,.012,.014,.009,.011,.008,.011,.034,.009,.008,.0015,.012,.004,.006,.010,.0014,.003,.004,.034,.036,.004]
export function surfaced(material=new T.MeshStandardMaterial({roughness:1})){
 material.onBeforeCompile=s=>{
   const t=surfaces();s.uniforms.tintTiles=t.tint;s.uniforms.dataTiles=t.data
   s.vertexShader='attribute vec4 more,paint;varying vec4 vPaint;varying vec3 vPlace,vWay;varying float vMade;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPaint=vec4(paint.rgb*paint.rgb,paint.a);vMade=more.w/2048.;vPlace=(modelMatrix*vec4(position,1.)).xyz;vWay=mat3(modelMatrix)*normal;')
   s.fragmentShader='varying vec4 vPaint;varying vec3 vPlace,vWay;varying float vMade;uniform mediump sampler2DArray tintTiles,dataTiles;vec3 madeOf;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   float layer=clamp(floor(vMade+.004),0.,31.),size=max(vPaint.a*vPaint.a*63.5,.05);
   vec3 way=normalize(vWay);${TRUE('way','vPlace')}vec3 wide=pow(abs(way),vec3(5.));wide/=wide.x+wide.y+wide.z;wide=max(wide-.03,0.);wide/=wide.x+wide.y+wide.z;
   vec3 spot=vPlace/size;
   vec3 tone=texture(tintTiles,vec3(spot.zy,layer)).rgb*wide.x+texture(tintTiles,vec3(spot.xz,layer)).rgb*wide.y+texture(tintTiles,vec3(spot.xy,layer)).rgb*wide.z;
   madeOf=texture(dataTiles,vec3(spot.zy,layer)).rgb*wide.x+texture(dataTiles,vec3(spot.xz,layer)).rgb*wide.y+texture(dataTiles,vec3(spot.xy,layer)).rgb*wide.z;
   diffuseColor.rgb=min(tone*2.*vPaint.rgb,1.);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(madeOf.g*(vMade-layer)/.49,.12,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   ${TRUE('normal','vViewPosition')}
   #if defined(STANDARD)&&defined(ROOM_RELIEF)
   {float relief[32]=float[32](${RELIEF.map(v=>v.toFixed(4)).join()});float near=1.-smoothstep(16.,34.,-vViewPosition.z*-1.);
    if(near>0.){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float h=madeOf.r*relief[int(layer)]*size*near,hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;
     normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));}}
   #endif`)
 }
 material.customProgramCacheKey=()=>'room surfaces'
 return material
}
// ---- Into the scene ----------------------------------------------------------------
// Returns {material, update(time), lamps}. `oak`: the material of the worktops along the walls.
export function placeRoom(scene,{oak}){
 const pack=loaded.get('kitchen-room.bin')?.here
 if(!pack){console.error('The Kitchen room is missing');return {update(){},lamps:[]}}
 const v3=a=>new T.Vector3(...a),time={value:0},dusk={value:0},lamps=pack.lamps.map(l=>[v3(l.slice(0,3)),new T.Color().setRGB(...l.slice(3))])
 const room=new T.ShaderMaterial({fog:true,vertexShader,fragmentShader:shade,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),low:{value:new T.Color().setRGB(...pack.low)},high:{value:new T.Color().setRGB(...pack.high)},sun:{value:v3(pack.sun)},time,Dusk:dusk,noise,
   lampAt:{value:lamps.map(l=>l[0])},lampColor:{value:lamps.map(l=>l[1])},pane:{value:pack.panes.map(p=>new T.Vector4(...p))}}})
 const food=surfaced();food.defines={...food.defines,ROOM_RELIEF:''}
 const print=new T.MeshStandardMaterial({map:picture('scan-room-color.webp',true),roughness:.5});print.map.userData.detail=2
 const glass=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.08,depthWrite:false})
 const kinds={room,food,print,glass},near=[]
 for(const cell of pack.cells){
   const steps=cell.l.map(v=>v?shape(pack,cell,v):undefined),first=steps.findIndex(Boolean);if(first<0)continue
   const mesh=new T.Mesh(steps[first],kinds[cell.f]);mesh.name=cell.f==='room'?'room':'room '+cell.f
   mesh.position.fromArray(cell.o);mesh.scale.setScalar(1/cell.k);mesh.updateMatrix();mesh.matrixAutoUpdate=false
   mesh.userData.whole=true;mesh.receiveShadow=cell.f!=='glass'&&cell.f!=='room';mesh.castShadow=cell.f==='food'
   // What is too small to be drawn far away is not drawn there.
   mesh.userData.steps={shapes:[null,...steps],from:FROM};if(cell.f==='glass')mesh.renderOrder=2
   mesh.userData.key=cell.f+cell.o;mesh.updateMatrixWorld();mesh.userData.box=steps[first].boundingBox.clone().applyMatrix4(mesh.matrixWorld);near.push(mesh);scene.add(mesh)
 }
 const t=pack.oak,n=t.length/8,g=new T.BufferGeometry(),pick=(a,w)=>new T.BufferAttribute(Float32Array.from({length:n*w},(_,i)=>t[(i/w|0)*8+a+i%w]),w)
 g.setAttribute('position',pick(0,3));g.setAttribute('normal',pick(3,3));g.setAttribute('uv',pick(6,2));const tops=new T.Mesh(g,oak);tops.receiveShadow=tops.castShadow=true;tops.name='wall worktops';scene.add(tops)
 return {material:room,food,print,lamps,panes:pack.panes,dusk,update(t,at){time.value=t;if(at&&t>3&&!isLean())refine(at)}}
 // High and Ultra: the finest shape of what is close by, one square a frame. What is left behind is given back.
 let fine=null,asked=false,turn=0
 function refine(at){
   if(!asked){asked=true;loadRoom('kitchen-room-fine.bin').then(p=>{fine=new Map(p.cells.map(c=>[c.f+c.o,c]));fine.pack=p},()=>setTimeout(()=>{asked=false},30000))}
   if(!fine)return
   for(let i=0;i<8;i++){
     const mesh=near[turn=(turn+1)%near.length],{shapes}=mesh.userData.steps,away=mesh.userData.box.distanceToPoint(at)
     if(shapes[0]===null&&away<FROM[0]*2+12){const cell=fine.get(mesh.userData.key);if(cell?.l[0]){shapes[0]=shape(fine.pack,cell,cell.l[0]);return}shapes[0]=shapes[1]}
     else if(shapes[0]&&shapes[0]!==shapes[1]&&away>FROM[0]*2+50&&mesh.geometry!==shapes[0]){shapes[0].dispose();shapes[0]=null}
   }
 }
}
