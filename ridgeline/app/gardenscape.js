// Draws Backyard Supercross: the same garden, sky and light as the Backyard. The
// road and what is solid come from gardenprix.js; everything here stands behind
// the barrier and is only scenery. Garden things are scans (scans.js).
import {relief as sunk,stud,swell,wrapped,lucky} from './floor.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {evening,festoon,halos} from './evening.js'
import {grain,photo} from './surface.js'
import {split} from './cull.js'
import {density} from './weather.js'
import {drawDebris} from './debris.js'
import {whenScanned,stand,loose as scanned,leafy} from './scans.js'
import {airClock} from './clutter.js'
import {trafficCone} from './pantry.js'
import {trackKit} from './trackkit.js'
import {stumpOf,castle,compost,sunflowers,grill} from './gardenprops.js'
import {picnic,washing} from './gardentable.js'
import {treehouse,bubbles} from './treehouse.js'
import {compostcorner} from './gardencompost.js'
import {vegpatch,hoops} from './gardenpatch.js'
import {flowerpots} from './gardenpots.js'
import {gnomeband} from './gardenband.js'
import {splash} from './gardenpool.js'
import {mole,tireswing,swingframe,SWING} from './gardenpests.js'
import {layout,sections,sectionAt,stump,pool,slide,pads,hazards,SWING_ROPE} from './gardenprix.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round,sqrt,atan2,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const {path,length,bounds,near,level,beside}=layout,n=path.length
const clock={value:0},press={value:new T.Vector3(0,-99,0)}
// The decking stands on posts, so the ground runs on beneath it.
const [deckFrom,deckTo]=[622,780]
const raised=d=>ease((d-deckFrom-2)/8)*ease((deckTo-6-d)/8)
// What you see of the ground: under the road it stays out of the way.
export function terrain(x,z){
 const s=near(x,z),land=layout.land(x,z)
 if(!s)return land
 const {p,off}=s,on=raised(p.distance),wall=off>0?p.right:p.left,over=abs(off)-wall
 if(over<.4){const y=level(p,clamp(off,-p.left,p.right))-.55;return y+(min(land,y)-y)*on}
 return land+(layout.ground(x,z)-land)*(1-on)
}

export function* gardenSteps(loose){
 const scene=new T.Scene(),kit=trackKit(scene,layout,{seed:613,margin:2.4,steps:4,cell:76})
 const {rand,paint,image,mat,add,wooden,box,cylinder,lathe,rod,tube,piece,flush,strip,show,many,road,claim,free,put}=kit
 const moving=[]
 // The same evening as in the Backyard.
 const light=evening(scene)
 yield

 // ---- Ground ----------------------------------------------------------------------------
 const picture=name=>image('photo-'+name+'.webp'),grit=picture('concrete')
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
 const C=(...a)=>new T.Color(...a),turf=C(0x59732c),turf2=C(0x3f5a22),clay=C(0xa06a3e),dry=C(0xc09463),loam=C(0x6b4428),damp=C(0x4a2d18),mown=[C(0x4f7a2e),C(0x3b6226)]
 const tone=C(),mix=C(),wave=(x,z)=>.5+.5*sin(x*.13+2*sin(z*.09))*cos(z*.17)
 {
   const pad=16,CELL=1.5,x0=bounds.x0-pad,z0=bounds.z0-pad,nx=round((bounds.x1-bounds.x0+2*pad)/CELL),nz=round((bounds.z1-bounds.z0+2*pad)/CELL)
   const g=new T.PlaneGeometry(1,1,nx,nz),P=g.attributes.position,col=new Float32Array(P.count*3)
   for(let j=0,i=0;j<=nz;j++){
     if(j%30===0)yield
     for(let k=0;k<=nx;k++,i++){
       const x=x0+k*CELL,z=z0+j*CELL,s=near(x,z)
       P.setXYZ(i,x,terrain(x,z),z)
       tone.copy(turf).lerp(turf2,wave(x,z)).multiplyScalar(.95)
       if(s){
         // Thrown-up earth on the banks, then thin grass.
         const over=abs(s.off)-(s.off>0?s.p.right:s.p.left),bare=1-ease((over-1.2+1.6*sin(x*.4)*cos(z*.33))/4.2)
         mix.copy(clay).lerp(loam,wave(z,x));tone.lerp(mix,bare*.95)
       }
       tone.multiplyScalar(.96+.08*rand()).toArray(col,i*3)
     }
   }
   g.setAttribute('color',new T.BufferAttribute(col,3))
   // The plane's rows run the other way round.
   g.computeVertexNormals()
   if(g.attributes.normal.getY(0)<0){const I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,a)}g.computeVertexNormals()}
   const o=new T.Mesh(g,earth);o.receiveShadow=o.castShadow=true;scene.add(o);split(o,56)
 }
 yield

 // ---- Road ----------------------------------------------------------------------------------
 // Where the quick line runs, from the bends within a few car lengths.
 const lean=Array.from({length:n},(_,i)=>{let t=0;for(let k=-46;k<=46;k+=2)t+=path[(i+k+n)%n].turn;return clamp(t/47*120,-1,1)})
 const quick=p=>clamp(lean[p.i]*(p.half-3.4),p.lo+2.6,p.hi-2.6)
 const dirt=(base,light,dark)=>(p,off,d)=>{
   const x=p.x-p.dz*off,z=p.z+p.dx*off,line=exp(-(((off-quick(p))/3.4)**2)),rim=ease((abs(off)/p.half-.62)/.38)
   return tone.copy(base).lerp(light,.5*wave(x*1.7,z*1.4)+.5*rim).lerp(dark,.55*line)
 }
 const brick=mat(0xffffff,{roughness:.88,vertexColors:true,map:paint(256,512,(c,w,h)=>{
   // One brick: worn pale along the edges, with a few broad strokes.
   c.fillStyle='#d8d0ca';c.fillRect(0,0,w,h)
   for(let i=0;i<26;i++){c.fillStyle=i%2?'#ffffff1c':'#6a4a4a1c';c.beginPath();c.ellipse(rand()*w,rand()*h,14+rand()*46,30+rand()*90,rand()*.5,0,7);c.fill()}
   for(let i=0;i<9;i++){c.fillStyle='#5a34343a';c.beginPath();c.ellipse(20+rand()*(w-40),20+rand()*(h-40),2+rand()*5,3+rand()*7,rand()*3,0,7);c.fill()}
   for(const [k,a] of [[16,'#ffffff30'],[8,'#fff4ea66']]){c.strokeStyle=a;c.lineWidth=k;c.strokeRect(k/2,k/2,w-k,h-k)}
   c.strokeStyle='#7a504a88';c.lineWidth=3;c.strokeRect(1,1,w-2,h-2)
 })}),mortar=photo(mat(0x8d8272,{roughness:1}),{map:grit,scale:.3,depth:.2})
 const sand=photo(mat(0xcfa468,{roughness:1}),{map:grit,scale:.24,depth:.3})
 const dune=mat(0xd2ab72,{roughness:1,vertexColors:true,map:paint(512,512,(c,w,h)=>{
   // Wind ripples: soft lines that part and meet, repeating at the edges.
   c.fillStyle='#e6e2dc';c.fillRect(0,0,w,h)
   for(let i=0;i<150;i++){
     const x0=rand()*w,y0=rand()*h,long=60+rand()*150,bow=rand()*14-7,thick=5+rand()*7
     for(const X of [x0-w,x0])for(const Y of [y0-h,y0])for(const [o,color] of [[0,'#9a7c5c22'],[-thick,'#ffffff3a']]){c.fillStyle=color;c.beginPath();c.moveTo(X,Y+o);c.quadraticCurveTo(X+long/2,Y+bow-thick+o,X+long,Y+o);c.quadraticCurveTo(X+long/2,Y+bow+thick+o,X,Y+o);c.fill()}
   }
 })})
 const packed=kit.soil()
 // Decking, eight boards to a picture: a few broad flames of grain on each.
 const planks=mat(0xffffff,{roughness:.6,vertexColors:true,map:paint(1024,1024,(c,w,h)=>{
   for(let i=0;i<8;i++){
     const x=i*w/8,b=w/8,k=rand()*7,eye=i%3===1?(.2+.6*rand())*h:-999
     c.save();c.beginPath();c.rect(x,0,b,h);c.clip();c.fillStyle=['#a8703a','#9c6532','#b37c44'][i%3];c.fillRect(x,0,b,h)
     for(let j=0;j<7;j++){
       const u=x+(j+.5)*b/7;c.strokeStyle=j%2?'#5f341648':'#e2ad6a40';c.lineWidth=4+rand()*6;c.beginPath()
       for(let y=-8;y<=h+8;y+=12)c.lineTo(u+7*sin(y*2*PI/h+k+j*.4)+(u<x+b/2?-1:1)*14*exp(-(((y-eye)/46)**2)),y)
       c.stroke()
     }
     if(eye>0)for(const r of [1,.5]){c.strokeStyle='#6e3f1c60';c.lineWidth=5;c.beginPath();c.ellipse(x+b/2,eye,9*r,26*r,0,0,7);c.stroke()}
     c.restore()
   }
 })})
 // Short, mown grass: soft tufts, all leaning a little along the road.
 const lawnRoad=mat(0xffffff,{roughness:.9,vertexColors:true,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#dcdcd0';c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){
     const x0=rand()*w,y0=rand()*h,long=26+rand()*34,lean=rand()*22-11,thick=5+rand()*5
     c.fillStyle=['#ffffe850','#8f9a7058','#ffffff30','#a9b08a50'][i%4]
     for(const x of x0<60?[x0,x0+w]:x0>w-60?[x0-w,x0]:[x0])for(const y of y0>h-70?[y0-h,y0]:[y0]){c.beginPath();c.moveTo(x-thick/2,y+long);c.quadraticCurveTo(x-thick/2+lean*.3,y+long/2,x+lean,y);c.quadraticCurveTo(x+thick/2+lean*.3,y+long/2,x+thick/2,y+long);c.fill()}
   }
 })})
 // The small shapes of the ground: pebbles and dents in the dirt, ripples in the sand.
 {const luck=lucky(31)
   sunk(packed,(c,s)=>{c.fillStyle='#8c8c8c';c.fillRect(0,0,s,s);swell(c,s,luck,46,.5,.05,.16)
     for(let i=0;i<120;i++){const x=luck()*s,y=luck()*s,k=2.5+luck()**2*8;wrapped(c,s,()=>stud(c,x,y,k,.5,.8+luck()*.02))}},{deep:.16,shade:.34})
   sunk(dune,(c,s)=>{const v=c.createImageData(s,s),q=2*PI/s;for(let y=0;y<s;y++)for(let x=0;x<s;x++){const w=sin(y*q*17+1.7*sin(x*q*2+y*q)+.9*sin(x*q*5-y*q*2)),h=150+80*w*(.65+.35*sin(x*q*3+y*q*4)),i=(y*s+x)*4;v.data[i]=v.data[i+1]=v.data[i+2]=h;v.data[i+3]=255}c.putImageData(v,0,0)},{deep:.13,shade:.26})}
 const surfaces={clay:packed,loam:packed,turf:lawnRoad,brick:mortar,sand:dune,deck:planks}
 const tones={
   clay:dirt(clay,dry,loam),loam:dirt(loam,clay,damp),
   // A mown lawn in stripes, worn through on the quick line.
   turf:(p,off,d)=>{const line=exp(-(((off-quick(p))/2.6)**2));return tone.copy(mown[floor(d/4.6)%2]).lerp(clay,.9*ease((line-.42)*4))}
 }
 const ends=sections.map((s,i)=>[s[0],sections[i+1]?.[0]??length,s[3]])
 // The pool and the slide are drawn by gardenpool.js.
 const wetFrom=pool.from-3,wetTo=slide.to,wet=d=>d>wetFrom&&d<wetTo,dryStrip=(f,...more)=>[[0,wetFrom],[wetTo,length]].forEach(([a,b])=>f(a,b,...more))
 // How the floor rises and falls below a hand's width: two ruts with thrown-up edges on
 // the quick line, clods between them, wind ripples in the sand. Small enough that wheels
 // may roll at the height of the road itself.
 const kindAt=d=>sectionAt((d%length+length)%length)[3],rutted={clay:1,loam:1.15,sand:.8}
 const relief=(p,o,d=p.distance)=>{
   const kind=kindAt(d),k=rutted[kind];if(!k)return 0
   // Level under the speed pads.
   let flat=1;for(const [a,b] of pads)if(abs(a-d)<6&&abs(b-o)<5)flat=min(flat,ease(max((abs(a-d)-2.6)/2,(abs(b-o)-2.4)/1.4)))
   const u=abs(o-quick(p)),edge=clamp((p.half-abs(o))/1.2),jump=layout.ramps.some(([a,b])=>d>a-3&&d<b+1)?0:1
   const rut=-.17*exp(-(((u-1.25)/.46)**2))+.17*exp(-(((u-2.2)/.42)**2))+.1*exp(-((u/.5)**2))
   const clods=.055*sin(d*1.5+2*sin(o*.8))*sin(o*1.7+sin(d*.7))*clamp((u-2.4)/1.5)+.09*exp(-(((u-4.6-.8*sin(d*.05))/.5)**2))*(.6+.4*sin(d*.31))-.07*exp(-(((u-5.6-.8*sin(d*.05))/.5)**2))*(.6+.4*sin(d*.31))
   const wind=kind==='sand'?.13*sin(d*2.05+1.7*sin(o*.42)+.8*sin(o*.9+d*.1))*clamp((u-2.3)/1.4):0
   return flat*edge*jump*(k*rut+clods+wind)
 }
 // Hollows hold damp soil, edges dry out: the light alone would not tell from far away.
 const deep=(p,o,c)=>{const h=relief(p,o);return c.multiplyScalar(1+(h<0?2.6:1.5)*h)}
 // Columns of the floor run along the ruts, close together there, or diagonal ones would look torn.
 const along=(p,t)=>{const e=p.half+.1,q=quick(p),a=q-3.2,b=q+3.2;return t<.25?-e+(a+e)*t*4:t>.75?b+(e-b)*(t-.75)*4:a+(b-a)*(t-.25)*2}
 // In stretches that are each one thing to draw: too small to be cut up any further.
 const stretches=(d0,d1,long)=>{const unit=2*length/n,k=max(1,Math.ceil((d1-d0)/long)),cuts=Array.from({length:k+1},(_,i)=>i===0?d0:i===k?d1:round((d0+(d1-d0)*i/k)/unit)*unit+1e-6);return cuts.slice(1).map((d,i)=>[cuts[i],d])}
 for(const [from,to,kind] of ends)for(const [d0,d1] of rutted[kind]?stretches(from,to,kind==='sand'?29:56):[[from,to]]){
   if(kind==='pool'||kind==='slide')continue
   const uv={deck:(o,d)=>[d/2.7/8,o/26+.5],turf:(o,d)=>[o/14,d/14],clay:(o,d)=>[o/15,d/15],loam:(o,d)=>[o/15,d/15],sand:(o,d)=>[o/13,d/13]}[kind]??((o,d)=>[o,d])
   show(strip(d0,d1,rutted[kind]?76:tones[kind]?22:12,(p,t)=>{const o=rutted[kind]?along(p,t):(t*2-1)*(p.half+.1);return [o,road(p,o,kind==='brick'?-.13:kind==='deck'?-.34:.016+relief(p,o))]},uv,{tone:rutted[kind]&&tones[kind]?(p,o,d)=>deep(p,o,tones[kind](p,o,d)):tones[kind]??(kind==='deck'?(p,o,d)=>tone.setScalar(.09):kind==='sand'?(p,o,d)=>{const x=p.x-p.dz*o,z=p.z+p.dx*o;return deep(p,o,tone.setRGB(1,.98,.93)).multiplyScalar(.86+.2*wave(x*2.1,z*1.7)+.13*sin(d*1.7+1.6*sin(o*.4)+.8*sin(o*.9+d*.1))-.2*exp(-(((o-quick(p))/3)**2)))}:null),step:rutted[kind]&&kind!=='sand'?2:1}),surfaces[kind],{cut:!rutted[kind]})
 }
 // Stones and clods that wheels have thrown aside: half in the ground, none on the quick line.
 {
   const stone=new T.IcosahedronGeometry(1,1),P=stone.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=1+.13*sin(x*3+y*2)+.1*sin(z*4+x);P.setXYZ(i,x*k*1.2,y*k*.62,z*k)}
   const round_=mergeVertices(stone.deleteAttribute('uv').deleteAttribute('normal'));round_.computeVertexNormals()
   const list=[],shades=[],o=new T.Object3D(),pale=[C(0xcbb596),C(0xa9947c),C(0xd8c6a6)],soil={clay:[C(0xa56c42),C(0x8a5633)],loam:[C(0x5d3d28),C(0x744c31)],sand:[C(0xd6b27a),C(0xb99160)]}
   for(const [d0,d1,kind] of ends)if(rutted[kind])for(let d=d0+3;d<d1-3;d+=1.9){
     if(layout.ramps.some(([a,b])=>d>a-3&&d<b+3))continue
     const {p}=beside(d),s=rand()<.5?-1:1,near_=rand()<.45,at=near_?quick(p)+s*(2.25+rand()*.5):s*(p.half-.9-rand()**2*4)
     for(let i=0,k=near_?2:1+floor(rand()*4);i<k;i++){
       const off=at+(rand()-.5)*1.5,D=d+(rand()-.5)*1.6,u=abs(off-quick(p));if(abs(off)>p.half-.5||u<2||pads.some(([a,b])=>abs(a-D)<3.6&&abs(b-off)<3.2)||off<p.lo||off>p.hi)continue
       const q=beside(D,off),r=(near_?.1:.12)+rand()**2*(near_?.13:.24);o.position.set(q.x,road(q.p,off,relief(q.p,off)+r*.12),q.z);o.rotation.set((rand()-.5)*.5,rand()*7,(rand()-.5)*.5);o.scale.setScalar(r);o.updateMatrix();list.push(o.matrix.clone())
       const set=near_||rand()<.3?soil[kind]:pale;shades.push(set[floor(rand()*set.length)].clone().multiplyScalar(.85+rand()*.3))
     }
   }
   many(round_,mat(0xffffff,{roughness:.9}),list,{colors:shades,cast:false,cell:120})
 }
 // Bricks and boards are real pieces with rounded edges, laid one by one with a gap between.
 const laid=()=>{
   const pos=[],uv=[],col=[],idx=[]
   // From distance d0 to d1 and from a to b across the road, `lift` above it. `sag` takes
   // one corner down, `at(o, t)` gives the place in the picture.
   const slab=(d0,d1,a,b,lift,tint,at,{edge=.16,drop=.24,sag=0,cols=4}={})=>{
     const ds=[[d0,-drop],[d0,-edge*.62],[d0+edge*.36,-edge*.16],[d0+edge,0],[d1-edge,0],[d1-edge*.36,-edge*.16],[d1,-edge*.62],[d1,-drop]]
     const os=[[a,-drop],[a,-edge*.62],[a+edge*.36,-edge*.16],[a+edge,0]];for(let k=1;k<cols;k++)os.push([a+edge+(b-a-2*edge)*k/cols,0]);os.push([b-edge,0],[b-edge*.36,-edge*.16],[b,-edge*.62],[b,-drop])
     const first=pos.length/3,W=os.length
     for(const [d,h] of ds){const m=beside(d).p,step=d-m.distance;for(const [o,k] of os){
       pos.push(m.x-m.dz*o+m.dx*step,level(m,o,step,true)+lift+min(h,k)+sag*((o-a)/(b-a)-.5),m.z+m.dx*o+m.dz*step)
       uv.push(...at(o,(d-d0)/(d1-d0)));const dark=min(h,k)<-edge*.7?.45:min(h,k)<-edge*.5?.8:min(h,k)<0?1.12:1;col.push(tint.r*dark,tint.g*dark,tint.b*dark)
     }}
     for(let i=0;i+1<ds.length;i++)for(let k=0;k+1<W;k++){const q=first+i*W+k;idx.push(q,q+1,q+W+1,q,q+W+1,q+W)}
   }
   return {slab,build(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}}
 }
 {
   const [d0,d1]=ends.find(e=>e[2]==='brick'),W=2.62,L=5.25,rows=round((d1-d0)/W),tints=[C(0xa85a3c),C(0x8f4a34),C(0xb56a45),C(0x7d4236),C(0xa86444)],half_=[laid(),laid(),laid(),laid()]
   for(let r=0;r<rows;r++){
     const {slab}=half_[floor(r/rows*4)]
     const from=d0+(r+.045)*(d1-d0)/rows,to=d0+(r+.955)*(d1-d0)/rows,half=beside(from).p.half+.05
     for(let u=-half-(r%2?L/2:0);u<half;u+=L){
       const a=max(-half,u+.11),b=min(half,u+L-.11);if(b-a<.7)continue
       const flip=rand()<.5
       slab(from,to,a,b,.03+rand()*.075,tints[floor(rand()*5)].clone().multiplyScalar(.9+rand()*.2),(o,t)=>{const f=(o-u)/L;return [t,flip?1-f:f]},{edge:.2,drop:.26,sag:(rand()-.5)*.06})
     }
   }
   for(const {build} of half_)show(build(),brick,{cut:false})
 }
 // The decking: a board every 2.7, no two quite level, and screws that hold them.
 {
   const parts=[laid(),laid()],screws=[],o=new T.Object3D()
   for(let k=0,d=deckFrom+.02;d+2.6<deckTo;d+=2.7,k++){
     const {slab}=parts[d<(deckFrom+deckTo)/2?0:1],lift=.012+.05*((k*.618)%1),half=beside(d+1.3).p.half+.1
     slab(d+.07,d+2.61,-half,half,lift,C().setScalar(.74+.36*((k*.618)%1)),(o,t)=>[(k+.03+t*.94)/8,o/26+.5+k*.37],{edge:.15,drop:.36,sag:.05*sin(k*2.3),cols:8})
     for(const [t,far] of [[.55,0],[2.1,0]])for(const s of [-2,-1,0,1,2]){const v=beside(d+t,s*(half-.7)/2);o.position.set(v.x+v.dx*(d+t-v.p.distance),level(v.p,s*(half-.7)/2,0,true)+lift+.05*sin(k*2.3)*s/4+.012,v.z+v.dz*(d+t-v.p.distance));o.rotation.set(0,k+s,0);o.updateMatrix();screws.push(o.matrix.clone())}
   }
   for(const {build} of parts)show(build(),planks,{cut:false})
   const head=paint(64,64,(c,w)=>{c.fillStyle='#8d9196';c.fillRect(0,0,w,w);c.fillStyle='#c9ccd0';c.beginPath();c.arc(32,28,24,0,7);c.fill();c.fillStyle='#3a3230';c.fillRect(12,28,40,8);c.fillRect(28,12,8,40)})
   many(new T.CircleGeometry(.11,14).rotateX(-PI/2),mat(0xffffff,{map:head,roughness:.45,metalness:.3}),screws,{cast:false,cell:160})
 }
 yield
 // Ruts of a hundred races on the quick line.
 {
   const ruts=paint(256,1024,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#2a160800');g.addColorStop(.3,'#2a160838');g.addColorStop(.7,'#2a160838');g.addColorStop(1,'#2a160800');c.fillStyle=g;c.fillRect(0,0,w,h)
     // Knobbly tires: rows of blocks along each track.
     for(let i=0;i<17;i++){
       const x=24+rand()*(w-92),a=.05+rand()*.1,k=rand()*7
       c.strokeStyle='rgba(24,12,5,'+a*1.2+')';c.lineWidth=13;for(const u of [7,43]){c.beginPath();for(let y=-16;y<=h+16;y+=16)c.lineTo(x+u+10*sin(y/h*2*PI+k),y);c.stroke()}
       for(const u of [0,36])for(let y=0;y<h;y+=7){const s=x+u+10*sin(y/h*2*PI+k);c.fillStyle='rgba(24,12,5,'+a+')';c.fillRect(s,y,4,5);c.fillRect(s+5,y+3,4,5);c.fillRect(s+10,y,4,5);if(y%21===0){c.fillStyle='rgba(226,182,128,'+a*.7+')';c.fillRect(s-3,y,2,6);c.fillRect(s+16,y+2,2,6)}}
     }
   })
   const worn=mat(0xffffff,{map:ruts,transparent:true,opacity:.8,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1})
   dryStrip((x,y)=>{for(const [a,b] of stretches(x,y,110))show(strip(a,b,38,(p,t)=>{const o=quick(p)+(t*2-1)*3.2;return [o,road(p,o,p.distance>315&&p.distance<406?.125:p.distance>deckFrom&&p.distance<deckTo?.075:.05+relief(p,o))]},(o,d,t)=>[t,d/26],{step:2}),worn,{order:1,cut:false})})
 }
 // Chalk from the line marker along both edges, thin where wheels cross it.
 {
   const powder=paint(128,1024,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     for(let i=0;i<9000;i++){const x=w/2+(rand()+rand()+rand()-1.5)*w*.52,y=rand()*h;c.fillStyle='rgba(248,244,232,'+(.25+rand()*.6)*(.55+.45*sin(y/h*2*PI*3+1))+')';c.beginPath();c.arc(x,y,1+rand()*3.4,0,7);c.fill()}
   }),chalk=mat(0xffffff,{map:powder,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1})
   for(const s of [-1,1])dryStrip((a,b)=>show(strip(a,b,2,(p,t)=>{const o=s*(p.half-.35)+(t-.5)*.8;return [o,road(p,o,p.distance>315&&p.distance<406?.13:p.distance>deckFrom&&p.distance<deckTo?.08:.036+relief(p,o))]},(o,d,t)=>[t,d/9]),chalk,{order:1}))
   kit.grid({chalk:mat(0xf4f1e6,{roughness:1,transparent:true,opacity:.8})})
 }
 // Verge: rough grass over earth, from the edge of the road to the barrier.
 const verge=(p,off)=>tone.copy(turf).lerp(turf2,wave(off*3+p.x,p.z)).lerp(loam,.25)
 const curbs=wooden(0xffffff,.7)
 for(const s of [-1,1]){
   dryStrip((a,b)=>show(strip(a,b,3,(p,t)=>{const k=s>0?t:1-t,o=s*(p.half+.05+k*((s>0?p.right:p.left)-p.half+.4));return [o,road(p,clamp(o,-p.left,p.right),k>.05&&layout.open(p,s)?-.5:.02+.14*sin(PI*min(1,k*1.4)))]},(o,d)=>[o,d],{tone:verge}),earth))
 }
 // Where one surface meets the next lies a sleeper, flush with the road.
 const timber=[0x8f683c,0x7d5a33,0x9c7342].map(c=>wooden(c)),board=[0xc99355,0xb98246].map(c=>wooden(c))
 for(const [d,,kind] of ends.slice(1))if(kind!=='pool'&&kind!=='slide')show(strip(d-.7,d+.7,10,(p,t)=>{const o=(t*2-1)*(p.half+.2);return [o,road(p,o,.09)]},(o,d,t)=>[.03+(d%1.4)/1.4*.1,o/24]),timber[1],{cut:false})
 // The plank ramp past the stump.
 for(const [from,lip,,lo,hi] of layout.kickers)show(strip(from,lip+1,18,(p,t)=>{const o=lo-.5+t*(hi-lo+1);return [o,road(p,o,.03)+level(p,o)-road(p,o)]},(o,d,t)=>[t,(d-from)/(lip-from)]),kit.plywood({sheets:1}),{cast:true,cut:false})
 // Sheets of plywood on the way up to each big jump, taped to one another.
 for(const [from,lip] of layout.ramps){
   const half=beside(lip-3).p.half,sheets=kit.plywood({sheets:3})
   show(strip(from-1,lip,16,(p,t)=>{const o=(t*2-1)*(half-.5);return [o,road(p,o,.1)]},(o,d,t)=>[t,(d-from+1)/(lip-from+1)]),sheets,{cut:false})
 }
 yield

 // ---- Barrier: foam blocks in the bends, logs along the straights, a rail on the deck -------
 const bark=color=>photo(mat(color,{roughness:.96}),{map:picture('bark'),uv:true,depth:.1}),log=bark(0x8a6d50)
 {
   // Soft blocks as motocross tracks have them: a cover of vinyl over foam.
   const shape=new T.Shape();[[-.62,0],[.62,0],[.5,1.45],[.42,1.55],[-.42,1.55],[-.5,1.45]].forEach(([u,v],i)=>i?shape.lineTo(u,v):shape.moveTo(u,v));shape.closePath()
   const long=2.96,g=new T.ExtrudeGeometry(shape,{depth:long-.2,bevelEnabled:true,bevelSize:.09,bevelThickness:.1,bevelSegments:2}).translate(0,.06,-(long-.2)/2)
   {const P=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(P.getX(i)>0?-1:1)*P.getZ(i)/long+.5,(P.getY(i)-.06)/1.7)}
   // Few words and calm colors, so that the arrows and the ramps stand out. All four
   // covers share one picture, so that a square of the course is one thing to draw.
   const looks=[['#d9622b','#fff0d8','RIDGELINE'],['#e9dcc0','#c9572a',''],['#2f5d52','#f3e3c2',''],['#2f5d52','#f3e3c2','BACKYARD']]
   const cover=grain(mat(0xffffff,{roughness:.42,map:paint(512,1024,(c,w,H)=>{const h=H/4;looks.forEach(([ground,ink,word],i)=>{
     c.save();c.translate(0,i*h);c.beginPath();c.rect(0,0,w,h);c.clip()
     c.fillStyle=ground;c.fillRect(0,0,w,h);c.fillStyle=ink;c.fillRect(0,h-34,w,14);c.fillRect(0,16,w,8)
     c.textAlign='center';c.font='italic 800 104px B, sans-serif';c.fillText(word,w/2,170,430)
     c.strokeStyle='#0003';c.lineWidth=3;c.strokeRect(6,6,w-12,h-12)
     for(let i=0;i<70;i++){c.fillStyle='rgba(88,54,28,'+rand()*.35+')';c.beginPath();c.arc(rand()*w,h-rand()**2.4*h,1+rand()*5,0,7);c.fill()}
     c.restore()
   })})}),{scale:3,tone:.1,bump:.012,gloss:.2})
   const blocks=looks.map((_,i)=>{const o=g.clone(),uv=o.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k),(3-i+clamp(uv.getY(k),.01,.99))/4);return o})
   const o=new T.Object3D();o.rotation.order='YXZ'
   const logs=[]
   for(const s of [-1,1]){
     let k=0
     let grow=1
     for(let d=1.5;d<length-1;d+=3.02/grow){
       const {p}=beside(d);grow=max(.4,1-s*p.turn*((s>0?p.right:p.left)+.7));const deck=d>deckFrom+1&&d<deckTo-1
       if(deck||wet(d)||layout.open(p,s,.4))continue
       const wall=s*(s>0?p.right:p.left),q=beside(d,wall+s*.72),y=level(p,wall),fall=atan2(level(beside(d+1.4).p,wall)-level(beside(d-1.4).p,wall),2.8)
       const soft=abs(lean[p.i])>.28||d>length-20||d<12
       o.position.set(q.x,y-.06,q.z);o.rotation.set(fall,q.turn+(soft?.03*sin(d*7):0),0);o.updateMatrix()
       if(soft)put(blocks[[0,1,1,2,3,2,1,1][k++%8]].clone().applyMatrix4(o.matrix),cover);else logs.push([q,y,fall,d])
     }
   }
   kit.drains(logs)
 }
 yield
 // ---- The decking: joists, posts, a rail and lanterns -----------------------------------------
 {
   const pale=wooden(0xb27c48,.8),dark=wooden(0x75502f,.85)
   for(const s of [-1,1]){
     const wall=p=>s>0?p.right:p.left
     // Fascia below the edge, and two rails above it.
     for(const [y0,y1,out,wide,m] of [[-1.1,.1,.5,.34,dark],[1.5,1.85,.04,.5,pale],[.65,.95,.04,.24,pale]])show(strip(deckFrom,deckTo,4,(p,t)=>{const i=round(t*4),o=wall(p)+out+[0,0,wide,wide,0][i],y=road(p,s*wall(p));return [s*o,y+[y0,y1,y1,y0,y0][i]]},(o,d,t)=>[(5.1+t*.8)/8,d/24],{step:2}),Object.assign(m.clone(),{side:T.DoubleSide,onBeforeCompile:m.onBeforeCompile,customProgramCacheKey:m.customProgramCacheKey}),{cast:true})
     for(let d=deckFrom+1.5,i=0;d<deckTo-1;d+=4.2,i++){
       const {p}=beside(d),q=beside(d,s*(wall(p)+.62)),y=road(p,s*wall(p)),foot=terrain(q.x,q.z)-.4
       box(dark,q.x,(y+2+foot)/2,q.z,.62,y+2-foot,.62,.05,0,q.turn)
       cylinder(pale,q.x,y+2.06,q.z,.46,.14,4)
     }
   }
   // Boards next to the road, as wide as the verge.
   for(let d=deckFrom+3;d<deckTo-3;d+=6)for(const u of [-6,0,6]){const {p}=beside(d),q=beside(d,u),y=road(p,u),foot=terrain(q.x,q.z)-.4;if(y-foot>1.6)box(dark,q.x,(y-.4+foot)/2,q.z,.8,y-.4-foot,.8,0,0,q.turn)}
   for(let d=deckFrom+2;d<deckTo-2;d+=6){const {p}=beside(d);for(const [a,b] of [[-p.left,0],[0,p.right]]){const q=beside(d,(a+b)/2),y0=road(p,a),y1=road(p,b);box(dark,q.x,(y0+y1)/2-.75,q.z,b-a,1.1,.5,0,0,q.turn,atan2(y1-y0,b-a))}}
 }
 yield

 // ---- Fence and house ---------------------------------------------------------------------------
 const X0=bounds.x0-5,X1=bounds.x1+5,Z0=bounds.z0-5,Z1=bounds.z1+5,dummy=new T.Object3D()
 {
   const pickets=[],cedar=wooden(0xffffff,.92),houseFrom=-62,houseTo=44
   for(const [a,b,at,turn] of [[X0,X1,u=>[u,Z0],0],[Z0,Z1,u=>[X1,u],PI/2],[X0,X1,u=>[u,Z1],PI],[Z0,Z1,u=>[X0,u],-PI/2]])for(let u=a+1.7;u<b;u+=3.55){
     if(turn===PI&&u>houseFrom&&u<houseTo)continue
     const [x,z]=at(u);dummy.position.set(x,20.6+rand()*.5,z);dummy.rotation.set(0,turn,(rand()-.5)*.012);dummy.updateMatrix()
     pickets.push([dummy.matrix.clone(),C().setHSL(.055+rand()*.018,.36+rand()*.08,.27+rand()*.07)])
   }
   const plank=new T.Shape();[[-1.7,-21.5],[1.7,-21.5],[1.7,20.6],[.9,21.5],[-.9,21.5],[-1.7,20.6]].forEach(([u,v],i)=>i?plank.lineTo(u,v):plank.moveTo(u,v));plank.closePath()
   for(let k=0;k<4;k++){
     const g=new T.ExtrudeGeometry(plank,{depth:.62,bevelEnabled:false}).translate(0,0,-.31),list=pickets.filter((_,i)=>(i*7+(i>>2)*3)%4===k),wall=new T.InstancedMesh(g,cedar,list.length)
     kit.saw(g,3.5,43,.8,k*2+1)
     list.forEach(([m,c],i)=>{wall.setMatrixAt(i,m);wall.setColorAt(i,c)})
     wall.receiveShadow=true;scene.add(wall)
   }
   const rail=wooden(0x7a4f30),W=X1-X0,D=Z1-Z0,cx=(X0+X1)/2,cz=(Z0+Z1)/2
   const rails=(x,z,long,turn)=>{const k=Math.ceil(long/24);for(let i=0;i<k;i++)for(const y of [7,34]){const o=(i+.5)*long/k-long/2;box(rail,x+cos(turn)*o,y,z-sin(turn)*o,long/k,3,1,.1,0,turn)}}
   rails(cx,Z0+.7,W,0);rails(X0+.7,cz,D,PI/2);rails(X1-.7,cz,D,PI/2)
   rails((X0+houseFrom)/2,Z1-.7,houseFrom-X0,0);rails((X1+houseTo)/2,Z1-.7,X1-houseTo,0)
   // The back of the house, with a glass door and two windows.
   const siding=mat(0x7fa595,{roughness:.75}),trim=mat(0xf2e6cf,{roughness:.55}),glow=paint(256,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffc878');g.addColorStop(.55,'#e58f42');g.addColorStop(1,'#8a4a2c');c.fillStyle=g;c.fillRect(0,0,w,h);for(const s of [0,1])for(let i=0;i<5;i++){c.fillStyle=i%2?'#a2553455':'#f3cf9a66';c.fillRect(s?w-(i+1)*16:i*16,0,16,h)}c.fillStyle='#5a301e';c.fillRect(0,h*.49,w,8)}),pane=mat(0x0a0604,{roughness:.12,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:.8}),steel=mat(0xaeb4b8,{metalness:.85,roughness:.34}),wide=houseTo-houseFrom,hx=(houseFrom+houseTo)/2,hz=Z1+1
   for(let i=0;i<22;i++)for(const s of [-1,1])box(siding,hx+s*wide/4,1.2+i*3.4,hz,wide/2,3.55,1.2,.06,.1)
   box(trim,hx+6,24,hz-1.1,23,46,1.2,.2)
   for(const s of [-1,1]){box(pane,hx+6+s*5.2,24.6,hz-1.65,9.4,40,.4);box(steel,hx+6+s*.9,22,hz-2.1,.4,5,.6,.15)}
   for(const x of [hx-32,hx+38]){box(trim,x,36,hz-1,18,22,1.1,.2);for(const s of [-1,1])box(pane,x+s*4.1,36,hz-1.5,7.4,19,.4)}
   box(trim,houseFrom,36,hz-1.2,2.4,74,2.4,.3);box(trim,houseTo,36,hz-1.2,2.4,74,2.4,.3)
 }
 yield

 // ---- Trees ------------------------------------------------------------------------------------------
 const trees=[[70,24,6.2],[-126,-104,5],[124,-92,5.6],[-128,96,5.4],[118,96,4.6]].map(([x,z,r])=>({x,z,r}))
 let crown,leaves,bushes=[]
 {
   const wood=bark(0x7d6a55)
   for(const {x,z,r} of trees){
     claim(x,z,r*1.7)
     const g=new T.CylinderGeometry(1,1,1,72,40,true),p=g.attributes.position,uv=g.attributes.uv
     for(let i=0;i<p.count;i++){
       // Rows crowd towards the roots, which run out along the ground.
       const v=(p.getY(i)+.5)**2,y=v*62-1,a=atan2(p.getZ(i),p.getX(i)),down=exp(-max(0,y)/2.6)
       const root=max(0,cos(a*5+x+.5*sin(a*2)))**3,ridge=abs(sin(a*21+1.6*sin(y*.42+a*3)+.7*sin(y*1.3)))
       const R=r*(1-.2*v)*(1+.05*sin(a*3+y*.16))+down*r*(.16+1.25*root)+.34*ridge*(1-.6*down)-.1
       p.setXYZ(i,cos(a)*R,y,sin(a)*R);uv.setXY(i,i%73/72*4,y/11)
     }
     g.computeVertexNormals();add(g,wood,x,terrain(x,z),z)
   }
   const clumps=[],foliage=[],spot=new T.Vector3()
   for(const {x,z,r} of trees)for(let i=0;i<20;i++){
     const a=i*2.4,d=i?sqrt(i/20)*r*4.4:0,size=r*(1.35+rand()*.6),X=x+cos(a)*d,Y=63+(1-(d/(r*4.4))**2)*17+rand()*5-(i%3)*7,Z=z+sin(a)*d
     if(i<8)rod(wood,[x,46+i%3*4,z],[X,Y,Z],r*.3,r*.1,7)
     dummy.position.set(X,Y,Z);dummy.rotation.set(rand()*3,rand()*3,0);dummy.scale.setScalar(size*.86);dummy.updateMatrix();clumps.push(dummy.matrix.clone())
     for(let j=0;j<90;j++){
       const v=1-2*(j+.5)/90,b=j*2.4,h=sqrt(1-v*v);spot.set(cos(b)*h,v,sin(b)*h)
       dummy.position.set(X,Y,Z).addScaledVector(spot,size*(.86+rand()*.3));dummy.rotation.set(rand()*7,rand()*7,rand()*7);dummy.scale.setScalar(5+rand()*2.4);dummy.updateMatrix()
       foliage.push([dummy.matrix.clone(),C().setHSL(.25+rand()*.05,.6+rand()*.15,.42+max(0,v+.4)*.16+rand()*.1)])
     }
   }
   dummy.scale.setScalar(1);dummy.rotation.set(0,0,0)
   const tile=image('scan-sprig.webp'),inner=new T.IcosahedronGeometry(1,2);inner.attributes.uv.array.forEach((v,i,a)=>{a[i]=v*(i%2?4:8)})
   const heart=new T.InstancedMesh(inner,leafy(mat(0x8c9a6a,{map:tile,roughness:1,envMapIntensity:.5}),1.4),clumps.length);clumps.forEach((m,i)=>heart.setMatrixAt(i,m));scene.add(heart)
   for(let i=foliage.length-1;i>0;i--){const j=floor(rand()*(i+1));[foliage[i],foliage[j]]=[foliage[j],foliage[i]]}
   leaves=foliage.length
   crown=new T.InstancedMesh(new T.PlaneGeometry(1,1),leafy(mat(0xffffff,{map:tile,alphaTest:.45,roughness:.7,envMapIntensity:.5,side:T.DoubleSide}),.8),leaves)
   foliage.forEach(([m,c],i)=>{crown.setMatrixAt(i,m);crown.setColorAt(i,c)});scene.add(crown)
 }
 yield
 // ---- Bushes along the fence, climbing plants on it and painted boards ---------------------
 {
   const mats=[0xffffff].map(()=>leafy(mat(0xffffff,{map:image('scan-sprig.webp'),alphaTest:.45,roughness:.7,envMapIntensity:.5,side:T.DoubleSide}),.8)),core=leafy(mat(0xb9cc84,{roughness:1,map:image('scan-sprig.webp'),envMapIntensity:.4}),1.2)
   const twigs=[],shades=[],hearts=[],spot=new T.Vector3(),X=[bounds.x0,bounds.x1],Z=[bounds.z0,bounds.z1]
   // A leafy clump: radius r, squashed by k.
   const bush=(x,y,z,r,k,hue)=>{
     dummy.rotation.set(rand(),rand()*7,0);dummy.position.set(x,y,z);dummy.scale.set(r*.78,r*k*.78,r*.78);dummy.updateMatrix();hearts.push(dummy.matrix.clone())
     const count=floor(26*r)
     for(let j=0;j<count;j++){
       const v=1-1.5*(j+.5)/count,b=j*2.4,h=sqrt(max(0,1-v*v));spot.set(cos(b)*h*r,v*r*k,sin(b)*h*r)
       dummy.position.set(x,y,z).addScaledVector(spot,.86+rand()*.26);dummy.rotation.set(rand()*7,rand()*7,rand()*7);dummy.scale.setScalar(2.4+rand()*1.7);dummy.updateMatrix()
       twigs.push(dummy.matrix.clone());shades.push(C().setHSL(hue+rand()*.04,.5+rand()*.2,.36+max(0,v+.3)*.2+rand()*.1))
     }
   }
   const line=(along,fixed,from,to,vertical)=>{
     for(let u=from;u<to;u+=5.4+rand()*3){
       const wild=.5+.5*sin(u*.07+fixed);if(wild<.3)continue
       const r=3.2+2.6*wild+rand(),x=vertical?fixed:u,z=vertical?u:fixed
       if(free(x,z,false)<r*.6)continue
       claim(x,z,r);bush(x,terrain(x,z)+r*.55,z,r,.95+.3*rand(),.22+.06*((u*.013)%1))
     }
   }
   line(0,Z[0]+1.5,X[0]+6,X[1]-6,false);line(0,X[0]+1.5,Z[0]+8,Z[1]-8,true);line(0,X[1]-1.5,Z[0]+8,Z[1]-8,true);line(0,Z[1]-1.5,X[0]+6,-66,false);line(0,Z[1]-1.5,48,X[1]-6,false)
   const o=many(new T.PlaneGeometry(1,1),mats[0],twigs,{colors:shades});for(const m of o)m.userData.full=m.count
   many(new T.IcosahedronGeometry(1,2),core,hearts,{cast:false});bushes=o
   dummy.scale.setScalar(1);dummy.rotation.set(0,0,0)
   // Boards of the clubs that race here, screwed to the fence.
   const art=[['GNOME & SONS','GARDEN GUARDS SINCE FOREVER','#1d5a3c','#fff3d6','#ffc22e'],['RIDGELINE RC','BUILT TO BE BASHED','#ef5f1c','#fff6e4','#1c1d20'],['MUD LARKS','CLUB NIGHT EVERY FRIDAY','#5a3218','#ffe2ae','#ef7a2c'],['THE QUACK PACK','FAN CLUB','#1f5f8c','#fff3d6','#ffd23a'],['COMPOST KINGS','ALL DIRT, NO FILLER','#26301c','#dcefa6','#a6cc4a'],['FULL SEND','NO LIFTING ON THE MOUND','#17191c','#ffc22e','#ef5f1c']]
   const faces=art.map(([a,b,ground,ink,mark])=>mat(0xffffff,{roughness:.75,map:paint(1024,384,(c,w,h)=>{
     c.fillStyle=ground;c.fillRect(0,0,w,h);c.fillStyle=mark;c.fillRect(0,h-58,w,30);c.fillRect(0,26,w,8)
     c.textAlign='center';c.fillStyle=ink;c.font='italic 800 178px B, sans-serif';c.fillText(a,w/2,212,w-90);c.font='800 58px B, sans-serif';c.fillText(b,w/2,292,w-160)
     for(let i=0;i<5;i++){c.fillStyle='#0004';c.fillRect(0,(i+1)*h/5-1,w,3)}
     for(let i=0;i<900;i++){c.fillStyle=rand()<.5?'#0000001c':'#ffffff14';c.fillRect(rand()*w,rand()*h,10+rand()*90,1+rand()*2)}
     for(let i=0;i<300;i++){c.fillStyle='rgba(74,46,24,'+rand()*.4+')';c.beginPath();c.arc(rand()*w,h-rand()**2.6*h,1+rand()*5,0,7);c.fill()}
   })}))
   ;[[-108,0,0],[-64,0,1],[-18,0,3],[30,0,2],[78,0,4],[-70,1,5],[-26,1,1],[28,1,2],[74,1,0],[-74,2,3],[-30,2,0],[18,2,5],[62,2,1],[-104,3,4],[84,3,3]].forEach(([u,side,i])=>{
     const [x,z,a]=[[u,Z0+1.7,0],[X1-1.7,u,-PI/2],[X0+1.7,u,PI/2],[u,Z1-1.7,PI]][side]
     box(timber[0],x,20,z,23,9,.5,.06,0,a);add(new T.PlaneGeometry(22.4,8.4),faces[i],x+sin(a)*.27,20,z+cos(a)*.27,0,a)
   })
 }
 yield

 // ---- What stands about -------------------------------------------------------------------------------
 // [scan, x, z, longest side, turn, room it needs, more]
 const scans=new Map(),place=(name,x,z,s,a=0,r=0,more={})=>{
   if(r&&free(x,z)<r*.6)return false
   if(r)claim(x,z,r)
   const o={x,y:more.y??terrain(x,z)-(more.sink??.04),z,s,a,rx:more.rx??0,rz:more.rz??0}
   scans.get(name)?.push(o)??scans.set(name,[o])
   return true
 }
 picnic({kit,scene,layout,terrain,from:156,to:194,moving})
 washing({kit,scene,layout,terrain,time:clock,moving})
 vegpatch({kit,scene,layout,terrain,moving})
 hoops({kit,layout,terrain})
 compostcorner({kit,scene,layout,terrain,moving})
 gnomeband({kit,scene,terrain,time:clock,moving})
 treehouse({kit,scene,layout,terrain,...trees[0],moving})
 bubbles({kit,scene,layout,terrain,distance:30,moving})
 splash({kit,scene,layout,terrain,pool,slide,moving})
 // What moves on the road hangs from this frame or lives below the lawn.
 swingframe({kit,layout,terrain,distance:hazards.find(h=>h[0]==='tireswing')[1]})
 scene.userData.roamers={
   mole:g=>{const o=mole(g),go=o.go.bind(o);return Object.assign(o,{go(t,side,speed,at){go(t,at.here?min(1,at.burst*9,(1-at.burst)*7):.12*at.warn)}})},
   tireswing:g=>{const o=new T.Group(),swing=tireswing(o);g.add(o);return Object.assign(o,{go(t,side,speed,at){
     // The place is that of the tire; the rope hangs from the beam above.
     swing.position.set(-SWING_ROPE*sin(at.tilt),SWING.L-SWING_ROPE*(1-cos(at.tilt)),0);swing.rotation.y=-PI/2;swing.go(t,at.tilt)}})}
 }
 const {signal,crew}=landmarks({kit,place,surfaces,timber,board,log,bark,earth,sand,moving})
 flowerpots({kit,scene,layout,terrain,time:clock,moving})
 yield
 // Beds of flowers, ferns under the trees, weeds in the lawn.
 {
   const beds=[['ursinia',5.2],['gazaniaC',4.6],['periwinkleB',4.6],['ursinia',5.6],['gazaniaC',5]]
   for(let i=0;i<1500;i++){
     const x=bounds.x0+rand()*(bounds.x1-bounds.x0),z=bounds.z0+rand()*(bounds.z1-bounds.z0),room=free(x,z),rim=min(x-bounds.x0,bounds.x1-x,z-bounds.z0,bounds.z1-z)
     if(room<1.6)continue
     const shade=trees.some(t=>hypot(t.x-x,t.z-z)<22),near_=room<5.5,patch=sin(x*.09+2)*cos(z*.11)
     if(rim<7||near_&&patch>.25){if(i%2)continue;const [name,s]=shade?['fernA',9]:beds[floor((x+z+300)/17)%5];place(name,x,z,s*(.8+rand()*.4),rand()*7,s*.42)}
     else if(i%3===0){const [name,s]=[['dandelion',2.6],['weed',2.9],['sorrel',2.1]][i%9/3|0];place(name,x,z,s*(.8+rand()*.5),rand()*7,1)}
   }
 }
 const small=[],weeds=new Set(['ursinia','gazaniaC','periwinkleB','dandelion','weed','sorrel','fernA'])
 whenScanned(()=>{for(const [name,list] of scans)for(const mesh of stand(scene,name,list)){mesh.computeBoundingSphere();if(weeds.has(name))small.push(mesh)}})
 flush()
 yield

 // ---- Grass --------------------------------------------------------------------------------------------------
 // Blades lean away from the tires and sway in the wind.
 const plots=[]
 {
   const blade=[],tint=[],index=[]
   for(let b=0;b<9;b++){
     const a=b*2.4+.4,bow=.16+.5*((b*.37)%1)**1.5,tall=.5+.5*((b*.61)%1),x=.3*cos(a*2.3),z=.3*sin(a*1.7),w=.026+.014*((b*.77)%1),k=blade.length/3
     for(const [t,q] of [[0,1],[.5,.8],[1,0]])for(const s of q?[-1,1]:[0]){
       blade.push(x+cos(a)*bow*t*t+s*w*q*-sin(a),tall*t,z+sin(a)*bow*t*t+s*w*q*cos(a));const c=(.3+.75*t)*(.8+.4*((b*.53)%1));tint.push(c*(b%5?1:1.35),c,c*.85)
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
       vec2 turn=normalize(vec2(instanceMatrix[0].x,instanceMatrix[0].z));
       transformed.xz+=vec2(push.x*turn.x+push.y*turn.y,-push.x*turn.y+push.y*turn.x);
       transformed.y*=1.-.72*flat_;`)
     s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')
   }
   lawn.customProgramCacheKey=()=>'lawn'
   const SIZE=20,greens=[0x5f7a2f,0x4f6b29,0x6f8238,0x456025].map(c=>C(c)),cells=new Map()
   const sow=(x,y,z,size,wide=1.25)=>{
     const key=floor(x/SIZE)+','+floor(z/SIZE);if(!cells.has(key))cells.set(key,[])
     dummy.position.set(x,y-.03,z);dummy.scale.set(size*wide,size,size*wide);dummy.rotation.set(0,rand()*7,0);dummy.updateMatrix();cells.get(key).push([dummy.matrix.clone(),greens[floor(rand()*4)]])
   }
   // Long on the verge, thinner further away.
   for(const s of [-1,1])for(let d=0;d<length;d+=.62){
     const {p}=beside(d);if(d>deckFrom-1&&d<deckTo+1)continue
     const wall=s>0?p.right:p.left
     if(!wet(d)&&!layout.open(p,s))for(let o=p.half+.35;o<wall-.1;o+=.62){const q=beside(d+rand()*.5,s*(o+rand()*.4));sow(q.x,road(p,s*o,.04),q.z,.62+rand()*.5,1.3)}
     for(let o=wall+1.5;o<wall+11;o+=.8+(o-wall)*.11){const q=beside(d+rand()*.6,s*(o+rand()*.7));if(free(q.x,q.z)>-.8)sow(q.x,terrain(q.x,q.z),q.z,.6+rand()*.7,1.5)}
   }
   // The mown lawn of the Sprinkler Turn: real blades, stripe by stripe, but none on the worn line.
   {
     const [d0,d1]=ends.find(e=>e[2]==='turf')
     for(let d=d0+.8;d<d1-.8;d+=.74)for(let o=-10.6;o<=10.6;o+=.74){
       const q=beside(d+rand()*.6,o+rand()*.6-.3),{p}=q,off=(q.z-p.z)*p.dx-(q.x-p.x)*p.dz,far=abs(off-quick(p))
       if(abs(off)>p.half-.5||far<1.5+rand()*1.6||pads.some(([a,b])=>abs(a-d)<3.2&&abs(b-off)<2.9))continue
       sow(q.x,road(p,off,.02),q.z,(floor(d/4.6)%2?.3:.42)*(.8+rand()*.4),1.9,1)
     }
   }
   yield
   for(const list of cells.values()){
     // Shuffled, so a lower density thins the plot evenly.
     for(let i=list.length-1;i>0;i--){const j=floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
     const plot=new T.InstancedMesh(tuft,lawn,list.length)
     list.forEach(([m,c],i)=>{plot.setMatrixAt(i,m);plot.setColorAt(i,c)})
     plot.receiveShadow=true;plot.computeBoundingSphere();plot.userData.full=list.length;scene.add(plot);plots.push(plot)
   }
   dummy.scale.setScalar(1);dummy.rotation.set(0,0,0)
 }
 yield

 // ---- Loose things ----------------------------------------------------------------------------------------------
 const cone=trafficCone({add,mat,paint,rand})
 const props=loose.map(spec=>({spec,p:new T.Vector3(),q:new T.Quaternion(),draw(p,q){this.p.copy(p);this.q.copy(q);this.real?.draw(p,q)}}))
 whenScanned(()=>drawDebris(scene,loose,spec=>spec.kind==='baseball'?scanned('baseball',spec.r*2):piece(cone)).forEach((real,i)=>{props[i].real=real;real.draw(props[i].p,props[i].q)}))
 const height=(x,z)=>layout.ground(x,z)
 height.grip=()=>1.06
 return {scene,height,solid:height,props,signal,items:[],loose:[],movers:[],update(dt,x=0,z=0,y=0){
   light(x,z)
   const t=airClock()%3600
   clock.value=t;press.value.set(x,layout.ground(x,z),z)
   const k=min(1,.3+density.value*.7),far=60+30*density.value
   for(const [list,reach] of [[small,far*.8],[crew,far*1.5]])for(const m of list){const c=m.boundingSphere?.center;if(c)m.visible=hypot(c.x-x,c.z-z)<reach+(m.boundingSphere.radius>14?10:0)}
   for(const plot of plots){const c=plot.boundingSphere.center;plot.visible=hypot(c.x-x,c.z-z)<far;plot.count=Math.ceil(plot.userData.full*k)}
   crown.count=floor(leaves*k);for(const m of bushes)m.count=floor(m.userData.full*max(k,.7))
   for(const move of moving)move(t,dt,x,z,y)
 }}
}

// ---- One landmark for every part of the lap -------------------------------------------------------------------------
function landmarks({kit,place,timber,board,log,bark,earth,sand,moving}){
 const {scene,rand,paint,mat,add,box,cylinder,lathe,rod,tube,claim,free,image,lamps,chevrons,pennants,carton}=kit
 const white=mat(0xe9e5da,{roughness:.5}),orange=mat(0xd9561a,{roughness:.5}),dark=mat(0x1d2226,{roughness:.6}),string=mat(0xe8dcc0,{roughness:.9})
 // ---- Start: a gantry of timber with a banner
 const q=beside(0),high=13,side=layout.path[0].right+2.4
 for(const s of [-1,1]){
   const a=beside(0,s*side),y=terrain(a.x,a.z);claim(a.x,a.z,2)
   box(timber[0],a.x,y+high/2,a.z,1.3,high+1,1.3,.08,0,a.turn)
   for(const k of [-1,1])rod(timber[1],[a.x+a.dx*k*4,y,a.z+a.dz*k*4],[a.x+a.dx*k*.4,y+8,a.z+a.dz*k*.4],.36)
 }
 box(timber[2],q.x,high+.5,q.z,side*2+2.6,1.1,1.1,.08,0,q.turn);box(timber[2],q.x,high-3.7,q.z,side*2+1.2,.7,.8,.08,0,q.turn)
 const face=paint(2048,256,(c,w,h)=>{
   c.fillStyle='#ef5f1c';c.fillRect(0,0,w,h);c.fillStyle='#1c1d20';c.fillRect(0,h-34,w,34);c.fillRect(0,0,w,16)
   for(let i=0;i<52;i++){c.fillStyle=i%2?'#fff6e2':'#1c1d20';c.fillRect(i*w/52,h-34,w/52,17);c.fillStyle=i%2?'#1c1d20':'#fff6e2';c.fillRect(i*w/52,h-17,w/52,17)}
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff6e2';c.font='italic 800 158px B, sans-serif';c.fillText('BACKYARD SUPERCROSS',w/2,122,w-260)
   for(let i=0;i<500;i++){c.fillStyle='rgba(62,34,16,'+rand()*.5+')';c.beginPath();c.arc(rand()*w,h-rand()**2*170,1+rand()*5,0,7);c.fill()}
 }),cloth=mat(0xffffff,{map:face,roughness:.75})
 for(const s of [-1,1])add(new T.PlaneGeometry(side*2-1,3),cloth,q.x+q.dx*s*.2,high-1.6,q.z+q.dz*s*.2,0,q.turn+(s>0?PI:0))
 const signal=lamps({x:q.x,y:high-4.9,z:q.z,turn:q.turn,body:dark})

 // ---- Stands of timber with gnomes and ducks
 const seats={gnome:[],duck:[]}
 // Along the road at distance d, on the side s, w wide.
 function stands(d,s,w,rows=3,base=1.2,out=3){
   const a=beside(d),wall=s>0?a.p.right:a.p.left,c=beside(d,s*(wall+out)),y0=level(a.p,s*wall),yaw=a.turn-s*PI/2
   // u runs along the bench, v away from the road.
   const at=(u,v)=>[c.x+cos(yaw)*u-sin(yaw)*v,c.z-sin(yaw)*u-cos(yaw)*v]
   for(let row=0;row<rows;row++){
     const top=y0+base+row*1.9,[x,z]=at(0,row*3.2+1.4),foot=terrain(x,z)-.5
     for(const k of [-.9,0,.9]){const [X,Z]=at(0,row*3.2+1.4+k);box(board[row%2],X,top,Z,w,.3,.82,.04,0,yaw)}
     for(let u=-w/2+.5;u<=w/2;u+=(w-1)/4){const [X,Z]=at(u,row*3.2+1.4);box(timber[1],X,(top+foot)/2,Z,.5,top-foot,2.2,0,0,yaw)}
     for(let u=-w/2+1.3,i=0;u<w/2-1;u+=2.5,i++){
       if((i*7+row*3)%8===0)continue
       const [X,Z]=at(u+(rand()-.5)*.6,row*3.2+1.4),gnome=(i+row*2)%4===0
       ;(gnome?seats.gnome:seats.duck).push({x:X,y:top+(gnome?.12:.15),z:Z,s:gnome?4.3+rand()*.6:2+rand()*.5,a:yaw+(rand()-.5)*.5,k:rand()*9})
     }
   }
   for(let u=-w/2;u<=w/2;u+=3)claim(...at(u,3.2*rows/2),3.2*rows/2)
   // Where paper is thrown from on the last lap (raceitems.js).
   {const [x,z]=at(0,1);(scene.userData.stands??=[]).push({x,y:y0+base+2.4,z,w,yaw})}
 }
 stands(-46,1,30);stands(26,1,30);stands(470,1,24,3,.6);stands(340,-1,12,2,1.4);stands(118,1,14,2,1);stands(236,-1,12,2,1);stands(560,1,14,2,1);stands(484,-1,18,3,.6,4.6)
 // They hop when somebody comes past.
 const crew=[]
 whenScanned(()=>{
   for(const [name,list] of Object.entries(seats))for(const mesh of stand(scene,name,list))crew.push(mesh)
   for(const mesh of crew){mesh.castShadow=true;const m=new T.Matrix4(),o=mesh.userData;o.rest=Array.from({length:mesh.count},(_,i)=>{mesh.getMatrixAt(i,m);return m.clone()});mesh.computeBoundingSphere()}
 })
 const m4=new T.Matrix4()
 moving.push((t,dt,x,z)=>{
   for(const mesh of crew){
     const c=mesh.boundingSphere.center;if(hypot(c.x-x,c.z-z)>70)continue
     mesh.userData.rest.forEach((m,i)=>{const e=m.elements,near=hypot(e[12]-x,e[14]-z),cheer=clamp((34-near)/20),k=i*2.3+e[12];m4.copy(m);m4.elements[13]=e[13]+abs(sin(t*(4.4+k%1.7)+k))*(.05+.75*cheer);mesh.setMatrixAt(i,m4)})
     mesh.instanceMatrix.needsUpdate=true
   }
 })

 // ---- The stump in the middle of the road
 {const mid=(stump.from+stump.to)/2,s=beside(mid);stumpOf({kit,scene,s,y:level(s.p,0),long:stump.to-stump.from+7,half:3.9,moving});for(const [d,o,k] of [[-9.2,-1.8,2.6],[9.3,.8,2.8]]){const v=beside(mid+d,o);place('weed',v.x,v.z,k,o,0,{y:level(v.p,o)-.05})}
  const arrow=paint(256,256,(c,w,h)=>{c.fillStyle='#ffc21a';c.fillRect(0,0,w,h);c.fillStyle='#17191c';c.beginPath();c.moveTo(128,226);c.lineTo(20,110);c.lineTo(86,110);c.lineTo(86,30);c.lineTo(170,30);c.lineTo(170,110);c.lineTo(236,110);c.fill();c.lineWidth=14;c.strokeStyle='#17191c';c.strokeRect(7,7,w-14,h-14)}),sign=mat(0xffffff,{map:arrow,roughness:.6})
  for(const k of [-1,1]){const v=beside(stump.from-3.6,k*1.5),y=level(v.p,0);box(timber[0],v.x,y+1.2,v.z,.22,2.4,.22);add(new T.BoxGeometry(2.1,2.1,.14).rotateZ(PI/4),board[0],v.x,y+2.6,v.z,0,v.turn);add(new T.PlaneGeometry(1.95,1.95).rotateZ(k*PI/4),sign,v.x+sin(v.turn)*.09,y+2.6,v.z+cos(v.turn)*.09,0,v.turn)}}

 // ---- Compost Berm: bins, spades and a heap inside the bend
 const inside=(d,by)=>{const {p}=beside(d),s=p.turn>0?1:-1;return beside(d,s*((s>0?p.right:p.left)+by))}
 place('compost',-134,-54,18,1.2,8)
 // What a driver sees ahead in the two widest bends.
 {const v=beside(101,22),y=terrain(v.x,v.z);claim(v.x,v.z,10);compost({kit,scene,x:v.x,z:v.z,y,turn:v.turn-PI/2,timber,moving})}
 {const v=beside(590,27),y=terrain(v.x,v.z);claim(v.x,v.z,16);castle({kit,scene,x:v.x,z:v.z,y,turn:v.turn-PI/2,moving})}
 // ---- Sprinkler Turn
 const wet=inside(236,9),sy=terrain(wet.x,wet.z)
 place('sprinklerBody',wet.x,wet.z,4.4,.4,3)
 const arm=new T.Group();arm.position.set(wet.x,sy+1.8,wet.z);scene.add(arm);whenScanned(()=>stand(arm,'sprinklerArm',[{x:0,y:0,z:0,s:5.2}]))
 tube(mat(0x1f5a45,{roughness:.5}),[[wet.x-1,sy+.3,wet.z],[wet.x-8,terrain(wet.x-8,wet.z+2)+.3,wet.z+2],[wet.x-18,terrain(wet.x-18,wet.z-1)+.3,wet.z-1],[wet.x-30,terrain(wet.x-30,wet.z+1)+.3,wet.z+1],[wet.x-44,terrain(wet.x-44,wet.z-1)+.3,wet.z-1]],.34,80,8)
 {
   const DROPS=700,at=new Float32Array(DROPS*3),mist=new T.BufferAttribute(at,3),jet=new T.BufferGeometry();jet.setAttribute('position',mist)
   const drop=new T.PointsMaterial({color:0xf0faff,size:.13,transparent:true,opacity:.7,depthWrite:false})
   drop.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=smoothstep(.5,.2,length(gl_PointCoord-.5));')}
   const rain=new T.Points(jet,drop);rain.frustumCulled=false;scene.add(rain)
   moving.push((t,dt,x,z)=>{
     arm.rotation.y=-t*2.6
     const near=hypot(x-wet.x,z-wet.z)<95;rain.visible=near;if(!near)return
     // Three jets that sweep over the lawn and across the road.
     for(let i=0;i<DROPS;i++){const f=(t*.62+i/DROPS*7)%1,a=(t-f*1.6)*2.6+(i%3)*PI*2/3+.05*sin(i*7),reach=(20+(i*7%13)/13*8)*f;at[i*3]=wet.x+cos(a)*(1+reach);at[i*3+1]=sy+2.2+15*f-16.6*f*f+.5*sin(i*3)*f;at[i*3+2]=wet.z-sin(a)*(1+reach)}
     mist.needsUpdate=true
   })
 }
 // ---- The robot mower: rounds on the lawn in the middle, with a gnome at the wheel
 {
   const cx=17,cz=-15,rx=10,rz=17,o=new T.Group(),shell=mat(0x2f6b3c,{roughness:.4}),trim=mat(0xe8742a,{roughness:.45}),tire=mat(0x231f24,{roughness:.85}),lamp=mat(0xffc46a,{emissive:0xffa030,emissiveIntensity:1})
   for(let a=0;a<2*PI;a+=.4)claim(cx+rx*cos(a),cz+rz*sin(a),4.6)
   const put=(m,...list)=>{for(const g of list){const q=new T.Mesh(g,m);q.castShadow=q.receiveShadow=true;o.add(q)}}
   const block=(w,h,d,r,x,y,z,rx=0)=>new RoundedBoxGeometry(w,h,d,4,r).rotateX(rx).translate(x,y,z),wheel=(r,w,x,z)=>new T.CylinderGeometry(r,r,w,22).rotateZ(PI/2).translate(x,r,z)
   put(shell,mergeGeometries([block(5.6,1.5,8.4,.7,0,1.9,0),block(4.4,1.3,3.6,.6,0,2.9,2.1,.1)]))
   put(trim,mergeGeometries([block(5.9,.5,8.8,.25,0,1.25,0),block(1.1,.3,3.2,.14,0,3.62,2,.1),block(3.4,2.1,.7,.3,0,3.5,-3.4,-.18)]))
   put(lamp,mergeGeometries([-1,1].map(s=>new T.SphereGeometry(.42,14,8).scale(1,1,.5).translate(s*1.5,2.9,3.9))))
   put(tire,mergeGeometries([new T.CylinderGeometry(.09,.09,1.7,8).rotateX(-.6).translate(0,4.1,.6),new T.TorusGeometry(.8,.13,8,22).rotateX(PI/2-.6).translate(0,4.8,.15)]))
   // Wheels turn with the way they have gone.
   const wheels=[[1.45,1.1,3,-2.5],[1.45,1.1,-3,-2.5],[.95,.8,2.7,2.9],[.95,.8,-2.7,2.9]].map(([r,w,x,z])=>{
     const g=new T.Group();g.position.set(x,r,z)
     const rim=new T.Mesh(mergeGeometries([wheel(r*.55,w+.1,0,0).translate(0,-r*.55,0),...[0,1,2].map(i=>new T.BoxGeometry(w+.16,r*1.2,.2).rotateX(i*PI/3))]),trim),t=new T.Mesh(wheel(r,w,0,0).translate(0,-r,0),tire);t.castShadow=true
     g.add(t,rim);o.add(g);return [g,r]
   })
   whenScanned(()=>stand(o,'gnome',[{x:0,y:2.4,z:-1.5,s:6}]))
   scene.add(o)
   const spot=a=>[cx+rx*cos(a),cz+rz*sin(a)],pace=(rx+rz)/2
   moving.push((t,dt,x,z)=>{
     const a=t*.16,[X,Z]=spot(a),[u,v]=spot(a+.12),[p,q]=spot(a-.12)
     o.visible=hypot(x-X,z-Z)<150;if(!o.visible)return
     const y0=terrain(p,q),y1=terrain(u,v)
     o.position.set(X,(y0+y1)/2+.05*sin(t*21),Z);o.rotation.set(-atan2(y1-y0,hypot(u-p,v-q)),atan2(u-p,v-q),.008*sin(t*17),'YXZ')
     for(const [g,r] of wheels)g.rotation.x=a*pace/r
     lamp.emissiveIntensity=1.3+.9*sin(t*4)
   })
 }
 // ---- A trainer plane tows the club's banner round the yard
 {
   const o=new T.Group(),prop=new T.Group(),yellow=mat(0xf2b632,{roughness:.45}),red=mat(0xd2492a,{roughness:.45}),dark=mat(0x2a262c,{roughness:.7}),pale=mat(0xf1e4c8,{roughness:.6})
   const put=(to,m,...list)=>{const q=new T.Mesh(mergeGeometries(list),m);q.castShadow=true;to.add(q)},slab=(w,h,d,r,x,y,z,rx=0,rz=0)=>new RoundedBoxGeometry(w,h,d,3,r).rotateX(rx).rotateZ(rz).translate(x,y,z)
   // The body narrows to the tail. It flies along +z.
   const body=new RoundedBoxGeometry(1.7,1.9,9.6,4,.6),P=body.attributes.position;for(let i=0;i<P.count;i++){const k=clamp((P.getZ(i)+4.8)/6.4),f=.32+.68*k;P.setXY(i,P.getX(i)*f,P.getY(i)*f+.35*(1-k))}body.computeVertexNormals()
   put(o,red,body,slab(.28,2.2,1.7,.12,0,1.5,-4.3,-.25))
   put(o,yellow,...[-1,1].map(k=>slab(6.8,.34,2.5,.15,k*3.35,1.45,1.1,0,k*.07)),slab(5,.24,1.5,.1,0,.55,-4.2))
   put(o,pale,...[-1,1].flatMap(k=>[slab(.5,.38,2.54,.15,k*5.5,1.6,1.1,0,k*.07)]),slab(1.3,.8,1.6,.3,0,1.05,2.2))
   put(o,dark,...[-1,1].map(k=>new T.CylinderGeometry(.62,.62,.4,20).rotateZ(PI/2).translate(k*1.35,-1.75,2.1)),new T.CylinderGeometry(.09,.09,2.7,8).rotateZ(PI/2).translate(0,-1.75,2.1),...[-1,1].map(k=>new T.CylinderGeometry(.09,.09,1.3,8).rotateZ(k*.6).translate(k*.75,-1.25,2.1)),new T.CylinderGeometry(.62,.72,.6,20).rotateX(PI/2).translate(0,0,4.9))
   put(prop,pale,new T.BoxGeometry(4.2,.34,.1),new T.ConeGeometry(.3,.7,14).rotateX(PI/2).translate(0,0,.3));prop.position.z=5.3;o.add(prop);scene.add(o)
   // The banner follows the way the plane has flown.
   const N=28,LONG=27,HIGH=4.4,at=new Float32Array((N+1)*4*3),uv=[],idx=[],line=new Float32Array(9)
   for(let i=0;i<=N;i++)for(const k of [0,1]){uv.push(i/N,0,i/N,1);if(i<N){const v=(i*2+k)*2;idx.push(...k?[v,v+1,v+4,v+1,v+5,v+4]:[v,v+4,v+1,v+1,v+4,v+5])}}
   for(let i=0;i<uv.length;i+=8){uv[i+4]=1-uv[i+4];uv[i+6]=1-uv[i+6]}
   const g=new T.BufferGeometry(),place=new T.BufferAttribute(at,3);g.setAttribute('position',place);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:(N+1)*4},()=>[0,1,0]).flat(),3))
   const cloth=new T.Mesh(g,mat(0xffffff,{roughness:.9,map:paint(1024,168,(c,w,h)=>{
     c.fillStyle='#f3e6c9';c.fillRect(0,0,w,h);c.fillStyle='#d2492a';c.fillRect(0,0,w,16);c.fillRect(0,h-16,w,16)
     c.fillStyle='#26343c';c.font='italic 800 112px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BACKYARD SUPERCROSS',w/2,h/2+5,w-70)
   })}))
   cloth.frustumCulled=false;cloth.castShadow=true;scene.add(cloth)
   const tow=new T.BufferGeometry(),ends=new T.BufferAttribute(line,3);tow.setAttribute('position',ends);const rope=new T.Line(tow,new T.LineBasicMaterial({color:0x4a4038}));rope.frustumCulled=false;scene.add(rope)
   const RATE=.17,R=84,where=a=>[R*cos(a),38+2.4*sin(a*2),(R-22)*sin(a)]
   moving.push(t=>{
     const a=-t*RATE,p=where(a),q=where(a-.02)
     o.position.set(...p);o.rotation.set(-atan2(q[1]-p[1],hypot(q[0]-p[0],q[2]-p[2])),atan2(q[0]-p[0],q[2]-p[2]),-.24+.05*sin(t*1.3),'YXZ');prop.rotation.z=t*31
     for(let i=0;i<=N;i++){
       const s=9+i/N*LONG,b=a+s/(R-11),[x,y,z]=where(b),w=.55*sin(s*.55-t*6)*(.25+i/N),u=cos(b)*w,v=sin(b)*w
       for(const k of [0,1]){const j=(i*4+k*2)*3;at.set([x+u,y-HIGH/2-.2,z+v,x+u,y+HIGH/2-.2,z+v],j)}
     }
     place.needsUpdate=true
     line.set([at[3],at[4],at[5],p[0]*1,p[1]+.3,p[2],at[0],at[1],at[2]]);ends.needsUpdate=true
   })
 }
 // ---- Sunflowers outside Flowerpot Bend, a grill outside the Decking
 sunflowers({kit,scene,moving,list:[[340,8.4,1.15],[349,12.5,1.35],[356,7.6,1],[365,12,1.4],[372,7.8,1.1],[381,11.5,1.3],[389,7.6,1.05]].map(([d,out,k])=>{const {p}=beside(d),v=beside(d,p.right+out);return [v.x,terrain(v.x,v.z),v.z,v.turn+PI/2,k]})})
 {const v=beside(708,-23);grill({kit,scene,x:v.x,z:v.z,y:terrain(v.x,v.z),turn:v.turn,moving})}
 // ---- Flowerpot Bend: pots inside, ivy and a watering can
 {const c=inside(358,9);place('plant',c.x+2,c.z-9,13,.4,5);place('ivy',c.x+3,c.z+8,15,2,5);place('plant',c.x+16,c.z,11,3,4.4);place('can',c.x+22,c.z+9,13,2.4,5);place('pot',c.x+11,c.z-9,5,0,2);place('pot',c.x+13,c.z+8,4,0,2,{rx:PI/2,sink:-1.4});place('plant',-134,40,14,1,5);place('ivy',-134,14,15,1,5);place('plant',-134,64,12,2,5)}
 // ---- Sandbox: a frame, castles, a bucket and a spade behind the barrier
 {const c=inside(594,9);claim(c.x,c.z,9);const y=terrain(c.x,c.z)
  const heap=(x,z,r,h)=>{const g=new T.CircleGeometry(r,40).rotateX(-PI/2);const R=12,A=40,pos=[],idx=[];for(let i=0;i<=R;i++)for(let j=0;j<A;j++){const a=j/A*2*PI,k=i/R,w=r*k*(1+.1*sin(a*3+x)),yy=h*(1-ease(k))+.08*sin(a*9+i);pos.push(cos(a)*w,i===R?-.4:yy,sin(a)*w)}for(let i=0;i<R;i++)for(let j=0;j<A;j++){const a=i*A+j,b=i*A+(j+1)%A;idx.push(a,b,a+A,b,b+A,a+A)}g.dispose();const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));o.setIndex(idx);o.computeVertexNormals();add(o,sand,x,terrain(x,z),z)}
  heap(c.x,c.z,10,1.6)
  // Turned out of a bucket, with a crown of battlements.
  for(const [u,v,k] of [[0,0,1.25],[-4,2.4,.9],[3.6,3,.8],[1,-4.4,.85]]){const X=c.x+u,Z=c.z+v,Y=y+1.1;lathe(sand,[[1.75,0],[1.5,2.2],[1.38,2.9],[1.3,3],[0,3]].map(p=>p.map(w=>w*k)),X,Y,Z,28);for(let i=0;i<6;i++){const a=i*PI/3;box(sand,X+cos(a)*k,Y+3.2*k,Z-sin(a)*k,.55*k,.5*k,.55*k,.06,0,a)}}
  place('bucket',c.x-9,c.z-4,9,.7,3.4);place('trowel',c.x+8,c.z-4,8,2,2,{sink:-.8});place('spade',c.x-7,c.z+6,22,1.2,1,{sink:4,rz:-.12})}

 // ---- The infield: a paddling pool with ducks, a picnic corner and the pits
 {
   const x=20,z=24,r=12.5,y=terrain(x,z)
   claim(x,z,r+2)
   const vinyl=mat(0xffffff,{roughness:.28,map:paint(512,64,(c,w,h)=>{for(let i=0;i<16;i++){c.fillStyle=['#ff5f4e','#fff6e6'][i%2];c.fillRect(i*w/16,0,w/16,h)}})})
   for(const [h,k] of [[1.1,1.15],[2.9,1.05]])add(new T.TorusGeometry(r,k,16,72),vinyl,x,y+h,z,PI/2)
   add(new T.CylinderGeometry(r-.6,r-.6,2.2,64,1,true),mat(0x38b2e4,{side:T.DoubleSide,roughness:.4}),x,y+1.4,z);add(new T.CircleGeometry(r-.5,48),mat(0x2f9fd4,{roughness:.4}),x,y+.9,z,-PI/2)
   const water=mat(0x7fd6f2,{roughness:.05,transparent:true,opacity:.55,depthWrite:false}),pond=new T.Mesh(new T.CircleGeometry(r-.6,48).rotateX(-PI/2),water);pond.position.set(x,y+2.5,z);scene.add(pond)
   const ducks=Array.from({length:7},(_,i)=>{const g=new T.Group();scene.add(g);whenScanned(()=>stand(g,'duck',[{x:0,y:-.35,z:0,s:i?2.4+(i%3)*.4:4.2}]));return g})
   moving.push(t=>ducks.forEach((g,i)=>{const a=t*.12*(1+i%3*.2)+i*.9,R=(r-3.4)*(.35+.65*((i*.61)%1)),X=x+cos(a)*R+.6*sin(t*.4+i),Z=z+sin(a)*R+.6*cos(t*.37+i);g.rotation.y=atan2(g.position.x-X,g.position.z-Z);g.position.set(X,y+2.55+.09*sin(t*1.9+i),Z);g.rotation.z=.06*sin(t*1.6+i*2)}))
 }
 place('chair',47,34,20,-2.2,7);place('chair',44,16,20,-1.3,7);place('table',55,24,15,.2,8)
 place('soccer',4,2,5.4,.4,3);place('toolbox',-2,40,10,.6,5);place('crate',-10,30,14,.3,7);place('propane',36,48,13,0,4.4);place('tape',4,44,4.6,.7,2);place('driver',-6,44,6.4,1,2,{rx:PI/2,sink:-.4});place('gloves',-13,39,7,1,3,{sink:-.4})
 place('basket',62,6,10,.4,5);place('rockA',84,48,16,1,8);place('rockB',74,42,12,2,6);place('rockA',6,-50,18,.6,8);place('rockB',18,-58,14,2.2,7);place('rockC',26,-46,12,1,6);place('bin',130,60,21,-1.6,8)
 place('lantern',34,-60,6,1,2);place('gnome',12,-44,8,2.6,3);place('can',-60,-2,12,.6,5);place('hose',-86,42,11,.4,5,{rx:-PI/2,sink:-.6});place('gnome',-40,42,8,.8,3);place('pot',-34,46,5,0,2.4);place('bucket',-58,44,11,2,4.6);place('stump',-72,40,13,1,7);place('baseball',-22,48,3.4,0,2)
 place('gnome',66,-58,9,-.8,3);place('ivy',84,-70,15,1,6);place('plant',72,-84,14,.3,6);place('rockA',100,-60,18,2,8);place('compostUp',128,-40,15,-1.6,7);place('table',116,-74,15,.8,8);place('chair',104,-84,20,.4,7)
 // Lanterns on the posts of the decking.
 const flame=mat(0xffd98a,{emissive:0xffb04a,emissiveIntensity:2.4})
 for(let d=632,i=0;d<772;d+=16.8,i++){const s=i%2?1:-1,{p}=beside(d),wall=s*((s>0?p.right:p.left)+2.6),v=beside(d,wall),y=level(p,s>0?p.right:-p.left);box(timber[0],v.x,(y+1.4+terrain(v.x,v.z))/2,v.z,1.9,y+1.4-terrain(v.x,v.z)+.4,1.9,.06,0,v.turn);place('lantern',v.x,v.z,4.8,v.turn,0,{y:y+1.4});add(new T.SphereGeometry(.18,10,8).scale(.8,1.6,.8),flame,v.x,y+3.4,v.z)}

 // ---- Boards, pennants and flags
 chevrons({ink:'#17191c',paper:'#ffc22e',back:timber[1],out:2.3,size:3})
 const post=(a,top)=>{const y=terrain(a.x,a.z);rod(timber[0],[a.x,y-.5,a.z],[a.x,top+.4,a.z],.26,.2,10)}
 const colors=[0xef5f1c,0xf6efe0,0x1f5f8c,0xffc22e,0x24282c]
 pennants([[22,15],[46,15],[306,15],[552,16],[612,15],[636,15],[740,15],[788,15]],{colors,time:clock,string,post,high:12})
 // Feather flags at the jumps.
 {
   const list=[];for(const d of [283,295,440,454,528])for(const s of [-1,1]){const {p}=beside(d);list.push([d,s*((s>0?p.right:p.left)+2.2)])}
   const pos=[],uv=[],loose=[],K=9;for(const [i,[d,o]] of list.entries()){const v=beside(d,o),y=terrain(v.x,v.z);rod(white,[v.x,y-.4,v.z],[v.x,y+8.4,v.z],.09,.05,6)
     const wide=t=>2*(1-.55*t**2.4),dirX=-v.dx,dirZ=-v.dz;for(let k=0;k<K;k++){const a=k/K,b=(k+1)/K,P=(t,u)=>{pos.push(v.x+dirX*u*wide(t),y+1.6+t*6.6,v.z+dirZ*u*wide(t));uv.push(o<0?1-u:u,t);loose.push(u)};P(a,0);P(a,1);P(b,1);P(a,0);P(b,1);P(b,0)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('loose',new T.Float32BufferAttribute(loose,1));g.computeVertexNormals()
   const m=mat(0xffffff,{side:T.DoubleSide,roughness:.8,map:paint(128,512,(c,w,h)=>{c.fillStyle='#ef5f1c';c.fillRect(0,0,w,h);c.fillStyle='#fff6e2';c.fillRect(0,0,w,26);c.save();c.translate(w/2+34,h/2);c.rotate(-PI/2);c.textAlign='center';c.font='italic 800 92px B, sans-serif';c.fillText('FULL SEND',0,0,h-90);c.restore()})})
   m.onBeforeCompile=s=>{s.uniforms.time=clock;s.vertexShader='uniform float time;attribute float loose;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float gust=time*3.4+position.x*.5-position.y*.5;transformed+=loose*vec3(.28*sin(gust-loose*2.),0.,.28*cos(gust-loose*2.));')}
   m.customProgramCacheKey=()=>'feather'
   const o=new T.Mesh(g,m);o.castShadow=true;scene.add(o)
 }

 // ---- String lights over the start and the decking, on poles
 {
   const pole=(d,o,h)=>{const v=beside(d,o),y=terrain(v.x,v.z),top=level(v.p,0)+h;rod(timber[0],[v.x,y-.5,v.z],[v.x,top+.3,v.z],.34,.26,10);return [v.x,top,v.z]}
   // From side to side, on to the next pole.
   const zigzag=(from,to,by,reach,h)=>{const run=[];for(let d=from,s=1;d<=to;d+=by,s=-s)run.push(pole(d,s*reach,h));return run}
   festoon(scene,[zigzag(-44,-12,16,13.6,12.6),zigzag(12,60,16,13.6,12.6),zigzag(640,768,18.2,14.8,12.4)],{gap:3.4,bulb:.5,glow:4.4})
   const flames=[];for(let d=632,i=0;d<772;d+=16.8,i++){const s=i%2?1:-1,{p}=beside(d),v=beside(d,s*((s>0?p.right:p.left)+2.6)),y=level(p,s>0?p.right:-p.left);flames.push([v.x,y+3.3,v.z])}
   halos(scene,flames,{size:5,strength:.55})
 }

 // ---- Cardboard boxes that stand about
 {
   // Stacks beside the road: [distance, side, further out].
   for(const [k,[d,s,out]] of [[-22,-1,5],[70,1,5],[196,-1,6],[300,1,6],[408,1,5],[548,1,5],[616,-1,6],[786,1,6]].entries()){
     const {p}=beside(d),v=beside(d,s*((s>0?p.right:p.left)+out));if(free(v.x,v.z)<1.5)continue
     const y=terrain(v.x,v.z)-.15,a=v.turn+(k%3-1)*.3;claim(v.x,v.z,5)
     const top=carton(v.x,y,v.z,5.2,3.8,4.4,a,{print:k});carton(v.x+.4,top,v.z-.2,3.6,2.8,3.4,a+.35,{print:k+1,open:k%2===0})
     carton(v.x+cos(a)*5,y,v.z-sin(a)*5,3.6,3,3.6,a-.4,{print:k+2,open:k%2===1})
   }
 }
 // ---- Paper windmills
 {
   const spots=[];for(const [d,s] of [[8,-1],[54,-1],[88,1],[128,1],[200,1],[250,-1],[318,-1],[380,-1],[424,1],[540,-1],[572,1],[610,1],[800,-1]]){const {p}=beside(d);for(const k of [0,2.6]){const v=beside(d+k,s*((s>0?p.right:p.left)+2.6+k*.4));spots.push([v.x,terrain(v.x,v.z),v.z,1.5+(k?.35:0),v.turn+.2*s])}}
   kit.pinwheels(spots,{colors:[0xe06a24,0xf2dfb8,0x3a7f86,0xf4b92e],moving})
 }

 // ---- Butterflies
 {
   const wing=paint(128,128,(c,w,h)=>{
     c.clearRect(0,0,w,h);const fore=new Path2D('M2 66 C12 44 40 14 84 6 C108 2 126 6 126 16 C126 30 112 44 100 56 C80 74 30 74 2 68Z'),hind=new Path2D('M2 68 C24 66 62 66 82 76 C98 84 100 100 88 112 C76 124 52 126 38 116 C22 106 8 86 2 72Z')
     for(const p of [hind,fore]){c.fillStyle='#17110d';c.fill(p);c.save();c.clip(p);c.translate(4,66);c.scale(.8,.78);c.translate(-4,-66);c.fillStyle='#fff';c.fill(p);c.restore()}
     c.strokeStyle='#17110d';c.lineWidth=1.6;for(let i=0;i<9;i++){const a=-.95+i*.27;c.beginPath();c.moveTo(4,67);c.lineTo(4+120*cos(a),67+120*sin(a));c.stroke()}
     c.globalCompositeOperation='destination-in';const all=new Path2D();all.addPath(fore);all.addPath(hind);c.fill(all)
   }),half=new T.PlaneGeometry(1.5,1.5).rotateX(-PI/2).translate(.75,0,0),tints=[0xff9a2a,0xffffff,0x6fb7ff,0xffe05a]
   const spots=[[22,-50],[-60,-2],[-40,48],[40,10],[78,30],[-128,60],[10,44],[80,-70],[-70,-60],[112,60]]
   // Two wings each, all of them one thing to draw.
   const wings=new T.InstancedMesh(half,mat(0xffffff,{map:wing,alphaTest:.5,side:T.DoubleSide,roughness:.7}),spots.length*2),o=new T.Object3D(),flies=spots.map(([x,z],i)=>({x,z,X:x,Z:z}));o.rotation.order='YXZ';wings.frustumCulled=false;scene.add(wings)
   flies.forEach((_,i)=>{for(const k of [0,1])wings.setColorAt(i*2+k,new T.Color(tints[i%4]))})
   moving.push(t=>{
     flies.forEach((f,i)=>{const a=t*.5+i*9,X=f.x+9*sin(a)+3*sin(a*2.7),Z=f.z+8*cos(a*.8),b=.9*sin(t*17+i);o.position.set(X,terrain(X,Z)+4+1.6*sin(a*3.1),Z)
       for(const k of [0,1]){o.rotation.set(0,atan2(f.X-X,f.Z-Z),k?-.25-b:.25+b);o.scale.set(k?-1:1,1,1);o.updateMatrix();wings.setMatrixAt(i*2+k,o.matrix)}f.X=X;f.Z=Z})
     wings.instanceMatrix.needsUpdate=true
   })
 }
 return {signal,crew}
}
