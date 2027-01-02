// The Kitchen's room: walls, furniture, food and the courses along the walls. It is modelled for the Unreal version and
// comes ready made: tools/kitchen-room cuts it into squares of 48 metres, each in four versions by distance, and packs it.
// kitchen-room.bin holds three of them, for every device. The finest one, kitchen-room-fine.bin, comes later and only on
// High and Ultra. Three materials draw it all: the room's own light (roomshade.js), 32 surfaces laid on from three
// sides (food, cloth, wood, yarn), and one picture with everything printed.
// kitchen-ways.bin holds the two ways of the same make: Crumbtown Express under the table and the mouse's den and tunnel
// behind the walls, kitchen-larder.bin the pantry behind the red door. They have lamps of their own, the six strongest for each square.
import * as T from 'three'
import {MeshoptDecoder as meshopt} from './meshopt.js'
import {picture} from './scans.js'
import {isLean} from './pictures.js'
import {noise,rich} from './weather.js'
import shade from './roomshade.js'
import surface from './roomsurface.js'
import {LARDER} from './roomsolid.js'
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
// What is printed or woven on the ways: a picture each, and whether it repeats.
const PICTURES={crown:{},signs:{},paper:{},cloth:{again:true},'pic-mouseseventies':{again:true},'pic-mousearcade':{again:true},'pic-mousepaper':{again:true},'pic-mouseart':{},'pic-pantryart':{}}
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
 if(cell.f==='print'||cell.f in PICTURES){const u=new Uint16Array(C.buffer);g.setAttribute('uv',PICTURES[cell.f]?.again?new T.BufferAttribute(Float32Array.from(u,v=>v*64/65535),2):new T.BufferAttribute(u,2,true))}else g.setAttribute('paint',new T.BufferAttribute(C,4,true))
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
// Lamps of a square on the ways, [x,y,z,candela,reach,r,g,b] each, and the dark of closed rooms: inside the counter's
// cupboards, and wherever the mouse lives. Works on any material that light falls on.
const LAMPS=6
function lamplit(material,lamps,hole){
 const before=Object.hasOwn(material,'onBeforeCompile')?material.onBeforeCompile:null,key=before?material.customProgramCacheKey():''
 const at=Array.from({length:LAMPS},(_,i)=>new T.Vector4(...lamps[i]?.slice(0,3)??[0,-999,0],lamps[i]?.[4]??1)),color=Array.from({length:LAMPS},(_,i)=>{const l=lamps[i];return l?new T.Vector3(l[5],l[6],l[7]).multiplyScalar(l[3]):new T.Vector3()})
 material.onBeforeCompile=s=>{
   before?.(s);s.uniforms.wayAt={value:at};s.uniforms.wayColor={value:color}
   s.vertexShader='varying vec3 waySpot,wayFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwaySpot=(modelMatrix*vec4(position,1.)).xyz;wayFace=mat3(modelMatrix)*normal;')
   s.fragmentShader=`varying vec3 waySpot,wayFace;uniform vec4 wayAt[${LAMPS}];uniform vec3 wayColor[${LAMPS}];\n`+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float dark=${hole?'1.':'smoothstep(58.,52.,waySpot.x)*smoothstep(-58.,-52.,waySpot.x)*smoothstep(-1.,-2.,waySpot.y)'};
    reflectedLight.directDiffuse*=1.-dark;reflectedLight.directSpecular*=1.-dark;reflectedLight.indirectDiffuse*=1.-${hole?'.72':'.6'}*dark;reflectedLight.indirectSpecular*=1.-.8*dark;
    vec3 face=normalize(wayFace)*(gl_FrontFacing?1.:-1.),sum=vec3(0.);
    for(int i=0;i<${LAMPS};i++){vec3 to=wayAt[i].xyz-waySpot;float d2=dot(to,to),far=d2/(wayAt[i].w*wayAt[i].w),edge=clamp(1.-far*far,0.,1.);sum+=wayColor[i]*(edge*edge/(d2+1.)*(.25+.75*max(dot(face,to)*inversesqrt(d2),0.)));}
    reflectedLight.directDiffuse+=diffuseColor.rgb*sum*${GLOW};}`)
 }
 material.customProgramCacheKey=()=>key+(hole?' mouse lamps':' way lamps')
 return material
}
const GLOW='.16'
// The lamps that matter most for a square.
const best=(lamps,[x,y,z,r])=>lamps.map(l=>{const d=Math.max(0,Math.hypot(l[0]-x,l[1]-y,l[2]-z)-r*.6);return [d>l[4]?0:l[3]/(d*d+20),l]}).filter(l=>l[0]).sort((a,b)=>b[0]-a[0]).slice(0,LAMPS).map(l=>l[1])
// The room's shader with the surfaces of the Unreal version (roomsurface.js) in place of its plainer ones. What glows and what
// lies outside the windows stays. Unreal counts in centimetres with z up. From High on the relief bends the light too.
const painted=shade.replace('void main(){',()=>surface+'void main(){').replace(' if(kind<.5){}',()=>` int made=int(floor(kind+.5));
 if(made!=5&&made!=6){
  vec3 P=at.xzy*100.,N=n.xzy,Px=dFdx(P),Py=dFdy(P),Nx=dFdx(N),Ny=dFdy(N);vec4 s=roomColor(P,N,Px,Py,Nx,Ny,tint,kind);c=s.rgb;gloss=clamp(1.15-2.1*s.a,0.,1.);
  if(rich>1.5&&distance(at,cameraPosition)<60.){vec3 L=roomSlope(P,N,Px,Py,Nx,Ny,tint,kind).xzy;L-=dot(L,n)*n;n=normalize(n-L*min(1.,1.5/max(length(L),.001)));}
 }else if(kind<.5){}`)
// ---- Into the scene ----------------------------------------------------------------
const all=pack=>pack.cells.map(cell=>[pack,cell])
// Returns {material, update(time), lamps}. `oak`: the material of the worktops along the walls.
export function placeRoom(scene,{oak}){
 const pack=loaded.get('kitchen-room.bin')?.here
 if(!pack){console.error('The Kitchen room is missing');return {update(){},lamps:[]}}
 const v3=a=>new T.Vector3(...a),time={value:0},dusk={value:0},lamps=pack.lamps.map(l=>[v3(l.slice(0,3)),new T.Color().setRGB(...l.slice(3))])
 const room=new T.ShaderMaterial({fog:true,vertexShader,fragmentShader:painted,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),low:{value:new T.Color().setRGB(...pack.low)},high:{value:new T.Color().setRGB(...pack.high)},sun:{value:v3(pack.sun)},time,Dusk:dusk,noise,rich,
   lampAt:{value:lamps.map(l=>l[0])},lampColor:{value:lamps.map(l=>l[1])},pane:{value:pack.panes.map(p=>new T.Vector4(...p))}}})
 const food=surfaced();food.defines={...food.defines,ROOM_RELIEF:''}
 const print=new T.MeshStandardMaterial({map:picture('scan-room-color.webp',true),roughness:.5});print.map.userData.detail=2
 const glass=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.08,depthWrite:false})
 const kinds={room,food,print,glass,crown:new T.MeshStandardMaterial({map:picture('scan-room-crown.webp',true),roughness:.55})},near=[]
 const ways=['kitchen-ways','kitchen-larder'].map(f=>loaded.get(f+'.bin')?.here).filter(Boolean),wayLamps=Object.assign({},...ways.map(w=>w.lamps)),groups={tunnel:[],hole:[],room:[],pantry:[]},art=new Map(),shown={}
 for(const [from,cell] of [...all(pack),...ways.flatMap(all)]){
   const steps=cell.l.map(v=>v?shape(from,cell,v):undefined),first=steps.findIndex(Boolean);if(first<0)continue
   const mesh=new T.Mesh(steps[first],cell.g?wayMaterial(cell):kinds[cell.f]);mesh.name=cell.f==='room'?'room':'room '+cell.f;groups[cell.g??'room'].push(mesh)
   mesh.position.fromArray(cell.o);mesh.scale.setScalar(1/cell.k);mesh.updateMatrix();mesh.matrixAutoUpdate=false
   mesh.userData.whole=true;mesh.receiveShadow=cell.f!=='glass'&&cell.f!=='room';mesh.castShadow=cell.f==='food'
   // What is too small to be drawn far away is not drawn there.
   mesh.userData.steps={shapes:[null,...steps],from:FROM};if(cell.f==='glass')mesh.renderOrder=2
   mesh.userData.ball=cell.s;mesh.userData.key=(cell.g??'')+cell.f+cell.o;mesh.userData.way=!!cell.g;mesh.updateMatrixWorld();mesh.userData.box=steps[first].boundingBox.clone().applyMatrix4(mesh.matrixWorld);near.push(mesh);scene.add(mesh)
 }
 function wayMaterial(cell){
   const {f,g,s}=cell;if(f==='room'||f==='glass')return kinds[f]
   const lamps=best(wayLamps[g],s)
   if(f==='food'){const m=surfaced();m.defines={...m.defines,ROOM_RELIEF:''};return lamplit(m,lamps,g!=='tunnel')}
   if(f==='cloth')return scene.userData.checked??kinds.print
   if(!art.has(f)){const map=picture('scan-way-'+f.replace('pic-','')+'-color.webp',true);if(PICTURES[f].again)map.wrapS=map.wrapT=T.RepeatWrapping;art.set(f,map)}
   return lamplit(new T.MeshStandardMaterial({map:art.get(f),roughness:.8}),lamps,g!=='tunnel')
 }
 // Under the floor nothing of the room is seen, and from the room nothing of what the mouse has, but for what is close to its two holes.
 function behindWalls(at){
   const inside=at.x>242&&at.z<LARDER.z1,under=at.y<-31||at.x<-143||at.x>243&&!inside,near=under||at.x<-85&&at.z<-130&&at.y<0||at.x>170&&at.z>50&&at.z<140&&at.y<0
   show('hole',near&&!inside);if(!inside)show('room',at.y>-31);show('tunnel',at.y>-31&&!inside)
   // Through the pantry's door only what lies in line with it is seen, from either side.
   for(const name of inside?['pantry','room']:['pantry'])for(const m of groups[name]){const [x,,z,r]=m.userData.ball,own=x>242===inside;let on=!under
     if(on&&!own){const t=(242-at.x)/(x-at.x);on=x+(inside?-r:r)>242===inside||Math.abs(at.z+(z-at.z)*t-LARDER.door)<LARDER.half+4+r*Math.abs(t)}
     m.layers.mask=on?1:0}
   if(inside)shown.room=null
 }
 // By layers, since `visible` belongs to distance.js.
 function show(name,on){if(shown[name]!==on){shown[name]=on;for(const m of groups[name])m.layers.mask=on?1:0}
 }
 const t=pack.oak,n=t.length/8,g=new T.BufferGeometry(),pick=(a,w)=>new T.BufferAttribute(Float32Array.from({length:n*w},(_,i)=>t[(i/w|0)*8+a+i%w]),w)
 g.setAttribute('position',pick(0,3));g.setAttribute('normal',pick(3,3));g.setAttribute('uv',pick(6,2));const tops=new T.Mesh(g,oak);tops.receiveShadow=tops.castShadow=true;tops.name='wall worktops';scene.add(tops)
 // Declared above the return: refine() runs later and needs them set.
 let fine=null,asked=false,turn=0
 return {material:room,food,print,lamps,panes:pack.panes,dusk,update(t,at){time.value=t;if(at)behindWalls(at);if(at&&t>3&&!isLean())refine(at)}}
 // High and Ultra: the finest shape of what is close by, one square a frame. What is left behind is given back.
 function refine(at){
   if(!asked){asked=true;Promise.all(['kitchen-room-fine.bin',...ways.length?['kitchen-ways-fine.bin','kitchen-larder-fine.bin']:[]].map(loadRoom)).then(l=>{fine=new Map(l.flatMap(p=>p.cells.map(c=>[(c.g??'')+c.f+c.o,[p,c]])))},()=>setTimeout(()=>{asked=false},30000))}
   if(!fine)return
   for(let i=0;i<8;i++){
     const mesh=near[turn=(turn+1)%near.length],{shapes}=mesh.userData.steps,away=mesh.userData.box.distanceToPoint(at)
     if(shapes[0]===null&&away<FROM[0]*2+12){const [from,cell]=fine.get(mesh.userData.key)??[];if(cell?.l[0]){shapes[0]=shape(from,cell,cell.l[0]);return}shapes[0]=shapes[1]}
     else if(shapes[0]&&shapes[0]!==shapes[1]&&away>FROM[0]*2+50&&mesh.geometry!==shapes[0]){shapes[0].dispose();shapes[0]=null}
   }
 }
}
