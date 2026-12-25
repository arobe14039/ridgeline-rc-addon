// The Backyard renderer: ground, grass, mud, water and everything built to be
// driven over. Shapes come from yard.js, so what you see is what tires touch.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {yardSteps,yardExtent,yardCells,relief,stackAt,soil,lap,laneHalf,liquidAt,wet,splash,splashLevel,scramble,rocks,rockAt,pieces,
 bog,pool,patio,puddles,tyre,hoses,hoseRadius,hill,fence,trees,offYard} from './yard.js'
import {tiles} from './world.js'
import {noise,rich,density} from './weather.js'
import {follow} from './lighting.js'
import {grain,photo} from './surface.js'
import {plant} from './garden.js'
const {sin,cos,PI,abs,max,min,hypot,sqrt,round,exp}=Math,whole=Math.floor
const clock={value:0},press={value:new T.Vector3(0,-99,0)}

// ---- Mud on the paint --------------------------------------------------------------
// Builds up from the sills as the truck wades, and washes off in the pool.
const muck={value:0},muckAt={value:new T.Vector3()},coated=new WeakSet()
export function washTruck(){muck.value=0}
function coat(rig){
 rig.p.traverse(o=>{
   const m=o.material
   if(!o.isMesh||!m?.isMeshStandardMaterial||m.transparent||coated.has(m))return
   coated.add(m)
   const before=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.onBeforeCompile=(s,gl)=>{
     before.call(m,s,gl)
     Object.assign(s.uniforms,{muck,muckAt,muckNoise:noise})
     s.vertexShader='varying vec3 muckLocal;varying float muckHigh;uniform vec3 muckAt;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       muckLocal=position;muckHigh=(modelMatrix*vec4(position,1.)).y-muckAt.y;`)
     s.fragmentShader='varying vec3 muckLocal;varying float muckHigh;uniform float muck;uniform sampler2D muckNoise;float muckCover=0.;\n'+s.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
       float muckSpot=texture2D(muckNoise,muckLocal.xz*.31+muckLocal.y*.23).r*.6+texture2D(muckNoise,muckLocal.zy*1.3+.4).r*.4;
       muckCover=smoothstep(.0,.16,muck*1.25-.8*smoothstep(-.5,.9,muckHigh)-(1.-muckSpot)*.75+.04*muck)*step(.01,muck);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.058,.028)*(.7+.7*muckSpot),muckCover*.94);`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(roughnessFactor,.5+.4*muckSpot,muckCover);`)
       .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
       metalnessFactor*=1.-muckCover;`)
   }
   m.customProgramCacheKey=()=>key+'muck'
   m.needsUpdate=true
 })
}

// ---- Sky ------------------------------------------------------------------------------
// Neighbours' trees and roofs over the fence, on one panorama. The fence hides
// everything lower than about 23 degrees from the ground.
function panorama(rand){
 const W=4096,H=2048,level=H/2,canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,level)
 g.addColorStop(0,'#3f86cf');g.addColorStop(.6,'#8cc0e8');g.addColorStop(1,'#f3e6cc')
 c.fillStyle=g;c.fillRect(0,0,W,level);c.fillStyle='#4a602b';c.fillRect(0,level-150,W,level+150)
 const around=(x,r,draw)=>{for(const wrap of x<r?[0,W]:x>W-r?[0,-W]:[0]){c.save();c.translate(wrap,0);draw();c.restore()}}
 for(let i=0;i<26;i++){
   const x=rand()*W,y=120+rand()*420,size=52+rand()*120
   for(let j=0;j<34;j++){
     const u=x+(rand()-.5)*size*5,v=y+(rand()-.7)*size*(1-abs(u-x)/(size*3.4)),r=size*(.25+rand()*.5)
     const cloud=c.createRadialGradient(u,v,1,u,v,r)
     cloud.addColorStop(0,'#fffdf650');cloud.addColorStop(1,'#fffdf600')
     c.fillStyle=cloud;around(u,r,()=>c.fillRect(u-r,v-r,r*2,r*2))
   }
 }
 for(const [x,w,h,wall,top] of [[520,560,250,'#d8c9b0','#6b5148'],[1960,470,215,'#b9c6cc','#4d5560'],[3240,620,265,'#dccfb8','#7a4b3c']]){
   const y=level-350
   c.fillStyle=wall;c.fillRect(x,y-h*.4,w,h*1.4)
   c.fillStyle=top;c.beginPath();c.moveTo(x-34,y-h*.4);c.lineTo(x+w*.24,y-h);c.lineTo(x+w*.76,y-h);c.lineTo(x+w+34,y-h*.4);c.fill()
   for(const u of [.2,.62]){
     c.fillStyle='#f4efe2';c.fillRect(x+w*u-6,y-h*.24-6,w*.15+12,h*.3+12)
     c.fillStyle='#47596a';c.fillRect(x+w*u,y-h*.24,w*.15,h*.3)
   }
 }
 // Each tree is a heap of leafy clumps, lit from above and dark underneath.
 for(let layer=0;layer<3;layer++)for(let i=0;i<34-layer*5;i++){
   const x=rand()*W,y=level-(170+rand()*(250-layer*50)),size=80+rand()*80,hue=82+rand()*28,shade=12+layer*3+rand()*4
   for(let k=0;k<16;k++){
     const a=rand()*7,d=sqrt(rand())*size,u=x+cos(a)*d*1.15,v=y+sin(a)*d*.85,r=size*(.26+rand()*.22)
     around(u,r*1.2,()=>{for(let j=0;j<46;j++){
       const b=j*2.4+rand(),e=sqrt(j/46)*r,up=-sin(b)*e/r*.6+(y-v)/size*.5
       c.fillStyle='hsl('+(hue-up*10)+' '+(34+up*12)+'% '+(shade+j%4*1.6+max(0,up+.35)*17)+'%)'
       c.beginPath();c.arc(u+cos(b)*e,v+sin(b)*e,2.5+rand()*7,0,7);c.fill()
     }})
   }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.mapping=T.EquirectangularReflectionMapping
 return map
}

export function* backyardSteps(props){
 const scene=new T.Scene()
 let seed=613
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 function paint(w,h,draw){
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   draw(canvas.getContext('2d'),w,h)
   const tex=new T.CanvasTexture(canvas)
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   return tex
 }
 const bumps=(w,h,draw)=>{const tex=paint(w,h,draw);tex.colorSpace=T.NoColorSpace;return tex}
 const image=file=>{
   const source=globalThis.boot.texture(file),tex=new T.Texture(source)
   if(source.complete&&source.naturalWidth)tex.needsUpdate=true
   else source.addEventListener('load',()=>{tex.needsUpdate=true},{once:true})
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
   return tex
 }
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.8,...opts})
 scene.background=panorama(rand)
 scene.fog=new T.FogExp2(0xdfe3d6,.0021)
 scene.environmentIntensity=.62
 scene.userData.studio={sky:0x9cc4ea,ground:0x4a5a2c,ambient:1,panels:[[-2.35,.75,3,3,0xffedc8,42],[.8,1.1,9,5,0xdcecff,2.4]]}
 const sun=new T.DirectionalLight(0xffe3b4,4.6)
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-30,top:30,near:.5,far:130})
 sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0xcfe4ff,0x8a7f4c,.75))
 yield

 // ---- Ground ------------------------------------------------------------------
 const n=yardCells+1,terrain=new T.PlaneGeometry(yardExtent*2,yardExtent*2,yardCells,yardCells).rotateX(-PI/2)
 const {height}=yield* yardSteps(terrain.attributes.position.array)
 const colors=new Float32Array(n*n*3),shade=new T.Color()
 const turf=new T.Color(0x59732c),turf2=new T.Color(0x3f5a22),dirt=new T.Color(0x94663c),dry=new T.Color(0xb98d5c),damp=new T.Color(0x4a2d18),gravel=new T.Color(0xa09584),mud=new T.Color(0x23130a)
 const pos=terrain.attributes.position.array
 for(let j=0;j<n;j++){
   if(j%12===0)yield
   for(let i=0;i<n;i++){
     const k=3*(j*n+i),x=i*.3-yardExtent,z=j*.3-yardExtent,y=pos[k+1]
     const bare=soil(x,z),patch=.5+.5*sin(x*.13+2*sin(z*.09))*cos(z*.17)
     shade.copy(turf).lerp(turf2,patch).multiplyScalar(.95)
     const earth=dirt.clone().lerp(dry,min(1,max(0,.35+.5*sin(x*.21-z*.13)+.03*y)))
     if(abs(x-60)<21&&z> -34&&z<26)earth.lerp(gravel,.55)
     const {off,s}=lap(x,z)
     if(abs(off)<laneHalf+.8)earth.lerp(dry,.45).multiplyScalar(1-.25*exp(-(((abs(off)-.82)/.45)**2)))
     const level=liquidAt(x,z)
     if(level>-9&&wet.mud)earth.lerp(mud,min(1,max(0,(level+.5-y)*1.5)))
     else if(s>splash.from-7&&s<splash.to+12&&abs(off)<laneHalf)earth.lerp(damp,.6)
     // Rain darkens the low ground round the bog and in the canyon.
     const near=max(abs(x-bog.x)-bog.w,abs(z-bog.z)-bog.l)
     if(near<7)earth.lerp(damp,.75*(1-max(0,near)/7))
     if(x>46&&z< -46)earth.lerp(damp,.8*min(1,max(0,1.6-y)/1.6))
     shade.lerp(earth,bare).multiplyScalar(.86+.28*rand()).toArray(colors,k)
   }
 }
 terrain.setAttribute('color',new T.BufferAttribute(colors,3))
 terrain.computeVertexNormals()
 yield
 const picture=name=>image('photo-'+name+'.webp')
 const earth=photo(mat(0xffffff,{vertexColors:true,roughness:.95}),{map:picture('soil'),lawn:picture('grass'),scale:.1,depth:.22})
 {
   // Dark soil is wet soil: let it shine.
   const before=earth.onBeforeCompile
   earth.onBeforeCompile=s=>{
     before(s)
     s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`roughnessFactor*=mix(.42,1.,smoothstep(.012,.09,vColor.r));
     #include <metalnessmap_fragment>`)
   }
   earth.customProgramCacheKey=()=>'yard-earth'
 }
 for(const tile of tiles(terrain)){
   const part=new T.Mesh(tile,earth)
   part.receiveShadow=part.castShadow=true;scene.add(part)
 }

 // ---- Batches ---------------------------------------------------------------------
 // Static shapes merge per material and quarter of the yard.
 const batches=new Map()
 let target=null
 function put(g,m,x=0,z=0){
   if(target){target.push({geometry:g,material:m});return}
   const key=x<0?z<0?0:1:z<0?2:3
   if(!batches.has(m))batches.set(m,[[],[],[],[]])
   const flat=g.index?g.toNonIndexed():g
   for(const name of Object.keys(flat.attributes))if(!['position','normal','uv','color'].includes(name)||name==='color'&&!m.vertexColors)flat.deleteAttribute(name)
   batches.get(m)[key].push(flat)
 }
 const euler=new T.Euler(),matrix=new T.Matrix4()
 const add=(g,m,x,y,z,rx=0,ry=0,rz=0)=>put(g.applyMatrix4(matrix.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).setPosition(x,y,z)),m,x,z)
 // Wood grain runs along the longest side; every piece is cut from one of the
 // eight photographed boards.
 function saw(g,w,h,d,cut=whole(rand()*8)){
   const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,shift=rand(),size=[w,h,d],long=size.indexOf(max(w,h,d)),get=[i=>p.getX(i),i=>p.getY(i),i=>p.getZ(i)],face=[i=>abs(n.getX(i)),i=>abs(n.getY(i)),i=>abs(n.getZ(i))]
   const [a,b]=[0,1,2].filter(i=>i!==long)
   for(let i=0;i<p.count;i++){
     const side=face[a](i)>face[b](i)?b:a,across=min(.5,max(-.5,get[side](i)/max(size[side],1.2)))
     uv.setXY(i,(cut+.5+across*.92)/8,(get[long](i)+(face[long](i)>.8?get[b](i):0))/24+shift)
   }
   return g
 }
 const box=(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>{const g=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d);add(m.userData.wood?saw(g,w,h,d):g,m,x,y,z,rx,ry,rz)}
 const cylinder=(m,x,y,z,r,h,sides=24,top=r)=>add(new T.CylinderGeometry(top,r,h,sides),m,x,y,z)
 const ball=(m,x,y,z,r,sx=1,sy=1,sz=1,sides=24)=>add(new T.SphereGeometry(r,sides,sides/2+2).scale(sx,sy,sz),m,x,y,z)
 const tube=(m,points,r,segments=points.length*8,sides=8)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,sides),m,points[0][0],points[0][2])
 // Turned profile. Corners sharper than 35 degrees stay crisp.
 function turn(m,x,y,z,profile,sides=40){
   const low=min(...profile.map(p=>p[1])),tall=max(...profile.map(p=>p[1]))-low||1
   let run=[profile[0]]
   const flush=()=>{
     const g=new T.LatheGeometry(run.map(p=>new T.Vector2(...p)),sides),p=g.attributes.position,uv=g.attributes.uv
     for(let i=0;i<p.count;i++)uv.setY(i,(p.getY(i)-low)/tall)
     add(g,m,x,y,z)
   }
   for(let i=1;i<profile.length;i++){
     run.push(profile[i])
     const [a,b,c]=[profile[i-1],profile[i],profile[i+1]]
     if(!c||cos(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]))<.82){flush();run=[b]}
   }
 }
 // Collect the parts of one loose object around its own origin.
 const piece=draw=>{target=[];draw();const parts=target;target=null;return parts}

 // ---- Rocks -------------------------------------------------------------------------
 const stone=photo(mat(0xffffff,{vertexColors:true,roughness:.92}),{map:picture('rock'),scale:.17,depth:.3})
 const tones=[0x9a948a,0xb3a68f,0x83817c,0xa58d74].map(c=>new T.Color(c))
 for(const [index,o] of rocks.entries()){
   if(index%40===0)yield
   const small=o.r<1.5,rings=small?6:12,sides=small?16:32,xyz=[],rgb=[],ix=[]
   const tone=tones[whole(o.tone*4)].clone().multiplyScalar(.8+((o.tone*37)%1)*.35)
   xyz.push(0,rockAt(o,0,0)+o.base,0)
   for(let i=0;i<sides;i++){
     const a=i*2*PI/sides,c=cos(a),s=sin(a)
     let lo=0,hi=o.r*1.25
     for(let k=0;k<12;k++){const m=(lo+hi)/2;if(rockAt(o,c*m,s*m)>-.2*o.h)lo=m;else hi=m}
     for(let k=1;k<=rings;k++){const r=lo*k/rings;xyz.push(c*r,rockAt(o,c*r,s*r)+o.base,s*r)}
   }
   const at=(i,k)=>k?1+(i%sides)*rings+k-1:0
   for(let i=0;i<sides;i++)for(let k=0;k<rings;k++){
     ix.push(at(i,k),at(i+1,k+1),at(i,k+1))
     if(k)ix.push(at(i,k),at(i+1,k),at(i+1,k+1))
   }
   for(let i=0;i<xyz.length;i+=3){
     // Soil stains the foot, lichen the top.
     const up=(xyz[i+1]-o.base)/o.h,k=.58+.5*min(1,max(0,up))
     shade.copy(tone).multiplyScalar(k);if(up<.25)shade.lerp(dirt,.35)
     rgb.push(shade.r,shade.g,shade.b)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2))
   g.setIndex(ix);g.computeVertexNormals()
   put(g.translate(o.x,0,o.z),stone,o.x,o.z)
 }
 yield

 // ---- Timber, blocks and pavers --------------------------------------------------------
 const barkPhoto=picture('bark'),boards=picture('boards'),grit=picture('concrete'),bark=color=>photo(mat(color,{roughness:.96}),{map:barkPhoto,uv:true,depth:.2})
 const rings=paint(256,256,(c,w)=>{
   const glow=c.createRadialGradient(128,128,8,128,128,128);glow.addColorStop(0,'#b98060');glow.addColorStop(.45,'#d9a886');glow.addColorStop(.88,'#e6c3a4');glow.addColorStop(.93,'#8a6250');glow.addColorStop(1,'#4a382e')
   c.fillStyle=glow;c.fillRect(0,0,w,w)
   for(let r=4;r<119;r+=2.5+rand()*4){c.strokeStyle='rgba(104,58,34,'+(.15+rand()*.4)+')';c.lineWidth=.7+rand()*1.5;c.beginPath();for(let a=0;a<6.29;a+=.1)c.lineTo(128+cos(a)*r*(1+.025*sin(a*3+1)+.012*sin(a*7)),128+sin(a)*r*(1+.025*sin(a*3+1)+.012*sin(a*7)));c.closePath();c.stroke()}
   for(let i=0;i<13;i++){const a=rand()*7,r=30+rand()*85,s=rand()*25;c.strokeStyle='rgba(58,32,20,'+(.35+rand()*.5)+')';c.lineWidth=.8+rand()*2.4;c.beginPath();c.moveTo(128+cos(a)*s,128+sin(a)*s);c.lineTo(128+cos(a+.05)*(s+r)/2,128+sin(a+.05)*(s+r)/2);c.lineTo(128+cos(a)*r,128+sin(a)*r);c.stroke()}
 })
 const wooden=(color,roughness=.86)=>{const m=photo(mat(color,{roughness}),{map:boards,uv:true,depth:.05});m.userData.wood=true;return m}
 const mineral=(color,scale,depth)=>photo(mat(color,{roughness:.95}),{map:grit,scale,depth})
 const looks={
   timber:[0x9a8a62,0x877a5a,0xa79468].map(c=>wooden(c)),board:[0xf2d49c,0xe2bd84].map(c=>wooden(c)),
   ply:[wooden(0xe9cda0)],slat:[0xcaa97c,0xb8956a,0xd8b98c].map(c=>wooden(c)),
   paver:[0xb9b2a6,0xa79c90,0xc3b6a4].map(c=>mineral(c,.32,.07)),
   cinder:[mineral(0x9b9c98,.4,.16)],
   brick:[0x96503a,0x80432f,0xa56248].map(c=>mineral(c,1.1,.05)),
   step:[mineral(0xb6b0a4,.3,.07)],
   log:[bark(0x8a6d50),bark(0x75604a)]
 }
 const cut=mat(0xffffff,{map:rings}),hollow=mat(0x24221f,{roughness:1}),screw=mat(0xb9bcc0,{metalness:.8,roughness:.35})
 for(const o of pieces){
   const m=looks[o.look][o.tint%looks[o.look].length],c=cos(o.a),s=sin(o.a)
   const at=(u,v)=>[o.x+u*c+v*s,o.z-u*s+v*c]
   if(o.type==='log'){
     const g=new T.CylinderGeometry(o.r,o.r,o.length,20,1,true).rotateX(PI/2)
     const uv=g.attributes.uv
     for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)*o.length/7+o.x*.13)
     add(g,m,o.x,o.y,o.z,0,o.a)
     for(const e of [-1,1]){const [x,z]=at(0,e*o.length/2);add(new T.CircleGeometry(o.r,20),cut,x,o.y,z,0,e>0?o.a:o.a+PI)}
     continue
   }
   const slope=o.y1!==o.y2,thin=o.look==='board'||o.look==='slat'
   const low=v=>o.thick?o.y1+(o.y2-o.y1)*(.5-v/o.d)-o.thick:o.y0,top=v=>o.y1+(o.y2-o.y1)*(.5-v/o.d)
   const g=(slope?new T.BoxGeometry(o.w,1,o.d,1,1,1):new RoundedBoxGeometry(o.w,o.y1-low(0),o.d,2,min(.07,(o.y1-low(0))*.3)))
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const v=p.getZ(i)
     if(slope)p.setY(i,p.getY(i)>0?top(v):low(v))
     else p.setY(i,p.getY(i)+(o.y1+low(0))/2)
   }
   if(slope)g.computeVertexNormals()
   if(m.userData.wood)saw(g,thin&&o.w>o.d?o.w:min(o.w,o.d-.01),o.y1-low(0),o.d)
   add(g,m,o.x,0,o.z,0,o.a)
   if(o.look==='cinder')for(const e of [-1,1])for(const u of [-2.4,0,2.4]){const [x,z]=at(u,e*(o.d/2-.02));box(hollow,x,o.y1*.5,z,1.8,o.y1*.58,.08,0,0,o.a)}
   if(o.look==='board'||o.look==='ply')for(const e of [-1,1])for(const u of [-1,1]){const v=e*(o.d/2-.5),[x,z]=at(u*(o.w/2-.28),v);cylinder(screw,x,top(v)+.01,z,.09,.03,10)}
 }
 // Trimmed pads: the start circle of cobbles and the patio slabs.
 for(let ring=0;ring<8;ring++){
   const r=ring*1.7,count=max(1,round(2*PI*r/2.5))
   for(let i=0;i<count;i++){
     const a=(i+ring%2*.5)*2*PI/count,m=looks.paver[whole(rand()*3)]
     if(!ring)cylinder(m,0,-.1,0,.82,.24,24)
     else add(new RoundedBoxGeometry(2*PI*r/count-.12,.24,1.58,1,.05),m,r*sin(a),-.1+rand()*.02,r*cos(a),0,a)
   }
 }
 const slab=mineral(0xbcb4a5,.2,.06),slab2=mineral(0xaaa395,.2,.06)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++)box((i+j)%2?slab:slab2,patio.x-patio.w/2+(i+.5)*patio.w/6,-.25,patio.z-patio.d/2+(j+.5)*patio.d/3,patio.w/6-.16,.52,patio.d/3-.16,.05)
 yield

 // ---- Tyre, hose, pool ------------------------------------------------------------------
 const rubber=grain(mat(0x1c1d1f,{roughness:.88}),{scale:2.4,tone:.2,bump:.03})
 {
   const {r,w}=tyre,profile=[[r-2.4,-w/2+.3],[r-.9,-w/2],[r-.25,-w/2+.35],[r,-w/2+.9],[r,w/2-.9],[r-.25,w/2-.35],[r-.9,w/2],[r-2.4,w/2-.3],[r-2.2,0]].map(v=>new T.Vector2(...v))
   add(new T.LatheGeometry(profile,72).rotateX(PI/2),rubber,tyre.x,-tyre.sink,tyre.z)
   for(let i=0;i<44;i++)for(const s of [-1,1]){
     const a=i*2*PI/44+(s>0?.07:0)
     if(cos(a)*r<tyre.sink-.6)continue
     add(new T.BoxGeometry(.34,.22,w*.44).rotateY(s*.5).translate(0,r+.03,s*w*.22),rubber,tyre.x,-tyre.sink,tyre.z,0,0,a)
   }
 }
 const hose=mat(0x2f9a4a,{roughness:.42})
 for(const line of hoses){
   const curve=[]
   for(let i=0;i+1<line.length;i++)for(let k=0;k<8;k++){
     const x=line[i][0]+(line[i+1][0]-line[i][0])*k/8,z=line[i][1]+(line[i+1][1]-line[i][1])*k/8
     curve.push(new T.Vector3(x,relief(x,z)+.04,z))
   }
   curve.push(new T.Vector3(line.at(-1)[0],relief(...line.at(-1))+.04,line.at(-1)[1]))
   put(new T.TubeGeometry(new T.CatmullRomCurve3(curve),curve.length*2,hoseRadius,10),hose,line[0][0],line[0][1])
 }
 const vinyl=mat(0xffffff,{roughness:.28,map:paint(512,64,(c,w,h)=>{for(let i=0;i<16;i++){c.fillStyle=['#ff5f4e','#fff6e6'][i%2];c.fillRect(i*w/16,0,w/16,h)}})})
 const liner=mat(0xffffff,{roughness:.35,map:paint(1024,1024,(c,w)=>{
   c.fillStyle='#38b2e4';c.fillRect(0,0,w,w)
   for(let i=0;i<46;i++){
     const x=rand()*w,y=rand()*w,r=16+rand()*20
     c.save();c.translate(x,y);c.rotate(rand()*7);c.fillStyle=['#ffd84a','#ff7d5c','#f4fbff','#1b86c4'][i%4]
     c.beginPath();c.ellipse(0,0,r,r*.55,0,0,7);c.moveTo(r*.8,0);c.lineTo(r*1.6,-r*.5);c.lineTo(r*1.6,r*.5);c.fill()
     c.fillStyle='#10324a';c.beginPath();c.arc(-r*.5,-r*.12,r*.1,0,7);c.fill();c.restore()
   }
 })})
 for(const y of [pool.tube])add(new T.TorusGeometry(pool.r,pool.tube,20,96),vinyl,pool.x,y,pool.z,PI/2)
 add(new T.CircleGeometry(pool.r,64),liner,pool.x,relief(pool.x,pool.z)+.05,pool.z,-PI/2)

 // ---- Mud -------------------------------------------------------------------------------
 // The bog's surface is a small height map. Tires plough it, and it creeps back.
 const NX=120,NZ=272,x0=bog.x-bog.w-2,z0=bog.z-bog.l-3,WX=(bog.w+2)*2,WZ=(bog.l+3)*2
 const rest=new Float32Array(NX*NZ),live=new Float32Array(NX*NZ),half=new Uint16Array(NX*NZ)
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
   const x=x0+(i+.5)*WX/NX,z=z0+(j+.5)*WZ/NZ
   let h=.05*sin(x*1.7+sin(z*.9))*sin(z*1.3)+.03*sin(x*4.3+z*2.1)*sin(z*3.7-x)
   for(const lane of [-6,0,6.2])for(const s of [-.8,.8]){
     const d=abs(x-bog.x-lane-s-.7*sin(z*.12+lane))
     h+=-.13*exp(-((d/.4)**2))+.06*exp(-(((d-.62)/.25)**2))
   }
   rest[j*NX+i]=live[j*NX+i]=h
 }
 const field=new T.DataTexture(half,NX,NZ,T.RedFormat,T.HalfFloatType)
 field.minFilter=field.magFilter=T.LinearFilter
 const upload=()=>{for(let i=0;i<half.length;i++)half[i]=T.DataUtils.toHalfFloat(live[i]);field.needsUpdate=true}
 upload()
 const slop=(edit)=>{
   const m=mat(0x4a2c17,{roughness:.2})
   m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{mudField:{value:field},mudNoise:noise,mudBox:{value:new T.Vector4(x0,z0,WX,WZ)}})
     s.vertexShader='varying vec3 mudAt;uniform sampler2D mudField;uniform vec4 mudBox;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       mudAt=(modelMatrix*vec4(position,1.)).xyz;${edit?'transformed.y+=texture2D(mudField,(mudAt.xz-mudBox.xy)/mudBox.zw).r;':''}`)
     s.fragmentShader='varying vec3 mudAt;uniform sampler2D mudField,mudNoise;uniform vec4 mudBox;float mudLump;\n'+s.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
       mudLump=texture2D(mudNoise,mudAt.xz*.09).r*.55+texture2D(mudNoise,mudAt.zx*.41).r*.45;
       diffuseColor.rgb*=.55+.95*mudLump;
       #ifdef LAMBERT
       diffuseColor.rgb=mix(vec3(.13,.13,.15),diffuseColor.rgb*.8,smoothstep(.4,.52,mudLump));
       #endif`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(.1,.62,smoothstep(.42,.62,mudLump));`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec2 mudSlope=vec2(texture2D(mudNoise,mudAt.xz*.41+vec2(.012,0.)).r-texture2D(mudNoise,mudAt.xz*.41-vec2(.012,0.)).r,
         texture2D(mudNoise,mudAt.xz*.41+vec2(0.,.012)).r-texture2D(mudNoise,mudAt.xz*.41-vec2(0.,.012)).r)*.5;
       ${edit?`vec2 mudUv=(mudAt.xz-mudBox.xy)/mudBox.zw,mudStep=vec2(${(1/NX).toFixed(6)},${(1/NZ).toFixed(6)});
       mudSlope+=vec2(texture2D(mudField,mudUv+vec2(mudStep.x,0.)).r-texture2D(mudField,mudUv-vec2(mudStep.x,0.)).r,
         texture2D(mudField,mudUv+vec2(0.,mudStep.y)).r-texture2D(mudField,mudUv-vec2(0.,mudStep.y)).r)*${(NX/WX/2).toFixed(3)};`:''}
       normal=normalize((viewMatrix*vec4(normalize(vec3(-mudSlope.x,1.,-mudSlope.y)),0.)).xyz);`)
   }
   m.customProgramCacheKey=()=>'slop'+edit
   return m
 }
 const wallow=new T.Mesh(new T.PlaneGeometry(WX,WZ,NX,NZ).rotateX(-PI/2),slop(true))
 wallow.position.set(bog.x,bog.level,bog.z);wallow.receiveShadow=true;scene.add(wallow)
 const puddle=slop(false)
 for(const [x,z,rx,rz,level] of puddles)add(new T.CircleGeometry(1.2,40).scale(rx,rz,1),puddle,x,level,z,-PI/2)
 {
   const p=scramble.find(p=>p.distance>(splash.from+splash.to)/2)
   add(new T.PlaneGeometry(laneHalf*2+1,splash.to-splash.from+2),puddle,p.x,splashLevel,p.z,-PI/2,Math.atan2(p.dx,p.dz))
 }
 const water=mat(0x7fd6f2,{roughness:.04,transparent:true,opacity:.5,depthWrite:false})
 water.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{ripple:noise,clock})
   s.vertexShader='varying vec3 poolAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npoolAt=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='varying vec3 poolAt;uniform sampler2D ripple;uniform float clock;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 q=poolAt.xz*.11+clock*vec2(.016,.011),k=poolAt.zx*.17-clock*vec2(.013,.019);
     vec2 swell=vec2(texture2D(ripple,q+vec2(.01,0.)).r-texture2D(ripple,q-vec2(.01,0.)).r+texture2D(ripple,k+vec2(.01,0.)).r-texture2D(ripple,k-vec2(.01,0.)).r,
       texture2D(ripple,q+vec2(0.,.01)).r-texture2D(ripple,q-vec2(0.,.01)).r+texture2D(ripple,k+vec2(0.,.01)).r-texture2D(ripple,k-vec2(0.,.01)).r);
     normal=normalize((viewMatrix*vec4(normalize(vec3(-swell.x*1.6,1.,-swell.y*1.6)),0.)).xyz);`)
 }
 water.customProgramCacheKey=()=>'paddling'
 const pond=new T.Mesh(new T.CircleGeometry(pool.r-.45,64).rotateX(-PI/2),water)
 pond.position.set(pool.x,pool.level,pool.z);scene.add(pond)
 yield

 // ---- Everything a garden collects -----------------------------------------------------
 const garden=plant({T,scene,put,add,box,cylinder,ball,tube,turn,mat,grain,paint,bumps,rand,piece,wooden,saw,barkPhoto,photo,looks,rubber,screw,hose,RoundedBoxGeometry,mergeGeometries,clock,specs:props})
 yield
 for(const [m,parts] of batches)for(const list of parts)if(list.length){
   const item=new T.Mesh(mergeGeometries(list),m)
   item.castShadow=item.receiveShadow=true;scene.add(item)
 }
 yield

 // ---- Grass -----------------------------------------------------------------------------
 // Knee-high to a truck. Blades lean away from the tires and sway in the wind.
 const blade=[],tint=[],index=[]
 for(let b=0;b<6;b++){
   const a=b*1.047+.4,lean=.18+.3*((b*.37)%1),tall=.72+.28*((b*.61)%1),x=.17*cos(a*2.3),z=.17*sin(a*1.7),w=.05
   const k=blade.length/3
   for(const [t,q] of [[0,1],[.5,.8],[1,0]])for(const s of q?[-1,1]:[0]){
     blade.push(x+cos(a)*lean*t*t+s*w*q*-sin(a),tall*t,z+sin(a)*lean*t*t+s*w*q*cos(a));const c=.34+.8*t;tint.push(c,c,c*.9)
   }
   index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
 }
 const tuft=new T.BufferGeometry()
 tuft.setAttribute('position',new T.Float32BufferAttribute(blade,3));tuft.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 tuft.setAttribute('normal',new T.Float32BufferAttribute(blade.map((_,i)=>i%3===1?1:0),3));tuft.setIndex(index)
 const lawn=mat(0xffffff,{side:T.DoubleSide,vertexColors:true,roughness:.75})
 lawn.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{clock,press})
   s.vertexShader='uniform float clock;uniform vec3 press;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 root=instanceMatrix[3].xyz;vec2 away=root.xz-press.xz;
     float flat_=(1.-smoothstep(.7,1.7,length(away)))*(1.-smoothstep(1.,2.5,abs(root.y-press.y)));
     vec3 push=vec3(normalize(away+.001)*flat_*.55,0.)*position.y;
     push.xy+=position.y*position.y*vec2(.13,.09)*(sin(clock*1.7+root.x*.31+root.z*.23)+.5*sin(clock*4.1+root.z));
     // Undo the tuft's own turn, so every blade leans the same way.
     vec2 turn=normalize(vec2(instanceMatrix[0].x,instanceMatrix[0].z));
     transformed.xz+=vec2(push.x*turn.x+push.y*turn.y,-push.x*turn.y+push.y*turn.x);
     transformed.y*=1.-.72*flat_;`)
   // Light grass from above on both sides of the blade.
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')
 }
 lawn.customProgramCacheKey=()=>'lawn'
 const SIZE=16,plots=[],object=new T.Object3D(),greens=[0x748c40,0x617d35,0x879650,0x566f2f].map(c=>new T.Color(c))
 for(let X=-96;X<96;X+=SIZE)for(let Z=-96;Z<96;Z+=SIZE){
   yield
   const list=[]
   for(let u=0;u<SIZE;u+=.62)for(let v=0;v<SIZE;v+=.62){
     const x=X+u+rand()*.6,z=Z+v+rand()*.6,bare=soil(x,z)
     if(bare>.12+rand()*.6||hypot(x,z)<14.2||hypot(x-pool.x,z-pool.z)<15||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<.3||offYard(x,z,1)||stackAt(x,z)>relief(x,z))continue
     const rough=max(0,min(1,(max(abs(x),abs(z))-84)/10)),size=(.42+rand()*.4)*(1+rough*.9)*(bare>.05?.7:1)
     object.position.set(x,relief(x,z)-.03,z);object.scale.set(size*1.25,size,size*1.25);object.rotation.y=rand()*7
     object.updateMatrix();list.push([object.matrix.clone(),greens[whole(rand()*4)]])
   }
   if(!list.length)continue
   // Shuffled, so a lower density thins the plot evenly.
   for(let i=list.length-1;i>0;i--){const j=whole(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
   const plot=new T.InstancedMesh(tuft,lawn,list.length)
   list.forEach(([m,c],i)=>{plot.setMatrixAt(i,m);plot.setColorAt(i,c)})
   plot.receiveShadow=true;plot.computeBoundingSphere()
   plot.userData.full=list.length;scene.add(plot);plots.push(plot)
 }
 // Leaves overhead, seen only as moving shade.
 const leaf=new T.CircleGeometry(1,7).rotateX(-PI/2),shadeMaterial=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
 const canopy=new T.InstancedMesh(leaf,shadeMaterial,1500)
 for(let i=0;i<1500;i++){
   const t=trees[i%2],a=rand()*7,d=sqrt(rand())*34
   object.position.set(t.x+cos(a)*d+16,28+rand()*4,t.z+sin(a)*d-14);object.scale.setScalar(.7+rand()*1.3);object.rotation.set(rand()-.5,rand()*7,rand()-.5)
   object.updateMatrix();canopy.setMatrixAt(i,object.matrix)
 }
 canopy.castShadow=true;canopy.frustumCulled=false;scene.add(canopy)

 // ---- Splashes ----------------------------------------------------------------------------
 const COUNT=420,drops=new Float32Array(COUNT*3).fill(-50),speed=new Float32Array(COUNT*3),life=new Float32Array(COUNT),look=new Float32Array(COUNT*4)
 const dropGeometry=new T.BufferGeometry(),dropAt=new T.BufferAttribute(drops,3),dropLook=new T.BufferAttribute(look,4)
 dropGeometry.setAttribute('position',dropAt);dropGeometry.setAttribute('look',dropLook)
 const spit={value:600}
 // Clods and water fly as ragged blobs, drawn out along the way they travel.
 const dropSpeed=new T.BufferAttribute(speed,3)
 dropGeometry.setAttribute('dash',dropSpeed)
 const droplets=new T.Points(dropGeometry,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{spit},
   vertexShader:`attribute vec4 look;attribute vec3 dash;varying vec4 tone;varying vec3 way;uniform float spit;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);vec3 v=(modelViewMatrix*vec4(dash,0.)).xyz;
     float pace=length(v.xy),seed=fract(sin(float(gl_VertexID)*12.9898)*43758.5453),large=1.+min(pace*.16,1.5)*(.4+seed);
     tone=vec4(look.rgb*(.7+.6*seed),seed*40.);way=vec3(pace>.01?v.xy/pace:vec2(0.,1.),large);
     gl_Position=projectionMatrix*p;gl_PointSize=clamp(look.a*spit*large/max(-p.z,.2),1.,64.);
   }`,
   fragmentShader:`varying vec4 tone;varying vec3 way;
   void main(){
     vec2 q=(gl_PointCoord-.5)*vec2(2.,-2.),r=vec2(dot(q,way.xy),dot(q,vec2(-way.y,way.x))*way.z);
     float a=atan(r.y,r.x),edge=.72+.14*sin(a*3.+tone.a)+.09*sin(a*5.-tone.a*1.7)+.05*sin(a*9.+tone.a*2.3);
     r.y*=1.+.5*max(-r.x,0.);
     float d=length(r)/edge;if(d>1.)discard;
     float lump=sin(q.x*9.+tone.a)*sin(q.y*8.-tone.a),lit=.75+.45*q.y/max(edge,.2)+.18*lump;
     float glint=smoothstep(.9,1.,1.-length(r-vec2(-.1,.25))*.9)*.35;
     gl_FragColor=vec4(tone.rgb*max(lit,.25)+glint*.4,1.-smoothstep(.82,1.,d));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`}))
 droplets.frustumCulled=false;scene.add(droplets)
 let cursor=0,relax=0,patched=0
 function fling(x,y,z,vx,vy,vz,muddy,size){
   const i=cursor++%COUNT
   drops.set([x,y,z],i*3);speed.set([vx,vy,vz],i*3);life[i]=1.6
   look.set(muddy?[.115,.06,.028,size]:[.72,.86,.95,size*.7],i*4)
 }
 const hub=new T.Vector3()
 function plough(x,z,radius,depth){
   const ci=(x-x0)/WX*NX,cj=(z-z0)/WZ*NZ,ri=radius*2.1/WX*NX,rj=radius*2.1/WZ*NZ
   if(ci<-ri||cj<-rj||ci>NX+ri||cj>NZ+rj)return false
   for(let j=max(0,whole(cj-rj));j<=min(NZ-1,cj+rj);j++)for(let i=max(0,whole(ci-ri));i<=min(NX-1,ci+ri);i++){
     const d=hypot((i-ci)/ri,(j-cj)/rj)*2.1,k=j*NX+i
     if(d<1)live[k]=min(live[k],-depth*(1-d*d*.7))
     else if(d<2)live[k]=min(.17,live[k]+.035*sin((d-1)*PI))
   }
   return true
 }
 // rigs: [{rig, sim, own}], each with wheel mounts in the scene.
 function stir(dt,rigs,scale){
   spit.value=scale
   let changed=false
   for(const {rig,sim,own} of rigs){
     if(own&&patched--<=0){patched=90;coat(rig)}
     const vx=sim.v.x,vz=sim.v.z,pace=hypot(vx,vz)
     if(own)muckAt.value.copy(sim.p)
     rig.wheels.forEach(({mount},i)=>{
       mount.getWorldPosition(hub)
       const radius=rig.model.radius,level=liquidAt(hub.x,hub.z),depth=min(1,level-(hub.y-radius))
       if(!(depth>.03))return
       const muddy=wet.mud
       if(muddy&&plough(hub.x,hub.z,rig.model.width*.85,min(.42,depth*.8)))changed=true
       const slip=own?sim.wheels[i].slip:0,energy=min(1.6,pace*.13+slip*.12)
       if(own){
         if(muddy)muck.value=min(1,muck.value+dt*(.012+energy*.11)*(.5+depth))
         else muck.value=max(0,muck.value-dt*(.08+energy*.16))
       }
       const want=energy*density.value*dt*26
       for(let n=whole(want+rand());n>0;n--){
         const s=rand()*2-1,spin=own?sim.wheels[i].speed:pace,c=cos(sim.yaw),q=sin(sim.yaw)
         const back=(.25+rand()*.55)*min(9,max(pace*.3,abs(spin)))
         fling(hub.x+s*.25,level+.05,hub.z+(rand()-.5)*.4,vx*.35+q*back+c*s*(1+pace*.18),1.2+rand()*(1.6+energy*2.6),vz*.35+c*back-q*s*(1+pace*.18),muddy,.05+rand()*.13)
       }
     })
   }
   for(let i=0;i<COUNT;i++)if(life[i]>0){
     life[i]-=dt;speed[i*3+1]-=9.81*dt
     for(let k=0;k<3;k++)drops[i*3+k]+=speed[i*3+k]*dt
     if(life[i]<=0||drops[i*3+1]<-1.2)life[i]=0,drops[i*3+1]=-50
   }
   dropAt.needsUpdate=dropLook.needsUpdate=dropSpeed.needsUpdate=true
   // Mud slumps back over about a minute, a few times a second.
   relax+=dt
   if(relax>.12){
     const k=1-exp(-relax/26);relax=0
     let moving=false
     for(let i=0;i<live.length;i++){const d=rest[i]-live[i];if(abs(d)>.004){live[i]+=d*k;moving=true}}
     changed||=moving
   }
   if(changed)upload()
 }
 let time=0
 // Loose things float on mud and water, and roll under the planks.
 const floor=(x,z)=>max(height(x,z,1),liquidAt(x,z))
 return {scene,height,solid:height,floor,items:[],loose:[],props:garden.props,stir,
   update(dt,x=0,z=0,y=0){
     time+=dt;clock.value=time
     press.value.set(x,y,z)
     follow(sun,x,z,-27,34,-19)
     const range=18+30*min(2,density.value),share=min(1,.3+density.value*.7)
     for(const plot of plots){
       const {center,radius}=plot.boundingSphere,d=hypot(center.x-x,center.z-z)-radius
       plot.visible=d<range;plot.count=whole(plot.userData.full*share*(d>range*.45?.55:1))
     }
     garden.update(dt,time,x,z)
   }}
}
