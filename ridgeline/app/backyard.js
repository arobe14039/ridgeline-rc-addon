// The Backyard renderer: ground, grass, mud, water and everything built to be
// driven over. Shapes come from yard.js, so what you see is what tires touch.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {yardSounds,yardSteps,yardExtent,yardCells,relief,stackAt,soil,lap,laneHalf,liquidAt,wet,splash,splashLevel,scramble,rocks,rockAt,pieces,
 bog,pool,patio,puddles,flood,canyon,tyre,hoses,scenery,hoseRadius,hill,fence,trees,offYard} from './yard.js'
import {tireHump} from './tirehump.js'
import {tiles} from './world.js'
import {noise,rich,density} from './weather.js'
import {picture as load} from './pictures.js'
import {evening,festoon,halos} from './evening.js'
import {grain,photo,SOFT} from './surface.js'
import {plant} from './garden.js'
import {whenScanned,stand} from './scans.js'
import {dressTrials} from './stagescape.js'
import {byCourse} from './stages.js'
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

// ---- The course ------------------------------------------------------------------------------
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
 const image=file=>load(file,{sharp:8})
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.8,...opts})
 const light=evening(scene)
 yield

 // ---- Ground ------------------------------------------------------------------
 const n=yardCells+1,terrain=new T.PlaneGeometry(yardExtent*2,yardExtent*2,yardCells,yardCells).rotateX(-PI/2)
 const {height}=yield* yardSteps(terrain.attributes.position.array)
 const colors=new Float32Array(n*n*3),shade=new T.Color()
 const turf=new T.Color(0x5f8a24),turf2=new T.Color(0x3a6a20),dirt=new T.Color(0x7c5433),dry=new T.Color(0xab8350),damp=new T.Color(0x4a2714),gravel=new T.Color(0x9a8a80),mud=new T.Color(0x23130a)
 const pos=terrain.attributes.position.array
 // Every lantern warms the ground round it.
 const lanterns=scenery.filter(o=>o.scan==='lantern'),lit=(x,z)=>{let k=0;for(const o of lanterns){const d=hypot(o.x-x,o.z-z);if(d<8)k=max(k,(1-d/8)**1.6)}return k}
 const warm=(c,k)=>{c.r*=1+1.1*k;c.g*=1+.85*k;c.b*=1+.15*k;return c}
 for(let j=0;j<n;j++){
   if(j%12===0)yield
   for(let i=0;i<n;i++){
     const k=3*(j*n+i),x=i*.3-yardExtent,z=j*.3-yardExtent,y=pos[k+1]
     const bare=soil(x,z),patch=.5+.5*sin(x*.13+2*sin(z*.09))*cos(z*.17)
     shade.copy(turf).lerp(turf2,patch).multiplyScalar(.95)
     const earth=dirt.clone().lerp(dry,min(1,max(0,.35+.5*sin(x*.21-z*.13)+.03*y))).multiplyScalar(1+.17*sin(x*.33+1.7*sin(z*.21))*sin(z*.29+1.3*sin(x*.17)))
     {const d=max(abs(x-60)-17,abs(z+4)-26);if(d<6)earth.lerp(gravel,.55*(1-max(0,d)/6))}
     const {off,s}=lap(x,z)
     if(abs(off)<laneHalf+.8)earth.lerp(dry,.45).multiplyScalar(1-.25*exp(-(((abs(off)-.82)/.45)**2)))
     const level=liquidAt(x,z)
     if(level>-9&&wet.mud)earth.lerp(mud,min(1,max(0,(level+.5-y)*1.5)))
     else if(s>splash.from-7&&s<splash.to+12&&abs(off)<laneHalf)earth.lerp(damp,.6)
     // Rain darkens the low ground round the bog and in the canyon.
     const near=max(abs(x-bog.x)-bog.w,abs(z-bog.z)-bog.l)
     if(near<7)earth.lerp(damp,.75*(1-max(0,near)/7))
     if(x>46&&z< -46)earth.lerp(damp,.8*min(1,max(0,1.6-y)/1.6))
     warm(shade.lerp(earth,bare).multiplyScalar(.95+.1*rand()),lit(x,z)).toArray(colors,k)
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
 function saw(g,w,h,d,cut=whole(rand()*8),length=24){
   const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,shift=length===24?rand():.5,size=[w,h,d],long=size.indexOf(max(w,h,d)),get=[i=>p.getX(i),i=>p.getY(i),i=>p.getZ(i)],face=[i=>abs(n.getX(i)),i=>abs(n.getY(i)),i=>abs(n.getZ(i))]
   const [a,b]=[0,1,2].filter(i=>i!==long)
   for(let i=0;i<p.count;i++){
     const side=face[a](i)>face[b](i)?b:a,across=min(.5,max(-.5,get[side](i)/max(size[side],1.2)))
     uv.setXY(i,(cut+.5+across*.92)/8,(get[long](i)+(face[long](i)>.8?get[b](i):0))/length+shift)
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
 const rockPhoto=picture('rock'),stone=photo(mat(0xffffff,{vertexColors:true,roughness:.92}),{map:rockPhoto,scale:.17,depth:.2})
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
 // Packing cardboard: ribs under the paper, a crease here and there.
 const card=paint(512,512,(c,w,h)=>{
   c.fillStyle='#c98f55';c.fillRect(0,0,w,h)
   for(let i=0;i<9;i++){const x=rand()*w,y=rand()*h,r=90+rand()*120,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#dba56a66':'#b37a4366');g.addColorStop(1,'#c98f5500');c.fillStyle=g;c.fillRect(0,0,w,h)}
   for(let x=0;x<w;x+=8){c.fillStyle=x%16?'#b87f4822':'#e2b07a22';c.fillRect(x,0,3,h)}
   for(let i=0;i<5;i++){const x=rand()*w,y=rand()*h;c.strokeStyle='#8f5f3266';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*150-75,y+rand()*60-30);c.stroke()}
   c.strokeStyle='#e9bd8aaa';c.lineWidth=5;c.strokeRect(0,0,w,h)
 })
 const looks={
   card:[0xffffff,0xf2e4d0].map(c=>mat(c,{map:card,roughness:.85})),
   timber:[0xb08a55,0x9c7a4c,0xbd9760].map(c=>wooden(c)),board:[0xe2b878,0xcfa062].map(c=>wooden(c)),
   ply:[wooden(0xd9ad70)],slat:[0xcaa97c,0xb8956a,0xd8b98c].map(c=>wooden(c)),
   paver:[0xc9a274,0xb3875c,0xd4b384].map(c=>mineral(c,.32,.07)),
   cinder:[mineral(0x9b9c98,.4,.16)],
   brick:[0x8f4a36,0x74402f,0x9c5f49].map(c=>{const m=photo(mat(c,{roughness:.97}),{map:picture('brick'),uv:true,depth:.12});m.userData.brick=true;return m}),
   step:[mineral(0xb6b0a4,.3,.07)],
   log:[bark(0x8a6d50),bark(0x75604a)]
 }
 const cut=mat(0xffffff,{map:rings}),hollow=mat(0x24221f,{roughness:1}),screw=mat(0xb9bcc0,{metalness:.8,roughness:.35})
 looks.cut=cut
 // Painter's tape holds the homemade ramps, with the way marked in paint.
 const tape=mat(0x1f62c9,{roughness:.9,envMapIntensity:.4,map:paint(64,64,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<22;i++){c.fillStyle=i%2?'#dfe8ff':'#c9d8f4';c.fillRect(0,rand()*h,w,1+rand()*2)}})})
 const brushed=draw=>mat(0xffffff,{roughness:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,map:paint(256,256,(c,w,h)=>{c.lineCap=c.lineJoin='round';draw(c,w,h)})})
 const marks={
   arrow:brushed(c=>{for(let i=0;i<7;i++){c.strokeStyle=['#ffc61e','#ffd34a','#f7b500'][i%3];c.lineWidth=20-i*2;const j=()=>rand()*8-4;c.beginPath();c.moveTo(128+j(),226+j());c.quadraticCurveTo(120+j(),140,128+j(),44+j());c.stroke();c.beginPath();c.moveTo(60+j(),112+j());c.lineTo(128+j(),34+j());c.lineTo(198+j(),116+j());c.stroke()}}),
   box:brushed(c=>{c.strokeStyle='#3a2418';c.lineWidth=9;c.strokeRect(66,40,124,124);for(const x of [98,158]){c.beginPath();c.moveTo(x,146);c.lineTo(x,64);c.moveTo(x-18,86);c.lineTo(x,62);c.lineTo(x+18,86);c.stroke()}c.fillStyle='#3a2418';c.font='800 44px B, sans-serif';c.textAlign='center';c.fillText('RC PARTS',128,218,220)}),
   up:brushed(c=>{c.fillStyle='#d8402f';c.font='800 92px B, sans-serif';c.textAlign='center';c.translate(128,150);c.rotate(-.12);c.fillText('SPARES',0,0,230);c.fillRect(-100,18,200,8)})
 }
 // Lays a flat shape on a piece's top, wherever that slopes.
 const onto=(o,g,m,v,lift=.02)=>{const p=g.attributes.position,top=v=>o.y1+(o.y2-o.y1)*(.5-v/o.d);for(let i=0;i<p.count;i++){const z=p.getZ(i)+v;p.setXYZ(i,p.getX(i),p.getY(i)+top(z)+lift,z)}g.computeVertexNormals();add(g,m,o.x,0,o.z,0,o.a)}
 const strip=(o,v,wide=.62,long=o.w+.08)=>onto(o,new T.BoxGeometry(long,.03,wide).rotateY((rand()-.5)*.05),tape,v,.012)
 for(const o of pieces){
   if(o.look==='lane')continue
   if(o.look==='card'||o.look==='ply'&&o.y1!==o.y2){
     if(o.y1!==o.y2){strip(o,o.d/2-.32);strip(o,.5-o.d/2);if(o.look==='ply')strip(o,o.d*.12)}
     else {onto(o,new T.BoxGeometry(.6,.03,o.d+.06),tape,0,.012);for(const e of [-1,1]){const [x,z]=[o.x+sin(o.a)*e*(o.d/2+.015),o.z+cos(o.a)*e*(o.d/2+.015)];box(tape,x,o.y1-.3,z,.6,.6,.03,0,0,o.a)}}
     if(o.mark==='arrow'||o.look==='ply')onto(o,new T.PlaneGeometry(3.2,3.6).rotateX(-PI/2),marks.arrow,o.look==='ply'?-o.d*.2:0,.03)
     else if(o.mark)for(const e of [0,PI]){const n=min(o.w,o.y1-o.y0)*.68,a=o.a+e;add(new T.PlaneGeometry(n,n),marks[o.mark],o.x+sin(a)*(o.d/2+.03),(o.y0+o.y1)/2+(o.mark==='box'?.28:-.25),o.z+cos(a)*(o.d/2+.03),0,a)}
   }
 }
 for(const o of pieces){
   if(o.look==='lane')continue
   const m=looks[o.look][o.tint%looks[o.look].length],c=cos(o.a),s=sin(o.a)
   const at=(u,v)=>[o.x+u*c+v*s,o.z-u*s+v*c]
   if(o.type==='log'){
     const g=new T.CylinderGeometry(o.r,o.r,o.length,20,1,true).rotateX(PI/2)
     const uv=g.attributes.uv
     // Bark keeps its size on thick and thin logs, mirrored so that no seam shows.
     for(let i=0;i<uv.count;i++)uv.setXY(i,abs(uv.getX(i)*2-1)*o.r*.62+o.z*.21,uv.getY(i)*o.length*.2+o.x*.13)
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
   if(m.userData.brick)saw(g,o.w,o.y1-low(0),o.d,undefined,max(o.w,o.d)*1.04)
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
 const slab=mineral(0xc8a87c,.2,.06),slab2=mineral(0xb39168,.2,.06)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++)box((i+j)%2?slab:slab2,patio.x-patio.w/2+(i+.5)*patio.w/6,-.25,patio.z-patio.d/2+(j+.5)*patio.d/3,patio.w/6-.16,.52,patio.d/3-.16,.05)
 yield

 // ---- Tyre, hose, pool ------------------------------------------------------------------
 const rubber=grain(mat(0x1c1d1f,{roughness:.88}),{scale:2.4,tone:.2,bump:.03})
 {const hump=tireHump({mat,...tyre});hump.position.set(tyre.x,-tyre.sink,tyre.z);scene.add(hump)}
 const hose=mat(0x1f5a45,{roughness:.5})
 for(const line of hoses){
   const curve=[]
   for(let i=0;i+1<line.length;i++)for(let k=0;k<2;k++){
     const x=line[i][0]+(line[i+1][0]-line[i][0])*k/2,z=line[i][1]+(line[i+1][1]-line[i][1])*k/2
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
 // Rings that spread from wheels, ducks and falling drops: [x, z, time of birth, strength].
 const RINGS=14,wakes={value:Array.from({length:RINGS},()=>new T.Vector4(0,0,-99,0))}
 let ringNext=0
 const ripple=(x,z,force)=>wakes.value[ringNext++%RINGS].set(x,z,clock.value,force)
 const ringCode=`uniform vec4 rings[${RINGS}];
 vec3 ringWaves(vec2 at,float now){
   vec3 sum=vec3(0.);
   for(int i=0;i<${RINGS};i++){
     float age=now-rings[i].z;if(age>2.4)continue;
     vec2 d=at-rings[i].xy;float far=length(d)+.001,off=far-.25-age*1.9;if(abs(off)>.9)continue;
     float swell=exp(-off*off*7.)*rings[i].w*(1.-age/2.4);
     sum+=vec3(d/far*cos(off*8.5),max(0.,cos(off*8.5)))*swell;
   }
   return sum;
 }
`
 // Thick brown mud with water standing wherever it is low, above all in the ruts.
 const slop=(edit)=>{
   const m=mat(0xffffff,{roughness:.5,envMapIntensity:.13})
   m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{mudField:{value:field},mudNoise:noise,mudBox:{value:new T.Vector4(x0,z0,WX,WZ)},clock,rings:wakes})
     s.vertexShader=''+(edit?'':'attribute float deep;varying float mudDeep;\n')+'varying vec3 mudAt;uniform sampler2D mudField;uniform vec4 mudBox;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       mudAt=(modelMatrix*vec4(position,1.)).xyz;${edit?'transformed.y+=texture2D(mudField,(mudAt.xz-mudBox.xy)/mudBox.zw).r;':'mudDeep=deep;'}`)
     s.fragmentShader=`varying vec3 mudAt;uniform sampler2D mudField,mudNoise;uniform vec4 mudBox;uniform float clock;float mudLump,mudPool;${edit?'':'varying float mudDeep;'}
       ${ringCode}float mudRough(vec2 q){return texture2D(mudNoise,q*.045).r*.62+texture2D(mudNoise,q.yx*.13).r*.38;}
       `+s.fragmentShader
       .replace('#include <color_fragment>',`#include <color_fragment>
       mudLump=mudRough(mudAt.xz);
       float mudHigh=${edit?'texture2D(mudField,(mudAt.xz-mudBox.xy)/mudBox.zw).r':'-.06'};
       mudPool=smoothstep(.012,-.022,mudHigh+(mudLump-.5)*.42);
       diffuseColor.rgb=mix(vec3(.047,.0205,.0085),vec3(.125,.057,.023),smoothstep(.36,.64,mudLump+mudHigh*.9));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.011,.006),mudPool);
       ${edit?'':'mudPool*=smoothstep(.05,.13,mudDeep);diffuseColor.a=smoothstep(.0,.12,mudDeep+(mudLump-.5)*.12);'}`)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(.5,.07,mudPool);`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec2 mudSlope=vec2(mudRough(mudAt.xz+vec2(.12,0.))-mudRough(mudAt.xz-vec2(.12,0.)),mudRough(mudAt.xz+vec2(0.,.12))-mudRough(mudAt.xz-vec2(0.,.12)))*4.2;
       ${edit?`vec2 mudUv=(mudAt.xz-mudBox.xy)/mudBox.zw,mudStep=vec2(${(1/NX).toFixed(6)},${(1/NZ).toFixed(6)});
       mudSlope+=vec2(texture2D(mudField,mudUv+vec2(mudStep.x,0.)).r-texture2D(mudField,mudUv-vec2(mudStep.x,0.)).r,
         texture2D(mudField,mudUv+vec2(0.,mudStep.y)).r-texture2D(mudField,mudUv-vec2(0.,mudStep.y)).r)*${(NX/WX/2*1.6).toFixed(3)};`:''}
       vec2 mudWave=mudAt.xz*.21+clock*vec2(.02,.013);
       mudSlope=mix(mudSlope,vec2(texture2D(mudNoise,mudWave+vec2(.02,0.)).r-texture2D(mudNoise,mudWave-vec2(.02,0.)).r,texture2D(mudNoise,mudWave+vec2(0.,.02)).r-texture2D(mudNoise,mudWave-vec2(0.,.02)).r)*.16,mudPool*.94);
       if(mudPool>.02)mudSlope+=ringWaves(mudAt.xz,clock).xy*.3*mudPool;
       normal=normalize((viewMatrix*vec4(normalize(vec3(-mudSlope.x,1.,-mudSlope.y)),0.)).xyz);`)
       // The evening sky in the water, on every graphics level.
       .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       {vec3 eye=normalize(vViewPosition),up=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
        float glance=.05+.95*pow(1.-max(0.,dot(eye,normal)),3.2);
        totalEmissiveRadiance+=mudPool*glance*.62*mix(vec3(1.,.62,.3),vec3(.5,.5,.46),smoothstep(.08,.62,up.y));}`)
   }
   m.customProgramCacheKey=()=>'slop'+edit
   return m
 }
 const wallow=new T.Mesh(new T.PlaneGeometry(WX,WZ,NX,NZ).rotateX(-PI/2),slop(true))
 wallow.position.set(bog.x,bog.level,bog.z);wallow.receiveShadow=true;scene.add(wallow)
 const puddle=slop(false);puddle.transparent=true
 // Still sheets know how deep they are, so they thin out to a wet shore instead of a cut edge.
 const sheet=(g,level)=>{
   const at=g.attributes.position,deep=new Float32Array(at.count)
   for(let i=0;i<at.count;i++)deep[i]=level-relief(at.getX(i),at.getZ(i))
   g.setAttribute('deep',new T.BufferAttribute(deep,1));g.computeBoundingSphere()
   const o=new T.Mesh(g,puddle);o.receiveShadow=true;scene.add(o)
 }
 {
   const g=new T.PlaneGeometry(1,1,28,120).rotateX(-PI/2),at=g.attributes.position
   for(let i=0;i<at.count;i++){
     const z=flood.from+(flood.to-flood.from)*(.5-at.getZ(i))
     at.setXYZ(i,canyon(z)+at.getX(i)*2*flood.half,flood.level,z)
   }
   sheet(g,flood.level)
 }
 for(const [x,z,rx,rz,level] of puddles)if(x<0)sheet(new T.PlaneGeometry(rx*2.4,rz*2.4,28,20).rotateX(-PI/2).translate(x,level,z),level)
 {
   const p=scramble.find(p=>p.distance>(splash.from+splash.to)/2)
   sheet(new T.PlaneGeometry(laneHalf*2+1,splash.to-splash.from+2,28,40).rotateX(-PI/2).rotateY(Math.atan2(p.dx,p.dz)).translate(p.x,splashLevel,p.z),splashLevel)
 }
 // Now and then the bog lets out a bubble. It swells, shines and is gone.
 const blobs=new T.InstancedMesh(new T.SphereGeometry(1,20,12,0,PI*2,0,PI/2),mat(0x3f2210,{roughness:.2,envMapIntensity:.4}),11)
 blobs.receiveShadow=true;blobs.frustumCulled=false;scene.add(blobs)
 const bubble=time=>{
   for(let i=0;i<blobs.count;i++){
     const beat=time/(3.1+i*.37)+i*.618,turn=whole(beat),t=beat-turn,k=(n=>n-Math.floor(n))(sin(turn*12.9898+i*78.233)*43758.5453),q=(n=>n-Math.floor(n))(k*917.3)
     const size=t<.5?(.22+.3*q)*Math.sqrt(t/.5)*(1+.06*sin(t*70)):0
     blobs.setMatrixAt(i,matrix.makeScale(size,size*.55,size).setPosition(bog.x+(k*2-1)*(bog.w-1),bog.level,bog.z+(q*2-1)*(bog.l-1)))
   }
   blobs.instanceMatrix.needsUpdate=true
 }
 const water=mat(0x7fd6f2,{roughness:.04,transparent:true,opacity:.5,depthWrite:false})
 water.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{ripple:noise,clock,rings:wakes})
   s.vertexShader='varying vec3 poolAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npoolAt=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='varying vec3 poolAt;uniform sampler2D ripple;uniform float clock;\n'+ringCode+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 poolRing=ringWaves(poolAt.xz,clock);
     float poolFoam=min(1.,poolRing.z*poolRing.z*1.3);diffuseColor=mix(diffuseColor,vec4(1.),poolFoam*.6);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 q=poolAt.xz*.11+clock*vec2(.016,.011),k=poolAt.zx*.17-clock*vec2(.013,.019);
     vec2 swell=vec2(texture2D(ripple,q+vec2(.01,0.)).r-texture2D(ripple,q-vec2(.01,0.)).r+texture2D(ripple,k+vec2(.01,0.)).r-texture2D(ripple,k-vec2(.01,0.)).r,
       texture2D(ripple,q+vec2(0.,.01)).r-texture2D(ripple,q-vec2(0.,.01)).r+texture2D(ripple,k+vec2(0.,.01)).r-texture2D(ripple,k-vec2(0.,.01)).r);
     swell+=poolRing.xy*.3;
     normal=normalize((viewMatrix*vec4(normalize(vec3(-swell.x*1.6,1.,-swell.y*1.6)),0.)).xyz);`)
 }
 water.customProgramCacheKey=()=>'paddling'
 const pond=new T.Mesh(new T.CircleGeometry(pool.r-.45,64).rotateX(-PI/2),water)
 pond.position.set(pool.x,pool.level,pool.z);scene.add(pond)
 yield

 // ---- Everything a garden collects -----------------------------------------------------
 const garden=plant({T,scene,put,add,box,cylinder,ball,tube,turn,mat,grain,paint,bumps,rand,piece,wooden,saw,barkPhoto,rockPhoto,photo,image,looks,rubber,screw,hose,RoundedBoxGeometry,mergeGeometries,clock,specs:props})
 const flame=new T.MeshBasicMaterial({color:new T.Color(0xffb648).multiplyScalar(4)})
 // String lights along the fence and under the eaves, and a glow in every lantern.
 {
   const top=39.5,side=(x1,z1,x2,z2,n)=>Array.from({length:n+1},(_,i)=>[x1+(x2-x1)*i/n,top,z1+(z2-z1)*i/n]),f=fence-.6
   festoon(scene,[side(-f,-f,f,-f,7),side(f,-f,f,f,7),side(-f,f,-f,-f,7),side(-f,f,-47,f,2),side(47,f,f,f,2),Array.from({length:6},(_,i)=>[-46+i*18.4,66.5,fence-6.5])])
   const flames=lanterns.map(o=>[o.x,relief(o.x,o.z)+1.75,o.z])
   halos(scene,flames,{size:2.6,strength:1.1})
   for(const [x,y,z] of flames)ball(flame,x,y,z,.24,1,1.7,1,10)
 }
 yield
 for(const [m,parts] of batches)for(const list of parts)if(list.length){
   const item=new T.Mesh(mergeGeometries(list),m)
   item.castShadow=!m.transparent;item.receiveShadow=true;scene.add(item)
 }
 yield

 // ---- Grass -----------------------------------------------------------------------------
 // Knee-high to a truck. Blades lean away from the tires and sway in the wind.
 const blade=[],tint=[],index=[]
 for(let b=0;b<11;b++){
   const a=b*2.4+.4,lean=.16+.5*((b*.37)%1)**1.5,tall=.5+.5*((b*.61)%1),x=.24*cos(a*2.3),z=.24*sin(a*1.7),w=.021+.012*((b*.77)%1)
   const k=blade.length/3
   for(const [t,q] of [[0,1],[.5,.8],[1,0]])for(const s of q?[-1,1]:[0]){
     blade.push(x+cos(a)*lean*t*t+s*w*q*-sin(a),tall*t,z+sin(a)*lean*t*t+s*w*q*cos(a));const c=(.3+.75*t)*(.8+.4*((b*.53)%1));tint.push(c*(b%5?1:1.35),c,c*.85)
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
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+SOFT('1.')).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')
 }
 lawn.customProgramCacheKey=()=>'lawn'
 const SIZE=16,plots=[],object=new T.Object3D(),greens=[0x5f8a28,0x4c7424,0x769432,0x426a22].map(c=>new T.Color(c))
 for(let X=-96;X<96;X+=SIZE)for(let Z=-96;Z<96;Z+=SIZE){
   yield
   const list=[]
   for(let u=0;u<SIZE;u+=.62)for(let v=0;v<SIZE;v+=.62){
     const x=X+u+rand()*.6,z=Z+v+rand()*.6,bare=soil(x,z)
     if(bare>.12+rand()*.6||hypot(x,z)<14.2||hypot(x-pool.x,z-pool.z)<15||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<.3||offYard(x,z,1)||stackAt(x,z)>relief(x,z))continue
     const rough=max(0,min(1,(max(abs(x),abs(z))-84)/10)),size=(.42+rand()*.4)*(1+rough*.9)*(bare>.05?.7:1)
     object.position.set(x,relief(x,z)-.03,z);object.scale.set(size*1.25,size,size*1.25);object.rotation.y=rand()*7
     object.updateMatrix();list.push([object.matrix.clone(),(k=>k?warm(greens[whole(rand()*4)].clone(),k):greens[whole(rand()*4)])(lit(x,z))])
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
 const COUNT=900,drops=new Float32Array(COUNT*3).fill(-50),speed=new Float32Array(COUNT*3),life=new Float32Array(COUNT),look=new Float32Array(COUNT*4)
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
     float a=atan(r.y,r.x),fluid=smoothstep(.3,.6,tone.b),edge=.76+mix(.1,.05,fluid)*sin(a*2.+tone.a)+mix(.06,.02,fluid)*sin(a*5.-tone.a*1.7);
     r.y*=1.+(.9+fluid)*max(-r.x,0.);
     float d=length(r)/edge;if(d>1.)discard;
     float lump=sin(q.x*9.+tone.a)*sin(q.y*8.-tone.a),lit=.75+.45*q.y/max(edge,.2)+.18*lump;
     float glint=smoothstep(.9,1.,1.-length(r-vec2(-.1,.25))*.9)*.35;
     gl_FragColor=vec4(tone.rgb*max(lit,.25)+glint*(.4+fluid*.5),(1.-smoothstep(mix(.82,.3,fluid),1.,d))*mix(1.,.72,fluid));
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
       if(whole(i+time*(2+min(9,pace*1.7)))%rig.wheels.length===0&&abs(time-(rig.ringed??-9))>.5/(1+pace*.9)){rig.ringed=time;ripple(hub.x,hub.z,min(1,.25+energy*.7))}
       const want=energy*density.value*dt*(own?62:24)
       for(let n=whole(want+rand());n>0;n--){
         const s=rand()*2-1,spin=own?sim.wheels[i].speed:pace,c=cos(sim.yaw),q=sin(sim.yaw)
         // Most of it is fine spatter low to the ground, some are clods that fly high.
         const clod=rand()<.3,back=(.25+rand()*.6)*min(9,max(pace*.3,abs(spin))),wide=s*(clod?.5:1.5)*(1+pace*.18)
         fling(hub.x+s*.25,level+.05,hub.z+(rand()-.5)*.4,vx*.35+q*back+c*wide,clod?2+rand()*(1.8+energy*2.8):.7+rand()*(1.2+energy*1.6),vz*.35+c*back-q*wide,muddy,clod?.08+rand()*.15:.025+rand()*.055)
       }
     })
   }
   let landed=rand()<.25
   for(let i=0;i<COUNT;i++)if(life[i]>0){
     life[i]-=dt;speed[i*3+1]-=9.81*dt
     for(let k=0;k<3;k++)drops[i*3+k]+=speed[i*3+k]*dt
     if(life[i]<=0||drops[i*3+1]<-1.2){
       if(landed&&look[i*4+3]>.12){landed=false;if(drops[i*3+1]>-1.3&&liquidAt(drops[i*3],drops[i*3+2])>-9)ripple(drops[i*3],drops[i*3+2],.4)}
       life[i]=0,drops[i*3+1]=-50
     }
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
 const trialScene=dressTrials(scene,4,height.ground)
 let time=0
 // Loose things float on mud and water, and roll under the planks.
 const floor=(x,z)=>max(height(x,z,1,-Infinity),liquidAt(x,z))
 return {scene,height,solid:height,floor,items:[],loose:[],props:garden.props,train:garden.train,play:garden.play,spots:yardSounds,stir,
   update(dt,x=0,z=0,y=0){
     time+=dt;clock.value=time;trialScene.update()
     if(hypot(x-bog.x,z-bog.z)<70)bubble(time)
     press.value.set(x,y,z)
     light(x,z)
     // Only there to cast shade, which Low does not draw.
     canopy.visible=density.value>.5
     const range=18+30*min(2,density.value),share=min(1,.3+density.value*.7)
     for(const plot of plots){
       const {center,radius}=plot.boundingSphere,d=hypot(center.x-x,center.z-z)-radius
       plot.visible=d<range;plot.count=whole(plot.userData.full*share*(d>range*.45?.55:1))
     }
     garden.update(dt,time,x,z)
   }}
}
