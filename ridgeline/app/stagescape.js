// Draws the offroad trials. Every shape follows a piece laid by stagekit.js, so
// what you see is what the tires touch. Each course builds from its own things:
// mine timbers, kitchen goods, toys or what lies about in a garden.
import * as T from './node_modules/three/build/three.module.js'
import {pastaLooks} from './pastalooks.js'
import {mergeGeometries,mergeVertices} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {byCourse} from './stages.js'
import {BANNER,HANG,ROPE,POST,swingAt,reachOf,isCarton,poleOver,spot,along,formAt,domeAt,bendAt} from './stagekit.js'
import {rockAt} from './boulders.js'
import {photo,grain} from './surface.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
import {pencil,worn} from './trialgear.js'
import {plywood,cardboard,covers,banner,uvOfCover,COVERS} from './homemade.js'
import {picture as load} from './pictures.js'
const {PI,sin,cos,abs,min,max,round,ceil,floor,hypot,tan,atan2}=Math
const ENAMEL=0xa82c22
// The same in every garden and kitchen: painter's tape and yellow arrows show the way.
const DIPS=[0x3f8a84,0xc9603a,0x7d8c46,0xe0a63a]
const TAPE=0x2f62c6,ARROW=0xf7ad12
const TOYS=[0xd8402f,0x2f6fd0,0xf0b428,0x3f9d56,0xe8772e]

const picture=(file,data=false)=>load(file,{color:!data,sharp:8})
function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
// Steep ways down bring the lens past a banner. The cloth is cut off, with
// a clean edge, where it would hang between the lens and the driver.
function cutaway(material){
 material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{float far=length(vViewPosition),rise=vViewPosition.y/-vViewPosition.z;
 float thin=max(1.-smoothstep(2.4,4.,far),(1.-smoothstep(6.5,8.,far))*(1.-smoothstep(.1,.25,rise)));
 if(thin>.5)discard;}`)
 }
 material.customProgramCacheKey=()=>'banner'
 return material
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
// What sandstone() reads from a color: some red sand, full light, no road.
const NATIVE=0x80ff00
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

// A board that follows a surface. `at(u, t)` is a point on its top, `u0..u1`
// across the lane and `t0..t1` along it.
function curved(at,[u0,u1],[t0,t1],U,V,thick,uv){
 const P=[],W=[],I=[],down=[0,1].map(k=>{
   const first=P.length/3
   for(let i=0;i<=V;i++)for(let j=0;j<=U;j++){const u=u0+(u1-u0)*j/U,t=t0+(t1-t0)*i/V,p=at(u,t);P.push(p[0],p[1]-k*thick,p[2]);W.push(...uv(u,t))}
   for(let i=0;i<V;i++)for(let j=0;j<U;j++){const a=first+i*(U+1)+j,b=a+U+1;k?I.push(a,b,a+1,a+1,b,b+1):I.push(a,a+1,b,a+1,b+1,b)}
   return first
 })
 // Walls around the edge, with corners of their own.
 const rim=[]
 for(let j=0;j<U;j++)rim.push([0,j]);for(let i=0;i<V;i++)rim.push([i,U]);for(let j=U;j>0;j--)rim.push([V,j]);for(let i=V;i>0;i--)rim.push([i,0])
 rim.forEach((a,n)=>{
   const b=rim[(n+1)%rim.length],k=P.length/3
   for(const [q,top] of [[a,0],[b,0],[b,1],[a,1]]){const m=(down[top]+q[0]*(U+1)+q[1])*3;P.push(P[m],P[m+1],P[m+2]);const w=m/3*2;W.push(W[w]+top*.01,W[w+1]+top*.01)}
   I.push(k,k+2,k+1,k,k+3,k+2)
 })
 return shaped(P,null,W,I)
}
// The skin of something turned on a lathe, down to the deck it stands on.
function turned(o,from=o.hole,to=o.r,drop=.06){
 const P=[],n=14
 for(let i=0;i<=n;i++){const r=from+(to-from)*sin(i/n*PI/2);P.push(new T.Vector2(max(.001,r),max(0,domeAt(o,min(r,o.r-1e-4)))))}
 if(to===o.r)P.push(new T.Vector2(o.r,-drop))
 const g=new T.LatheGeometry(P.reverse(),36)
 g.computeVertexNormals();return g
}

// `ground` is the course without its trials: that is where the legs stand.
// `native` is the material of the ground itself, for what belongs to it.
export function dressTrials(scene,course,ground,native){
 const kit=byCourse[course],desert=course===0,kitchen=course===1,toys=course===2,lab=course===3,yard=course===4||lab
 let seed=course*977+31
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,vertexColors:true,roughness:.85,...props})
 const lib={}
 const wood=()=>lib.wood??=photo(mat(0xffffff,{roughness:desert?.93:.82}),{map:picture('photo-boards.webp',true),uv:true,depth:desert?.09:.05})
 const oak=()=>lib.oak??=mat(0xffffff,{map:picture('oak.jpg'),roughness:.5})
 const bark=()=>lib.bark??=photo(mat(0xffffff,{roughness:.96}),{map:picture('photo-bark.webp',true),uv:true,depth:.2})
 const rock=()=>lib.rock??=photo(mat(0xffffff,{roughness:.94}),{map:picture('photo-rock.webp',true),scale:.21,depth:.24})
 const block=()=>lib.block??=photo(mat(0xffffff,{roughness:.96}),{map:picture('photo-concrete.webp',true),scale:.4,depth:.14})
 // Cast blocks and pressed pulp: one tone each, with the odd pit.
 const cast=()=>lib.cast??=grain(mat(0xffffff,{roughness:.93}),{scale:1.5,tone:.09,bump:.012,gloss:.05})
 const pulp=()=>lib.pulp??=grain(mat(0xffffff,{roughness:.95}),{scale:2.2,tone:.08,bump:.012,gloss:.02})
 const ply=()=>lib.ply??=mat(0xffffff,{roughness:.62,map:(q=>{q.userData.wood=true;return q})(paint(512,1024,c=>plywood(c,c.canvas.width,c.canvas.height)))})
 const box=()=>lib.box??=mat(0xffffff,{roughness:.92,map:paint(256,256,cardboard)})
 const cover=()=>lib.cover??=mat(0xffffff,{roughness:.6,map:paint(2048,1440,(c,w,h)=>{covers(c,w,h);worn(c,w,h)})})
 // Tape and paint lie on a board, so they must win from it at any distance.
 const flat=(props)=>mat(0xffffff,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...props})
 const tape=()=>lib.tape??=flat({roughness:.5})
 const arrow=()=>lib.arrow??=grain(flat({roughness:.7}),{scale:2,tone:.2,bump:0,gloss:.1})
 const earth=()=>lib.earth??=photo(mat(0xffffff,{roughness:1}),{map:picture('photo-soil.webp',true),scale:.3,depth:.2})
 const lawn=()=>lib.lawn??=photo(mat(0xffffff,{roughness:1}),{map:picture('photo-grass.webp',true),scale:.3,depth:.2})
 const painted=()=>lib.painted??=grain(mat(0xffffff,{roughness:.42}),{scale:1.6,tone:.05,bump:.004,gloss:.2})
 const candy=()=>lib.candy??=grain(mat(0xffffff,{roughness:.36}),{scale:1.1,tone:.14,bump:.012,gloss:.3})
 const steel=()=>lib.steel??=grain(mat(0xffffff,{metalness:.85,roughness:.36}),{scale:2.6,tone:.05,bump:.002,gloss:.2})
 const iron=()=>lib.iron??=photo(mat(0xffffff,{metalness:.35,roughness:.68}),{map:picture('photo-concrete.webp',true),scale:.6,depth:.05})
 const grit=()=>lib.grit??=grain(mat(0xffffff,{roughness:.9}),{scale:2.4,tone:.13,bump:.016,gloss:.05})
 const foam=()=>lib.foam??=grain(mat(0xffffff,{roughness:.98}),{scale:5,tone:.3,bump:.05,gloss:.02})
 const scour=()=>lib.scour??=grain(mat(0xffffff,{roughness:1}),{scale:9,tone:.45,bump:.03,gloss:.02})
 const crumb=()=>lib.crumb??=grain(mat(0xffffff,{roughness:.95}),{scale:4,tone:.26,bump:.04,gloss:.02})
 // Stone that hot water left behind, bed upon bed, and the water itself.
 const mineral=()=>lib.mineral??=grain(mat(0xffffff,{roughness:.86}),{scale:1.1,tone:.16,bump:.02,gloss:.12})
 const pool=()=>lib.pool??=grain(mat(0xffffff,{roughness:.12}),{scale:.7,tone:.2,bump:.01,gloss:.2})
 // Level beds, the same through every piece: [top, color, how far it stands out].
 const BEDS=(()=>{
   const colors=[0xc0623a,0xe2a35c,0xa84a30,0xd88245,0xecc68a,0xb9573a,0xe7b471,0xcf7240],out=[],dice=[.3,.46,.24,.38,.52,.28,.42,.34]
   for(let y=-6,i=0;y<14;i++){y+=dice[(i*5+(i>>2))%8];out.push([y,colors[i%8],[0,.007,.003,.009][i%4]])}
   return out
 })()
 // Beds under a surface, `at(u, t)` its top. Each is as tall as the surface
 // lets it be, and the lower ones stand out a little further. The top is
 // pale with a wet, rusty rim.
 function beds(at,half,d,deep,{across=2,along=max(1,ceil(d/1.2)),skin=.14}={}){
   const uv=(u,t)=>[u*.3,t*.3],lift=h=>(u,t)=>{const p=at(u,t);p[1]+=h;return p}
   let high=-1e9,low=1e9
   for(const t of [-d/2,-d/4,0,d/4,d/2])for(const u of [-half,0,half]){const y=at(u,t)[1];high=max(high,y);low=min(low,y-deep)}
   add(mineral(),curved(at,[-half,half],[-d/2,d/2],across,along,skin,uv),null,0xf1d8a8)
   for(const k of [-1,1])add(mineral(),curved(lift(.008),[k*(half-.13)-.12,k*(half-.13)+.12],[-d/2+.01,d/2-.01],1,along,.02,uv),null,0xd98a45)
   for(const [top,color,o] of BEDS){
     if(top<low+.2||top>high+.5)continue
     // Uneven, but never further out than the bed below.
     const out=o+(high-top)*.05-.01,end=d/2+max(0,high-top)*.016
     add(mineral(),curved((u,t)=>{const p=at(u,t);if(skin>.2)p[1]=min(...[-1,-.6,-.2,.2,.6,1].map(k=>at(k*half,t)[1]));const wave=.07*sin(p[0]*.8+top)+.06*sin(p[2]*.9-top*2);p[1]=min(p[1]-.1,top+wave);return p},[-half-out,half+out],[-end,end],1,along,max(.3,top-low+.3),uv),null,color)
   }
 }
 const dial=()=>lib.dial??=mat(0xffffff,{roughness:.4,map:paint(256,256,(c,w)=>{
   c.fillStyle='#fbf8ee';c.fillRect(0,0,w,w);c.translate(128,128);c.fillStyle='#22201d';c.textAlign='center';c.textBaseline='middle'
   for(let i=0;i<50;i++){c.save();c.rotate(i*PI/25);c.fillRect(-1.2,-118,2.4,i%5?9:18);c.restore()}
   c.font='bold 22px sans-serif';for(let i=0;i<10;i++)c.fillText(i||'0',sin(i*PI/5)*86,-cos(i*PI/5)*86)
   c.font='14px sans-serif';c.fillText('KG',0,34);
 })})
 // A shock absorber's spring, one unit tall, standing under its board.
 const coil=()=>{
   const turns=6,line=new (class extends T.Curve{getPoint(t,v=new T.Vector3()){const a=t*turns*2*PI;return v.set(cos(a)*.3,-t,sin(a)*.3)}})()
   return new T.TubeGeometry(line,turns*12,.05,6)
 }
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
 // The steel tape of a tape measure.
 const blade=()=>lib.blade??=mat(0xffffff,{roughness:.4,map:paint(1024,340,(c,w,h)=>{
   c.fillStyle='#f2b524';c.fillRect(0,0,w,h);c.fillStyle='#fbe39a';c.fillRect(0,h*.42,w,h*.16)
   c.fillStyle='#2b2f3a';for(let i=0;i<80;i++){const l=i%8?i%4?26:44:78;c.fillRect(i*12.8,0,3,l);c.fillRect(i*12.8,h-l,3,l)}
   c.font='900 64px sans-serif';c.textAlign='center';c.textBaseline='middle';for(let i=0;i<10;i++){c.fillStyle=i===5?'#d9402a':'#2b2f3a';c.save();c.translate(i*102.4+52,h/2);c.rotate(-PI/2);c.fillText(i+1,0,0);c.restore()}
 })})
 // Still parts by material, and the boards on pivots by themselves.
 const batches=new Map(),scanned=[],tint=new T.Color(),movers=[]
 let own=null
 const add=(material,geometry,matrix,color=0xffffff,shade=1)=>{
   if(matrix)geometry.applyMatrix4(matrix)
   tint.set(color).multiplyScalar(shade)
   const n=geometry.attributes.position.count,rgb=new Float32Array(n*3)
   for(let i=0;i<n;i++)tint.toArray(rgb,i*3)
   if(!geometry.userData.dressed)geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
   const into=own??batches
   if(!into.has(material))into.set(material,[])
   into.get(material).push(geometry)
 }
 const turnY=new T.Matrix4().makeRotationY(PI/2),shift=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z)
 // One plank, across the lane or along it, its top at height y.
 const plank=(at,[u,y,z],wide,high,long,color,{cross=false,material=wood()}={})=>
   add(material,beam(wide,high,long,floor(rand()*8),rand()),at.clone().multiply(shift(u,y,z)).multiply(cross?turnY:new T.Matrix4()),color,.82+rand()*.3)
 const tone=list=>list[floor(rand()*list.length)]
 const greys=desert?[0xb08a62,0x9c7853,0xc09a70]:[0xb97c3e,0xa96f34,0xc68c4c]
 const dark=desert?[0x7d5c40,0x8b684a]:[0x70492e,0x623e26]
 const sheets=kitchen?[0xe9b777,0xe2ab69,0xefc084]:[0xdda662,0xd59a55,0xe4b06e]

 // Boards across the lane on two bearers.
 function crossed(o,at,{colors=greys,size=1.02,gap=.05,high=.16}={}){
   const n=max(1,round(o.d/size)),s=o.d/n
   for(let i=0;i<n;i++)plank(at,[(rand()-.5)*.07,-rand()*.012,(i+.5)*s-o.d/2],s-gap,high,o.w+(rand()-.5)*.1,tone(colors),{cross:true})
   const low=min(.34,max(.12,o.thick-high))
   for(const k of [-1,1])plank(at,[k*(o.w/2-.4),-high,0],.24,low,o.d-.1,tone(dark))
   // Tape and arrows on the mine's decks too, where they are large enough and stay put.
   if(!desert||own||o.w<2||o.d<2.2)return
   const flat=deckAt(o);edges(flat,o.w/2,o.d)
   if(o.rise/o.d>.12)arrows(flat,o.w/2,-o.d/2+1,o.d/2-.5,1.5)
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
 // Any strip laid on a surface: `at(u, t)` as for curved(), t running forward.
 const deckAt=o=>(u,t)=>{const [x,z]=spot(o,u,t);return [x,o.y+(o.rise??0)*t/o.d+(o.bank??0)*u/o.w,z]}
 const sticker=(at,u,t,color,material,{bent=0,V=1,U=1,h=.014}={})=>add(material,curved((a,b)=>{const p=at(a,b-abs(a)*bent);p[1]+=h;return p},u,t,U,V,.01,(a,b)=>[a,b]),null,color,.94+rand()*.1)
 // Dashes of tape along both sides, never quite in line.
 function edges(at,half,d,bend=false){
   for(const k of [-1,1])for(let t=-d/2+.35+rand()*.3;t<d/2-.7;){
     const long=min(d/2-.25-t,1+rand()*.5),u=k*(half-.2)+(rand()-.5)*.05,skew=(rand()-.5)*.06
     sticker((a,b)=>at(a+(b-t)*skew,b),[u-.1,u+.1],[t,t+long],TAPE,tape(),{V:bend?3:1});t+=long+.55+rand()*.35
   }
 }
 const arrows=(at,half,from,to,step)=>{
   const w=min(1.05,half*.62)
   for(let t=from;t<=to;t+=step)sticker(at,[-w,w],[t-.05,t+.42],ARROW,arrow(),{bent:.55,U:2,V:2})
 }
 // A sheet of plywood with its layers showing at the edge.
 const stain=(o,plain,bend)=>!kitchen||!(o.z<-50&&o.z>-118&&o.x>-23&&o.x<62)?plain:bend?o.x<7?[0x3ba79b,0x349a90,0x46b3a6]:[0x7fb84e,0x74ac45,0x8ac45a]:o.x<7?[0x3fd6e6,0x37c6da,0x4fe0ea]:[0x8fe86a,0x82da5e,0x9cf07a]
 function sheetOf(o,colors=stain(o,sheets)){
   const at=deckAt(o),half=o.w/2,off=[rand(),rand()]
   const uv=(u,t)=>[u/3.7+off[0],t/7+off[1]]
   add(ply(),curved(at,[-half,half],[-o.d/2,o.d/2],1,1,.07,uv),null,tone(colors),.95+rand()*.08)
   for(const [y,inset,color] of [[.07,.012,0x9a6236],[.13,0,0xe0ac6c],[.19,.012,0x9a6236]])add(ply(),curved((u,t)=>{const p=at(u,t);p[1]-=y;return p},[-half+inset,half-inset],[-o.d/2+inset,o.d/2-inset],1,1,.06,uv),null,color)
   if(o.w<2||o.d<1.8)return
   edges(at,half,o.d)
   // A strip over the seam, folded down at both ends.
   const steep=o.rise/o.d
   if(abs(steep)>.12||rand()<.45){
     const t=-o.d/2+.18+rand()*.1;sticker(at,[-half-.012,half+.012],[t-.12,t+.12],TAPE,tape(),{h:.02})
     for(const k of [-1,1])add(tape(),curved((u,b)=>{const p=at(k*half,b);const [x,z]=spot(o,k*(half+.012),b);return [x,p[1]+.018-(u+.5)*.17,z]},[-.5,.5],[t-.12,t+.12],1,1,.001,(a,b)=>[a,b]),null,TAPE)
   }
   if(steep>.15)arrows(at,half,-o.d/2+1,o.d/2-.5,1.5)
 }
 // A box from the recycling, taped shut.
 function carton(at,x,y,z,w,h,d){
   const m=at.clone().multiply(shift(x,y,z)).multiply(new T.Matrix4().makeRotationY((rand()-.5)*.2))
   add(box(),new T.BoxGeometry(w,h,d).translate(0,-h/2,0),m,tone([0xffffff,0xf2e6d6,0xfff0dc]))
   add(tape(),new T.BoxGeometry(.2,.012,d+.02).translate(0,.004,0),m,TAPE);for(const k of [-1,1])add(tape(),new T.BoxGeometry(.2,min(.4,h*.5),.012).translate(0,-min(.4,h*.5)/2+.01,k*(d/2+.006)),m,TAPE)
 }
 // A post: a beam stood on its end, so that the grain runs up it. Its top is at 0.
 const upright=(w,H,cut,along)=>beam(w,w,H,cut,along).rotateX(PI/2).translate(0,-H/2,w/2)
 const cube=(at,x,y,z,w,h,d,color,material,bevel=.06)=>add(material,beam(w,h,d,0,0,min(bevel,h*.3)),at.clone().multiply(shift(x,y,z)),color)
 // Scans of real things, stretched to size. Drawn once they have loaded.
 const thing=(id,at,w,h,d,{color=null,turn=0}={})=>scanned.push({id,at:at.clone(),size:[w,h,d],color,turn,own})
 const drawn={
   plank:(o,at)=>crossed(o,at),sleeper:(o,at)=>plank(at,[0,0,0],o.w,max(.34,o.thick),o.d,tone(dark)),slab:crib,sandbed:o=>add(native??earth(),curved((u,t)=>{const [x,z]=spot(o,u,t);return [x,o.y,z]},[-o.w/2,o.w/2],[-o.d/2,o.d/2],6,ceil(o.d*1.5),.3,(u,t)=>[u*.2,t*.2]),null,native?NATIVE:0xb07650),
   // The ground itself lies here, see groundwork().
   pallet(){},timber:(o,at)=>plank(at,[0,0,0],o.w,max(.34,o.thick),o.d,tone(greys)),
   board:o=>sheetOf(o),
   chopping:(o,at)=>thing('board',at,o.w,max(.24,min(.5,o.thick)),o.d,{turn:o.d>o.w}),
   ply:o=>sheetOf({...o,x:0,y:0,z:0,c:1,s:0}),
   cinder(o,at){
     const n=max(1,round(o.w/1.75)),s=o.w/n
     for(let i=0;i<n;i++){
       const u=(i+.5)*s-o.w/2;cube(at,u,0,0,s-.05,o.thick,o.d,tone([0xb3a996,0xa89d8b,0xbdb4a2]),cast(),.07)
       for(const e of [-1,1])for(const k of [-1,1])cube(at,u+k*s*.23,-o.thick*.2,e*(o.d/2-.02),s*.34,o.thick*.6,.06,0x3a322c,cast(),.01)
     }
   },
   ruler:(o,at)=>{
     const g=new T.BoxGeometry(o.d,.2,o.w).translate(0,-.1,0);add(ruler(),g,at.clone().multiply(turnY));add(oak(),new T.BoxGeometry(o.w*.7,max(.08,o.thick-.2),o.d-.2).translate(0,-.2-max(.08,o.thick-.2)/2,0),at,0xc89b62)
   },
   book(o,at){
     const i=o.tint%4,{cloth}=COVERS[i],g=new T.PlaneGeometry(o.w-.12,o.d-.12).rotateX(-PI/2).translate(0,.009,0),uv=g.attributes.uv
     for(let k=0;k<uv.count;k++)uv.setXY(k,...uvOfCover(i,uv.getX(k),uv.getY(k)))
     cube(at,0,0,0,o.w,.1,o.d,cloth,painted(),.04);add(cover(),g,at)
     const pages=max(.12,o.thick-.2),n=max(2,round(pages/.13))
     cube(at,0,-.1,-.06,o.w-.24,pages,o.d-.2,0xf3e6c8,painted(),.01)
     for(let k=1;k<n;k++)cube(at,0,-.1-k*pages/n,-.06,o.w-.225,.02,o.d-.185,0xd9c49b,painted(),.004)
     cube(at,0,-.1-pages,0,o.w,.1,o.d,cloth,painted(),.04);cube(at,0,-.03,o.d/2-.05,o.w,o.thick-.06,.12,cloth,painted(),.05)
   },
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
   // ---- What moves, and what holds it ----
   cage(o,at){
     crossed(o,at,{size:.68,high:.2,colors:dark})
     for(const k of [-1,1]){cube(at,k*(o.w/2-.06),.05,0,.14,.34,o.d,0x4b4641,iron(),.03);cube(at,0,.03,k*(o.d/2-.08),o.w,.12,.16,0x4b4641,iron(),.02)}
   },
   // One corner of the headframe. The near pair carries the beam and wheels.
   post(o,at){
     if(lab){
       cube(at,0,.4,0,.32,o.thick+.4,.32,0xe8742a,painted(),.05)
       add(steel(),new T.CylinderGeometry(.045,.045,o.thick,8).translate(-o.side*.24,-o.thick/2,0),at,0xb9bec2)
       if(o.side>0)return
       const span=o.w/2+3.5,beamAt=at.clone().multiply(shift(span/2+.02,0,0))
       cube(beamAt,0,.72,0,span+1.1,.36,.36,0xe8742a,painted(),.05);add(steel(),new T.CylinderGeometry(.5,.5,.24,28).rotateX(PI/2).translate(0,.62,0),beamAt,0xc3c8d0)
       return
     }
     plank(at,[0,0,0],.32,o.thick+.4,.32,tone(dark))
     // The rope beside it, from the wheel down to the pit.
     add(iron(),new T.CylinderGeometry(.045,.045,o.thick,6).translate(-o.side*.24,-o.thick/2,0),at,0x6a5a48)
     if(o.side>0)return
     const across=o.w/2+3.5,far=at.clone().multiply(shift(across/2+.02,0,0))
     plank(far,[0,.3,0],.34,.36,across+1.1,tone(dark),{cross:true})
     add(iron(),new T.TorusGeometry(.62,.09,8,24),far.clone().multiply(shift(0,.6,0)),0x55504a)
     for(let i=0;i<3;i++)add(iron(),new T.BoxGeometry(1.2,.07,.07).rotateZ(i*PI/3),far.clone().multiply(shift(0,.6,0)),0x55504a)
   },
   rotten(o,at){
     for(const k of [-1,1])plank(at.clone().multiply(new T.Matrix4().makeRotationY((rand()-.5)*.09)),[(rand()-.5)*.16,-rand()*.02,k*o.d*.25],o.d*.44,.2,o.w+rand()*.3,tone(desert?[0x5d5148,0x6b5b4d,0x4f453e]:[0x6a675a,0x59564b,0x77715f]),{cross:true})
     for(const [u,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])add(iron(),new T.CylinderGeometry(.05,.05,.03,8),at.clone().multiply(shift(u*(o.w/2-.2),.005,z*o.d*.25)),0x8a4a2c)
   },
   bearer:(o,at)=>toys?cube(at,0,0,0,o.w,o.thick,o.d,0x2a7de0,painted(),.04):plank(at,[0,0,0],o.w,o.thick,o.d,tone(dark)),
   // Ore stamps: a timber shaft in an iron shoe.
   stamp(o,at){
     cube(at,0,0,0,o.w,.22,o.d-.06,0x5b5651,iron(),.05)
     plank(at,[0,-.22,0],o.w-.3,o.thick-.22,o.d-.3,tone(greys))
     for(const u of [-.3,.3])plank(at,[u*o.w,-o.thick,0],.34,1.3,.34,tone(dark))
     for(const u of [-1,1])for(const z of [-1,1])add(iron(),new T.CylinderGeometry(.09,.1,.05,6),at.clone().multiply(shift(u*(o.w/2-.25),.02,z*(o.d/2-.25))),0x77706a)
   },
   bobber(o,at){
     const color=TOYS[o.tint%5]
     cube(at,0,0,0,o.w,.3,o.d-.08,0xfaf3e2,painted(),.08);cube(at,0,-.3,0,o.w-.16,o.thick-.3,o.d-.22,color,painted(),.08)
     for(const u of [-.3,.3])add(oak(),new T.CylinderGeometry(.16,.16,1.4,14).translate(u*o.w,-o.thick-.7,0),at,0xe7bf87)
   },
   key(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d-.05,0xfdfaf2,painted(),.07)
     // Black keys sit between two white ones, but never after an E or a B.
     if(![2,6].includes(o.note%7))cube(at,o.w*.28,.03,-o.d/2+.03,o.w*.4,.12,.5,0x17161a,painted(),.03)
   },
   case(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d+.1,0xc93a2c,painted(),.05)
     for(const k of [-1,1])cube(at,k*(o.w/2+.06),.66,0,.24,.9,o.d+.1,0xd8402f,painted(),.08)
   },
   sponge(o,at){
     cube(at,0,0,0,o.w-.08,.2,o.d,0x3c7f49,scour(),.05);cube(at,0,-.2,0,o.w-.04,o.thick-.2,o.d+.02,o.tint%2?0xf3c93c:0xf0bd30,foam(),.12)
   },
   pan(o,at){
     cube(at,0,0,0,o.w,.09,o.d,0xd9dde0,steel(),.03)
     for(const k of [-1,1])cube(at,k*(o.w/2+.04),.16,0,.1,.3,o.d+.1,0xe4e7ea,steel(),.03)
     add(steel(),new T.CylinderGeometry(.42,.6,.6,24).translate(0,-.36,0),at,0xb9bec2)
   },
   scale(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d,0xf3efe4,candy(),.12)
     {
       // The dial stands beside the pan on its own foot, where drivers see it.
       const r=1.25,stand=at.clone().multiply(shift(o.w*.7+1.5,2.1,0)).multiply(new T.Matrix4().makeRotationY(-.35))
       cube(at,o.w*.7+.2,-.02,0,2.8,.3,1.5,0xf3efe4,candy(),.1);cube(stand,0,-.9,-.1,.8,1.5,.5,0xf3efe4,candy(),.1)
       add(candy(),new T.CylinderGeometry(r+.16,r+.16,.5,48).rotateX(PI/2),stand,0xf3efe4)
       const face=stand.clone().multiply(shift(0,0,.262))
       add(steel(),new T.TorusGeometry(r,.05,8,40),face,0xc9ced2);add(dial(),new T.CircleGeometry(r,40),face)
       // The needle follows the pan.
       own=new Map();add(painted(),new T.BoxGeometry(.07,1.15,.03).translate(0,.4,.03),null,0xc22f22);add(painted(),new T.CylinderGeometry(.1,.1,.06,16).rotateX(PI/2).translate(0,0,.03),null,0xc22f22)
       const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;scene.add(group)
       movers.push({o:kit.pieces[kit.pieces.indexOf(o)+1],group,parts:own,angle:NaN,needle:face});own=null
     }
   },
   toast(o,at){
     cube(at,0,0,0,o.w-.1,.86,o.d-.16,0xa8662c,crumb(),.14);cube(at,0,.012,0,o.w-.5,.1,o.d-.56,0xe9c287,crumb(),.05)
   },
   // The end wall and the two sides of the toaster.
   chrome(o,at){
     cube(at,0,0,0,o.w+.3,.12,o.d,0xe4e7ea,steel(),.04);cube(at,0,-.12,0,o.w+.3,o.thick-.12,o.d,0x3a3532,painted(),.02)
     cube(at,0,-.1,-o.d/2-.1,o.w+1.3,o.thick-.35,.3,ENAMEL,candy(),.14)
   },
   cheek(o,at){
     // Pressed steel with round shoulders, enamelled outside and bare inside.
     const slab=(d,h,r,wide,color,material,x,y)=>{
       const s=new T.Shape(),l=d/2
       s.moveTo(-l,-h);s.lineTo(-l,-r);s.quadraticCurveTo(-l,0,r-l,0);s.lineTo(l-r,0);s.quadraticCurveTo(l,0,l,-r);s.lineTo(l,-h);s.closePath()
       const g=new T.ExtrudeGeometry(s,{depth:wide,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:10}).translate(0,0,-wide/2).rotateY(PI/2)
       g.setIndex([...Array(g.attributes.position.count).keys()]);add(material,g,at.clone().multiply(shift(x,y,0)),color)
     }
     slab(o.d,o.thick-.25,1.3,o.w-.2,ENAMEL,candy(),o.side*.04,0)
     slab(o.d-.5,o.thick-.5,1.1,.06,0xd3d8db,steel(),-o.side*(o.w/2-.04),-.2)
     // A bright band low on the outside, and black feet.
     cube(at,o.side*.3,-o.thick*.62,0,.08,.3,o.d-.1,0xe4e7ea,steel(),.02)
     for(const z of [-1,1])cube(at,0,.3-o.thick,z*(o.d/2-.6),o.w,.3,.7,0x1d1c1e,painted(),.05)
     if(o.side>0){cube(at,.32,-o.thick*.45,o.d*.34,.05,o.thick*.5,.1,0x1d1c1e,painted(),.01);cube(at,.5,-o.thick*.4,o.d*.34,.34,.3,.8,0x1d1c1e,painted(),.08)
       add(painted(),new T.CylinderGeometry(.3,.3,.16,24).rotateZ(PI/2).translate(.38,-o.thick*.72,-o.d*.2),at,0x1d1c1e)}
   },
   // ---- The vegetable garden ----
   // Boards with a tread nailed on for every step a hen takes.
   henramp(o,at){
     lengthways(o,at)
     for(let z=-o.d/2+.5;z<o.d/2-.2;z+=.78)plank(at,[(rand()-.5)*.1,.07,z],.2,.1,o.w-.24,tone([0xf1dfb8,0xe6cfa0]),{cross:true,material:painted()})
     for(const k of [-1,1])cube(at,k*(o.w/2+.03),.05,0,.1,.3,o.d,0xa83a2a,painted(),.03)
   },
   // Nest boxes, full of straw, with their fronts in the hen house's red.
   nestbox(o,at){
     const H=min(o.thick,1.5)
     cube(at,0,-.05,0,o.w-.02,H-.05,o.d-.02,0xa83a2a,painted(),.05)
     for(const e of [-1,1]){cube(at,0,-.02,e*(o.d/2-.05),o.w,.2,.12,0xf1dfb8,painted(),.03);for(const k of [-1,1])cube(at,k*(o.w/2-.06),-.02,0,.12,.2,o.d-.2,0xf1dfb8,painted(),.03)}
     cube(at,0,-.012,0,o.w-.2,.12,o.d-.2,0xd9b04c,scour(),.04)
     for(let i=0,n=round(o.w*o.d*9);i<n;i++)add(scour(),new T.BoxGeometry(.035,.02,.3+rand()*.4).rotateY(rand()*PI).translate((rand()-.5)*(o.w-.5),-.008+rand()*.012,(rand()-.5)*(o.d-.6)),at.clone(),tone([0xf0cd6a,0xe2b850,0xc99a38]))
   },
   // The lid of an egg box, stamped by the farm.
   eggbox(o,at){
     cube(at,0,0,0,o.w,.16,o.d,0x7fa39c,pulp(),.06);for(const k of [-1,1])cube(at,k*(o.w/2-.1),-.1,0,.2,.2,o.d-.1,0x6e9288,pulp(),.05)
     cube(at,0,.012,0,o.w*.62,.05,o.d*.5,0xf4e6c4,painted(),.01);for(const u of [-.55,0,.55])add(painted(),new T.CylinderGeometry(.24,.24,.012,26).scale(.8,1,1.1).translate(u,.02,0),at.clone(),0xc98a50)
     for(const k of [-1,1])cube(at,0,.014,k*(o.d*.5-.36),o.w-.3,.05,.16,0xd9702c,painted(),.01)
   },
   // The painted lid of a cold frame: a sash with boards let in where the glass was.
   lid(o,at){
     lengthways(o,at)
     for(const k of [-1,1])cube(at,k*(o.w/2-.12),.03,0,.24,.26,o.d,0xf1e2bd,painted(),.04)
     for(let z=-o.d/2+.2;z<o.d/2;z+=max(1.1,(o.d-.4)/round(o.d/1.3)))cube(at,0,.018,z,o.w-.4,.1,.16,0xf1e2bd,painted(),.02)
   },
   // Plant labels, large enough to drive on.
   label(o,at){
     const n=2,s=o.w/n,names=[0xd9702c,0x4f8a3a,0xb8342c,0x7a3f86]
     for(let i=0;i<n;i++)plank(at,[(i+.5)*s-o.w/2,-rand()*.006,0],s-.04,.17,o.d,0xf0d8a4)
     for(const k of [-1,1])cube(at,0,.012,k*(o.d/2-.22),o.w,.2,.3,names[o.tint%4],painted(),.02)
     // A sprout painted in the middle.
     add(painted(),new T.BoxGeometry(.09,.012,.9).translate(0,.007,.1),at.clone(),0x4f8a3a);for(const k of [-1,1])add(painted(),new T.CylinderGeometry(.34,.34,.012,20).scale(1,1,.5).rotateY(k*.6).translate(k*.32,.009,-.32),at.clone(),0x6fa04a)
   },
   // Black trays with a row of seedlings. They give way under a truck.
   seedtray(o,at){
     cube(at,0,-.04,0,o.w,o.thick+.12,o.d-.08,0x2c2d33,painted(),.05);cube(at,0,-.004,0,o.w-.24,.1,o.d-.32,0x5a3a26,earth(),.03)
     for(const k of [-1,1]){cube(at,k*(o.w/2-.06),.004,0,.14,.12,o.d-.06,0x3a3b43,painted(),.03);cube(at,0,.004,k*(o.d/2-.1),o.w,.12,.14,0x3a3b43,painted(),.03)}
     for(let i=0;i<8;i++){const u=((i+.5)/8-.5)*(o.w-.5),v=(i%2-.5)*(o.d-.8);for(const k of [-1,1])add(painted(),new T.SphereGeometry(.13,8,5).scale(1,.22,.6).rotateZ(k*.35).rotateY(i).translate(u+k*.08,.05,v),at.clone(),tone([0x6fa04a,0x5a8f3c]))}
   },
   pump(o,at){
     sheetOf({...o,x:0,y:0,z:0,c:1,s:0,d:o.d-.05},[0xe08a3c,0x5f9a94])
     cube(at,0,-.16,0,.5,.12,.5,0x3a3d40,iron(),.03)
   },
   none(){},
   // ---- Geyser Basin ----
   travertine:o=>beds(deckAt(o),o.w/2,o.d,o.thick),
   // A basin of hot water: a low rim of stone round it, on more stone.
   hotpool(o){
     beds((u,t)=>{const p=deckAt(o)(u,t);p[1]-=.02;return p},o.w/2,o.d,o.thick)
     const [x,y,z]=deckAt(o)(0,0),at=new T.Matrix4().makeRotationY(o.a).setPosition(x,y,z)
     add(pool(),new T.PlaneGeometry(o.w-.5,o.d-.3).rotateX(-PI/2).translate(0,.004,0),at,0x37b3ab);add(pool(),new T.PlaneGeometry(o.w-1.5,o.d-1.3).rotateX(-PI/2).translate(0,.01,0),at,0x1f7f9e)
   },
   // A plate of crust on hot mud: cracked, and wet at the edges.
   crust(o,at){
     cube(at,0,0,0,o.w-.04,.3,o.d,o.tint%2?0xf3d9a6:0xf6e6c6,mineral(),.09)
     cube(at,0,-.3,0,o.w-.2,.2,o.d-.1,0xd97f42,mineral(),.05);cube(at,0,-.5,0,o.w-.34,o.thick-.5,o.d-.24,0x8a4a34,mineral(),.05)
     for(let i=0;i<5;i++){const u=(i/4-.5)*(o.w-1.1);cube(at.clone().multiply(shift(u,.006,(rand()-.5)*.4)).multiply(new T.Matrix4().makeRotationY((rand()-.5)*1.5)),0,0,0,.05,.012,.5+rand()*.4,0xb0683c,mineral(),.004)}
     for(const k of [-1,1])cube(at,k*(o.w/2-.16),.008,0,.2,.03,o.d-.12,0xe8a04e,mineral(),.01)
   },
   // A flat stone balanced on another one.
   tippy(o,at){
     cube(at,0,0,0,o.w,.2,o.d,0xc56b3f,rock(),.07);cube(at,0,.006,0,o.w-.5,.03,o.d-.5,0xe0a268,mineral(),.01)
     for(const k of [-1,1])for(let i=0;i<3;i++)cube(at,k*(o.w/2-.2),.012,(i-1)*o.d*.3,.16,.02,o.d*.16,0x2fa39c,painted(),.006)
   },
   // The stone a geyser carries: worn round below, wet round the rim.
   raft(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d,0xc56b3f,rock(),.08);cube(at,0,.008,0,o.w-.5,.03,o.d-.5,0xf0c98a,mineral(),.01)
     for(const k of [-1,1])for(let i=0;i<3;i++)add(painted(),new T.BoxGeometry(.9,.012,.16),at.clone().multiply(shift(k*.36,.03,(i-1)*1.3)).multiply(new T.Matrix4().makeRotationY(-k*.6)),0x2fa39c)
   },
   // ---- The oil field ----
   // Corrugated roofing on two bearers.
   tin(o,at){
     const color=[0x8fb5b0,0xc9683a,0xe8d9b8,0x6fa09c,0xd98a45][o.tint%5],n=round(o.w/.42)
     for(let i=0;i<n;i++)add(painted(),new T.CylinderGeometry(o.w/n*.36,o.w/n*.36,o.d,12,1,false,-PI/2,PI).rotateX(-PI/2).scale(1,.5,1).translate((i+.5)*o.w/n-o.w/2,-.08,0),at.clone(),color)
     cube(at,0,-.055,0,o.w,.05,o.d-.03,color,painted(),.01);for(const k of [-1,1])plank(at,[k*(o.w/2-.4),-.11,0],.24,max(.12,o.thick-.11),o.d-.06,tone(dark))
     for(const k of [-1,0,1])add(iron(),new T.CylinderGeometry(.05,.05,.03,8).translate(k*o.w*.36,.0,o.d/2-.2),at.clone(),0x55504a)
   },
   // The beam of a pump, painted, with a rail of rivets down each side.
   walkbeam(o,at){
     cube(at,0,0,0,o.w,.2,o.d,0x2f8f8a,painted(),.05)
     for(const e of [-1,1])cube(at,0,.006,e*(o.d/2-.3),o.w+.02,.22,.58,0xf0a63c,painted(),.05)
     cube(at,0,.008,0,.5,.03,o.d-1.5,0x23706c,painted(),.01)
     for(const k of [-1,1]){cube(at,k*(o.w/2-.14),.008,0,.16,.05,o.d-1.4,0xf6ecd8,painted(),.015);for(let t=-o.d/2+1;t<o.d/2-.8;t+=.62)add(iron(),new T.CylinderGeometry(.055,.065,.04,10).translate(k*(o.w/2-.42),.01,t),at,0x8f979c)}
   },
   // ---- The garage's second bay: what lies about in a workshop ----
   spanner(o,at){
     cube(at,0,-.004,0,o.w,o.thick+.06,o.d,0xc3c8d0,steel(),.07);cube(at,0,.002,0,o.w*.42,.05,o.d-2.2,0x8d95a2,painted(),.02)
     for(const e of [-1,1]){const m=at.clone().multiply(shift(0,0,e*(o.d/2-.55)));add(painted(),new T.CircleGeometry(.3,6).rotateX(-PI/2).translate(0,.008,0),m,0x2b2f3a);add(steel(),new T.TorusGeometry(.33,.03,6,30).rotateX(PI/2),m,0xe4e7ea)}
   },
   // The plate of an engine hoist, with a hazard edge.
   hoist(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d,0x49525e,painted(),.05)
     for(const e of [-1,1])for(let i=0;i<7;i++)cube(at,(i-3)*o.w/7,.012,e*(o.d/2-.2),o.w/7-.02,.05,.36,i%2?0x2b2f3a:0xf0b429,painted(),.01)
     for(let i=0;i<4;i++)cube(at,0,.01,(i-1.5)*.95,o.w-.7,.03,.12,0x6a7480,painted(),.01)
     for(const k of [-1,1])cube(at,k*(o.w/2-.06),.05,0,.14,.32,o.d,0xe8742a,painted(),.04)
   },
   sander:(o,at)=>drawn.belt(o,at,{bed:0x2f8a86,slat:0xb5703c,mark:0xf6ecd8,rough:crumb()}),
   // A spirit level. The bubble shows on both faces and on top.
   level(o,at){
     cube(at,0,0,0,o.w,.2,o.d,0xf0b429,painted(),.05)
     for(const e of [-1,1])cube(at,0,.006,e*(o.d/2-.3),o.w+.02,.22,.6,0x2b2f3a,painted(),.05)
     for(const k of [-1,1])cube(at,k*(o.w/2-.35),.006,0,.12,.03,o.d-1.4,0x2b2f3a,painted(),.01)
     cube(at,0,.008,0,.9,.05,1.7,0x2b2f3a,painted(),.03);cube(at,0,.014,0,.62,.05,1.4,0xb9e04a,candy(),.03);cube(at,0,.018,.1,.5,.05,.42,0xeaf7b0,candy(),.03)
     for(const z of [-.28,.46])cube(at,0,.02,z,.62,.05,.05,0x2b2f3a,painted(),.005)
   },
   offcut(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d,tone([0xe2ab69,0xd59a55,0xefc084]),oak(),.05);for(const k of [-1,1])cube(at,k*(o.w/2-.12),.004,0,.24,o.thick*.7,o.d+.01,DIPS[(o.tint+(k>0?1:0))&3],painted(),.03)
   },
   shaker(o,at){
     cube(at,0,0,0,o.w,.2,o.d-.08,0x4a6f9c,painted(),.05)
     for(const u of [-.33,0,.33])cube(at,u*o.w,.012,0,.3,.03,o.d-.5,0x35537a,painted(),.01)
     for(const k of [-1,1])for(let i=0;i<4;i++)cube(at,k*(o.w/2-.14),.014,(i-1.5)*(o.d-.1)/4,.26,.05,(o.d-.1)/4-.02,i%2?0x2b2f3a:0xf0b429,painted(),.01)
     cube(at,0,-.2,0,o.w-.5,.2,o.d-.5,0x2b2f3a,painted(),.03)
     for(const u of [-1,1])for(const z of [-1,1])add(foam(),new T.CylinderGeometry(.2,.26,.5,14).translate(u*(o.w/2-.5),-.62,z*(o.d/2-.45)),at,0x33313b)
   },
   // Water-filled road blocks, one color each.
   barrier(o,at){
     const color=o.tint%2?0xf3e9d2:0xe2572b,other=o.tint%2?0xe2572b:0xf3e9d2
     cube(at,0,0,0,o.w,o.thick,o.d,color,painted(),.09)
     cube(at,0,.008,0,o.w-.34,.03,.34,other,painted(),.01)
     for(const e of [-1,1])for(const u of [-.25,.25])cube(at,u*o.w,-o.thick*.3,e*(o.d/2-.01),o.w*.3,o.thick*.34,.06,other,painted(),.02)
   },
   // What mechanics lie on to roll under a car.
   creeper(o,at){
     cube(at,0,0,0,o.w,.2,o.d,0x9c2f22,painted(),.06)
     for(let i=0;i<3;i++)cube(at,0,.02,(i-.75)*(o.d-1.3)/3,o.w-.5,.12,(o.d-1.3)/3-.08,0xd9583a,foam(),.05)
     cube(at,0,.02,-o.d/2+.6,o.w-.9,.14,.85,0x2f4a7c,foam(),.06)
     for(const u of [-1,1])for(const z of [-1,1]){add(painted(),new T.CylinderGeometry(.2,.2,.12,18).rotateZ(PI/2).translate(u*(o.w/2-.35),-.42,z*(o.d/2-.4)),at,0x2b2f3a);cube(at,u*(o.w/2-.35),-.18,z*(o.d/2-.4),.2,.2,.24,0xc3c8d0,steel(),.03)}
   },
   airbag(o,at){
     add(foam(),mergeVertices(new RoundedBoxGeometry(o.w,o.thick,o.d,5,.3)).translate(0,-o.thick/2,0),at,o.tint%2?0xf6ecd8:0xefdfc0)
     cube(at,0,.006,0,o.w-.5,.03,.09,0xd9583a,painted(),.01);cube(at,0,.006,0,.09,.03,o.d-.5,0xd9583a,painted(),.01)
     add(painted(),new T.TorusGeometry(.62,.045,6,34).rotateX(PI/2).translate(0,.004,0),at,0xd9583a)
     cube(at,0,-o.thick+.05,0,o.w*.5,.3,o.d*.5,0x2b2f3a,painted(),.05)
   },
   // The bed of a belt with a roller at each end. The slats move by themselves.
   belt(o,at,{bed=0xf0b429,slat=0x454b52,mark=0xf0b429,rough=foam()}={}){
     const pitch=.62,hood=.5,n=max(1,floor((o.d-2*hood)/pitch)-1),span=n*pitch,start=o.d/2-hood-.1
     for(const k of [-1,1]){
       cube(at,k*(o.w/2-.07),.05,0,.14,.4,o.d,bed,painted(),.05)
       cube(at,0,.012,k*(o.d/2-hood/2),o.w-.26,.3,hood,0x3b4046,painted(),.06)
       for(let i=-2;i<=2;i++)add(painted(),new T.BoxGeometry(.2,.01,.34),at.clone().multiply(shift(i*o.w*.17,.014,k*(o.d/2-hood/2))).multiply(new T.Matrix4().makeRotationY(.6)),mark)
     }
     cube(at,0,-.06,0,o.w-.3,max(.2,o.thick-.1),o.d-.3,0x2b2f34,painted(),.03)
     own=new Map()
     const here=new T.Matrix4(),way=o.speed>0?1:-1
     for(let i=0;i<=n;i++){
       const z=start-i*(o.d-2*hood-.1)/n
       cube(here,0,0,z,o.w-.3,.07,(o.d-2*hood-.1)/n-.05,slat,rough,.03)
       if(i%2===0)for(const k of [-1,1])add(painted(),new T.BoxGeometry(o.w*.24,.012,.13),here.clone().multiply(shift(k*o.w*.1,.004,z)).multiply(new T.Matrix4().makeRotationY(-k*way*.62)),mark)
     }
     const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;scene.add(group)
     movers.push({o,group,parts:own,angle:NaN,belt:(o.d-2*hood-.1)/n*2});own=null
   },
   tie:(o,at)=>plank(at,[(rand()-.5)*.1,0,0],o.d,.3,o.w+(rand()-.3)*.3,tone(dark),{cross:true}),
   slat:(o,at)=>plank(at,[0,0,0],o.d,.2,o.w,tone([0x8f9aa0,0x7f8a90,0x9ba39f]),{cross:true}),
   // Powder boxes, stacked. Rope handles would be in the way of the tires.
   dynamite(o,at){
     const rows=max(1,round(o.thick/.62)),h=o.thick/rows
     for(let j=0;j<rows;j++){
       plank(at,[0,-j*h,0],o.d-.06,h-.03,o.w-.06,tone([0xb8925e,0xa98350]),{cross:true})
       for(const k of [-1,1])cube(at,k*o.w*.32,.006-j*h,0,.14,h-.02,o.d-.02,0x9c2f22,painted(),.01)
     }
   },
   jigsaw(o,at){
     const color=TOYS[o.tint%5]
     cube(at,0,0,0,o.w,o.thick,o.d,color,painted(),.05)
     // A knob to one side and a socket in the top show what it is.
     add(painted(),new T.CylinderGeometry(.3,.3,o.thick-.02,22).translate(o.w*.5*(o.tint%2?1:-1),-o.thick/2-.01,0),at,color,.92)
     add(painted(),new T.CylinderGeometry(.26,.26,.012,22).translate(0,.002,0),at,color,.62)
   },
   battlement(o,at){
     cube(at,0,0,0,o.w,.5,o.d,0xd8cfbd,painted(),.05)
     for(const k of [-1,1])cube(at,k*o.w*.3,-.5,0,.6,.4,o.d-.12,0xb9ae99,painted(),.03)
     for(const u of [-.25,.25])cube(at,u*o.w,.004,0,.03,.02,o.d-.1,0xa79c86,painted(),.005)
   },
   cake(o,at){
     cube(at,0,0,0,o.w,.16,o.d,0xf3c3cf,candy(),.07);cube(at,0,-.16,0,o.w-.1,o.thick*.42,o.d-.06,0xc98f4e,crumb(),.03)
     cube(at,0,-.16-o.thick*.42,0,o.w-.06,.07,o.d-.03,0xfff2df,candy(),.02);cube(at,0,-.23-o.thick*.42,0,o.w-.1,max(.1,o.thick*.4),o.d-.06,0xb87f42,crumb(),.03)
   },
   xylophone(o,at){
     const n=max(1,round(o.d/.8)),s=o.d/n
     for(let i=0;i<n;i++){
       cube(at,0,0,(i+.5)*s-o.d/2,o.w-.04,.16,s-.07,TOYS[(o.tint+i)%5],painted(),.05)
       for(const k of [-1,1])add(steel(),new T.CylinderGeometry(.08,.08,.03,12).translate(k*(o.w/2-.3),.01,(i+.5)*s-o.d/2),at,0xd9b45a)
     }
     for(const k of [-1,1])cube(at,k*(o.w/2-.55),-.16,0,.26,max(.12,o.thick-.16),o.d,0xe7bf87,oak(),.03)
   },
   shingle(o,at){
     const n=max(1,round(o.w/.7)),s=o.w/n
     for(let i=0;i<n;i++)cube(at,(i+.5)*s-o.w/2,-rand()*.012,0,s-.035,.12,o.d,tone([0x6b4a3c,0x7a5545,0x5d4338,0x84604f]),block(),.02)
     cube(at,0,-.13,0,o.w-.1,max(.1,o.thick-.13),o.d-.1,tone(dark),wood(),.02)
   },
   skin(o,at){
     cube(at,0,0,0,o.w-.5,.06,o.d-.4,0x23242a,foam(),.02)
     for(const k of [-1,1]){cube(at,k*(o.w/2-.13),.03,0,.26,.2,o.d,TOYS[o.tint%5],candy(),.08);cube(at,0,.03,k*(o.d/2-.1),o.w,.2,.2,TOYS[o.tint%5],candy(),.08)}
     for(const k of [-1,1])for(const e of [-1,1])add(steel(),new T.CylinderGeometry(.07,.07,o.thick,10).translate(k*(o.w/2-.2),-o.thick/2,e*(o.d/2-.2)),at,0xb9bec2)
   },
   // The games room: a lift for marbles, and what belongs to a record player.
   marblelift(o,at){
     cube(at,0,0,0,o.w,.2,o.d,0xf0b428,painted(),.07);cube(at,0,.006,0,o.w-.7,.1,o.d-.7,0xf6efe0,painted(),.04)
     for(const k of [-1,1])cube(at,k*(o.w/2-.09),.1,0,.2,.34,o.d,0xd8402f,painted(),.08)
     for(const t of [-1,0,1])for(const k of [-1,1])add(painted(),new T.BoxGeometry(1,.012,.2).translate(k*.36,.012,t*1.5).applyMatrix4(new T.Matrix4().makeShear(0,0,0,0,k*.7,0)),at.clone(),0x2f6fd0)
     // Four marbles that it rolls on.
     for(const u of [-1,1])for(const t of [-1,1])add(candy(),new T.SphereGeometry(.42,20,14).translate(u*o.w*.32,-.55,t*o.d*.34),at,TOYS[(u+1+(t+1)/2)%5])
   },
   sleeve(o,at){
     const color=[0x2f8a86,0xd8583a,0xe8a92e,0x7a3f6d][o.tint%4]
     cube(at,0,0,0,o.w,o.thick,o.d,color,painted(),.05);const s=min(o.w,o.d)*.4
     // The label looks out of a round window.
     add(painted(),new T.RingGeometry(s*.42,s,40).rotateX(-PI/2).translate(0,.008,0),at.clone(),0x2a2230);add(painted(),new T.CircleGeometry(s*.42,30).rotateX(-PI/2).translate(0,.01,0),at.clone(),0xf6ecd8);add(painted(),new T.CircleGeometry(s*.08,14).rotateX(-PI/2).translate(0,.014,0),at.clone(),0x2a2230)
     for(let y=.36;y<o.thick-.1;y+=.36)cube(at,0,-y,0,o.w+.02,.04,o.d+.02,0xf6ecd8,painted(),.01)
   },
   fader(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d-.08,0x343040,painted(),.1);cube(at,0,.014,0,.26,.1,o.d-.3,0xf0b428,painted(),.03)
     for(const k of [-1,1])for(let i=0;i<4;i++)cube(at,k*(o.w/2-.42),.02,(i-1.5)*.42,.5,.08,.2,[0x3f9d56,0x3f9d56,0xf0b428,0xd8402f][i],painted(),.04)
   },
   cushion(o,at){
     const color=[0x3f7f8f,0xe0a02e,0xc94a34,0x7fae94][o.tint%4],g=mergeVertices(new RoundedBoxGeometry(o.w,o.thick,o.d-.02,5,.3)),P=g.attributes.position
     // Plump: only its edges are lower than the middle.
     for(let i=0;i<P.count;i++)if(P.getY(i)>0){const e=max(abs(P.getX(i))/(o.w/2),abs(P.getZ(i))/(o.d/2));P.setY(i,P.getY(i)-.05*max(0,e-.6)/.4)}
     g.computeVertexNormals();add(foam(),g.translate(0,-o.thick/2+.02,0),at.clone(),color)
     for(const k of [-1,1])add(foam(),new T.TorusGeometry(.12,.05,6,14).rotateX(PI/2).translate(k*o.w*.24,.02,0),at.clone(),0xf6ecd8)
     cube(at,0,-o.thick*.48,0,o.w+.03,.07,o.d,0xf6ecd8,foam(),.02)
   },
   woofer(o,at){
     cube(at,0,0,0,o.w,.9,o.d-.06,0x8a5430,oak(),.08);const r=min(o.w,o.d)*.4,flat=(a,b,color,y)=>add(painted(),(a?new T.RingGeometry(a,b,36):new T.CircleGeometry(b,36)).rotateX(-PI/2).translate(0,y,0),at.clone(),color)
     flat(r*.8,r,0xf0b428,.008);flat(r*.4,r*.8,0x343040,.01);flat(r*.52,r*.58,0x5a5468,.013);flat(0,r*.4,0xd8583a,.012);flat(0,r*.13,0xf6ecd8,.016)
   },
   flipper(o,at){
     cube(at,0,0,0,o.w,o.thick,o.d,0xd8402f,painted(),.08);cube(at,0,.012,0,o.w-.6,.1,o.d-.6,0xf6ecd8,painted(),.04)
     for(let i=-2;i<=2;i++)for(const k of [-1,1])add(painted(),new T.BoxGeometry(.75,.012,.16).rotateY(-k*.6).translate(k*.28,.02,i*1.15),at.clone(),0x2f6fd0)
   },
   storybook:(o,at)=>{
     const color=TOYS[o.tint%5]
     cube(at,0,0,0,o.w,.1,o.d,color,painted(),.03);cube(at,.1,-.1,0,o.w-.4,.34,o.d-.3,0xfff0d0,painted(),.01);cube(at,0,-.44,0,o.w,.1,o.d,color,painted(),.03);cube(at,-o.w/2+.08,-.02,0,.16,.5,o.d,color,painted(),.05)
   }
 }
 const pasta=kitchen?pastaLooks({add,cube,shift,curved,rand,tone,painted,candy,crumb,steel,wood}):null
 if(pasta)Object.assign(drawn,pasta.drawn)
 // Round bars. x runs along the bar.
 const roller=o=>new T.Matrix4().makeRotationY(o.a).setPosition(o.x,o.y,o.z)
 const pipe=(r,length,sides=20,taper=r)=>new T.CylinderGeometry(taper,r,length,sides,1,true).rotateZ(PI/2)
 const cap=(r,x)=>new T.CircleGeometry(r,20).rotateY(x>0?PI/2:-PI/2).translate(x,0,0)
 function bar(o){
   const at=roller(o),L=o.length
   if(o.lengthwise)at.multiply(turnY)
   if(pasta?.bars[o.look])return pasta.bars[o.look](o,at)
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
   if(o.look==='screwdriver'){
     // Handles side by side, each with a rubber grip and a bright collar.
     const color=[0xd9583a,0x2f8a86,0xe0a02e,0x2f4a7c][o.tint%4]
     add(candy(),pipe(o.r,L,24),at,color);for(const e of [-1,1]){add(candy(),cap(o.r,e*L/2),at,color,.8);add(steel(),pipe(o.r+.012,.16,24),at.clone().multiply(shift(e*(L/2-.2),0,0)),0xd9dde0)}
     for(let i=-2;i<=2;i++)add(foam(),pipe(o.r+.01,.2,24),at.clone().multiply(shift(i*.34,0,0)),0x2b2f3a)
     return
   }
   const metal={roller:0xaab2bd,pipe:0xb87b4e,wire:0xd9dde0,rung:0xc4c9cc,steelbar:0xc9ced2}[o.look]
   if(metal||o.look==='coil'){
     add(metal?steel():painted(),pipe(o.r,L,18),at,metal??TOYS[o.tint%5]);for(const e of [-1,1])add(metal?steel():painted(),cap(o.r,e*L/2),at,metal??TOYS[o.tint%5],.7)
     return
   }
   if(o.look==='oildrum'){
     const color=[0xd0532c,0x2f8f8a,0xe9b04a,0xb8452a][o.tint%4]
     add(painted(),pipe(o.r-.025,L,36),at,color)
     for(const x of [-L/2+.04,-L/6,L/6,L/2-.04])add(painted(),pipe(o.r,.1,36),at.clone().multiply(shift(x,0,0)),color,.82)
     add(painted(),pipe(o.r-.018,L/3-.5,36),at,0xf6ecd8)
     for(const e of [-1,1]){add(painted(),cap(o.r-.05,e*(L/2-.02)),at,color,.7);add(iron(),new T.CylinderGeometry(.11,.11,.05,12).rotateZ(PI/2).translate(e*L/2,o.r*.5,0),at,0xb9bec2)}
     return
   }
   if(o.look==='drum'){
     add(painted(),pipe(o.r-.03,L,32),at,TOYS[o.tint%5])
     for(const e of [-1,1]){add(painted(),pipe(o.r,.22,32),at.clone().multiply(shift(e*(L/2-.11),0,0)),0xfaf3e2);add(painted(),cap(o.r-.02,e*L/2),at,0xf6ecd4)}
     return
   }
   // A smooth branch with cord round both ends, worn pale by feet.
   if(o.look==='perch'){
     add(oak(),pipe(o.r,L,26),at,0xc08c52);for(const e of [-1,1]){add(ends(),cap(o.r,e*L/2),at);for(let i=0;i<4;i++)add(painted(),new T.TorusGeometry(o.r-.025,.05,6,26).rotateY(PI/2).translate(e*(L/2-.3-i*.09),0,0),at.clone(),i%2?0xe6cf9a:0xd6b878)}
     return
   }
   // A drum of slats, like the garden's water wheel.
   if(o.look==='churn'){
     const n=14;add(wood(),pipe(o.r-.07,L-.1,28),at,0x70492e)
     for(let i=0;i<n;i++)add(wood(),beam(2*PI*o.r/n-.07,.1,L,i%8,rand(),.03).rotateY(PI/2).translate(0,o.r-.004,0).rotateX(i*2*PI/n),at.clone(),tone(greys))
     for(const e of [-1,1]){add(iron(),pipe(o.r+.005,.14,30),at.clone().multiply(shift(e*(L/2-.2),0,0)),0x3f434a);add(ends(),cap(o.r-.03,e*L/2),at)}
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
 // Surfaces that bend or roll. Each is cut from the function the tires feel.
 function surface(o){
   const arc=o.type==='arc',half=o.w/2,thick=o.thick
   const at=arc?(u,t)=>{const p=bendAt(o,t/o.d+.5,u);return [p.x,p.y,p.z]}:(u,t)=>{const [x,z]=spot(o,u,t);return [x,o.y+formAt(o,u,t),z]}
   const lift=h=>(u,t)=>{const p=at(u,t);p[1]+=h;return p}
   // Planks across the lane that follow it.
   const planks=(size,gap,colors,material=wood(),deep=.17)=>{
     const n=max(1,round(o.d/size)),s=o.d/n
     for(let i=0;i<n;i++){
       const t=(i+.5)*s-o.d/2,cut=floor(rand()*8),v=rand(),h=-rand()*.012
       add(material,curved(lift(h),[-half+rand()*.05,half-rand()*.05],[t-s/2+gap/2,t+s/2-gap/2],8,2,deep,(u,q)=>[(cut+.5+(q-t)/s*.9)/8,u/24+v]),null,tone(colors),.84+rand()*.26)
     }
     for(const k of [-1,1])add(wood(),curved(lift(-deep-.005),[k*(half-.45)-.12,k*(half-.45)+.12],[-o.d/2,o.d/2],1,ceil(o.d/.7),.16,(u,t)=>[.3+u/8,t/24]),null,tone(dark))
   }
   const whole=(material,color,{shade=1,deep=thick,scale=.2}={})=>add(material,curved(at,[-half,half],[-o.d/2,o.d/2],arc?6:20,ceil(o.d*(arc?1.6:3)),deep,(u,t)=>[u*scale,t*scale]),null,color,shade)
   const line=(u,wide,color,material=painted(),{t0=-o.d/2,t1=o.d/2,h=.012}={})=>add(material,curved(lift(h),[u-wide/2,u+wide/2],[t0,t1],1,ceil((t1-t0)*2),.03,(a,b)=>[a,b*.2]),null,color)
   if(arc){
     if(o.look==='travertine'){
       beds(at,half,o.d,thick,{across:4,along:ceil(o.d*1.3)})
       for(let t=-o.d/2+1.6;t<=o.d/2-1.2;t+=4.2)arrows(at,half,t,t,4.2)
       return
     }
     if(o.look==='raceway'){
       whole(painted(),0xff5a10,{deep:.18});for(const k of [-1,1])line(k*(half-.14),.28,0xf6efe0,painted(),{h:.03})
       for(let t=-o.d/2+.6;t<o.d/2-1;t+=2)line(0,.16,0xf6efe0,painted(),{t0:t,t1:t+1})
     }else{
       planks(o.look==='beech'?.86:.98,.05,o.look==='beech'?stain(o,[0xeac793,0xdfb67c,0xf2d5a6],1):greys,stain(o,null)?painted():o.look==='beech'?oak():wood())
       // Edge boards show the way round from a distance.
       edges(at,half-.12,o.d,true);arrows(at,half,-o.d/2+1.6,o.d/2-1.2,4.2)
       for(const k of [-1,1])add(wood(),curved(lift(.05),[k*(half-.1)-.1,k*(half-.1)+.1],[-o.d/2,o.d/2],1,ceil(o.d/.7),.24,(u,t)=>[.6+u/8,t/24]),null,kitchen?0xc98f55:tone(dark))
     }
     return
   }
   const looks={
     sluice(){
       whole(iron(),0x8c8378,{deep:.1});for(let t=-o.d/2+.8;t<o.d/2-.5;t+=1.1)add(wood(),curved(lift(.035),[-half*.55,half*.55],[t,t+.16],8,1,.05,(u,q)=>[.2+q/8,u/24]),null,tone(dark))
       for(const k of [-1,1])add(wood(),curved(lift(.08),[k*(half-.09)-.09,k*(half-.09)+.09],[-o.d/2,o.d/2],1,ceil(o.d*2),.42,(u,t)=>[.4+u/8,t/24]),null,tone(greys))
     },
     guttering(){
       whole(painted(),0x41494f,{deep:.12});for(const k of [-1,1])line(k*(half-.1),.2,0x565f66,painted(),{h:.05})
       for(let t=-o.d/2+1.5;t<o.d/2-1;t+=3)add(steel(),curved(lift(.02),[-half,half],[t,t+.2],12,1,.04,(u,q)=>[u,q]),null,0xb9bec2)
     },
     travertine(){beds(at,half,o.d,thick,{across:18,along:ceil(o.d*3.2),skin:.75})},
     spoil(){whole(native??earth(),native?NATIVE:0xb07650,{deep:.34})},
     rubble(){whole(native??rock(),native?NATIVE:0xb5613f,{deep:.4})},
     turf(){whole(lawn(),0x477026,{deep:.1});add(earth(),curved(lift(-.1),[-half+.02,half-.02],[-o.d/2,o.d/2],8,ceil(o.d*2),.24,(u,t)=>[u*.2,t*.2]),null,0x6a4f38)},
     // Folded sheet zinc with a rolled rim.
     trough(){
       whole(painted(),0x7f8d96,{deep:.12});for(const k of [-1,1])line(k*(half-.09),.18,0xa9b5bc,painted(),{h:.05})
       for(let t=-o.d/2+1.2;t<o.d/2-.6;t+=1.6)add(steel(),curved(lift(.02),[-half,half],[t,t+.14],6,1,.04,(u,q)=>[u,q]),null,0x9aa4ac)
     },
     // One leaf of the beanstalk, with its veins.
     leaf(){
       whole(painted(),0x5c9440,{deep:.14});line(0,.26,0xa9c76a,painted(),{h:.022});for(const k of [-1,1])line(k*(half-.05),.1,0x47782f,painted(),{h:.02})
       for(let t=-o.d/2+.5;t<o.d/2-1.2;t+=1.05)for(const k of [-1,1])add(painted(),curved((u,q)=>{const p=at(u,min(o.d/2,q+abs(u)*.75));p[1]+=.02;return p},k>0?[.1,half-.12]:[.12-half,-.1],[t,t+.1],7,1,.03,(a,b)=>[a,b]),null,0x94b95a)
     },
     eggcrate(){whole(pulp(),0xb79a78,{deep:.16})},
     eggtray(){whole(pulp(),0x6e9c98,{deep:.14})},
     tent(){
       const n=5,s=o.w/n;for(let i=0;i<n;i++)add(foam(),curved(at,[-half+i*s,-half+(i+1)*s],[-o.d/2,o.d/2],4,ceil(o.d*2),.08,(u,t)=>[u*.3,t*.3]),null,i%2?0xf6efe0:0xd8402f)
     },
     // A marble run: a molded chute, with a rim on both sides and rings where parts meet.
     chute(){
       whole(candy(),0x2f8fd0,{deep:.14});for(const k of [-1,1])line(k*(half-.12),.26,0xf6efe0,painted(),{h:.05})
       for(let t=-o.d/2+.1;t<o.d/2;t+=(o.d-.6)/3)add(candy(),curved(lift(.022),[-half,half],[t,t+.4],16,1,.05,(u,q)=>[u,q]),null,0xf0b428)
     },
     funnel(){
       whole(candy(),0xd8583a,{deep:.16});for(const k of [-1,1])line(k*(half-.12),.26,0xf6efe0,painted(),{h:.05})
       // Chevrons that run down into the dip and out of it.
       for(let t=-o.d/2+1.1;t<o.d/2-.9;t+=1.3)sticker((a,b)=>at(a,b),[-.95,.95],[t,t+.34],0xf0b428,painted(),{bent:.5,U:4,V:2,h:.02})
     },
     // Record sleeves leaning against each other, front and back.
     sleeves(){
       const n=o.n*2,s=o.d/n,tones=[0x2f8a86,0xe8a92e,0xd8583a,0x7a3f6d]
       for(let i=0;i<n;i++){
         const t=-o.d/2+i*s;add(painted(),curved(at,[-half,half],[t+.02,t+s-.02],4,6,.16,(u,q)=>[u,q]),null,tones[(i>>1)%4],i%2?.86:1)
         if(i%2===0)add(painted(),curved(lift(.012),[-half+.25,half-.25],[t+s*.3,t+s*.52],4,2,.02,(u,q)=>[u,q]),null,0xf6ecd8)
       }
     },
     blade(){
       add(blade(),curved(at,[-half,half],[-o.d/2,o.d/2],12,ceil(o.d*4),.12,(u,t)=>[(t+o.d/2)/o.d,1-(u+half)/o.w]),null)
     },
     ruled(){add(ruler(),curved(at,[-half,half],[-o.d/2,o.d/2],2,ceil(o.d*4),.2,(u,t)=>[(t+o.d/2)/o.d,1-(u+half)/o.w]),null)}
   }
   if(pasta?.sheets[o.look])pasta.sheets[o.look](o,at,lift);else looks[o.look]?looks[o.look]():planks(o.rail?1.1:.8,.045,o.look==='sleeper'?dark:greys)
 }
 // A round table, drawn around its own middle.
 const tables={
   turntable(o){
     const at=new T.Matrix4(),ring=(r0,r1,color,h=.006)=>add(painted(),new T.RingGeometry(r0,r1,64).rotateX(-PI/2).translate(0,h,0),at.clone(),color)
     add(painted(),new T.CylinderGeometry(o.r-.04,o.r,o.thick,64).translate(0,-o.thick/2,0),at.clone(),0x3f8a84)
     ring(o.r-.42,o.r-.22,0xf0b429);ring(.5,.62,0xf0b429);ring(0,.5,0xf6ecd8)
     for(let i=0;i<8;i++)for(const k of [-1,1])add(painted(),new T.BoxGeometry(.62,.012,.13).rotateY(k*Math.sign(o.spin)*.62).translate(o.r*.56,.008,k*.17).rotateY(i*PI/4),at.clone(),0xf6ecd8)
   }
 }
 // A record on its platter: grooves, a label and a sheen that shows it turning.
 tables.record=o=>{
   const at=new T.Matrix4(),ring=(r0,r1,color,h=.006,a=0,b=2*PI)=>add(painted(),new T.RingGeometry(r0,r1,72,1,a,b).rotateX(-PI/2).translate(0,h,0),at.clone(),color)
   add(painted(),new T.CylinderGeometry(o.r,o.r-.1,o.thick,72).translate(0,-o.thick/2,0),at.clone(),0xc9a05a);ring(0,o.r-.06,0x2b2533,.004)
   for(let r=o.r-.3;r>1.5;r-=.26)ring(r-.05,r,0x453c52,.007)
   for(const a of [.3,.3+PI])for(const [k,w] of [[0,.42],[.12,.18]])ring(1.45,o.r-.14,k?0x7a6c90:0x584c6a,.009+k*.02,a+k,w)
   ring(0,1.32,0xd8583a,.012);ring(1.02,1.12,0xf6ecd8,.015);ring(0,.16,0xf6ecd8,.02)
   for(let i=0;i<5;i++)add(painted(),new T.BoxGeometry(.5,.01,.1).translate(.58,.016,0).rotateY(i*2*PI/5),at.clone(),0xf6ecd8)
 }
 // What stands still under a table. The record player's body reaches the floor.
 const under={record(o){
   const at=shift(o.x,o.y-o.thick,o.z),deep=max(.2,o.y-o.thick-o.floor)
   add(painted(),new T.CylinderGeometry(o.r-.12,o.r-.02,deep,72).translate(0,-deep/2,0),at,0x2f6f78)
   for(let i=0;i<40;i++)add(painted(),new T.BoxGeometry(.2,.16,.05).translate(0,-.2,o.r-.075).rotateY(i*PI/20),at.clone(),0xf6ecd8)
 }}
 const disc=o=>tables[o.look](o)
 // Round things to climb: [profile from the middle to the rim, material, color].
 function dome(o){
   const at=shift(o.x,o.y,o.z).multiply(new T.Matrix4().makeRotationY(o.tint)),part=(material,color,from,to,shade)=>add(material,turned(o,from,to),at.clone(),color,shade)
   if(o.look==='keg'){
     part(wood(),0x6b4a30);add(iron(),new T.CylinderGeometry(.11,.11,.03,16).translate(0,o.h+.012,0),at.clone(),0x3a3532);for(const h of [.3,.75]){const r=o.r*(1-(h)**o.edge*.12)+.012;add(iron(),new T.CylinderGeometry(r,r,.07,36,1,true).translate(0,o.h*(h*.72),0),at.clone(),0x4b4641)}
   }else if(o.look==='plate'){part(candy(),0xf6f3ea,0,o.r*.86);part(candy(),0x35609a,o.r*.86,o.r)}
   else if(o.look==='bowl'){
     const color=[0x3f7f8f,0xd9763f,0xe9dcc0][o.tint%3];part(candy(),color,0,o.r);add(candy(),new T.CylinderGeometry(o.r*.34,o.r*.42,.07,30).translate(0,o.h-.012,0),at.clone(),color,.86)
   }else if(o.look==='stump'){part(bark(),0x8a6d50,o.r*.55,o.r);add(ends(),new T.CircleGeometry(o.r*.9,34).rotateX(-PI/2).translate(0,o.h*.985+.012,0),at.clone(),0xcdb08c)}
   else if(o.look==='flowerpot'){
     // Upside down: the foot with its drain hole on top, the thick rim below.
     const clay=[0xc26a3e,0xb45c34,0xcf7a4c][o.tint%3];part(grit(),clay,0,o.r);add(grit(),new T.CylinderGeometry(o.r+.07,o.r+.1,.2,36).translate(0,.1,0),at.clone(),clay,1.08)
     add(painted(),new T.CylinderGeometry(.13,.13,.02,18).translate(0,o.h+.004,0),at.clone(),0x3a2418);add(grit(),new T.TorusGeometry(o.r*.55,.028,6,30).rotateX(PI/2).translate(0,domeAt(o,o.r*.55),0),at.clone(),clay,.82)
   }
   else if(o.look==='ball'){const color=TOYS[o.tint%5];part(candy(),color,0,o.r);add(painted(),new T.TorusGeometry(o.r*.72,.035,6,36).rotateX(PI/2).translate(0,domeAt(o,o.r*.72),0),at.clone(),0xfaf3e2)}
   else if(o.look==='marble'){
     const color=[0x3f9ad6,0xe25b4a,0xf1bf3c,0x63b56c][o.tint%4];part(candy(),color,0,o.r)
     // Two swirls over the glass.
     for(const a of [0,PI]){const P=[],I=[],n=16;for(let i=0;i<=n;i++){const r=o.r*(.06+.86*i/n),b=a+i/n*2.2;for(const k of [-1,1]){const q=b+k*.17*(1-.6*abs(2*i/n-1));P.push(r*cos(q),domeAt(o,r)+.014,r*sin(q))}if(i<n){const m=i*2;I.push(m,m+1,m+2,m+1,m+3,m+2)}}const g=shaped(P,null,P.flatMap((v,i)=>i%3===2?[]:[v]),I);if(g.attributes.normal.getY(3)<0){for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];g.setIndex(I);g.computeVertexNormals()}add(candy(),g,at.clone(),0xf8f0dc)}
   }
   else if(o.look==='socket'){
     // A ball bearing lying flat: a steel ring with its balls showing inside.
     part(steel(),0xc3c8d0,o.hole,o.r);for(const r of [o.hole+.05,o.r-.05])add(painted(),new T.TorusGeometry(r,.03,6,40).rotateX(PI/2).translate(0,domeAt(o,r)+.004,0),at.clone(),0x2f4a7c)
     add(painted(),new T.TorusGeometry((o.r+o.hole)/2,.07,8,44).rotateX(PI/2).translate(0,o.h-.045,0),at.clone(),0xd9583a)
   }
   else if(o.look==='crater'){
     // A small cone with its pool inside.
     part(mineral(),0xf3d9a6,o.hole,(o.hole+o.r)/2);part(mineral(),0xe8a04e,(o.hole+o.r)/2,o.r)
     add(mineral(),new T.CylinderGeometry(o.hole,o.hole*.9,o.h*.6,30,1,true).scale(-1,1,1).translate(0,o.h*.24,0),at.clone(),0xb85a34)
     add(pool(),new T.CircleGeometry(o.hole,30).rotateX(-PI/2).translate(0,o.h*.4,0),at.clone(),0x37b3ab)
   }
   else if(o.look==='tyre'){
     part(foam(),0x2b2b2c,o.hole,o.r)
     for(let i=0;i<26;i++){const a=i*PI/13,m=o.r*.86;add(foam(),new T.BoxGeometry(.3,.05,.12).rotateZ(-.7).translate(m,domeAt(o,m)+.01,0).rotateY(a),at.clone(),0x1d1d1e)}
   }
 }
 const stones={sandstone:[()=>rock(),[0xb5613f,0xa4543a,0xc67a4e]],stone:[()=>rock(),[0x77736e,0x68645f,0x857e74]],chocolate:[()=>candy(),[0x4a2614,0x5a3019,0x3d1f10]],marble:[()=>candy(),[0x4f9ad6,0xe25b4a,0xf1bf3c,0x63b56c]]}
 for(const o of kit.pieces){
   if(o.type==='rock'&&o.look==='sandstone'&&native){add(native,stoneShape(o),shift(o.x,o.base,o.z),NATIVE);continue}
   if(o.type==='rock'){const [m,colors]=stones[o.look];add(m(),stoneShape(o),shift(o.x,o.base,o.z),colors[floor(o.tone*colors.length)],.85+rand()*.25);continue}
   if(o.type==='bar'){
     if(!o.speed){
       if(o.bed===undefined||o.look==='can'){bar(o);continue}
       own=new Map();bar(o)
       const parts=own;own=null
       for(const [material,list] of parts)for(const g of list){
         const p=g.attributes.position
         for(let i=0;i<p.count;i++){const low=o.bed+(o.grade??0)*along(o,p.getX(i),p.getZ(i));if(p.getY(i)<low)p.setY(i,low)}
         if(!batches.has(material))batches.set(material,[])
         batches.get(material).push(g)
       }
       continue
     }
     // One that turns, with a painted stripe that shows it.
     own=new Map();bar({...o,x:0,y:0,z:0,a:0})
     for(let i=0;i<4;i++)add(painted(),new T.BoxGeometry(o.length-.5,.02,.16).translate(0,o.r+.004,0).rotateX(i*PI/2),null,i%2?0xf6ecd8:0xf0b429)
     const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;scene.add(group)
     movers.push({o,group,parts:own,angle:NaN,rolls:roller(o)});own=null
     continue
   }
   if(o.type==='disc'){
     under[o.look]?.(o);own=new Map();disc(o)
     const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;group.matrix.makeTranslation(o.x,o.y,o.z);scene.add(group)
     movers.push({o,group,parts:own,angle:NaN,table:true});own=null
     continue
   }
   if(o.type==='arc'||o.type==='sheet'){surface(o);continue}
   if(o.type==='dome'){dome(o);continue}
   if(o.type==='tip'){
     own=new Map()
     drawn[o.look]({...o,rise:0,bank:0},new T.Matrix4())
     const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;scene.add(group)
     movers.push({o,group,parts:own,angle:NaN});own=null
     // The axle it rocks on.
     const g=pipe(.17,o.rolls?o.d*.96:o.w+.3,14),at=roller({...o,y:o.y-o.thick-.17});if(o.rolls)at.multiply(turnY)
     if(o.look==='tippy'){g.dispose();add(rock(),new T.SphereGeometry(1,20,12).scale(.5,.36,o.d*.42),new T.Matrix4().makeRotationY(o.a).setPosition(o.x,o.y-.54,o.z),0xa4543a);continue}
     add(kitchen||toys?oak():wood(),g,at,0x8d6b45)
     continue
   }
   if(o.type==='lift'){
     own=new Map();drawn[o.look](o,new T.Matrix4())
     const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;scene.add(group)
     movers.push({o,group,parts:own,angle:NaN});own=null
     if(o.look==='raft'){
       // Water from the vent up to the stone, as tall as it has to be.
       own=new Map()
       for(let i=0;i<13;i++){const a=i*2.4,r=i?.3+.12*(i%5):0;add(pool(),new T.CylinderGeometry(.3+.08*(i%3),.13+.05*(i%2),1,12,1).translate(cos(a)*r,-.5,sin(a)*r),null,[0xd8f2ee,0xf4fbf8,0x9bdcd6][i%3])}
       const jet=new T.Group();jet.matrixAutoUpdate=false;scene.add(jet)
       movers.push({o,group:jet,parts:own,angle:NaN,foot:o.home-1.3});own=null
     }
     if(o.look==='pump'){
       own=new Map();add(painted(),coil(),null,o.tint%2?0xd8402f:0xe8b428);add(steel(),new T.CylinderGeometry(.13,.13,1,12).translate(0,-.5,0),null,0xc4c9cc)
       const spring=new T.Group();spring.matrixAutoUpdate=false;scene.add(spring)
       movers.push({o,group:spring,parts:own,angle:NaN,foot:o.home-o.swing-1.2});own=null
     }
     continue
   }
   drawn[o.look](o,frame(o))
 }
 // Legs. Timber frames outdoors, stacked tins or toy blocks indoors.
 const level=o=>new T.Matrix4().makeRotationY(o.a).setPosition(o.x,0,o.z)
 for(const o of kit.supports){
   const foot=o.legs.map(l=>ground(l.x,l.z)),at=level(o)
   if(kitchen||toys){
     foot.forEach((y0,n)=>{
       const {u,y1}=o.legs[n],i=u>0?1:0,H=y1-y0
       if(H<.12)return
       if(toys){
         const n=max(1,round(H/1.15)),h=H/n
         // Turned a little by whoever stacked them. A round inlay on every side.
         for(let j=0;j<n;j++){
           const own=at.clone().multiply(shift(u,y0+(j+.5)*h,0)).multiply(new T.Matrix4().makeRotationY((rand()-.5)*.24)),c=(j+i*2+y1*7|0)%5
           add(painted(),mergeVertices(new RoundedBoxGeometry(.92,h-.01,.92,1,.1)),own,TOYS[c])
           for(let q=0;q<4;q++){
             const side=own.clone().multiply(new T.Matrix4().makeRotationY(q*PI/2)),R=min(.3,h*.3)
             add(painted(),new T.CircleGeometry(R,30).translate(0,0,.468),side,0xf6ecd8)
             add(painted(),new T.CircleGeometry(R*.62,q%2?22:4).translate(0,0,.478),side,TOYS[(c+2+q%2)%5])
           }
         }
       }else{
         // One tin for a short leg. A tall one is a rolling pin's worth of
         // beech standing in its tin.
         if(isCarton(H,i,{x:o.x,y1})){carton(at,u,y0+H,0,1.4,H,1.4);return}
         const tall=H>poleOver,h=tall?2:H,stand=(y,x)=>at.clone().multiply(shift(u,y,0)).multiply(x??new T.Matrix4())
         thing((i+(y1*7|0))%2?'beans':'tomatoes',stand(y0+h),1.35,h,1.35,{turn:'round'})
         if(tall){
           const L=H-h+.02,up=new T.Matrix4().makeRotationZ(PI/2)
           const r=o.rail?.24:.3;add(oak(),pipe(r,L,28),stand(y0+h-.02+L/2,up),0xf0c88e,.9+rand()*.15)
           // Dipped in what was left in the paint pots.
           const dip=L*(.3+rand()*.25);add(painted(),pipe(r+.012,dip,28),stand(y0+h+dip/2,up),DIPS[(o.x*3+o.z|0)&3])
           add(oak(),pipe(r+.06,.2,28),stand(y1-.16,up),0xb9854c);add(oak(),cap(r+.06,.1),stand(y1-.16,up),0xb9854c)
         }
       }
     })
     continue
   }
   const color=tone(dark)
   foot.forEach((y0,i)=>{const {u,y1}=o.legs[i],H=y1-y0+.4;if(H>.5)add(wood(),upright(.34,H,floor(rand()*8),rand()),at.clone().multiply(shift(u,y1,0)),color,.9+rand()*.2)})
   const H=o.y1-max(...foot)
   if(H>.5)add(wood(),beam(.3,.28,o.rail?1.9:o.wide+.2,3,rand()),at.clone().multiply(shift(0,o.y1,0)).multiply(turnY),color)
   // Braces, one more pair for every few units of height.
   const reach=reachOf(o),n=reach&&H>1.7?round(H/3.4)||1:0
   for(let j=0;j<n;j++){
     const span=reach*2,h=min(3.2,H-.5)/1,y=o.y1-.4-j*(H-.5)/n,long=hypot(span,min(h,(H-.5)/n))
     for(const k of [-1,1])add(wood(),beam(.2,.12,long,j+1,rand()).rotateX(-PI/2),at.clone().multiply(shift(0,y-min(h,(H-.5)/n)/2,k*.2)).multiply(new T.Matrix4().makeRotationZ(k*atan2(span,min(h,(H-.5)/n)))),color,.9)
   }
 }
 // What swings across a lane, from an arm on a post beside it. Its own origin
 // is where the rope is tied, one ROPE above its middle.
 const weights={
   // A meatball the size of a truck, with sauce running down it and a basil leaf.
   meatball(at){
     const g=new T.IcosahedronGeometry(.55,5);g.deleteAttribute('uv');const ball=mergeVertices(g,1e-4),p=ball.attributes.position,q=new T.Vector3()
     for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const k=1+.035*sin(q.x*13+1)*sin(q.y*11)*sin(q.z*12+2)+.02*sin(q.x*27)*sin(q.z*25);p.setXYZ(i,q.x*k,q.y*k,q.z*k)}
     ball.computeVertexNormals();add(crumb(),ball,at,0x8a4a28)
     const S=48,R=14,pos=[],ix=[];for(let j=0;j<=R;j++)for(let i=0;i<=S;i++){const a=i/S*2*PI,b=j/R*(1.15+.3*sin(a*3+1)+.17*sin(a*5)),r=.585-.02*(j/R)**4;pos.push(r*sin(b)*cos(a),r*cos(b),r*sin(b)*sin(a))}
     for(let j=0;j<R;j++)for(let i=0;i<S;i++){const a=j*(S+1)+i,b=a+S+1;ix.push(a,a+1,b,b,a+1,b+1)}
     const sauce=new T.BufferGeometry();sauce.setAttribute('position',new T.Float32BufferAttribute(pos,3));sauce.setIndex(ix);sauce.computeVertexNormals();add(candy(),sauce,at,0xc8341c)
     for(const k of [0,2.3])add(painted(),new T.SphereGeometry(.2,14,8).scale(.62,.14,1.15).translate(0,.04,.2).rotateX(.35).rotateY(k),at.clone().multiply(shift(0,.55,0)),k?0x4f9a3c:0x3f8432)
     return .58
   },
   // An ore bucket with a full load.
   bucket(at){
     const P=[[.001,-.42],[.36,-.42],[.4,-.38],[.52,.34],[.55,.36],[.55,.42],[.5,.42],[.46,.3],[.001,.26]].map(([r,y])=>new T.Vector2(r,y))
     add(iron(),new T.LatheGeometry(P,24),at,0xc7572f)
     for(const y of [-.2,.12])add(iron(),new T.TorusGeometry(.44+y*.16,.03,6,28).rotateX(PI/2).translate(0,y,0),at,0x55504a)
     for(let i=0;i<9;i++){const a=i*2.4,r=.1+.27*(i%3)/2;add(rock(),new T.DodecahedronGeometry(.15+rand()*.07,0).translate(cos(a)*r,.36+(2-i%3)*.06,sin(a)*r),at,[0xe08a4c,0xc56b3a,0x8e93a0][i%3])}
     add(iron(),new T.TorusGeometry(.52,.035,8,24,PI).translate(0,.38,0),at,0x55504a);return .9
   },
   // An enamel mug on its handle.
   mug(at){
     const P=[[.001,-.5],[.44,-.5],[.5,-.44],[.5,.44],[.53,.48],[.5,.51],[.46,.46],[.455,-.4],[.001,-.42]].map(([r,y])=>new T.Vector2(r,y))
     const hung=at.clone().multiply(new T.Matrix4().makeRotationZ(PI/2)).multiply(shift(-.1,0,0))
     add(painted(),new T.LatheGeometry(P,32),hung,0xf6ecd8)
     for(const y of [.47,-.47])add(painted(),new T.TorusGeometry(y>0?.505:.47,.035,8,32).rotateX(PI/2).translate(0,y,0),hung,0x2c62b4)
     for(const [y,r] of [[.12,.505],[-.1,.505]])add(painted(),new T.CylinderGeometry(r,r,.07,32,1,true).translate(0,y,0),hung,0xe2572b)
     add(painted(),new T.TorusGeometry(.27,.065,10,20,PI).rotateZ(-PI/2).translate(.48,0,0),hung,0x2c62b4);return .68
   },
   // A wooden ball in two colors, with a band where they meet.
   bauble(at){
     add(painted(),new T.SphereGeometry(.55,32,12,0,2*PI,0,PI/2),at,0xe2402f)
     add(painted(),new T.SphereGeometry(.55,32,12,0,2*PI,PI/2,PI/2),at,0xf2c230)
     add(painted(),new T.CylinderGeometry(.56,.56,.14,32,1),at,0xfbf6e8)
     add(steel(),new T.CylinderGeometry(.09,.12,.1,14).translate(0,.57,0),at,0xd9b45a);return .6
   },
   // A crash hammer: a rubber head with a steel band, on its own handle.
   mallet(at){
     add(foam(),new T.CylinderGeometry(.5,.5,1.12,28).rotateZ(PI/2),at,0x33313b)
     for(const e of [-1,1])add(painted(),new T.CylinderGeometry(.51,.44,.14,28).rotateZ(-e*PI/2).translate(e*.6,0,0),at,0xe2572b)
     for(const e of [-1,1])add(steel(),new T.CylinderGeometry(.515,.515,.1,28,1,true).rotateZ(PI/2).translate(e*.3,0,0),at,0xd9dde0)
     add(oak(),new T.CylinderGeometry(.09,.12,.9,14).translate(0,.9,0),at,0xe7bf87);return 1.3
   },
   // An old tire, as every good tree has one.
   tyre(at){
     const flat=at.clone().multiply(turnY)
     add(foam(),new T.TorusGeometry(.39,.18,14,36).scale(1,1,1.15),flat,0x2a2a2c)
     for(let i=0;i<22;i++)for(const k of [-1,1])add(foam(),new T.BoxGeometry(.1,.07,.17).translate(0,.555,k*.1).rotateZ((i+(k>0?.5:0))*PI/11),flat,0x1f1f21)
     add(painted(),new T.TorusGeometry(.31,.035,6,32).translate(0,0,.18),flat,0xf6ecd8);add(painted(),new T.TorusGeometry(.31,.035,6,32).translate(0,0,-.18),flat,0xf6ecd8);return .54
   }
 }
 for(const o of kit.swings){
   const {x,z}=o.post,foot=ground(x,z)-.15,top=o.y+HANG,H=top-foot,at=shift(x,foot,z).multiply(new T.Matrix4().makeRotationY(o.a)),k=o.side
   const arm=new T.Matrix4().makeRotationY(o.a).setPosition(o.x,top,o.z),long=POST+.9,mid=k*(long/2-.45)
   if(desert||yard){
     const color=tone(desert?dark:[0xa8703e,0xb98048])
     add(wood(),upright(.4,H+.2,2,rand()),shift(0,H+.2,0).premultiply(at),color)
     add(wood(),beam(.34,.34,long,5,rand()),arm.clone().multiply(shift(mid,.17,0)).multiply(turnY),color)
     add(wood(),beam(.22,.22,2,1,rand()).translate(0,.11,0).rotateX(-PI/4),arm.clone().multiply(shift(k*(POST-.72),-.72,0)).multiply(new T.Matrix4().makeRotationY(-k*PI/2)),color)
     for(const y of [.5,1.1])add(tape(),new T.BoxGeometry(.42,.16,.42).translate(0,H-y-.6,0),at,TAPE)
   }else{
     const colors=toys?[TOYS[0],TOYS[2]]:[0xf0b429,0x3f8a84]
     add(toys?painted():oak(),new T.CylinderGeometry(.2,.2,H+.2,16).translate(0,(H+.2)/2,0),at,toys?colors[0]:0xf0c88e)
     add(painted(),new T.CylinderGeometry(.212,.212,1.3,16).translate(0,H-.9,0),at,colors[1])
     add(toys?painted():oak(),pipe(.16,long,16),arm.clone().multiply(shift(mid,0,0)),toys?colors[1]:0xf0c88e)
     for(const e of [-1,1])add(painted(),new T.SphereGeometry(.24,16,12).translate(mid+e*long/2,0,0),arm,colors[0])
     add(painted(),new T.CylinderGeometry(.75,.85,.3,24).translate(0,.3,0),at,colors[1])
   }
   // Wait behind the line, then go.
   for(let i=-2,t=1.9;i<=2;i++){const [X,Z]=spot(o,i*.56,-t);add(tape(),new T.BoxGeometry(.3,.012,.16),new T.Matrix4().makeRotationY(o.a).setPosition(X,o.y+.012-o.slope*t,Z),ARROW)}
   own=new Map()
   const group=new T.Group();group.matrixAutoUpdate=false;group.userData.piece=true;scene.add(group)
   const up=weights[o.look](shift(0,-ROPE,0))
   add(painted(),new T.CylinderGeometry(.035,.035,ROPE-up+.1,6).translate(0,-(ROPE-up)/2,0),null,0xe6d3a4)
   add(painted(),new T.TorusGeometry(.2,.045,6,16),null,0xe6d3a4)
   movers.push({o,group,parts:own,angle:NaN,hung:arm});own=null
 }
 // Banners, on whatever is long and thin around here.
 const cloth=()=>lib.cloth??=cutaway(mat(0xffffff,{roughness:.9,map:paint(768,320,banner(desert?0:kitchen?1:toys?2:3))}))
 for(const o of kit.arches){
   const out=new T.Vector3(o.poles[1].x-o.poles[0].x,0,o.poles[1].z-o.poles[0].z),wide=out.length()
   out.normalize()
   for(const [i,p] of o.poles.entries()){
     const y0=ground(p.x,p.z)-.15,H=p.y1-y0+.25,at=shift(p.x,y0,p.z),rod=(r,h,color,material,y,top=r)=>add(material,new T.CylinderGeometry(top,r,h,24).translate(0,y+h/2,0),at.clone(),color)
     if(kitchen)pencil((m,g,c)=>add([painted,steel,foam][m](),g,at.clone(),c),H,[0xf0b429,0x3f8a84][i],i)
     else if(toys){rod(.15,H-.4,TOYS[i?1:0],painted(),0);rod(.12,.4,TOYS[i?1:0],painted(),H-.4,.04)}
     else if(yard){rod(.09,H,0xc9a24e,painted(),0);for(let y=.9;y<H;y+=1.05)rod(.105,.06,0x9a7430,painted(),y)}
     else rod(.12,H,0x8b684a,wood(),0,.1)
     // Tied on with tape, and a stone's weight of it at the foot.
     for(const y of [BANNER-.12,BANNER-.92])add(tape(),new T.CylinderGeometry(.16,.16,.12,12),shift(p.x,o.y+y,p.z),TAPE)
   }
   // The cloth sags, and reads right from both sides.
   const n=12,drop=.92
   for(const face of [1,-1]){
     const P=[],U=[],I=[]
     for(let i=0;i<=n;i++)for(const k of [0,1]){
       const s=i/n,w=(s-.5)*(wide-.33),sag=.22*(1-(2*s-1)**2),belly=.07*sin(s*PI*3)*k+face*.012
       P.push(o.x+out.x*w+o.dx*belly,o.y+BANNER-.06-sag-k*drop,o.z+out.z*w+o.dz*belly)
       U.push(face>0?1-s:s,(o.finish?.5:1)-k*.5)
     }
     for(let i=0;i<n;i++){const a=i*2;face>0?I.push(a,a+2,a+1,a+1,a+2,a+3):I.push(a,a+1,a+2,a+1,a+3,a+2)}
     add(cloth(),shaped(P,null,U,I))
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
     const {o}=m
     if(m.rolls||m.belt||m.table){
       if(m.rolls)m.group.matrix.copy(m.rolls).multiply(new T.Matrix4().makeRotationX(-kit.clock*o.speed/o.r))
       else if(m.table)m.group.matrix.makeRotationY(kit.clock*o.spin).setPosition(o.x,o.y,o.z)
       else{const gone=kit.clock*o.speed;m.group.matrix.copy(frame(o)).multiply(shift(0,0,-(gone-floor(gone/m.belt)*m.belt)))}
       m.group.matrixWorldNeedsUpdate=true;continue
     }
     const at=m.hung?swingAt(o,kit.clock):o.type==='lift'?o.y+(o.roam?o.x*3+o.z*5:0):o.angle
     if(m.angle===at)continue
     m.angle=at
     if(m.hung){m.group.matrix.copy(m.hung).multiply(new T.Matrix4().makeRotationZ(Math.asin(at/ROPE)));m.group.matrixWorldNeedsUpdate=true;continue}
     if(o.type==='lift'){
       if(m.needle)m.group.matrix.copy(m.needle).multiply(new T.Matrix4().makeRotationZ((o.y-o.home)/o.depth*2.4))
       else m.group.matrix.copy(frame(o,0,0))
       if(m.foot!==undefined){m.group.matrix.elements[13]-=.28;m.group.matrix.scale(new T.Vector3(1,max(.1,o.y-.28-m.foot),1))}
       m.group.matrixWorldNeedsUpdate=true;continue
     }
     const t=tan(o.angle)
     m.group.matrix.copy(frame(o,o.rolls?0:t*o.d,o.rolls?t*o.w:0));m.group.matrixWorldNeedsUpdate=true
   }
 }
 update()
 return {update}
}
