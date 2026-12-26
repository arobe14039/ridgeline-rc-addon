// Draws the Kitchen Grand Prix. The road, its edges and what is solid come from
// grandprix.js. Everything here stands behind the barrier and is only scenery.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {follow,windows} from './lighting.js'
import {grain,photo} from './surface.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
import {drawDebris} from './debris.js'
import {openLarder} from './larder.js'
import {bakery} from './bakes.js'
import {trafficCone} from './pantry.js'
import {bringToLife} from './life.js'
import {airClock} from './clutter.js'
import {kitchen,sections,beside,life} from './grandprix.js'
import {startLine,toastIsland,sink,breakfast,tunnel,hob,bakerCorner,infield,edges,chevrons,bunting,crowd} from './grandprixprops.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const {path,length,bounds}=kitchen,n=path.length

export function* grandprixSteps(loose){
 const scene=new T.Scene(),loader=new T.TextureLoader(),time={value:0}
 const image=file=>{
   const source=globalThis.boot?.texture(file)
   const tex=source?new T.Texture(source):loader.load(new URL(file,import.meta.url).href)
   if(source){
     if(source.complete&&source.naturalWidth)tex.needsUpdate=true
     else source.addEventListener('load',()=>{tex.needsUpdate=true},{once:true})
   }
   tex.colorSpace=T.SRGBColorSpace
   return tex
 }
 // ---- Light: the same room and the same sun as the Kitchen
 scene.fog=new T.FogExp2(0xffeacd,.0052)
 const pano=image('kitchen.jpg')
 pano.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=pano
 scene.backgroundRotation.y=scene.environmentRotation.y=-.98
 scene.backgroundBlurriness=.02
 scene.environmentIntensity=.6
 scene.userData.studio={pano,panels:[[-.6,.75,7,4,0xffe2b8,9],[2.2,.9,2,9,0xcfe6ff,5],[1.1,1.35,3,3,0xfff4e2,5]]}
 scene.backgroundIntensity=1.12
 const sun=new T.DirectionalLight(0xffd9a6,5)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-31,top:31,near:.5,far:95})
 sun.shadow.bias=-.00013;sun.shadow.normalBias=.026;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0xfff5ed,0xe6a372,.18))
 windows(scene,{width:290,depth:230,height:24,x:-3,z:-5})
 const bounce=new T.DirectionalLight(0xbdeaff,.34)
 bounce.position.set(9,7,9);scene.add(bounce)

 let seed=97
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
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,...props})
 // One mesh per material.
 const batches=new Map()
 let target=null
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z))
   if(target){target.push({geometry:g,material:m});return}
   if(!batches.has(m))batches.set(m,[])
   batches.get(m).push(g.index?g.toNonIndexed():g)
 }
 const box=(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)
 const cylinder=(m,x,y,z,r,h,k=32)=>add(new T.CylinderGeometry(r,r,h,k),m,x,y,z)
 const ring=(m,x,y,z,r,t)=>add(new T.TorusGeometry(r,t,8,48),m,x,y,z,PI/2)
 const lathe=(m,points,x,y,z,k=36)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k),m,x,y,z)
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64)
   g.addColorStop(0,'#351502bd');g.addColorStop(.6,'#3b170854');g.addColorStop(1,'#431e0900')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
 const shade=(x,z,w,d,y=.012)=>add(new T.PlaneGeometry(w,d),shadow,x,y,z,-PI/2)
 const wood=image('oak.jpg')
 wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.anisotropy=8
 const tile=name=>{const t=image('photo-'+name+'.webp');t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}

 // ---- Counter: oak, with the sink cut out of it ------------------------------------
 const oak=grain(mat(0xffdbb1,{map:wood,bumpMap:wood,bumpScale:.09,roughness:.36}),{scale:1.1,tone:.1,bump:.004,gloss:.34})
 {
   // Along the sink the squares get small enough to hide under its rim.
   const pos=[],uv=[],put=(x,z,s)=>{for(const [u,v] of [[0,0],[0,s],[s,s],[0,0],[s,s],[s,0]]){pos.push(x+u,0,z+v);uv.push((x+u)/40,-(z+v)/51)}}
   const sunk=(x,z,pad)=>{const s=kitchen.near(x,z);if(!s)return false;const {p,off}=s,wall=off>0?p.right:p.left;return p.lift<.1&&abs(off)<wall+pad+(kitchen.level(p,off>0?p.right:-p.left)<-.02?1.9:1.1)}
   for(let x=bounds.x0;x<bounds.x1;x+=2)for(let z=bounds.z0;z<bounds.z1;z+=2){
     if(!sunk(x+1,z+1,2)){put(x,z,2);continue}
     for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(!sunk(x+i*.5+.25,z+j*.5+.25,0))put(x+i*.5,z+j*.5,.5)
   }
   const g=new T.BufferGeometry(),up=new Float32Array(pos.length)
   for(let i=1;i<up.length;i+=3)up[i]=1
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(up,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const top=new T.Mesh(g,oak);top.receiveShadow=true;scene.add(top);split(top,32)
   const w=bounds.x1-bounds.x0,d=bounds.z1-bounds.z0,x=(bounds.x0+bounds.x1)/2,z=(bounds.z0+bounds.z1)/2
   // The edge in short lengths: one long thin box bled through the road in dots.
   const side=(long,u,v,turn)=>{const k=Math.ceil(long/16);for(let i=0;i<k;i++){const o=(i+.5)*long/k-long/2;add(new T.PlaneGeometry(long/k,1.4),oak,u+o*cos(turn),-.7,v-o*sin(turn),0,turn)}}
   side(w,x,z+d/2,0);side(w,x,z-d/2,PI);side(d,x+w/2,z,PI/2);side(d,x-w/2,z,-PI/2)
 }
 yield

 // ---- Surfaces of the road ------------------------------------------------------------
 // Pictures are 18 units square, `k` pixels per unit.
 const S=1024,K=S/18
 const specks=(c,count,colors,size=2)=>{for(let i=0;i<count;i++){c.fillStyle=colors[floor(rand()*colors.length)];const r=.4+rand()*size;c.fillRect(rand()*S,rand()*S,r,r)}}
 const blots=(c,count,dark,light,from=30,to=140)=>{for(let i=0;i<count;i++){
   const x=rand()*S,y=rand()*S,r=from+rand()*(to-from),d=rand()<.5
   for(const [u,v] of [[0,0],[S,0],[-S,0],[0,S],[0,-S]]){
     if(x+u<-r||x+u>S+r||y+v<-r||y+v>S+r)continue
     const g=c.createRadialGradient(x+u,y+v,0,x+u,y+v,r);g.addColorStop(0,d?dark:light);g.addColorStop(1,(d?dark:light).slice(0,7)+'00')
     c.fillStyle=g;c.fillRect(x+u-r,y+v-r,2*r,2*r)
   }
 }}
 const chalk=(c,x,y,w,h)=>{c.fillStyle='#f4f1e6c8';c.fillRect(x,y,w,h);for(let i=0;i<w*h/16;i++){c.fillStyle='#2e353a90';c.fillRect(x+rand()*w,y+rand()*h,1+rand()*2,1+rand()*2)}}
 const surfaces={
   // A school slate, wiped many times.
   slate:grain(mat(0xffffff,{roughness:.78,map:paint(S,S,c=>{
     c.fillStyle='#39424a';c.fillRect(0,0,S,S);blots(c,90,'#20262b40','#8d989f22')
     for(let i=0;i<150;i++){c.strokeStyle=rand()<.6?'#c9d2d412':'#1b202418';c.lineWidth=2+rand()*16;const x=rand()*S,y=rand()*S;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+rand()*160-80,y+90,x+rand()*200-100,y+160+rand()*120);c.stroke()}
     specks(c,16000,['#ffffff16','#0c101218','#d8e2e514'],2.4)
     for(let i=0;i<3;i++)chalk(c,S/2-5,i*S/3+40,10,S/6)
   })}),{scale:3.4,tone:.22,bump:.012,gloss:.2}),
   // End-grain chopping board, oiled and knife-marked.
   board:grain(mat(0xffffff,{roughness:.52,map:paint(S,S,c=>{
     const tones=['#c08a52','#b17a43','#cc9a62','#a66f3b','#d3a56e','#b98149'],w=S/9
     for(let i=0;i<9;i++)for(let y=-((i*317)%200),k=0;y<S;k++){
       const h=(k+i)%4===3?210:310;c.fillStyle=tones[(i*5+k*3)%6];c.fillRect(i*w,y,w,h)
       for(let j=0;j<44;j++){c.fillStyle=rand()<.6?'#6f421c22':'#ffe0ae22';c.fillRect(i*w+rand()*w,y,1+rand()*2.4,h)}
       c.fillStyle='#4b2a1270';c.fillRect(i*w,y,w,2);c.fillRect(i*w,y,2,h);y+=h
     }
     for(let i=0;i<170;i++){c.strokeStyle=rand()<.6?'#5a341630':'#ffe9c640';c.lineWidth=1+rand();const x=rand()*S,y=rand()*S,a=rand()*PI,l=30+rand()*120;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(a)*l,y+sin(a)*l);c.stroke()}
     blots(c,30,'#5a341622','#ffe6b81c')
   })}),{scale:2.2,tone:.12,bump:.008,gloss:.24}),
   // Brushed steel, scratched by years of plates, still wet.
   steel:grain(mat(0xffffff,{metalness:.5,roughness:.5,map:paint(S,S,c=>{
     c.fillStyle='#77828a';c.fillRect(0,0,S,S);blots(c,40,'#4a545a2c','#dfe8ec2c',60,200)
     for(let i=0;i<5200;i++){c.fillStyle=rand()<.5?'#ffffff16':'#2b343a18';c.fillRect(rand()*S,rand()*S,1,30+rand()*220)}
     for(let i=0;i<130;i++){c.strokeStyle='#ffffff2c';c.lineWidth=.8+rand();const x=rand()*S,y=rand()*S;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+rand()*90,y+rand()*90,x+rand()*220-110,y+rand()*220-110);c.stroke()}
     // Rows of raised dots for the tires.
     for(let i=0;i<18;i++)for(let j=0;j<18;j++){const x=(i+.5+(j%2)*.5)*S/18,y=(j+.5)*S/18,g=c.createRadialGradient(x-2,y-2,1,x,y,9);g.addColorStop(0,'#eef5f8');g.addColorStop(.55,'#8c989f');g.addColorStop(1,'#59646a00');c.fillStyle=g;c.fillRect(x-9,y-9,18,18)}
   })}),{scale:2,tone:.08,bump:.003,gloss:.34}),
   // A checked tablecloth, pulled tight.
   cloth:grain(mat(0xffffff,{roughness:.94,map:paint(S,S,c=>{
     c.fillStyle='#f3ead8';c.fillRect(0,0,S,S);const w=S/12
     for(let i=0;i<6;i++){c.fillStyle='#b9232688';c.fillRect(i*2*w,0,w,S);c.fillRect(0,i*2*w,S,w)}
     for(let i=0;i<S;i+=3){c.fillStyle='#3a100814';c.fillRect(i,0,1,S);c.fillStyle='#fff3';c.fillRect(0,i,S,1)}
     blots(c,26,'#6a2a1420','#fff8e418')
   })}),{scale:7,tone:.2,bump:.02,gloss:.1}),
   // A griddle plate of cast iron, with a glow under it.
   iron:grain(mat(0xffffff,{roughness:.55,metalness:.35,map:paint(S,S,c=>{
     c.fillStyle='#33363a';c.fillRect(0,0,S,S);blots(c,70,'#15171a60','#6d625644')
     for(let j=0;j<24;j++){const y=j*S/24,g=c.createLinearGradient(0,y,0,y+S/24);g.addColorStop(0,'#0008');g.addColorStop(.3,'#8f959a40');g.addColorStop(.62,'#8f959a18');g.addColorStop(1,'#0007');c.fillStyle=g;c.fillRect(0,y,S,S/24)}
     specks(c,14000,['#00000030','#c9b8a01c','#7a4a2a26'],2.6)
     for(let i=0;i<3;i++)chalk(c,S/2-5,i*S/3+40,10,S/6)
   })}),{scale:4.6,tone:.3,bump:.02,gloss:.25}),
   // Flour rolled out over the worktop.
   flour:grain(mat(0xffffff,{roughness:.96,map:paint(S,S,c=>{
     c.fillStyle='#cda473';c.fillRect(0,0,S,S)
     for(let i=0;i<700;i++){c.fillStyle=rand()<.6?'#7c4d2424':'#ffe3b424';c.fillRect(rand()*S,rand()*S,1+rand()*3,60+rand()*260)}
     blots(c,150,'#fffdf6b8','#fff8ec80',30,150);specks(c,26000,['#fffdf6b0','#ffffff80','#b98a5630'],2.8)
   })}),{scale:4.6,tone:.14,bump:.03,gloss:.05})
 }
 yield
 // A strip along the lap, from distance d0 to d1. `at(p, t)` is the place across
 // the road and the height over it, for t from 0 (left) to 1.
 function strip(d0,d1,cols,at,uv,step=1){
   const i0=floor(d0/length*n),i1=min(n,round(d1/length*n)),pos=[],tex=[],idx=[],W=cols+1
   let rows=0
   for(let i=i0;;i=min(i1,i+step)){
     const p=path[i%n],d=p.distance+(i>=n?length:0)
     for(let k=0;k<=cols;k++){const [off,y]=at(p,k/cols);pos.push(p.x-p.dz*off,y,p.z+p.dx*off);tex.push(...uv(off,d,k/cols,p))}
     rows++
     if(i>=i1)break
   }
   for(let r=0;r+1<rows;r++)for(let k=0;k<cols;k++){const a=r*W+k;idx.push(a,a+W+1,a+1,a,a+W,a+W+1)}
   // Seen from above, right is clockwise from ahead.
   for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]]
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals()
   return g
 }
 const show=(g,m,{cast=false,order=0,cut=true}={})=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=cast;o.renderOrder=order;scene.add(o);if(cut)split(o,40);return o}
 const road=(p,off,over=0)=>kitchen.level(p,off,0,true)+over
 const ends=sections.map((s,i)=>[s[0],sections[i+1]?.[0]??length,s])
 for(const [d0,d1,[,,,kind]] of ends)show(strip(d0,d1,12,(p,t)=>{const o=(t*2-1)*p.half;return [o,road(p,o,.016)]},(o,d)=>[o/18+.5,d/18]),surfaces[kind])

 // ---- Along both edges: a painted curb, then sugar ------------------------------------------
 const curb=grain(mat(0xffffff,{roughness:.6,map:paint(64,256,(c,w,h)=>{
   c.fillStyle='#f2ece0';c.fillRect(0,0,w,h);c.fillStyle='#c4281f';c.fillRect(0,0,w,h/2)
   for(let i=0;i<500;i++){c.fillStyle=rand()<.5?'#2a141014':'#ffffff22';c.fillRect(rand()*w,rand()*h,1+rand()*5,1+rand()*3)}
 })}),{scale:4,tone:.2,bump:.01})
 const crystals=paint(512,512,(c,w,h)=>{
   c.fillStyle='#efe9dd';c.fillRect(0,0,w,h)
   for(let i=0;i<15000;i++){const s=1.4+rand()*2.8;c.fillStyle=['#ffffff','#d9cfbd','#fbf7ee','#c8bca6','#fffdf8'][floor(rand()*5)]+'b0';c.save();c.translate(rand()*w,rand()*h);c.rotate(rand()*3);c.fillRect(0,0,s,s);c.restore()}
 })
 const sugar=grain(mat(0xffffff,{map:crystals,roughness:.7}),{scale:9,tone:.3,bump:.05,gloss:.5})
 const suds=paint(512,512,(c,w,h)=>{
   c.fillStyle='#dfeef2';c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){const x=rand()*w,y=rand()*h,r=2+rand()**3*24,g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,'#ffffffd0');g.addColorStop(.75,'#e4f3f780');g.addColorStop(.93,'#9fc3cf90');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 })
 const foam=grain(mat(0xffffff,{map:suds,roughness:.22}),{scale:3,tone:.1,bump:.05,gloss:.3})
 for(const s of [-1,1]){
   show(strip(0,length,4,(p,t)=>{const o=s*(p.half-.5+(s>0?t:1-t));return [o,road(p,o,.02+.075*sin(PI*t)**.6)]},(o,d,t)=>[t,d/2.5]),curb)
   const wet=p=>p.distance>216&&p.distance<290
   for(const [d0,d1,m] of [[0,216,sugar],[216,290,foam],[290,length,sugar]])show(strip(d0,d1,3,(p,t)=>{const k=s>0?t:1-t,w=(s>0?p.right:p.left)-p.half+.5,o=s*(p.half+.4+k*w);return [o,road(p,min(abs(o),s>0?p.right:p.left)*s,.02+.2*k*k+.05*sin(o*3+p.distance*.8)*k)]},(o,d)=>[o/7,d/7]),m)
 }
 // Rubber laid down on the quick line, and the marks of drifts.
 {
   const marks=paint(256,1024,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#1a141000');g.addColorStop(.3,'#1a141034');g.addColorStop(.7,'#1a141034');g.addColorStop(1,'#1a141000');c.fillStyle=g;c.fillRect(0,0,w,h)
     for(let i=0;i<26;i++){const x=20+rand()*(w-40);c.strokeStyle='rgba(18,14,12,'+(.05+rand()*.16)+')';c.lineWidth=5+rand()*5;for(const u of [0,36]){c.beginPath();for(let y=-20;y<=h+20;y+=16)c.lineTo(x+u+12*sin(y/h*2*PI+i),y);c.stroke()}}
   })
   const lay=Array.from({length:n},(_,i)=>{let t=0;for(let k=-46;k<=46;k+=2)t+=path[(i+k+n)%n].turn;return clamp(t/47*120,-1,1)})
   const rubber=mat(0xffffff,{map:marks,transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1})
   for(const [d0,d1] of [[0,165],[180,length]])show(strip(d0,d1,6,(p,t)=>{const o=clamp(lay[p.i]*(p.half-3.4),p.lo+2.6,p.hi-2.6)+(t*2-1)*2.7;return [o,road(p,o,.03)]},(o,d,t)=>[t,d/26]),rubber,{order:1})
 }
 // Kickers: bent birch ply with arrows, standing on the road.
 for(const [from,lip,,lo,hi] of kitchen.kickers){
   const deck=mat(0xffffff,{roughness:.55,map:paint(512,512,(c,w,h)=>{
     c.fillStyle='#dcb27c';c.fillRect(0,0,w,h)
     for(let i=0;i<420;i++){c.fillStyle=rand()<.5?'#8a5a2c1c':'#fff0d01c';c.fillRect(rand()*w,rand()*h,1+rand()*3,60+rand()*240)}
     c.fillStyle='#1d2126';c.fillRect(0,0,26,h);c.fillRect(w-26,0,26,h)
     c.strokeStyle='#ff6a1f';c.lineWidth=46;c.lineJoin='miter';for(const y of [150,300,450]){c.beginPath();c.moveTo(96,y);c.lineTo(w/2,y-100);c.lineTo(w-96,y);c.stroke()}
     for(let i=0;i<14;i++){c.strokeStyle='rgba(20,16,14,'+(.08+rand()*.14)+')';c.lineWidth=12;const x=60+rand()*(w-120);c.beginPath();c.moveTo(x,h);c.lineTo(x+rand()*60-30,0);c.stroke()}
   })})
   show(strip(from,lip+1,18,(p,t)=>{const o=lo-.5+t*(hi-lo+1);return [o,road(p,o,.03)+kitchen.level(p,o)-road(p,o)]},(o,d,t)=>[t,(d-from)/(lip-from)]),deck,{cast:true,cut:false})
 }
 // Where one surface ends and the next begins: a strip of brass.
 const brass=mat(0xd0ab62,{metalness:.9,roughness:.34})
 for(const [d] of ends.slice(1,-1))show(strip(d-.5,d+.5,8,(p,t)=>{const o=(t*2-1)*p.half;return [o,road(p,o,.034)]},(o,d,t)=>[t,d]),brass,{cut:false})
 yield

 // ---- Barrier: paper straws on corks, and metal pipes at the sink and the hob ------------------
 const straw=(a,b)=>mat(0xffffff,{roughness:.58,map:paint(128,128,(c,w,h)=>{
   c.fillStyle=b;c.fillRect(0,0,w,h);c.fillStyle=a
   for(const x of [-w,0,w]){c.beginPath();c.moveTo(x,0);c.lineTo(x+w*.5,0);c.lineTo(x+w*1.5,h);c.lineTo(x+w,h);c.fill()}
 })})
 const chrome=mat(0xe9edf0,{metalness:1,roughness:.1}),copper=mat(0xc9794a,{metalness:.95,roughness:.28}),steel=surfaces.steel
 const straws={red:straw('#c92a22','#f6f0e4'),teal:straw('#1f8a8c','#f6f0e4'),yellow:straw('#e9a21b','#f8f2e6'),navy:straw('#24466f','#f6f0e4')}
 const rail=[['red',0],['yellow',98],['chrome',203],['yellow',296],['navy',328],['red',411],['copper',455],['yellow',529],['teal',582],['red',663]].map(([m,d],i,all)=>[d,all[i+1]?.[1]??length,straws[m]??{chrome,copper}[m]])
 const cork=grain(mat(0xc99a66,{roughness:.92}),{scale:9,tone:.5,bump:.03})
 const corks=[]
 for(const s of [-1,1]){
   for(const [d0,d1,m] of rail)for(const [r,h] of [[.36,.42],[.32,1.08]]){
     const g=strip(d0,d1,8,(p,t)=>{const a=-t*2*PI,wall=s>0?p.right:p.left,o=s*(wall+.46)+r*cos(a);return [o,road(p,s*wall,h+r*sin(a))]},(o,d,t)=>[t*2,d/2.6],2)
     show(g,m,{cast:true})
   }
   for(let d=4;d<length;d+=8.3){const {p}=beside(d),wall=s>0?p.right:p.left,o=s*(wall+1.02);corks.push([p.x-p.dz*o,road(p,s*wall),p.z+p.dx*o,d])}
 }
 {
   const g=new T.CylinderGeometry(.5,.46,1.75,14),o=new T.Object3D(),mesh=new T.InstancedMesh(g,cork,corks.length)
   corks.forEach(([x,y,z,d],i)=>{o.position.set(x,y+.82,z);o.rotation.set(.06*sin(d),d,.06*cos(d*3));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
   mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 // Under the edge: boards down to the worktop, or the wall of the sink up to it.
 const ply=photo(mat(0xc99a62,{roughness:.8,side:T.DoubleSide}),{map:tile('boards'),scale:.14,depth:.05}),wall=mat(0xb9c1c6,{metalness:.9,roughness:.3,side:T.DoubleSide})
 for(const s of [-1,1]){
   const rim=p=>road(p,s*(s>0?p.right:p.left)),wide=p=>s>0?p.right:p.left,runs=[]
   let from=0,kind=null
   const of=p=>{const y=rim(p);return y<-.02?'sink':y>.05?'ply':null}
   for(let i=0;i<=n;i++){const k=i<n?of(path[i]):null;if(k!==kind){if(kind)runs.push([kind,path[from].distance,i<n?path[i].distance:length]);kind=k;from=i}}
   for(const [k,d0,d1] of runs){
     if(d1-d0<1)continue
     const flip=s>0?t=>t:t=>1-t
     if(k==='ply')show(strip(d0,d1,3,(p,t)=>{const u=flip(t),y=rim(p),o=wide(p)+[.1,1.5,1.62,1.7][round(u*3)];return [s*o,[y,y-.02,y-.2,-.02][round(u*3)]]},(o,d,t)=>[t,d/8],2),ply,{cast:true})
     else show(strip(d0,d1,6,(p,t)=>{const i=round(flip(t)*6),y=rim(p),o=wide(p)+[.1,.7,1.1,1.6,1.8,3,3.1][i];return [s*o,[y,y+.05,y*.7,y*.06,.07,.07,-.02][i]]},(o,d,t)=>[t,d/8],2),wall,{cast:true})
   }
 }
 yield

 // ---- Scans, placed clear of the road and of each other ----------------------------------------
 // The scans are often here first, so nothing is packed until it all has its place.
 let allPlaced;const placed=new Promise(resolve=>{allPlaced=resolve})
 const larder=openLarder(scene,shadow,placed),bakes=bakery({add,mat,paint,rand,box,ring,cylinder}),taken=[]
 const shelf=name=>{
   const scans=scanSet(name,{relief:name!=='hob'}),list=[],mesh=new T.Mesh(new T.BufferGeometry(),scans.material)
   mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh)
   Promise.all([scans.ready,placed]).then(([shapes])=>{mesh.geometry=gather(shapes,list);mesh.visible=true;split(mesh,32)}).catch(e=>console.error('Scans unavailable',e))
   return (id,x,y,z,turn=0,size=[1,1,1],tilt=0)=>list.push({id,matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,turn,0,'YXZ')),new T.Vector3(...size))})
 }
 const sets={l:larder.stand,k:shelf('kitchen'),p:shelf('pantry'),h:shelf('hob')}
 // How far a spot is from the nearest barrier and the edge of the counter.
 const free=(x,z)=>{
   const s=kitchen.near(x,z);let d=min(x-bounds.x0,bounds.x1-x,z-bounds.z0,bounds.z1-z)
   if(s)d=min(d,s.off>0?s.off-s.p.right-1.7:-s.off-s.p.left-1.7)
   for(const [u,v,r] of taken)d=min(d,hypot(u-x,v-z)-r)
   return d
 }
 // id in a set, size, how much room it needs across.
 function put(name,x,z,turn=0,k=1,r=0,y=0){
   if(r&&free(x,z)<.2)return
   const [set,id]=name.split(':')
   sets[set](id,x,y,z,turn,[k,k,k])
   if(r){taken.push([x,z,r]);if(!y)shade(x,z,r*2.7,r*2.7)}
 }
 const claim=(x,z,r)=>taken.push([x,z,r])
 const kit={scene,time,rand,paint,mat,add,box,cylinder,ring,lathe,shade,put,claim,free,sets,larder,bakes,strip,show,road,chrome,brass,copper,steel,ply,cork,straws,wood,surfaces,image,tile}
 const moving=[]
 for(const part of [startLine,crowd,toastIsland,sink,breakfast,tunnel,hob,bakerCorner,infield,edges,chevrons,bunting]){part(kit,moving);yield}
 const things=bringToLife({scene,larder,add,mat,paint,rand,shadow,life})
 for(const [m,parts] of batches){
   const o=new T.Mesh(mergeGeometries(parts),m)
   o.castShadow=o.receiveShadow=m!==shadow&&!m.transparent
   scene.add(o)
 }
 yield
 // ---- Loose things
 const cone=trafficCone({add,mat,paint,rand}),cubeSkin=grain(mat(0xffffff,{map:crystals,roughness:.75}),{scale:9,tone:.3,bump:.04,gloss:.4})
 const piece=draw=>{target=[];draw();const parts=target;target=null;return parts}
 const props=drawDebris(scene,loose,spec=>piece(spec.kind==='cone'?cone:()=>add(new RoundedBoxGeometry(.84,.84,.84,2,.07),cubeSkin)))
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1500},()=>[(rand()-.5)*250,rand()*15,(rand()-.5)*190-5]).flat(),3))
 const flecks=new T.Points(motes,new T.PointsMaterial({size:.035,color:0xffeabd,transparent:true,opacity:.5,depthWrite:false}));scene.add(flecks)
 const height=(x,z)=>kitchen.ground(x,z)
 height.grip=()=>1.06
 allPlaced()
 return {scene,height,solid:height,props,signal:kit.signal,items:[],loose:[],movers:things.movers,update(dt,x=0,z=0){
   follow(sun,x,z,-19,22,-20)
   time.value=airClock()%3600
   things.update(dt,x,z)
   for(const move of moving)move(time.value,dt,x,z)
   flecks.position.set(.55*sin(time.value*.43),.28*sin(time.value*.65),.24*cos(time.value*.61))
 }}
}
