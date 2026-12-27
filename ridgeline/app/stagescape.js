// Draws the offroad trials. Every shape follows a piece laid by stagekit.js, so
// what you see is what the tires touch. Each course builds from its own things:
// mine timbers, kitchen goods, toys or what lies about in a garden.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {byCourse} from './stages.js'
import {rockAt} from './boulders.js'
import {photo,grain} from './surface.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
const {PI,sin,cos,abs,min,max,round,ceil,floor,hypot,tan,atan2}=Math
const TOYS=[0xd8402f,0x2f6fd0,0xf0b428,0x3f9d56,0xe8772e]

function picture(file,data=false){
 const source=globalThis.boot.texture(file),tex=new T.Texture(source)
 if(source.complete&&source.naturalWidth)tex.needsUpdate=true
 else source.addEventListener('load',()=>{tex.needsUpdate=true},{once:true})
 tex.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
 return tex
}
function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
// From a piece's own axes to the course. x is to the right of travel, z behind,
// y = 0 its top. Slopes are a shear, exactly as the contact surface has them.
const frame=(o,rise=o.rise??0,bank=o.bank??0)=>new T.Matrix4().set(
 o.c,0,o.s,o.x,
 bank/(o.w||1),1,-rise/(o.d||1),o.y,
 -o.s,0,o.c,o.z,
 0,0,0,1)
// A beam along z with its top at 0 and the upper edges planed off.
function beam(width,height,length,cut,shift,edge=min(.05,height*.3,width*.2)){
 const w=width/2,l=length/2,ring=[[-w,-height],[-w,-edge],[-w+edge,0],[w-edge,0],[w,-edge],[w,-height]],P=[],N=[],U=[],I=[]
 // One strip of the photographed boards, along the grain.
 const strip=(u,v)=>[(cut+.5+min(.46,max(-.46,u)))/8,v/24+shift]
 ring.forEach((a,i)=>{
   const b=ring[(i+1)%6],dx=b[0]-a[0],dy=b[1]-a[1],n=hypot(dx,dy),k=P.length/3
   for(const [p,z] of [[a,-l],[b,-l],[b,l],[a,l]]){
     P.push(p[0],p[1],z);N.push(-dy/n,dx/n,0)
     U.push(...strip((abs(dx)>abs(dy)?p[0]:p[1]+height/2)/max(width,.8),z))
   }
   I.push(k,k+2,k+1,k,k+3,k+2)
 })
 for(const e of [-1,1]){
   const k=P.length/3
   for(const [x,y] of ring){P.push(x,y,e*l);N.push(0,0,e);U.push(...strip(x/max(width,.8),y))}
   for(let i=1;i<5;i++)e>0?I.push(k,k+i+1,k+i):I.push(k,k+i,k+i+1)
 }
 return shaped(P,N,U,I)
}
function shaped(P,N,U,I){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I)
 if(N)g.setAttribute('normal',new T.Float32BufferAttribute(N,3));else g.computeVertexNormals()
 return g
}
// The visible skin of a boulder, from the function the tires feel.
function stoneShape(o){
 const rings=9,sides=26,P=[0,rockAt(o,0,0),0],I=[],U=[]
 for(let i=0;i<sides;i++){
   const a=i*2*PI/sides,c=cos(a),s=sin(a)
   let lo=0,hi=o.r*1.25
   for(let k=0;k<12;k++){const m=(lo+hi)/2;if(rockAt(o,c*m,s*m)>-.2*o.h)lo=m;else hi=m}
   for(let k=1;k<=rings;k++){const r=lo*k/rings;P.push(c*r,rockAt(o,c*r,s*r),s*r)}
 }
 const at=(i,k)=>k?1+(i%sides)*rings+k-1:0
 for(let i=0;i<sides;i++)for(let k=0;k<rings;k++){I.push(at(i,k),at(i+1,k+1),at(i,k+1));if(k)I.push(at(i,k),at(i+1,k),at(i+1,k+1))}
 for(let i=0;i<P.length;i+=3)U.push(P[i]*.2,P[i+2]*.2)
 return shaped(P,null,U,I)
}

// `ground` is the course without its trials: that is where the legs stand.
export function dressTrials(scene,course,ground){
 const kit=byCourse[course],desert=course===0,kitchen=course===1,toys=course===2
 let seed=course*977+31
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,vertexColors:true,roughness:.85,...props})
 const lib={}
 const wood=()=>lib.wood??=photo(mat(0xffffff,{roughness:desert?.93:.82}),{map:picture('photo-boards.webp',true),uv:true,depth:desert?.09:.05})
 const oak=()=>lib.oak??=mat(0xffffff,{map:picture('oak.jpg'),roughness:.5})
 const bark=()=>lib.bark??=photo(mat(0xffffff,{roughness:.96}),{map:picture('photo-bark.webp',true),uv:true,depth:.2})
 const rock=()=>lib.rock??=photo(mat(0xffffff,{roughness:.94}),{map:picture('photo-rock.webp',true),scale:.21,depth:.24})
 const block=()=>lib.block??=photo(mat(0xffffff,{roughness:.96}),{map:picture('photo-concrete.webp',true),scale:.4,depth:.14})
 const painted=()=>lib.painted??=grain(mat(0xffffff,{roughness:.42}),{scale:1.6,tone:.05,bump:.004,gloss:.2})
 const candy=()=>lib.candy??=grain(mat(0xffffff,{roughness:.36}),{scale:1.1,tone:.14,bump:.012,gloss:.3})
 const steel=()=>lib.steel??=grain(mat(0xffffff,{metalness:.85,roughness:.36}),{scale:2.6,tone:.05,bump:.002,gloss:.2})
 const ends=()=>lib.ends??=mat(0xffffff,{roughness:.9,map:paint(256,256,(c,w)=>{
   c.fillStyle='#d8a886';c.fillRect(0,0,w,w)
   for(let r=4;r<126;r+=3+rand()*4){c.strokeStyle='rgba(104,58,34,'+(.15+rand()*.4)+')';c.lineWidth=.7+rand()*1.5;c.beginPath();for(let a=0;a<6.3;a+=.1)c.lineTo(128+cos(a)*r*(1+.02*sin(a*3)),128+sin(a)*r*(1+.03*sin(a*3)));c.stroke()}
   for(let i=0;i<9;i++){const a=rand()*7,r=40+rand()*80;c.strokeStyle='rgba(58,32,20,.6)';c.lineWidth=1+rand()*2;c.beginPath();c.moveTo(128,128);c.lineTo(128+cos(a)*r,128+sin(a)*r);c.stroke()}
 })})
 const ruler=()=>lib.ruler??=mat(0xffffff,{roughness:.42,map:paint(1024,128,(c,w,h)=>{
   c.fillStyle='#e9c37f';c.fillRect(0,0,w,h)
   for(let i=0;i<60;i++){c.fillStyle='rgba(120,70,25,'+rand()*.09+')';c.fillRect(0,rand()*h,w,1+rand()*2)}
   c.fillStyle='#33251a';for(let i=0;i<128;i++)c.fillRect(i*8,0,1.6,i%8?i%4?18:30:44)
   c.font='bold 30px sans-serif';for(let i=1;i<16;i++)c.fillText(i,i*64-8,80)
 })})
 // Still parts by material, and the boards on pivots by themselves.
 const batches=new Map(),scanned=[],tint=new T.Color(),movers=[]
 let own=null
 const add=(material,geometry,matrix,color=0xffffff,shade=1)=>{
   if(matrix)geometry.applyMatrix4(matrix)
   tint.set(color).multiplyScalar(shade)
   const n=geometry.attributes.position.count,rgb=new Float32Array(n*3)
   for(let i=0;i<n;i++)tint.toArray(rgb,i*3)
   geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
   const into=own??batches
   if(!into.has(material))into.set(material,[])
   into.get(material).push(geometry)
 }
 const turnY=new T.Matrix4().makeRotationY(PI/2),shift=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z)
 // One plank, across the lane or along it, its top at height y.
 const plank=(at,[u,y,z],wide,high,long,color,{cross=false,material=wood()}={})=>
   add(material,beam(wide,high,long,floor(rand()*8),rand()),at.clone().multiply(shift(u,y,z)).multiply(cross?turnY:new T.Matrix4()),color,.82+rand()*.3)
 const tone=list=>list[floor(rand()*list.length)]
 const greys=desert?[0xb08a62,0x9c7853,0xc09a70]:[0xb3986a,0xa3875c,0xc0a679]
 const dark=desert?[0x7d5c40,0x8b684a]:[0x7d6f4e,0x6b6046]

 // Boards across the lane on two bearers.
 function crossed(o,at,{colors=greys,size=1.02,gap=.05,high=.16}={}){
   const n=max(1,round(o.d/size)),s=o.d/n
   for(let i=0;i<n;i++)plank(at,[(rand()-.5)*.07,-rand()*.012,(i+.5)*s-o.d/2],s-gap,high,o.w+(rand()-.5)*.1,tone(colors),{cross:true})
   const low=min(.34,max(.12,o.thick-high))
   for(const k of [-1,1])plank(at,[k*(o.w/2-.4),-high,0],.24,low,o.d-.1,tone(dark))
 }
 // Boards that run with the lane, on cross battens.
 function lengthways(o,at){
   const n=max(1,round(o.w/1.15)),s=o.w/n
   for(let i=0;i<n;i++)plank(at,[(i+.5)*s-o.w/2,-rand()*.01,(rand()-.5)*.05],s-.045,.15,o.d,tone(greys))
   for(let z=-o.d/2+.35;z<o.d/2;z+=max(.7,(o.d-.7)/ceil(o.d/2.6)))plank(at,[0,-.15,z],.3,.12,o.w-.1,tone(dark),{cross:true})
 }
 // Square timbers stacked like a mine crib.
 function crib(o,at){
   crossed({...o,thick:.3},at,{size:.62,high:.24,colors:dark})
   const rows=max(1,round((o.thick-.24)/.42)),h=(o.thick-.24)/rows
   for(let j=0;j<rows;j++)for(const e of [-1,1])plank(at,[0,-.24-j*h,e*(o.d/2-.3)],.56,h-.02,o.w-.06,tone(greys),{cross:true})
 }
 const cube=(at,x,y,z,w,h,d,color,material,bevel=.06)=>add(material,beam(w,h,d,0,0,min(bevel,h*.3)),at.clone().multiply(shift(x,y,z)),color)
 // Scans of real things, stretched to size. Drawn once they have loaded.
 const thing=(id,at,w,h,d,{color=null,turn=0}={})=>scanned.push({id,at:at.clone(),size:[w,h,d],color,turn,own})
 const drawn={
   plank:(o,at)=>crossed(o,at),sleeper:(o,at)=>plank(at,[0,0,0],o.w,max(.34,o.thick),o.d,tone(dark)),slab:crib,sandbed:(o,at)=>crossed(o,at,{size:.8,colors:dark}),
   pallet:(o,at)=>crossed(o,at,{size:.86,gap:.16,colors:dark}),timber:(o,at)=>plank(at,[0,0,0],o.w,max(.34,o.thick),o.d,tone(greys)),
   board:(o,at)=>kitchen?thing('board',at,o.w,max(.24,min(.5,o.thick)),o.d,{turn:o.d>o.w}):lengthways(o,at),
   ply:(o,at)=>{
     add(wood(),beam(o.w,.2,o.d,floor(rand()*8),rand()),at,tone([0xb89a6c,0xa98b5e]))
     for(const k of [-1,1])plank(at,[k*(o.w/2-.4),-.2,0],.24,.24,o.d-.1,tone(dark))
   },
   cinder(o,at){
     const n=max(1,round(o.w/1.75)),s=o.w/n
     for(let i=0;i<n;i++){
       const u=(i+.5)*s-o.w/2;cube(at,u,0,0,s-.05,o.thick,o.d,tone([0xa6a7a2,0x989994,0xb2b1aa]),block(),.04)
       for(const e of [-1,1])for(const k of [-1,1])cube(at,u+k*s*.23,-o.thick*.2,e*(o.d/2-.02),s*.34,o.thick*.6,.06,0x2a2927,block(),.01)
     }
   },
   ruler:(o,at)=>{
     const g=new T.BoxGeometry(o.d,.2,o.w).translate(0,-.1,0);add(ruler(),g,at.clone().multiply(turnY));add(oak(),new T.BoxGeometry(o.w*.7,max(.08,o.thick-.2),o.d-.2).translate(0,-.2-max(.08,o.thick-.2)/2,0),at,0xc89b62)
   },
   book:(o,at)=>thing(o.tint%2?'book1':'book2',at,o.w,o.thick,o.d,{turn:o.d>o.w}),
   traybake(o,at){
     cube(at,0,0,0,o.w,.1,o.d,0xb9bec2,steel(),.03)
     for(const k of [-1,1])cube(at,k*(o.w/2-.05),.1,0,.1,.26,o.d,0xcfd4d8,steel(),.03)
   },
   rulerwood:(o,at)=>{
     const n=max(1,round(o.w/1.2)),s=o.w/n
     // Painted edges, so the way ahead stands out from the floorboards.
     for(const k of [-1,1])cube(at,k*(o.w/2-.09),.008,0,.18,o.thick*.9,o.d,0xf6efe0,painted(),.02)
     for(let i=0;i<n;i++)add(oak(),beam(s-.04,o.thick,o.d,0,rand(),.05),at.clone().multiply(shift((i+.5)*s-o.w/2,0,0)),tone([0xf4d8a8,0xe9c48e,0xf8e2ba]))
   },
   track:(o,at)=>{
     cube(at,0,0,0,o.w,.16,o.d,0xff5a10,painted(),.04)
     cube(at,0,-.16,0,o.w*.5,max(.1,o.thick-.16),o.d,0x2a7de0,painted(),.03)
   },
   block:(o,at)=>{
     const n=max(1,round(o.w/1.25)),m=max(1,round(o.d/1.25)),s=o.w/n,t=o.d/m
     for(let i=0;i<n;i++)for(let j=0;j<m;j++)cube(at,(i+.5)*s-o.w/2,0,(j+.5)*t-o.d/2,s-.03,o.thick,t-.03,TOYS[(i*2+j*3+o.tint)%5],painted(),.09)
   },
   crate:(o,at)=>{for(let i=0,n=round(o.d/.9);i<n;i++)add(oak(),beam(o.d/n-.08,.18,o.w,0,rand(),.04),at.clone().multiply(shift(0,0,(i+.5)*o.d/n-o.d/2)).multiply(turnY),tone([0xd9a868,0xcf9a58]))},
   storybook:(o,at)=>{
     const color=TOYS[o.tint%5]
     cube(at,0,0,0,o.w,.1,o.d,color,painted(),.03);cube(at,.1,-.1,0,o.w-.4,.34,o.d-.3,0xfff0d0,painted(),.01);cube(at,0,-.44,0,o.w,.1,o.d,color,painted(),.03);cube(at,-o.w/2+.08,-.02,0,.16,.5,o.d,color,painted(),.05)
   }
 }
 // Round bars. x runs along the bar.
 const roller=o=>new T.Matrix4().makeRotationY(o.a).setPosition(o.x,o.y,o.z)
 const pipe=(r,length,sides=20,taper=r)=>new T.CylinderGeometry(taper,r,length,sides,1,true).rotateZ(PI/2)
 const cap=(r,x)=>new T.CircleGeometry(r,20).rotateY(x>0?PI/2:-PI/2).translate(x,0,0)
 function bar(o){
   const at=roller(o),L=o.length
   if(o.lengthwise)at.multiply(turnY)
   if(o.look==='can'){
     const n=max(1,round(L/(o.r*2.4)))
     for(let i=0;i<n;i++)thing(i%2?'beans':'tomatoes',at.clone().multiply(shift((i+.5)*L/n-L/2,0,0)).multiply(new T.Matrix4().makeRotationZ(PI/2)),o.r*2,L/n-.03,o.r*2,{turn:'round'})
     return
   }
   if(o.look==='crayon'){
     const color=TOYS[o.tint%5];add(painted(),pipe(o.r,L),at,color)
     for(const x of [-L/2+.2,L/2-.2])add(painted(),pipe(o.r+.012,.12),at.clone().multiply(shift(x,0,0)),0x26231f)
     for(const e of [-1,1])add(painted(),cap(o.r,e*L/2),at,color,.8)
     return
   }
   if(o.look==='drum'){
     add(painted(),pipe(o.r-.03,L,32),at,TOYS[o.tint%5])
     for(const e of [-1,1]){add(painted(),pipe(o.r,.22,32),at.clone().multiply(shift(e*(L/2-.11),0,0)),0xfaf3e2);add(painted(),cap(o.r-.02,e*L/2),at,0xf6ecd4)}
     return
   }
   if(o.look==='pin'){
     add(oak(),pipe(o.r,L-.5,28),at,0xe7bf87)
     for(const e of [-1,1]){add(oak(),cap(o.r,e*(L/2-.25)),at,0xd8ab70);add(oak(),pipe(o.r*.32,.5,16),at.clone().multiply(shift(e*L/2,0,0)),0xb9854c);add(oak(),cap(o.r*.32,e*(L/2+.25)),at,0xb9854c)}
     return
   }
   const g=pipe(o.r,L),uv=g.attributes.uv,s=rand()
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)*L/7+s)
   add(bark(),g,at,desert?tone([0x9a7452,0x86633f]):tone([0x8a6d50,0x75604a]))
   for(const e of [-1,1])add(ends(),cap(o.r,e*L/2),at)
 }
 const stones={sandstone:[()=>rock(),[0xb5613f,0xa4543a,0xc67a4e]],stone:[()=>rock(),[0x9a958a,0x857f75,0xb0a797]],potato:[()=>candy(),[0x4a2614,0x5a3019,0x3d1f10]],marble:[()=>candy(),[0x4f9ad6,0xe25b4a,0xf1bf3c,0x63b56c]]}
 for(const o of kit.pieces){
   if(o.type==='rock'){const [m,colors]=stones[o.look];add(m(),stoneShape(o),shift(o.x,o.base,o.z),colors[floor(o.tone*colors.length)],.85+rand()*.25);continue}
   if(o.type==='bar'){bar(o);continue}
   if(o.type==='tip'){
     own=new Map()
     drawn[o.look]({...o,rise:0,bank:0},new T.Matrix4())
     const group=new T.Group();group.matrixAutoUpdate=false;scene.add(group)
     movers.push({o,group,parts:own,angle:NaN});own=null
     // The axle it rocks on.
     const g=pipe(.17,o.rolls?o.d*.96:o.w+.3,14),at=roller({...o,y:o.y-o.thick-.17});if(o.rolls)at.multiply(turnY)
     add(kitchen||toys?oak():wood(),g,at,0x8d6b45)
     continue
   }
   drawn[o.look](o,frame(o))
 }
 // Legs. Timber frames outdoors, stacked tins or toy blocks indoors.
 const level=o=>new T.Matrix4().makeRotationY(o.a).setPosition(o.x,0,o.z)
 for(const o of kit.supports){
   const reach=o.rail?.69:o.wide/2-.3,foot=[-1,1].map(k=>ground(o.x+k*reach*o.c,o.z-k*reach*o.s)),at=level(o)
   if(kitchen||toys){
     foot.forEach((y0,i)=>{
       const k=i?1:-1,H=o.y1-y0
       if(H<.12)return
       if(toys){
         const n=max(1,round(H/1.15)),h=H/n
         for(let j=0;j<n;j++)cube(at.clone().multiply(shift(k*reach,y0+(j+1)*h,0)).multiply(new T.Matrix4().makeRotationY((rand()-.5)*.24)),0,0,0,.92,h-.015,.92,TOYS[(j+i*2+o.y1*7|0)%5],painted(),.07)
       }else{
         // One tin for a short leg. A tall one is a rolling pin's worth of
         // beech standing in its tin.
         const tall=H>3,h=tall?2:H,stand=(y,x)=>at.clone().multiply(shift(k*reach,y,0)).multiply(x??new T.Matrix4())
         thing((i+(o.y1*7|0))%2?'beans':'tomatoes',stand(y0+h),1.35,h,1.35,{turn:'round'})
         if(tall){
           const L=H-h+.12,up=new T.Matrix4().makeRotationZ(PI/2)
           add(oak(),pipe(.3,L,16),stand(y0+h-.12+L/2,up),0xe2b67c,.9+rand()*.15)
           add(oak(),pipe(.36,.2,16),stand(o.y1-.1,up),0xb9854c)
         }
       }
     })
     continue
   }
   const color=tone(dark)
   foot.forEach((y0,i)=>{const H=o.y1-y0+.4;if(H>.5)add(wood(),beam(.34,H,.34,floor(rand()*8),rand()).applyMatrix4(shift(0,0,0)),at.clone().multiply(shift((i?1:-1)*reach,o.y1,0)),color,.9+rand()*.2)})
   const H=o.y1-max(...foot)
   if(H>.5)add(wood(),beam(.3,.28,o.rail?1.9:o.wide+.2,3,rand()),at.clone().multiply(shift(0,o.y1,0)).multiply(turnY),color)
   // Braces, one more pair for every few units of height.
   const n=H>1.7?round(H/3.4)||1:0
   for(let j=0;j<n;j++){
     const span=reach*2,h=min(3.2,H-.5)/1,y=o.y1-.4-j*(H-.5)/n,long=hypot(span,min(h,(H-.5)/n))
     for(const k of [-1,1])add(wood(),beam(.2,.12,long,j+1,rand()).rotateX(-PI/2),at.clone().multiply(shift(0,y-min(h,(H-.5)/n)/2,k*.2)).multiply(new T.Matrix4().makeRotationZ(k*atan2(span,min(h,(H-.5)/n)))),color,.9)
   }
 }
 // One mesh for each material.
 const lay=(parts,into)=>{
   for(const [material,list] of parts){
     const mesh=new T.Mesh(mergeGeometries(list),material)
     mesh.castShadow=mesh.receiveShadow=true;into.add(mesh)
   }
 }
 lay(batches,scene)
 // The desert is not cut into tiles as a whole, unlike the other courses.
 if(desert)for(const mesh of scene.children.filter(o=>o.isMesh&&batches.has(o.material)))split(mesh,24)
 for(const {group,parts} of movers)lay(parts,group)
 if(scanned.length){
   const set=scanSet('kitchen'),holders=[null,...new Set(scanned.map(o=>o.own).filter(Boolean))].map(own=>{
     const mesh=new T.Mesh(new T.BufferGeometry(),set.material);mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false
     ;(own?movers.find(m=>m.parts===own).group:scene).add(mesh)
     return {own,mesh}
   })
   set.ready.then(shapes=>{
     const size=new Map(),box=id=>{
       if(!size.has(id)){const g=shapes.get(id);g.computeBoundingBox();size.set(id,g.boundingBox)}
       return size.get(id)
     }
     for(const {own,mesh} of holders){
       const list=scanned.filter(o=>o.own===own).map(({id,at,size:[w,h,d],color,turn})=>{
         const b=box(id),q=turn===true,[X,Y,Z]=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z]
         const fit=new T.Matrix4().makeScale((q?d:w)/X,h/Y,(q?w:d)/Z).multiply(shift(-(b.max.x+b.min.x)/2,-b.max.y,-(b.max.z+b.min.z)/2))
         // Lying tins turn about their middle.
         const lift=turn==='round'&&abs(at.elements[1])>.5?shift(0,h/2,0):new T.Matrix4()
         return {id,tint:color,matrix:at.clone().multiply(lift).multiply(q?turnY:new T.Matrix4()).multiply(fit)}
       })
       mesh.geometry=gather(shapes,list);mesh.visible=true
       if(!own)split(mesh,24)
     }
   }).catch(e=>console.error('Scans unavailable',e))
 }
 const update=()=>{
   for(const m of movers){
     if(m.angle===m.o.angle)continue
     m.angle=m.o.angle
     const {o}=m,t=tan(o.angle)
     m.group.matrix.copy(frame(o,o.rolls?0:t*o.d,o.rolls?t*o.w:0));m.group.matrixWorldNeedsUpdate=true
   }
 }
 update()
 return {update}
}
