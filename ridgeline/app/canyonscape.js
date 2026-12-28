// Draws Red Rock Canyon Run: a canyon as a film crew would build it for RC cars,
// with a mining town, a river, a mine, a trestle, geysers and a wooden train. The
// road, its edges and what is solid come from canyonprix.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {follow} from './lighting.js'
import {festoon,halos} from './evening.js'
import {density} from './weather.js'
import {drawDebris} from './debris.js'
import {whenScanned,stand} from './scans.js'
import {made,standKit} from './desertkit.js'
import {openLarder} from './larder.js'
import {airClock} from './clutter.js'
import {trafficCone} from './pantry.js'
import {split} from './cull.js'
import {trackKit,curve,puffs} from './trackkit.js'
import {dig,billboard,oreTrain,eagles} from './canyonprops.js'
import {twinFalls,express,ropeway,slot,levelCrossing,oreCart,geyser,gratings,gallows,oreBucket,sheriff,stampMill,stamps} from './canyonmarvels.js'
import {layout,sections,pillar,mine,trestle,river,stream,lake,bank,gorge,gate,narrows,railway,crossing,grates} from './canyonprix.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round,atan2,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const {path,length,bounds,near,level,beside}=layout,n=path.length
const SCANS='scans-desert.bin'
// The trestle stands on posts, so the ground runs on beneath it.
const raised=d=>ease((d-trestle.from-6)/8)*ease((trestle.to-6-d)/8)
export function terrain(x,z){
 const s=near(x,z),land=layout.land(x,z)
 if(!s)return land
 const {p,off}=s,on=raised(p.distance),wall=off>0?p.right:p.left,over=abs(off)-wall
 if(over<.4){const y=level(p,clamp(off,-p.left,p.right))-.55;return y+(min(land,y)-y)*on}
 return land+(layout.ground(x,z)-land)*(1-on)
}

export function* canyonSteps(loose){
 const scene=new T.Scene(),kit=trackKit(scene,layout,{seed:271,margin:2.4,cell:88}),clock={value:0},moving=[]
 const {rand,paint,mat,add,put,wooden,box,cylinder,lathe,rod,tube,piece,flush,strip,show,many,road,claim,free,carton}=kit
 const C=(...a)=>new T.Color(...a),tone=C(),mix=C(),dummy=new T.Object3D();dummy.rotation.order='YXZ'
 let allPlaced;const placed=new Promise(r=>{allPlaced=r})

 // ---- Late sun over the canyon: a painted sky, warm light and blue-violet shade ------------
 const light=sunset({scene,paint,rand})
 yield

 // ---- Rock: three tones in broad bands, as if cut from painted foam -------------------------
 // One picture is 64 units high, and all rock takes its bands from its height.
 const HIGH=64,bands=[[0,'#814334'],[7,'#a85f42'],[13,'#c7895d'],[17,'#9a533c'],[26,'#b46c48'],[33,'#d3a273'],[36,'#a45c45'],[45,'#c07a51'],[53,'#834638'],[58,'#b16a48']]
 const strata=paint(1024,1024,(c,w,h)=>{
   const y=v=>h-v/HIGH*h,edge=(v,k)=>x=>y(v)+9*sin(x/w*2*PI*2+k)+5*sin(x/w*2*PI*5+k*3)
   bands.forEach(([v,color],i)=>{
     const top=edge(bands[i+1]?.[0]??HIGH+2,i+1),foot=edge(v,i)
     c.fillStyle=color;c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,foot(x)+2);for(let x=w;x>=0;x-=16)c.lineTo(x,top(x));c.fill()
     // A pale lip along the top of each band and soft shade under the next.
     c.lineWidth=7;c.strokeStyle='#ffd9a838';c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,top(x)+5);c.stroke()
     c.lineWidth=16;c.strokeStyle='#4a1c2424';c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,foot(x)-9);c.stroke()
   })
   // Water stains and a few wide cracks.
   for(let i=0;i<34;i++){const x=rand()*w,v=rand()*h,long=60+rand()*200,wide=8+rand()*26;c.fillStyle=i%3?'#5a22261c':'#ffe2b41c';c.beginPath();c.moveTo(x-wide,v);c.quadraticCurveTo(x-wide*.3,v+long*.5,x,v+long);c.quadraticCurveTo(x+wide*.3,v+long*.5,x+wide,v);c.fill()}
 })
 const stone=mat(0xffffff,{map:strata,roughness:.92,side:T.DoubleSide})
 // Rings of points from bottom to top, [[outward, height], ...], round a closed line.
 // `at(k)` gives the place and the way out for k from 0 to 1.
 function cliff(at,rows,K,{wild=1,close=true,seed=0,lid=false}={}){
   const pos=[],uv=[],idx=[],W=K+1
   let along=0,last=null
   for(let k=0;k<=K;k++){
     const t=k/K,{x,z,nx,nz,high=1}=at(t);if(last)along+=hypot(x-last[0],z-last[1]);last=[x,z]
     const a=t*2*PI,rib=wild*(1.5*abs(sin(a*7+seed+1.3*sin(a*3)))+.9*sin(a*17+seed*2))
     // A flat top is smooth: the folds of the sides end at its rim.
     rows.forEach(([out,y],r)=>{const calm=lid?[0,.4][rows.length-1-r]??1:1,o=out+calm*(rib*(1-r/rows.length*.35)*(r?1:1.15)+wild*.5*sin(r*2.4+a*9));pos.push(x+nx*o,y*(r?high:1)+(r>1?wild*.5*sin(a*11+r):0),z+nz*o)})
     along+=0;for(let r=0;r<rows.length;r++)uv.push(along/70,pos[(k*rows.length+r)*3+1]/HIGH+.02*seed)
   }
   const R=rows.length;for(let k=0;k<K;k++)for(let r=0;r+1<R;r++){const a=k*R+r;idx.push(a,a+1,a+R+1,a,a+R+1,a+R)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
   return toCreasedNormals(g,.55)
 }
 // A mesa that stands free: steps in from ledge to ledge, flat on top.
 const profile=(h,r)=>[[r*.1,-3],[r*.05,h*.12],[-r*.02,h*.3],[-r*.13,h*.32],[-r*.16,h*.6],[-r*.3,h*.63],[-r*.33,h*.95],[-r*.38,h],[-r*.8,h+.6],[-r*.99,h+.8]]
 const mesa=(x,y,z,rx,rz,h,{seed=x*.3+z*.7,K=40,wild=1}={})=>cliff(t=>{const a=-t*2*PI;return {x:x+cos(a)*rx,z:z+sin(a)*rz,nx:cos(a)*rx/max(rx,rz),nz:sin(a)*rz/max(rx,rz)}},profile(h,max(rx,rz)).map(([o,v])=>[o,v+y]),K,{seed,lid:true,wild:wild*min(1,rx/9)})
 {
   // The wall of the canyon all the way round, higher in some places.
   const X0=bounds.x0-3,X1=bounds.x1+3,Z0=bounds.z0-3,Z1=bounds.z1+3,r=34,W=X1-X0-2*r,D=Z1-Z0-2*r,arc=r*PI/2,all=2*(W+D)+4*arc
   const at=t=>{
     let s=t*all;const high=.86+.2*sin(t*2*PI*3+1)+.12*sin(t*2*PI*7)
     for(const [cx,cz,ux,uz,L,a0] of [[X0+r,Z0,1,0,W,-PI/2],[X1,Z0+r,0,1,D,0],[X1-r,Z1,-1,0,W,PI/2],[X0,Z1-r,0,-1,D,PI]]){
       if(s<=L)return {x:cx+ux*s,z:cz+uz*s,nx:uz,nz:-ux,high}
       s-=L
       if(s<=arc){const a=a0+s/r,mx=cx+ux*L-uz*r,mz=cz+uz*L+ux*r;return {x:mx+cos(a)*r,z:mz+sin(a)*r,nx:cos(a),nz:sin(a),high}}
       s-=arc
     }
     return {x:X0+r,z:Z0,nx:0,nz:-1,high}
   }
   const g=cliff(at,[[1,-14],[2,2],[2.6,10],[5.4,11],[6.2,24],[10,25.4],[11,38],[15,39],[16,47],[19,48.5],[60,49]],230,{wild:1.7,seed:2})
   show(g,stone,{cut:false})
   // Farther mesas, which the haze takes back step by step.
   const far=[[-250,-160,60,80],[-120,-270,80,95],[60,-250,50,120],[220,-210,90,84],[290,-40,60,104],[250,150,80,76],[90,280,70,92],[-90,260,60,110],[-250,130,70,88]].map(([x,z,r,h])=>mesa(x,0,z,r,r*.8,h,{K:30,wild:2.4}))
   const o=new T.Mesh(mergeGeometries(far),stone);scene.add(o)
 }
 yield

 // ---- The land -------------------------------------------------------------------------------
 const soil=kit.soil(),sandy=C(0xc98a52),warm=C(0xb5683c),pale=C(0xddae74),wetland=C(0x8a5a3c),crust=C(0xe6cba0),wave=(x,z)=>.5+.5*sin(x*.11+2*sin(z*.08))*cos(z*.15)
 const steps=bands.map(([v,c])=>[v,C(c)]),layer=y=>{const v=((y+16)%HIGH+HIGH)%HIGH;return steps.findLast(s=>s[0]<=v)[1]}
 const basin=(x,z)=>1-ease((hypot(x+84,(z-2)*1.15)-20)/9)
 {
   const pad=14,CELL=1.5,x0=bounds.x0-pad,z0=bounds.z0-pad,nx=round((bounds.x1-bounds.x0+2*pad)/CELL),nz=round((bounds.z1-bounds.z0+2*pad)/CELL)
   const g=new T.PlaneGeometry(1,1,nx,nz),P=g.attributes.position,uv=g.attributes.uv,col=new Float32Array(P.count*3),H=new Float32Array(P.count)
   for(let j=0,i=0;j<=nz;j++){
     if(j%30===0)yield
     for(let k=0;k<=nx;k++,i++){const x=x0+k*CELL,z=z0+j*CELL;H[i]=terrain(x,z);P.setXYZ(i,x,H[i],z);uv.setXY(i,x/19,z/19)}
   }
   for(let j=0,i=0;j<=nz;j++)for(let k=0;k<=nx;k++,i++){
     const x=x0+k*CELL,z=z0+j*CELL,y=H[i],steep=hypot((H[i+(k<nx)]-H[i-(k>0)])/(2*CELL),(H[i+(j<nz)*(nx+1)]-H[i-(j>0)*(nx+1)])/(2*CELL))
     tone.copy(sandy).lerp(warm,.75*wave(x,z)).lerp(pale,.6*ease(wave(z*1.3,x)*2-1))
     // Where it falls away the layers show.
     tone.lerp(layer(y+.8*sin(x*.2+z*.13)),ease((steep-.32)/.3))
     tone.lerp(wetland,.8*ease((1.5-bank(x,z))/4)*ease((3-y)/2)).lerp(crust,.8*basin(x,z))
     tone.multiplyScalar(.96+.06*rand()).toArray(col,i*3)
   }
   g.setAttribute('color',new T.BufferAttribute(col,3))
   g.computeVertexNormals()
   if(g.attributes.normal.getY(0)<0){const I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,a)}g.computeVertexNormals()}
   show(g,soil,{cast:true})
 }
 yield

 // ---- Road ------------------------------------------------------------------------------------
 const lean=Array.from({length:n},(_,i)=>{let t=0;for(let k=-46;k<=46;k+=2)t+=path[(i+k+n)%n].turn;return clamp(t/47*120,-1,1)})
 const quick=p=>clamp(lean[p.i]*(p.half-3.4),p.lo+2.6,p.hi-2.6)
 const dirt=(base,bright,dark)=>(p,off)=>{
   const x=p.x-p.dz*off,z=p.z+p.dx*off,line=exp(-(((off-quick(p))/3.4)**2)),rim=ease((abs(off)/p.half-.62)/.38)
   return tone.copy(base).lerp(bright,.5*wave(x*1.7,z*1.4)+.5*rim).lerp(dark,.5*line)
 }
 // Slickrock: long flowing layers, worn smooth.
 const slick=mat(0xffffff,{roughness:.7,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#ac6a4c';c.fillRect(0,0,w,h)
   const flow=(y,x)=>y+46*sin(x/w*2*PI+y*.004)+18*sin(x/w*4*PI+y*.011)
   for(let i=0;i<13;i++){const y0=(i+rand()*.5)*h/13,wide=16+rand()*44;for(const D of [-h,0,h]){c.fillStyle=['#96523a70','#cd946c70','#84463650','#dcb08850'][i%4];c.beginPath();for(let x=-8;x<=w+8;x+=16)c.lineTo(x,flow(y0,x)+D);for(let x=w+8;x>=-8;x-=16)c.lineTo(x,flow(y0,x)+D+wide*(.6+.4*sin(x/w*2*PI*2+i)));c.fill()}}
   for(let i=0;i<20;i++){const x=rand()*w,y=rand()*h,r=5+rand()*13;c.fillStyle='#7d382838';c.beginPath();c.ellipse(x+3,y+4,r*1.5,r,.3,0,7);c.fill();c.fillStyle='#e9b78640';c.beginPath();c.ellipse(x,y,r*1.4,r*.9,.3,0,7);c.fill()}
 })})
 // Pebbles in the ford, seen through a hand of water.
 const ford=mat(0xffffff,{roughness:.8,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#8c6a4c';c.fillRect(0,0,w,h)
   for(let i=0;i<150;i++){const x=rand()*w,y=rand()*h,r=16+rand()*34,a=rand()*3;for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h]){c.fillStyle='#4c352c48';c.beginPath();c.ellipse(X+6,Y+8,r*1.08,r*.8,a,0,7);c.fill();c.fillStyle=['#a5815e','#92725a','#b8946c','#7f6a60','#a06a4c'][i%5];c.beginPath();c.ellipse(X,Y,r,r*.74,a,0,7);c.fill();c.fillStyle='#ffe8c426';c.beginPath();c.ellipse(X-r*.2,Y-r*.2,r*.6,r*.4,a,0,7);c.fill()}}
 })})
 // Geyser crust: scales of lime with ochre and turquoise in the seams.
 const lime=mat(0xffffff,{roughness:.86,vertexColors:true,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#c9ad80';c.fillRect(0,0,w,h)
   for(let i=0;i<46;i++){const x=rand()*w,y=rand()*h,r=50+rand()*90,k=rand()*7;for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h])for(const [s,color] of [[1.12,i%4?'#c98a4a50':'#5fa39a58'],[1,i%2?'#d3b98f':'#c4a477']]){c.fillStyle=color;c.beginPath();for(let a=0;a<6.28;a+=.2)c.lineTo(X+cos(a)*r*s*(1+.12*sin(a*3+k)),Y+sin(a)*r*.8*s*(1+.1*sin(a*4+k)));c.fill()}}
 })})
 const decking=mat(0xffffff,{roughness:.66,vertexColors:true,map:paint(1024,1024,(c,w,h)=>{
   for(let i=0;i<8;i++){
     const x=i*w/8,b=w/8,k=rand()*7;c.save();c.beginPath();c.rect(x,0,b,h);c.clip();c.fillStyle=['#a06c3c','#8f5e33','#ad7845'][i%3];c.fillRect(x,0,b,h)
     for(let j=0;j<7;j++){const u=x+(j+.5)*b/7;c.strokeStyle=j%2?'#5a311648':'#dca96a40';c.lineWidth=4+rand()*6;c.beginPath();for(let y=-8;y<=h+8;y+=12)c.lineTo(u+8*sin(y*2*PI/h+k+j*.4),y);c.stroke()}
     c.restore();c.fillStyle='#2e170cc0';c.fillRect(x-4,0,8,h);c.fillStyle='#3a2015a0';for(const v of [.12,.38,.62,.88])for(const u of [.2,.8]){c.beginPath();c.arc(x+u*b,v*h,6,0,7);c.fill()}
   }
 })})
 const spring=[0x4fb0a8,0x9cc9a0,0xf0c463,0xe08a4a,0xfff4e4].map(c=>C(c));spring.at=[.02,.1,.2,.34,.52]
 const surfaces={dust:soil,mine:soil,rock:slick,wet:ford,salt:lime,timber:decking}
 const tones={dust:dirt(C(0xc98d55),C(0xe0b47c),C(0x9a5f38)),mine:dirt(C(0x8a5a3c),C(0xa8754e),C(0x5f3a28)),salt:(p,o)=>{
   // Rings of color as round a hot spring: turquoise at the inside, then gold and rust.
   const t=(p.half-o)/(2*p.half)+.045*sin(p.distance*.21)+.03*sin(p.distance*.53+o*.4),k=ease(min(p.distance-622,710-p.distance)/12)
   tone.copy(spring[4]);for(let i=0;i<4;i++)if(t<spring.at[i+1]){tone.copy(spring[i]).lerp(spring[i+1],ease((t-spring.at[i])/(spring.at[i+1]-spring.at[i])));break}
   return tone.lerp(mix.setScalar(1),1-k)
 },timber:(p,o,d)=>tone.setScalar(.8+.3*((floor(d/2.7)*.618)%1))}
 const uvs={timber:(o,d)=>[d/2.7/8,o/26+.5],rock:(o,d)=>[o/22,d/22],wet:(o,d)=>[o/20,d/20],salt:(o,d)=>[o/22,d/22]}
 const ends=sections.map((s,i)=>[s[0],sections[i+1]?.[0]??length,s[3]])
 const laid=ends.flatMap(([a,b,kind])=>{if(kind!=='timber')return [[a,b,kind]];const list=[];for(const [from,to] of grates){list.push([a,from,kind]);a=to}return [...list,[a,b,kind]]})
 for(const [d0,d1,kind] of laid)show(strip(d0,d1,tones[kind]&&kind!=='timber'?22:12,(p,t)=>{const o=(t*2-1)*(p.half+.1);return [o,road(p,o,.016)]},uvs[kind]??((o,d)=>[o/15,d/15]),{tone:tones[kind]??null}),surfaces[kind],{cut:false})
 // Ruts of a hundred races on the quick line.
 {
   const ruts=paint(256,1024,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#2a160800');g.addColorStop(.3,'#2a160830');g.addColorStop(.7,'#2a160830');g.addColorStop(1,'#2a160800');c.fillStyle=g;c.fillRect(0,0,w,h)
     for(let i=0;i<13;i++){const x=24+rand()*(w-92),a=.05+rand()*.09,k=rand()*7;c.strokeStyle='rgba(34,14,8,'+a*1.3+')';c.lineWidth=13;for(const u of [7,43]){c.beginPath();for(let y=-16;y<=h+16;y+=16)c.lineTo(x+u+10*sin(y/h*2*PI+k),y);c.stroke()}}
   })
   const worn=mat(0xffffff,{map:ruts,transparent:true,opacity:.75,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1})
   for(const [a,b] of [[0,river.from],...[river.to+2,...grates.flat(),length].reduce((l,d,i,all)=>i%2?[...l,[all[i-1],d]]:l,[])])show(strip(a,b,6,(p,t)=>{const o=quick(p)+(t-.5)*7;return [o,road(p,o,.03)]},(o,d,t)=>[t,d/30]),worn,{order:1,cut:false})
   // Chalk along both edges.
   const chalk=mat(0xffffff,{transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,map:paint(128,1024,(c,w,h)=>{
     c.clearRect(0,0,w,h);for(let i=0;i<9000;i++){const x=w/2+(rand()+rand()+rand()-1.5)*w*.5,y=rand()*h;c.fillStyle='rgba(250,240,218,'+(.3+rand()*.6)*(.6+.4*sin(y/h*6*PI+1))+')';c.beginPath();c.arc(x,y,1+rand()*3.4,0,7);c.fill()}
   })})
   for(const s of [-1,1])for(const [a,b] of layout.closed(layout.path,s,.4))show(strip(layout.path[a].distance,b===layout.path.length-1?length:layout.path[b].distance,2,(p,t)=>{const o=s*(p.half-.35)+(t-.5)*.8;return [o,road(p,o,.036)]},(o,d,t)=>[t,d/9]),chalk,{order:1,cut:false})
   kit.grid({chalk:mat(0xfaf0da,{roughness:1,transparent:true,opacity:.85})})
 }
 for(const s of [-1,1])show(strip(0,length,3,(p,t)=>{const k=s>0?t:1-t,o=s*(p.half+.05+k*((s>0?p.right:p.left)-p.half+.4));return [o,road(p,clamp(o,-p.left,p.right),.02+.16*sin(PI*min(1,k*1.4)))]},(o,d)=>[o/9,d/9],{tone:(p,o)=>tone.copy(pale).lerp(warm,.6*wave(o*3+p.x,p.z))}),soil,{cut:false})
 const timber=[0x8a5d36,0x74492a,0x9c7044].map(c=>wooden(c)),board=[0xc48f55,0xb07c46].map(c=>wooden(c))
 for(const [d] of ends.slice(1))if(d!==sections[4][0])show(strip(d-.7,d+.7,10,(p,t)=>{const o=(t*2-1)*(p.half+.2);return [o,road(p,o,.09)]},(o,d,t)=>[.03+(d%1.4)/1.4*.1,o/24]),timber[1],{cut:false})
 for(const [from,lip,,lo,hi] of layout.kickers)show(strip(from,lip+1,18,(p,t)=>{const o=lo-.5+t*(hi-lo+1);return [o,road(p,o,.03)+level(p,o)-road(p,o)]},(o,d,t)=>[t,(d-from)/(lip-from)]),kit.plywood({sheets:1}),{cast:true,cut:false})
 for(const [from,lip] of layout.ramps){
   const half=beside(lip-3).p.half
   show(strip(from-1,lip,16,(p,t)=>{const o=(t*2-1)*(half-.5);return [o,road(p,o,.1)]},(o,d,t)=>[t,(d-from+1)/(lip-from+1)]),kit.plywood({sheets:3}),{cut:false})
 }
 yield

 // ---- Barrier: straw bales in the bends, drain pipe on the straights, rails on the trestle -----
 const onTrestle=d=>d>trestle.from+2&&d<trestle.to-2,inMine=d=>d>mine.from-2&&d<mine.to+2
 {
   const straw=paint(512,256,(c,w,h)=>{
     c.fillStyle='#d3a24c';c.fillRect(0,0,w,h)
     for(let i=0;i<420;i++){c.strokeStyle=['#f0cf7e70','#a8742c60','#e8bf6670'][i%3];c.lineWidth=2+rand()*4;const x=rand()*w,y=rand()*h,a=(rand()-.5)*.5,l=30+rand()*70;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(a)*l,y+sin(a)*l);c.stroke()}
     // Two turns of twine.
     for(const x of [.27,.73]){c.fillStyle='#7a4a2440';c.fillRect(x*w-13,0,26,h);c.fillStyle='#e0602a';c.fillRect(x*w-6,0,12,h)}
   })
   const bale=new RoundedBoxGeometry(1.35,1.5,2.86,1,.2).translate(0,.75,0),uv=bale.attributes.uv,P=bale.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,P.getZ(i)/2.9+.5,(P.getY(i)+P.getX(i))/2.9)
   const bales=[],shades=[],pipes=[]
   for(const s of [-1,1]){
     let grow=1
     for(let d=1.5;d<length-1;d+=3.02/grow){
       const {p}=beside(d);grow=max(.4,1-s*p.turn*((s>0?p.right:p.left)+.7));if(layout.open(p,s,.4)||onTrestle(d)||abs(d-crossing.at)<2.4||d>narrows.from+3&&d<narrows.to-3)continue
       const wall=s*(s>0?p.right:p.left),q=beside(d,wall+s*.72),y=level(p,wall),fall=atan2(level(beside(d+1.4).p,wall)-level(beside(d-1.4).p,wall),2.8)
       if(abs(lean[p.i])>.28||d>length-20||d<12||inMine(d)){
         dummy.position.set(q.x,y-.06,q.z);dummy.rotation.set(fall,q.turn+.06*sin(d*7),.03*sin(d*3));dummy.updateMatrix();bales.push(dummy.matrix.clone());shades.push(C().setScalar(.88+.2*rand()))
       }else pipes.push([q,y,fall,d])
     }
   }
   many(bale,mat(0xffffff,{map:straw,roughness:.95}),bales,{colors:shades,cell:100});kit.drains(pipes)
 }
 // ---- The trestle: bents of heavy timber down to the floor of the gorge -------------------------
 {
   const pale=wooden(0xb07a48,.8),stands=s=>layout.closed(path,s,.4).map(([a,b])=>[max(trestle.from,path[a].distance),min(trestle.to,path[b].distance)]).filter(([a,b])=>b-a>4)
   for(const s of [-1,1]){
     const wall=p=>s>0?p.right:p.left
     // Open where the tunnel leaves and comes back.
     for(const [y0,y1,out,wide,m] of [[-1.3,.1,.5,.4,timber[1]],[1.5,1.9,.04,.5,pale],[.6,.95,.04,.26,pale]])for(const [from,to] of stands(s))show(strip(from,to,4,(p,t)=>{const i=round(t*4),o=wall(p)+out+[0,0,wide,wide,0][i],y=road(p,s*wall(p));return [s*o,y+[y0,y1,y1,y0,y0][i]]},(o,d,t)=>[(5.1+t*.8)/8,d/24],{step:2}),Object.assign(m.clone(),{side:T.DoubleSide,onBeforeCompile:m.onBeforeCompile,customProgramCacheKey:m.customProgramCacheKey}),{cast:true})
     for(let d=trestle.from+2;d<trestle.to-1;d+=4){const {p}=beside(d);if(layout.open(p,s,.4)||s<0&&d>612)continue;const q=beside(d,s*(wall(p)+.62)),y=road(p,s*wall(p));box(timber[0],q.x,y+.6,q.z,.6,3.1,.6,.05,0,q.turn);cylinder(pale,q.x,y+2.2,q.z,.45,.14,4)}
   }
   for(let d=trestle.from+7,i=0;d<trestle.to-5;d+=7.2,i++){
     const {p}=beside(d),w=p.left+1,e=p.right+1,yl=road(p,-p.left)-1,yr=road(p,p.right)-1
     {const a=beside(d,-w),b=beside(d,e);rod(timber[1],[a.x,yl-.9,a.z],[b.x,yr-.9,b.z],.6,.6,10)}
     const legs=[-w+1,-w*.36,e*.36,e-1].map(o=>{const splay=o*1.22,q=beside(d,splay),a=beside(d,o),foot=terrain(q.x,q.z)-.6,top=yl+(yr-yl)*(o+w)/(w+e)-.4;if(top-foot>1.5)rod(timber[i%2?0:2],[q.x,foot,q.z],[a.x,top,a.z],.62,.5,8);return [q,a,foot,top]})
     // Cross braces, in two storeys where it is high.
     const [L,,,R]=legs,mixed=(leg,t)=>[leg[0].x+(leg[1].x-leg[0].x)*t,leg[2]+(leg[3]-leg[2])*t,leg[0].z+(leg[1].z-leg[0].z)*t],deep=min(L[3]-L[2],R[3]-R[2])
     if(deep>5)for(const [a,b] of deep>11?[[.08,.5],[.52,.94]]:[[.1,.92]]){rod(timber[1],mixed(L,a),mixed(R,b),.26,.26,6);rod(timber[1],mixed(R,a),mixed(L,b),.26,.26,6);rod(timber[0],mixed(L,b),mixed(R,b),.32,.32,6)}
   }
 }
 yield

 // ---- Water: the river, the lake and the fall ----------------------------------------------------
 const flowing=paint(512,512,(c,w,h)=>{
   c.fillStyle='#3f9c9c';c.fillRect(0,0,w,h)
   const wrap=draw=>{for(const x of [-w,0,w])for(const y of [-h,0,h]){c.save();c.translate(x,y);draw();c.restore()}}
   for(let i=0;i<16;i++){const x=rand()*w,y=rand()*h,r=30+rand()*60;wrap(()=>{c.fillStyle=i%2?'#2f838b60':'#62b8ac50';c.beginPath();c.ellipse(x,y,r*.5,r*1.5,0,0,7);c.fill()})}
   for(let i=0;i<30;i++){const x=rand()*w,y=rand()*h,l=40+rand()*90,b=rand()*16-8;wrap(()=>{c.strokeStyle='#d8f2e4'+(i%3?'50':'90');c.lineCap='round';c.lineWidth=3+rand()*4;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+b,y+l/2,x,y+l);c.stroke()})}
 })
 const water=mat(0xffffff,{map:flowing,transparent:true,opacity:.72,roughness:.34,depthWrite:false}),falls=paint(256,512,(c,w,h)=>{
   // Long white strands over blue, with a torn edge; it repeats from top to bottom.
   const edge=(y,s)=>w*(.07+.03*sin(y/h*2*PI*3+s)+.022*sin(y/h*2*PI*8+s*2)),band=(color,k)=>{c.fillStyle=color;c.beginPath();for(let y=0;y<=h;y+=4)c.lineTo(edge(y,1)+k,y);for(let y=h;y>=0;y-=4)c.lineTo(w-edge(y,4)-k,y);c.fill()}
   c.clearRect(0,0,w,h);band('#f4fff8',0);band('#8fd6d2',9);band('#55b3b8',20)
   for(let i=0;i<46;i++){const x=w*(.13+.74*rand()),y=rand()*h,l=90+rand()*230,b=rand()*10-5;c.lineCap='round';c.lineWidth=3+rand()*9;c.strokeStyle=['#f4fff8','#a9e2dc','#3f98a6','#d3f3ea'][i%4];for(const Y of [y-h,y,y+h]){c.beginPath();c.moveTo(x,Y);c.quadraticCurveTo(x+b,Y+l/2,x,Y+l);c.stroke()}}
 }),fall=mat(0xffffff,{map:falls,alphaTest:.5,roughness:.4,side:T.DoubleSide,emissive:0x9fd8d0,emissiveIntensity:.12})
 {
   // One level sheet over everything lower than the river; it drifts toward the lake.
   const CELL=4,pos=[],uv=[],idx=[],at=new Map(),[ax,az]=stream[0],L=hypot(lake.x-ax,lake.z-az),ux=(lake.x-ax)/L,uz=(lake.z-az)/L
   const corner=(x,z)=>{const key=x+','+z;if(!at.has(key)){at.set(key,pos.length/3);pos.push(x,river.level,z);uv.push((x*uz-z*ux)/26,-(x*ux+z*uz)/30)}return at.get(key)}
   for(let x=-28;x<128;x+=CELL)for(let z=-132;z<84;z+=CELL){
     if(bank(x+2,z+2)>27||gorge(x+2,z+2)>.03||min(terrain(x,z),terrain(x+CELL,z),terrain(x,z+CELL),terrain(x+CELL,z+CELL),terrain(x+2,z+2))>river.level+.3)continue
     const p=corner(x,z),q=corner(x+CELL,z),r=corner(x,z+CELL),t=corner(x+CELL,z+CELL);idx.push(p,r,q,q,r,t)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
   show(g,water,{order:2})
   // White water at the bottom of the gorge, far below the trestle.
   show(strip(trestle.from+6,trestle.to-6,6,(p,t,d)=>[(t-.5)*17+4*sin(d*.09),-7.4+.12*sin(d*.7+t*9)],(o,d)=>[o/20,-d/22]),water,{order:2,cut:false})
   // It comes over the wall behind the river's first bend.
   const w=new T.PlaneGeometry(13,44,8,16),p=w.attributes.position,q=w.attributes.uv;for(let i=0;i<p.count;i++){const v=q.getY(i),out=5*(1-v)**1.6;p.setXYZ(i,p.getX(i)*(1.12-.2*v),v*42-.4,out+.7*sin(p.getX(i)*1.1));q.setXY(i,q.getX(i),v*1.6)}
   w.computeVertexNormals();w.translate(stream[0][0],0,bounds.z0-1.5);const o=new T.Mesh(w,fall);scene.add(o)
   // The rock it has cut through stands on both sides, and boulders lie at its foot.
   for(const s of [-1,1]){add(mesa(stream[0][0]+s*9.6,-1,bounds.z0+1,4.2,4.6,33+5*s,{wild:.9,seed:3+s}),stone);add(mesa(stream[0][0]+s*7.4,-1.4,bounds.z0+7,2.6,2.3,5+s,{wild:.7,seed:8+s}),stone)}
   for(const s of [-1,1])add(mesa(stream[0][0]+s*13,-2,bounds.z0+1,7,5,s>0?17:12,{K:18}),stone)
 }
 // Foam where the water meets the road.
 {
   const froth=mat(0xffffff,{transparent:true,opacity:.8,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,map:paint(512,128,(c,w,h)=>{c.clearRect(0,0,w,h);for(let i=0;i<260;i++){const x=rand()*w,y=h/2+(rand()+rand()-1)*h*.34+9*sin(x/w*2*PI*3),r=3+rand()*9;c.fillStyle='rgba(240,250,244,'+(.25+rand()*.5)+')';for(const X of [x-w,x,x+w]){c.beginPath();c.ellipse(X,y,r*1.6,r,0,0,7);c.fill()}}})})
   // The road leans, so the edge of the water is looked up for every line along it.
   const mid=(river.from+river.to)/2
   for(const way of [-1,1]){
     const pos=[],uv=[],idx=[],K=24
     for(let k=0;k<=K;k++){
       const t=k/K*2-1;let d=mid;while(abs(d-mid)<40){const {p}=beside(d);if(road(p,t*p.half)>river.level)break;d+=way*.25}
       for(const s of [-1,1]){const {p}=beside(d+s*.9),o=t*p.half,v=beside(d+s*.9,o);pos.push(v.x,max(river.level+.03,road(p,o,.03)),v.z);uv.push(o/9,s/2+.5)}
     }
     for(let k=0;k<K;k++){const a=k*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals()}
     show(g,froth,{order:3})
   }
 }
 const spray=puffs({scene,paint}),mist=spray(90,{color:0xe6f6f0,opacity:.32})
 moving.push(t=>{flowing.offset.y=t*.11;falls.offset.y=t*.75;mist.each((i,put)=>{const f=(t*.35+i*.618)%1,a=i*2.4;put(stream[0][0]+cos(a)*(3+7*f)*(.4+i%5*.18),1+6*f*(1-f*.4)+i%3,bounds.z0+7+sin(a)*3+5*f,2.5+5*f,(1-f)*min(1,f*6))})})

 // ---- Lost Mine: the road goes through a hill, round a pillar of rock -------------------------------
 const lanterns=[]
 {
   const W=p=>max(p.left,p.right)+1.7,HI=12.6
   const inner=[[-1,-.6],[-1,5],[-.93,8.4],[-.66,11.4],[-.3,HI],[.3,HI],[.66,11.4],[.93,8.4],[1,5],[1,-.6]]
   const outer=[[-9,-8],[-8,3],[-6.4,4],[-6,12],[-3,13.2],[-2.4,19],[3,20.4],[-3,20.4],[2.4,19],[3,13.2],[6,12],[6.4,4],[8,3],[9,-8]]
   const at=(d,k,out)=>{const {p}=beside(d),w=W(p),m=(p.right-p.left)/2;let o,y;if(out){const [a,b]=outer[k],s=k<7?-1:1;o=s<0?-w+a:w+a;y=b+.8*sin(d*.23+k)}else{const [a,b]=inner[k];o=a*w;y=b}return [beside(d,o+m*0),p.lift+y]}
   const sheet=(rows,out,flip)=>{
     const pos=[],uv=[],idx=[],ds=[];for(let d=mine.from;d<=mine.to+.01;d+=4)ds.push(d)
     ds.forEach(d=>{for(let k=0;k<rows;k++){const [q,y]=at(d,k,out),r=out&&d>mine.from&&d<mine.to?1.1*sin(d*.7+k*2):0;pos.push(q.x+q.dz*0+r*.6,y,q.z+r);uv.push(d/70+k*.03,y/HIGH)}})
     for(let i=0;i+1<ds.length;i++)for(let k=0;k+1<rows;k++){const a=i*rows+k,t=[a,a+1,a+rows+1,a,a+rows+1,a+rows];idx.push(...flip?[t[0],t[2],t[1],t[3],t[5],t[4]]:t)}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return toCreasedNormals(g,.6)
   }
   const dark=mat(0x9a6a62,{map:strata,roughness:.95,side:T.DoubleSide})
   for(const [g,m] of [[sheet(outer.length,true),stone],[sheet(inner.length,false,true),dark]]){const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o)}
   for(const [d,s] of [[mine.from,1],[mine.to,-1]]){
     // The face of the hill with the way in, framed in timber.
     const q=beside(d),{p}=q,w=W(p),shape=new T.Shape(outer.map(([a,b],k)=>new T.Vector2(k<7?-w+a:w+a,b+.8*sin(d*.23+k)))),hole=new T.Path(inner.map(([a,b])=>new T.Vector2(a*w,b)));shape.holes.push(hole)
     const g=new T.ShapeGeometry(shape),uv=g.attributes.uv,P=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,P.getX(i)/70,(P.getY(i)+p.lift)/HIGH)
     add(g,stone,q.x,p.lift,q.z,0,q.turn)
     const post=(a,b,r)=>{const A=beside(d-s*.5,a[0]),B=beside(d-s*.5,b[0]);rod(timber[0],[A.x,p.lift+a[1],A.z],[B.x,p.lift+b[1],B.z],r,r,8)}
     for(const k of [-1,1]){post([k*(w-.2),-1],[k*(w-.6),10.4],.75);post([k*(w-.6),7.6],[k*(w-4.6),11.2],.42)}
     post([-w-1.6,10.8],[w+1.6,10.8],.8)
     for(const k of [-1,1]){const l=beside(d-s*1.6,k*(w-1.6));lanterns.push([l.x,p.lift+8.4,l.z])}
     if(s>0){
       const sign=mat(0xffffff,{roughness:.8,map:paint(1024,256,(c,W,H)=>{planked(c,W,H,rand,['#9a6636','#8a5a2e','#a8743f']);c.fillStyle='#ffe2ae';c.textAlign='center';c.textBaseline='middle';c.font='800 170px B, sans-serif';c.fillText('LOST MINE',W/2,H/2+8,W-120)})}),b=beside(d-1.5,0)
       box(timber[1],b.x,p.lift+13.4,b.z,15,3.9,.5,.06,0,b.turn);const f=beside(d-1.8,0);add(new T.PlaneGeometry(14.6,3.6),sign,f.x,p.lift+13.4,f.z,0,b.turn)
     }
   }
   // Frames of timber inside, and lamps between them.
   for(let d=mine.from+9;d<mine.to-5;d+=11){const {p}=beside(d),w=W(p)-.5;for(const k of [-1,1]){const a=beside(d,k*w),b=beside(d,k*(w-1));rod(timber[1],[a.x,p.lift-.5,a.z],[b.x,p.lift+10.6,b.z],.5,.46,8)}const a=beside(d,-w),b=beside(d,w);rod(timber[0],[a.x,p.lift+10.6,a.z],[b.x,p.lift+10.6,b.z],.5,.5,8)}
   for(let d=mine.from+14,i=0;d<mine.to-4;d+=11,i++){const {p}=beside(d);for(const k of [-1,1]){const l=beside(d,k*(W(p)-3.4));lanterns.push([l.x,p.lift+9,l.z])}}
   // The pillar, with ore that glows.
   const mid=(pillar.from+pillar.to)/2,c=beside(mid),long=(pillar.to-pillar.from)/2+1
   const S=72,g=new T.CylinderGeometry(1,1,1,S,26,true),P=g.attributes.position,uv=g.attributes.uv,N=g.attributes.normal
   for(let i=0;i<P.count;i++){const v=P.getY(i)+.5,a=atan2(P.getZ(i),P.getX(i)),r=(.86+.32*abs(2*v-1)**2.2)*(1+.07*sin(a*5+v*9)+.05*sin(a*9)+.018*sin(v*44+1.5*sin(a*2)));P.setXYZ(i,cos(a)*r*(pillar.half-.95),v*(HI+1)-.6,sin(a)*r*long);uv.setXY(i,a/6,(v*HI+c.y)/HIGH)}
   // The first and the last column are the same edge: they share their light.
   g.computeVertexNormals();for(let i=0;i<P.count;i+=S+1){const j=i+S,n=[N.getX(i)+N.getX(j),N.getY(i)+N.getY(j),N.getZ(i)+N.getZ(j)],k=1/hypot(...n);for(const q of [i,j])N.setXYZ(q,...n.map(m=>m*k))}
   add(g,dark,c.x,c.p.lift,c.z,0,c.turn);claim(c.x,c.z,7)
   const gem=[0x54e0d0,0xf0a83c].map(e=>mat(e,{emissive:e,emissiveIntensity:.75,roughness:.2,flatShading:true}))
   const cluster=(x,y,z,s,i)=>{for(let k=0;k<5;k++){const a=k*2.4+i,h=s*(1.5-.2*k);add(new T.CylinderGeometry(.02,.32*s,h,5).translate(0,h/2,0),gem[i%2],x,y,z,.7*sin(a)*(k?1:.1),0,.7*cos(a)*(k?1:.1))}lanterns.push([x,y+.7,z,.7])}
   for(let i=0;i<5;i++){const a=i*1.3,s=beside(mid+cos(a)*(long-.2),sin(a)*(pillar.half-1.15));cluster(s.x,s.p.lift+1.2+i%3*1.6,s.z,.9,i)}
   for(let d=mine.from+6,i=0;d<mine.to;d+=8,i++){const k=i%2?1:-1,{p}=beside(d),s=beside(d,k*(W(p)-.3));cluster(s.x,p.lift+.3,s.z,1.15,i)}
   // Which way round? Both are right.
   const arrow=paint(256,256,(c,w,h)=>{c.fillStyle='#ffc21a';c.fillRect(0,0,w,h);c.fillStyle='#17191c';c.beginPath();c.moveTo(128,226);c.lineTo(20,110);c.lineTo(86,110);c.lineTo(86,30);c.lineTo(170,30);c.lineTo(170,110);c.lineTo(236,110);c.fill();c.lineWidth=14;c.strokeStyle='#17191c';c.strokeRect(7,7,w-14,h-14)}),face=mat(0xffffff,{map:arrow,roughness:.6,emissive:0xffffff,emissiveMap:arrow,emissiveIntensity:.22})
   for(const k of [-1,1]){const v=beside(pillar.from-3.2,k*1.36),y=level(v.p,0);box(timber[0],v.x,y+1.2,v.z,.22,2.4,.22);add(new T.BoxGeometry(1.8,1.8,.14).rotateZ(PI/4),board[0],v.x,y+2.6,v.z,0,v.turn);add(new T.PlaneGeometry(1.66,1.66).rotateZ(k*PI/4),face,v.x+sin(v.turn)*.09,y+2.6,v.z+cos(v.turn)*.09,0,v.turn)}
   for(const [x,y,z,s] of lanterns){if(s)continue;lathe(timber[1],[[0,.9],[.5,.7],[.55,.55],[0,.55]],x,y,z,10);lathe(glowing(),[[0,-.75],[.4,-.7],[.46,0],[.4,.5],[0,.55]],x,y,z,12)}
 }
 function glowing(){return glowing.m??=mat(0xffc46a,{emissive:0xffa53a,emissiveIntensity:2.2,roughness:.4})}
 yield

 const {signal,voices}=landmarks({scene,kit,timber,board,stone,mesa,soil,mat,moving,lanterns,puffs:spray,glowing,clock,placed,rand,strata,slick})
 const sounds=twinFalls({kit,scene,terrain,mesa,stone,fall,spray,moving});ropeway({kit,scene,timber,moving});slot({kit,scene,terrain,mesa});levelCrossing({kit,terrain,mesa,stone,timber,moving});gratings({kit});gallows({kit,terrain,timber});stampMill({kit,scene,terrain,timber,stone,strata,soil,lanterns,glowing})
 scene.userData.roamers={oretrain:oreCart(kit),geyser:geyser({kit,scene,spray}),orebucket:oreBucket(kit),stamp:stamps({kit,spray})}
 halos(scene,lanterns,{size:5.4,strength:.55})
 yield

 // Nothing grows where the landmarks outside the wide bends will stand.
 {const v=beside(219,28),a=v.turn-PI/2;for(const u of [-12,0,12])claim(v.x+u*cos(a),v.z-u*sin(a),9)}
 {const v=beside(394,21),a=v.turn-PI/2+.45;for(const u of [-6,0,6])claim(v.x+u*cos(a),v.z-u*sin(a),4)}
 for(let d=84;d<=126;d+=4){const v=beside(d,beside(d).p.right+7.5);claim(v.x,v.z,2.6)}
 for(let d=narrows.from;d<=narrows.to;d+=3){const {p}=beside(d),a=beside(d,p.right+5),b=beside(d,-p.left-3);claim(a.x,a.z,6);claim(b.x,b.z,4)}
 for(const [d,o,r] of narrows.towers){const v=beside(d,-o);claim(v.x,v.z,r+1)}
 for(const s of [-1,1]){const v=beside(gate.at,s*(gate.reach+4));claim(v.x,v.z,14);const f=beside(gate.at-11,s*gate.reach);claim(f.x,f.z,7)}
 for(const s of [-1,1]){const {p}=beside(crossing.at),v=beside(crossing.at,s*((s>0?p.right:p.left)+9.4));claim(v.x,v.z,8.6)}
 for(const p of railway.line.getSpacedPoints(110))claim(p.x,p.z,3)
 claim(-29,-25,7)
 for(const [d,s,out] of [[638,1,5],[664,1,5.4],[690,1,5],[648,-1,5.4],[678,-1,5.2]]){const {p}=beside(d),v=beside(d,s*((s>0?p.right:p.left)+out));claim(v.x,v.z,3)}
 // ---- What grows: saguaros, quiver trees, brush ------------------------------------------------------------
 const scans=new Map(),place=(name,x,z,s,a=0,r=0,more={})=>{
   if(r&&free(x,z)<r*.6)return false
   if(r)claim(x,z,r)
   const o={x,y:terrain(x,z)-(more.sink??.05),z,s,a,rx:0,rz:0}
   scans.get(name)?.push(o)??scans.set(name,[o])
   return true
 }
 {
   // Ribbed like the real thing, with one or two arms.
   const green=mat(0x4f8a52,{roughness:.7}),ribs=(h,r)=>{const g=new T.CylinderGeometry(r,r,h,30,8,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=atan2(p.getZ(i),p.getX(i)),v=p.getY(i)/h+.5,k=(1+.13*cos(a*10))*min(1,(1.0001-v)*5+.12)**.5*(.86+.14*sin(v*3));p.setXYZ(i,cos(a)*r*k,v*h,sin(a)*r*k)}return g}
   const arm=(s,h,l)=>{const pts=[[0,0,0],[s*l*.7,.1,0],[s*l,l*.5,0],[s*l,l*1.6,0]],g=new T.TubeGeometry(curve(pts),14,.62,12);return g.translate(s*.6,h,0)}
   const kinds=[[ribs(11,1.05),arm(1,4,2.4),arm(-1,5.6,2),new T.SphereGeometry(.62,12,8).translate(3,7.84,0),new T.SphereGeometry(.62,12,8).translate(-2.6,8.8,0)],[ribs(8,.95),arm(-1,3.4,2),new T.SphereGeometry(.62,12,8).translate(-2.6,6.6,0)],[ribs(5,.9)]].map(l=>{const g=mergeGeometries(l.map(g=>g.index?g.toNonIndexed():g));g.computeVertexNormals();return g})
   const spots=kinds.map(()=>[])
   for(let i=0,k=0;i<900&&k<64;i++){
     const x=bounds.x0+6+rand()*(bounds.x1-bounds.x0-12),z=bounds.z0+6+rand()*(bounds.z1-bounds.z0-12);if(free(x,z)<2.4||bank(x,z)<4||gorge(x,z)>.1||basin(x,z)>.1||sin(x*.05+1)*cos(z*.06)<-.25)continue
     claim(x,z,2.6);dummy.position.set(x,terrain(x,z)-.3,z);dummy.rotation.set(0,rand()*7,.05*(rand()-.5));dummy.scale.setScalar(.8+rand()*.55);dummy.updateMatrix();spots[k++%3].push(dummy.matrix.clone())
   }
   dummy.scale.setScalar(1);kinds.forEach((g,i)=>many(g,green,spots[i],{cell:400}))
   for(const [x,z,s] of [[138,96,26],[-138,-2,22],[98,16,18],[-30,62,17],[60,-84,20],[146,-60,24],[-8,-52,16],[-140,96,20]])place(s>19?'quiverA':'quiverB',x,z,s,x,3)
   const small=[['succulentA',2.4],['rooibosA',4.6],['iceplant',2.6],['rooibosB',4.2],['gazaniaC',3],['succulentB',2.2],['heliophila',2.6]]
   for(let i=0;i<1300;i++){
     const x=bounds.x0+rand()*(bounds.x1-bounds.x0),z=bounds.z0+rand()*(bounds.z1-bounds.z0),room=free(x,z)
     if(room<1.2||bank(x,z)<1.5||gorge(x,z)>.35||basin(x,z)>.3)continue
     const patch=sin(x*.09+2)*cos(z*.11);if(patch<.1&&i%5)continue
     const [name,s]=small[(i+floor((x+z+300)/19))%7];place(name,x,z,s*(.8+rand()*.5),rand()*7,s*.4)
   }
   // Boulders in the colors of the wall.
   for(let i=0,k=0;i<700&&k<46;i++){const x=bounds.x0+4+rand()*(bounds.x1-bounds.x0-8),z=bounds.z0+4+rand()*(bounds.z1-bounds.z0-8),r=1.6+rand()**2*5;if(free(x,z)<r+.6||basin(x,z)>.2)continue;k++;claim(x,z,r);add(mesa(x,terrain(x,z)-.4,z,r,r*(.7+.3*rand()),r*(.8+rand()*.9),{K:14,wild:.7}),stone)}
 }
 const little=[]
 for(const [name,list] of scans)if(made(name)){for(const mesh of standKit(scene,name,list))mesh.computeBoundingSphere();scans.delete(name)}
 whenScanned(()=>{for(const [name,list] of scans)for(const mesh of stand(scene,name,list)){mesh.computeBoundingSphere();little.push(mesh)}},SCANS)
 flush()
 yield

 // ---- Loose things ----------------------------------------------------------------------------------------------
 const cone=trafficCone({add,mat,paint,rand}),props=drawDebris(scene,loose,()=>piece(cone))
 allPlaced()
 const height=(x,z)=>layout.ground(x,z)
 height.grip=()=>1.06
 return {scene,height,solid:height,props,signal,spots:[...sounds,...voices],items:[],loose:[],movers:[],update(dt,x=0,z=0){
   light(x,z)
   const t=airClock()%3600,far=60+34*density.value
   clock.value=t
   for(const m of little){const c=m.boundingSphere.center;m.visible=hypot(c.x-x,c.z-z)<far+14}
   for(const move of moving)move(t,dt,x,z)
 }}
}

const planked=(c,w,h,rand,colors)=>{const k=max(2,round(h/90));for(let i=0;i<k;i++){c.fillStyle=colors[i%colors.length];c.fillRect(0,i*h/k,w,h/k);c.fillStyle='#3a1d0e55';c.fillRect(0,i*h/k,w,4);for(let j=0;j<5;j++){c.strokeStyle='#5a311630';c.lineWidth=3+rand()*4;const y=(i+rand())*h/k;c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(w*rand(),y+20*rand()-10,w,y);c.stroke()}}}

// ---- Sky and sun -------------------------------------------------------------------------------------------------
function sunset({scene,paint,rand}){
 scene.background=new T.Color(0xe8b088)
 // A dome round the camera: the upper half sky with big soft clouds, mesas on the horizon.
 const picture=paint(2048,768,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);for(const [a,b] of [[0,'#2f5fb4'],[.42,'#5b8fd6'],[.66,'#96bade'],[.8,'#e2c6c0'],[.89,'#f3c391'],[1,'#e09a68']])g.addColorStop(a,b);c.fillStyle=g;c.fillRect(0,0,w,h)
   // The sun stands to the left of the middle, see `follow` below.
   const X=w*(atan2(-24,-34)/(2*PI)+.5);for(const x of [X,X+w]){const s=c.createRadialGradient(x,h*.66,10,x,h*.66,420);s.addColorStop(0,'#fff2c8f0');s.addColorStop(.12,'#ffe2a0a0');s.addColorStop(1,'#ffd08a00');c.fillStyle=s;c.fillRect(0,0,w,h)}
   for(let i=0;i<13;i++){
     const x=(i+rand()*.6)*w/13,y=h*(.36+.42*((i*.618)%1)),k=(.5+rand())*(.6+.6*(1-y/h))
     for(const off of [-w,0,w])for(const [dy,color] of [[9*k,'#d2b0b8'],[1*k,'#f0cfb8'],[-7*k,'#fbeedd']]){c.fillStyle=color;c.globalAlpha=.85;c.beginPath();let r=i*3.7;for(let j=0;j<7;j++){r=(r*7.3+1.7)%1;const u=(j-3)*44*k,R=(30+26*r)*k*(1-abs(j-3)*.2);c.moveTo(x+off+u+R,y+dy-R*.4);c.ellipse(x+off+u,y+dy-R*.4,max(4,R*1.35),max(3,R*.62-dy*.2),0,0,7)}c.fill()}
   }
   c.globalAlpha=1
   for(const [base,color,tall,k] of [[.9,'#c98a80',70,1],[.95,'#b3685c',60,4],[1,'#98503f',44,9]]){c.fillStyle=color;c.beginPath();c.moveTo(0,h);let y=0;for(let x=-w;x<=w;x+=8){const v=sin(x/w*2*PI*5+k)+.7*sin(x/w*2*PI*9+k*2);y+=((v>.35?1:v>-.3?.45:.1)-y)*.42;if(x>=0)c.lineTo(x,h*base-tall*y)}c.lineTo(w,h);c.fill()}
 })
 const g=new T.PlaneGeometry(1,1,72,20),at=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<at.count;i++){const row=floor(i/73),a=(uv.getX(i)-.5)*PI*2,up=row>19?-PI/2:PI*(.5-row/19*.53);at.setXYZ(i,100*cos(up)*cos(a),100*sin(up),100*cos(up)*sin(a));uv.setY(i,max(0,1-row/19))}
 const dome=new T.Mesh(g,new T.MeshBasicMaterial({map:picture,side:T.DoubleSide,depthWrite:false,fog:false}));dome.frustumCulled=false;dome.renderOrder=-2
 dome.onBeforeRender=(gl,s,camera)=>{const e=camera.matrixWorld.elements;dome.matrixWorld.setPosition(e[12],e[13],e[14])}
 scene.add(dome)
 scene.fog=new T.FogExp2(0xeab998,.0016)
 scene.environmentIntensity=.55
 scene.userData.studio={sky:0x9aa2dc,ground:0x8a5236,ambient:1,panels:[[-2.53,.6,3.4,3,0xffd08a,46],[.8,1.1,9,5,0xc9d2ff,2.2]]}
 const sun=new T.DirectionalLight(0xffc584,5.2)
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-34,right:34,bottom:-34,top:34,near:.5,far:150})
 sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0xb0b0ff,0xb0714c,1.35))
 return (x,z)=>follow(sun,x,z,-34,44,-24)
}

// ---- One landmark for every part of the lap ---------------------------------------------------------------------------
function landmarks({scene,kit,timber,board,stone,mesa,soil,mat,moving,lanterns,puffs,glowing,clock,placed,rand,strata,slick}){
 const {paint,add,box,cylinder,lathe,rod,tube,claim,free,carton,show,many}=kit
 const dark=mat(0x2a2326,{roughness:.6}),string=mat(0xe8dcc0,{roughness:.9}),cream=mat(0xf0dfba,{roughness:.6}),teal=mat(0x2f7d7c,{roughness:.55}),brick=mat(0xb8452e,{roughness:.55}),steel=mat(0xb9b2a8,{roughness:.4,metalness:.5})
 // ---- Start: a gantry of timber with a banner
 const q=beside(0),y0=q.p.lift,high=y0+13,side=layout.path[0].right+2.4
 for(const s of [-1,1]){
   const a=beside(0,s*side),y=terrain(a.x,a.z);claim(a.x,a.z,2)
   box(timber[0],a.x,(y+high)/2,a.z,1.3,high-y+1,1.3,.08,0,a.turn)
   for(const k of [-1,1])rod(timber[1],[a.x+a.dx*k*4,y,a.z+a.dz*k*4],[a.x+a.dx*k*.4,y+8,a.z+a.dz*k*.4],.36)
 }
 box(timber[2],q.x,high+.5,q.z,side*2+2.6,1.1,1.1,.08,0,q.turn);box(timber[2],q.x,high-3.7,q.z,side*2+1.2,.7,.8,.08,0,q.turn)
 const cloth=mat(0xffffff,{roughness:.75,map:paint(2048,256,(c,w,h)=>{
   c.fillStyle='#2f6f6e';c.fillRect(0,0,w,h);for(let i=0;i<52;i++){c.fillStyle=i%2?'#f6e6c4':'#1f2a2c';c.fillRect(i*w/52,h-34,w/52,17);c.fillStyle=i%2?'#1f2a2c':'#f6e6c4';c.fillRect(i*w/52,h-17,w/52,17)}
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fbeccb';c.font='italic 800 158px B, sans-serif';c.fillText('RED ROCK CANYON RUN',w/2,116,w-260)
 })})
 for(const s of [-1,1])add(new T.PlaneGeometry(side*2-1,3),cloth,q.x+q.dx*s*.2,high-1.6,q.z+q.dz*s*.2,0,q.turn+(s>0?PI:0))
 const signal=kit.lamps({x:q.x,y:high-4.9,z:q.z,turn:q.turn,body:dark})

 // ---- Main Street: shop fronts of painted plywood, lit from inside
 const pane=mat(0x140a06,{roughness:.2,emissive:0xffb25a,emissiveIntensity:1.05})
 const shops=[['GENERAL STORE','#b8452e','#fbe6bd',12,11],['BATTERY BANK','#2f6f6e','#f8e8c8',10,13],['HOTEL','#d8a24a','#4a2a1c',11,15],['TIRE SHOP','#7a4a68','#fbe6bd',11,10],['RC HARDWARE','#55703a','#fbe6bd',13,12],['ROOT BEER','#a5562c','#fbe6bd',11,12],['ASSAY OFFICE','#34506e','#fbe6bd',11,11]].map(([name,color,ink,w,h])=>({name,color,ink,w,h,
   skin:mat(color,{roughness:.8}),sign:mat(0xffffff,{roughness:.75,map:paint(512,128,(c,W,H)=>{c.fillStyle=ink;c.fillRect(0,0,W,H);c.strokeStyle=color;c.lineWidth=10;c.strokeRect(12,12,W-24,H-24);c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='800 74px B, sans-serif';c.fillText(name,W/2,H/2+4,W-60)})})}))
 function shop(d,s,kind,out=7){
   const {w,h,skin,sign}=shops[kind],{p}=beside(d),a=beside(d,s*((s>0?p.right:p.left)+out)),yaw=a.turn-s*PI/2
   const at=(u,v)=>[a.x+cos(yaw)*u-sin(yaw)*v,a.z-sin(yaw)*u-cos(yaw)*v]
   if(at(0,9)[1]>bounds.z1+1||free(...at(0,4))<2)return
   let y=99,low=99;for(const u of [-w/2,w/2])for(const v of [-2,8]){const f=terrain(...at(u,v));y=min(y,f);low=min(low,f)}
   const base=max(level(p,s*(s>0?p.right:p.left))+.4,low+.5),B=(m,u,v,Y,W,H,D,r=0,rx=0)=>{const [X,Z]=at(u,v);box(m,X,base+Y,Z,W,H,D,r,rx,yaw)}
   for(let u=-w/2+2;u<w/2;u+=4)for(const v of [1,5])claim(...at(u,v),4)
   if(base-low<2.6)B(timber[1],0,3,(low-base)/2-.4,w+1,base-low+.8,12)
   else{B(timber[1],0,3,-.35,w+1,.7,12);for(const u of [-w/2+.4,0,w/2-.4])for(const v of [-2.2,3,8]){const [X,Z]=at(u,v);rod(timber[0],[X,low-1.4,Z],[X,base-.5,Z],.5,.42,8)}}
   // Walls of upright boards, a false front that rises above the roof, a porch.
   B(skin,0,4.4,h*.36,w,h*.72,7);const N=round(w/1.6);for(let i=0;i<N;i++){const tall=h-(i===0||i===N-1?1.6:i===1||i===N-2?.8:0);B(skin,(i+.5)*w/N-w/2,.55,tall/2,w/N-.08,tall,.45,.05)}
   B(cream,0,.4,h*.99,w*.62,.5,.9,.08);B(cream,0,.4,h*.6,w+.5,.36,.8,.06)
   const [X,Z]=at(0,.28);add(new T.PlaneGeometry(w*.8,w*.2),sign,X,base+h*.78,Z,0,yaw);
   for(const u of [-w*.3,w*.3]){B(cream,u,.26,h*.33,w*.23,h*.3,.25,.04);B(pane,u,.14,h*.33,w*.19,h*.25,.12);B(cream,u,.06,h*.33,.12,h*.25,.08)}
   B(timber[0],0,.22,h*.24,w*.2,h*.48,.3,.04);B(pane,0,.04,h*.33,w*.13,h*.17,.1)
   B(board[0],0,-1.6,.1,w+.6,.3,3.6,.05);B(skin,0,-1.5,h*.56,w+1,.25,3.9,.06,-.14)
   for(const u of [-w/2,-w/6,w/6,w/2]){const [U,V]=at(u,-3);rod(cream.userData.none??cream,[U,base,V],[U,base+h*.54,V],.2,.2,8)}
   const [lx,lz]=at(w*.14,-1.4);lanterns.push([lx,base+h*.42,lz]);lathe(glowing(),[[0,-.55],[.32,-.5],[.36,0],[.3,.4],[0,.45]],lx,base+h*.42,lz,10)
 }
 for(const [d,s,k,out] of [[-26,1,2],[-12,1,0],[15,1,1],[28,1,4],[42,1,3],[56,1,5],[70,1,6],[-24,-1,4,6],[36,-1,5,6],[52,-1,2,6]])shop(d,s,k,out)

 {const {p}=beside(97),v=beside(97,p.right+7.4),a=beside(40);sheriff({kit,scene,terrain,x:v.x,z:v.z,turn:atan2(-a.dx,-a.dz)-.25,size:1.3,moving})}

 // ---- Water tower and wind pump
 {
   const tower=(x,z,h)=>{const y=terrain(x,z);claim(x,z,5);for(const u of [-1,1])for(const v of [-1,1])rod(timber[0],[x+u*3.4,y-.5,z+v*3.4],[x+u*2.6,y+h,z+v*2.6],.4,.36,8);for(const k of [.3,.7])for(const [a,b,c,d] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])rod(timber[1],[x+a*3,y+h*k,z+b*3],[x+c*3,y+h*(k+.22),z+d*3],.18)
     cylinder(board[1],x,y+h+.3,z,4.4,.6,20);lathe(board[0],[[3.8,0],[4,.3],[4,6.4],[3.7,6.6]],x,y+h+.6,z,22);for(const k of [1.4,3.4,5.4])cylinder(steel,x,y+h+.6+k,z,4.1,.28,22);lathe(brick,[[4.9,0],[4.8,.3],[0,3.6]],x,y+h+7.2,z,22)}
   const a=beside(4,-22);tower(a.x,a.z,9)
   const wheel=(x,z,h,turn,k)=>{
     const y=terrain(x,z);claim(x,z,3.4);for(const u of [-1,1])for(const v of [-1,1])rod(timber[0],[x+u*2.4,y-.5,z+v*2.4],[x+u*.4,y+h,z+v*.4],.3,.2,7);for(const t of [.3,.6])for(const [a,b,c,d] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){const r=2.4-2*t;rod(timber[1],[x+a*r,y+h*t,z+b*r],[x+c*r,y+h*t,z+d*r],.13)}
     const o=new T.Group(),blades=[];for(let i=0;i<14;i++)blades.push(new T.BoxGeometry(.95,2.7,.07).rotateY(.45).translate(0,2.5,0).rotateZ(i*2*PI/14))
     const red=new T.Mesh(mergeGeometries(blades.filter((_,i)=>i%2)),brick),white=new T.Mesh(mergeGeometries([...blades.filter((_,i)=>!(i%2)),new T.TorusGeometry(2.4,.07,5,28).toNonIndexed().index?null:new T.TorusGeometry(2.4,.07,5,28),new T.CylinderGeometry(.5,.5,.5,14).rotateX(PI/2)].filter(Boolean)),cream)
     red.castShadow=white.castShadow=true;o.add(red,white);o.position.set(x+sin(turn)*.9,y+h+.6,z+cos(turn)*.9);o.rotation.order='YXZ';o.rotation.y=turn;scene.add(o)
     rod(steel,[x+sin(turn),y+h+.6,z+cos(turn)],[x-sin(turn)*3.4,y+h+.6,z-cos(turn)*3.4],.14);box(teal,x-sin(turn)*4,y+h+.6,z-cos(turn)*4,.12,2.2,2.4,.04,0,turn)
     moving.push(t=>{o.rotation.z=-t*(1.1+.2*k)-.4*sin(t*.4+k)})
   }
   for(const [d,o,h,k] of [[392,-20,14,3]]){const v=beside(d,o);if(free(v.x,v.z)>2)wheel(v.x,v.z,h,v.turn+.4*k,k)}
 }

 // ---- A natural arch over Eagle Bend
 {
   const d=206,{p}=beside(d),a=beside(d,-p.left-6),b=beside(d,p.right+6),ya=terrain(a.x,a.z)-3,yb=terrain(b.x,b.z)-3,K=30,R=14,pos=[],uv=[],idx=[]
   const ux=(b.x-a.x),uz=(b.z-a.z),L=hypot(ux,uz),nx=-uz/L,nz=ux/L
   for(let i=0;i<=K;i++){
     const t=i/K,g=PI*t,x=a.x+ux*(.5-.5*cos(g)),z=a.z+uz*(.5-.5*cos(g)),y=ya+(yb-ya)*t+(26+3*sin(t*7))*sin(g)**.62,thick=(4.6-1.6*sin(g))*(1+.1*sin(i*1.9)),ox=-cos(g),oy=sin(g)
     for(let k=0;k<=R;k++){const w=k/R*2*PI,q=thick*(1+.12*sin(w*3+i)+.08*sin(w*5)),u=cos(w)*q,v=sin(w)*q*1.05,Y=y+oy*u;pos.push(x+ux/L*ox*u+nx*v,Y,z+uz/L*ox*u+nz*v);uv.push((x*uz-z*ux)/L/70+v/70+k*.004,Y/64)}
   }
   for(let i=0;i<K;i++)for(let k=0;k<R;k++){const a=i*(R+1)+k;idx.push(a,a+1,a+R+2,a,a+R+2,a+R+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);add(toCreasedNormals(g,.5),stone)
   claim(a.x,a.z,6);claim(b.x,b.z,6)
 }
 // ---- Mesas and hoodoos inside the course
 for(const [x,z,r,h] of [[104,2,8,20],[74,-54,9,24],[132,-84,14,30],[-22,-54,9,18],[42,64,5,17],[118,86,10,22]]){if(free(x,z)<r*.7)continue;claim(x,z,r+1);add(mesa(x,terrain(x,z)-2,z,r,r*.8,h),stone)}
 {
   // Balanced rocks: a thin neck with a cap on top.
   for(const [d,o,h] of [[116,17,10],[176,-16,9],[276,17,12],[384,18,9],[694,17,11],[738,-19,12],[800,-18,10],[656,18,8]]){
     const v=beside(d,o);if(free(v.x,v.z)<2.2)continue;claim(v.x,v.z,3);const y=terrain(v.x,v.z)-.6,k=rand()*7,r=1.9+rand()
     const g=new T.LatheGeometry([[r*1.3,0],[r,h*.12],[r*.74,h*.4],[r*.5,h*.62],[r*1.2,h*.68],[r*1.5,h*.78],[r*1.35,h*.92],[r*.7,h],[0,h*1.02]].map(p=>new T.Vector2(...p)),16),P=g.attributes.position,uv=g.attributes.uv
     for(let i=0;i<P.count;i++){const a=atan2(P.getZ(i),P.getX(i)),w=1+.12*sin(a*3+k+P.getY(i)*.3)+.06*sin(a*5+k);P.setXYZ(i,P.getX(i)*w,P.getY(i),P.getZ(i)*w);uv.setXY(i,a/9,(P.getY(i)*1.6+y+k*3)/64)}
     g.computeVertexNormals();add(g,stone,v.x,y,v.z)
   }
 }

 // ---- Outside the wide bends, where a driver looks: a dig, a billboard and the ore train
 {const v=beside(236,24);eagles({kit,scene,terrain,mesa,stone,x:v.x,z:v.z,moving})}
 {const v=beside(219,28);dig({kit,terrain,x:v.x,z:v.z,turn:v.turn-PI/2,timber})}
 {const v=beside(394,21);billboard({kit,terrain,x:v.x,z:v.z,y:level(v.p,v.p.right)+2,turn:v.turn-PI/2+.45,timber})}
 oreTrain({kit,scene,terrain,mesa,stone,from:84,to:126,out:7.5,timber,moving})
 // ---- Geyser basin: terraces of lime with hot water, which go off in turn
 {
   const rim=mat(0xe9d2a6,{roughness:.8}),ochre=mat(0xd08a3e,{roughness:.75}),pool=mat(0x4fc4c0,{roughness:.08,emissive:0x1f8f96,emissiveIntensity:.35}),deep=mat(0x1f7f94,{roughness:.1,emissive:0x0f5f7c,emissiveIntensity:.3}),vents=[]
   // Close to the bend on both sides, then a few farther in.
   const near=[[638,1,5,3.6],[664,1,5.4,4.2],[690,1,5,3.4],[648,-1,5.4,4],[678,-1,5.2,3.6]].map(([d,s,out,r])=>{const {p}=beside(d),v=beside(d,s*((s>0?p.right:p.left)+out));return [v.x,v.z,r]})
   for(const [x,z,r,kept] of [...near,[-29,-25,4.8,true],[-86,-8,4.4],[-90,8,3.4]]){
     if(!kept&&free(x,z)<r*.5)continue;claim(x,z,r+1.5);const foot=terrain(x,z),y=kept?foot+7.2:foot-.5
     // The one outside the bend stands on a rock, so that it shows over the bales.
     if(kept)add(mesa(x,foot-1.5,z,r*2.1,r*1.9,9.2,{wild:.6}),stone)
     for(const [k,h,m] of [[1.5,.7,ochre],[1.25,1.2,rim],[1,1.8,rim]]){const g=new T.LatheGeometry([[r*k+.5,0],[r*k+.3,h*.7],[r*k,h],[r*k-.4,h],[r*k-.55,h-.3],[0,h-.3]].map(p=>new T.Vector2(...p)),34),P=g.attributes.position;for(let i=0;i<P.count;i++){const a=atan2(P.getZ(i),P.getX(i)),w=1+.07*sin(a*3+x+k*4)+.04*sin(a*7+k);P.setX(i,P.getX(i)*w);P.setZ(i,P.getZ(i)*w)}g.computeVertexNormals();add(g,m,x,y,z)}
     add(new T.CircleGeometry(r*.93,30).rotateX(-PI/2),pool,x,y+1.62,z);add(new T.CircleGeometry(r*.5,24).rotateX(-PI/2),deep,x,y+1.66,z);vents.push([x,y+1.6,z,r])
   }
   const each=26,steam=puffs(vents.length*each,{color:0xfff4e4,opacity:.55})
   moving.push((t,dt,px,pz)=>{
     steam.mesh.visible=hypot(px+80,pz)<120;if(!steam.mesh.visible)return
     steam.each((i,put)=>{
       const v=i%vents.length,[x,y,z,r]=vents[v],k=floor(i/vents.length),big=v<6,f=(t*(big?.62:.3)+k/each*(big?1:1)+v*.37)%1
       // Every few seconds one of them shoots up; between, it only steams.
       const phase=(t+v*2.3)%11.5,on=big?ease(phase/.5)*ease((3.4-phase)/1.2):0,a=k*2.4+v,h=(big?5+17*on:5)
       put(x+cos(a)*(.4+f*(1.6+on)),y+.3+h*f*(1.6-.6*f),z+sin(a)*(.4+f*(1.6+on)),(2.6+4.6*f)*(.6+.6*on)*(.6+r*.1),(1-f)*min(1,f*7)*(.25+.4*on))
     })
   })
 }

 // ---- The steam train, high over the canyon
 const larder=openLarder(scene,mat(0x1d1013,{transparent:true,opacity:.0,depthWrite:false}),placed)
 const voices=express({kit,scene,terrain,timber,spray:puffs,moving})

 // ---- Dinosaurs on the stands, who hop when somebody comes past
 kit.crowd({larder,ground:terrain,moving,density,kinds:[['triceratops',.62],['trex',.62]],benches:[teal,board[0],brick],leg:timber[1],glow:2.6,
   stands:[[-44,-1,24],[18,-1,20],[100,-1,16,2],[160,1,16,2],[334,-1,14,2],[406,1,14,2],[663,-1,14,3],[716,1,16,3],[836,-1,14,2]]})

 // ---- Hot-air balloons that rise and sink over the canyon
 {
   const stripes=[['#d2492a','#f6e2b6'],['#2f7d7c','#f3c04a'],['#e08a2e','#fbe9c6'],['#7a4a78','#f0b45a']].map(([a,b])=>mat(0xffffff,{roughness:.7,emissive:0xffb060,emissiveIntensity:.06,map:paint(512,256,(c,w,h)=>{for(let i=0;i<12;i++){c.fillStyle=i%2?a:b;c.fillRect(i*w/12,0,w/12+1,h)}c.fillStyle='#26343c';c.fillRect(0,h*.46,w,h*.05);c.fillStyle=b;c.fillRect(0,h*.51,w,h*.09);c.fillStyle='#26343c';c.fillRect(0,h*.6,w,h*.03)})}))
   const bag=new T.LatheGeometry([[1.5,-9.6],[2.6,-8],[5,-4],[6.7,0],[6.8,2.4],[5.8,5.2],[3.6,7.2],[0,8]].map(p=>new T.Vector2(...p)),30)
   const list=[[-28,8,34,1],[70,26,40,1.15],[-128,26,44,1.1],[44,-88,42,1.2],[128,-60,48,1]].map(([x,z,y,s],i)=>{
     const g=new T.Group(),a=new T.Mesh(bag,stripes[i%4]),basket=new T.Mesh(new RoundedBoxGeometry(2.2,1.7,2.2,2,.3).translate(0,-13.4,0),board[1]),ropes=new T.Mesh(mergeGeometries([-1,1].flatMap(u=>[-1,1].map(v=>new T.CylinderGeometry(.05,.05,3.4,5).translate(u*.98,-11.2,v*.98)))),string);a.castShadow=true;g.add(a,basket,ropes);g.scale.setScalar(s);scene.add(g);return {g,x,z,y,i}
   })
   moving.push(t=>{for(const {g,x,z,y,i} of list){g.position.set(x+7*sin(t*.05+i*2),y+4*sin(t*.12+i*1.7),z+6*cos(t*.043+i));g.rotation.set(.03*sin(t*.5+i),t*.04+i,.03*cos(t*.43+i))}})
 }

 // ---- Tumbleweeds that roll through the brush
 {
   const twig=[];for(let i=0;i<16;i++){const a=rand()*7,b=rand()*3,pts=Array.from({length:7},(_,k)=>{const u=a+k*.8,v=b+.5*sin(k*1.3+i);return [cos(u)*sin(v),cos(v),sin(u)*sin(v)]});twig.push(new T.TubeGeometry(curve(pts),16,.035,4))}
   const g=mergeGeometries(twig),m=mat(0xb98a4c,{roughness:.95}),runs=[[[100,12],[72,-28],[104,-60],[134,-50]],[[-6,-36],[-30,-60],[4,-66]],[[-104,40],[-96,68],[-70,60]],[[126,70],[112,100],[84,106]]].map(l=>new T.CatmullRomCurve3(l.map(([x,z])=>new T.Vector3(x,0,z)),true)),P=new T.Vector3(),D=new T.Vector3(),Q=new T.Quaternion(),axis=new T.Vector3()
   const balls=runs.flatMap((r,i)=>[0,.45].map(k=>{const o=new T.Mesh(g,m);o.castShadow=true;o.scale.setScalar(1.3+.4*rand());scene.add(o);return {o,r,k,i,long:r.getLength()}}))
   moving.push((t,dt)=>{for(const {o,r,k,i,long} of balls){const go=t*2.6+1.6*sin(t*.5+i),u=((go/long+k)%1+1)%1;r.getPointAt(u,P);r.getTangentAt(u,D);axis.set(D.z,0,-D.x);o.quaternion.premultiply(Q.setFromAxisAngle(axis,min(.1,dt||0)*2.4));o.position.set(P.x,terrain(P.x,P.z)+o.scale.x*(.95+.5*abs(sin(go*.6+k*9))),P.z)}})
 }

 // ---- String lights over Main Street and the trestle, pennants and arrow boards
 {
   const pole=(d,o,h)=>{const v=beside(d,o),y=trestle.from<d&&d<trestle.to?level(v.p,clamp(o,-v.p.left,v.p.right))-1:terrain(v.x,v.z)-.5,top=level(v.p,0)+h;rod(timber[0],[v.x,y,v.z],[v.x,top+.3,v.z],.34,.26,10);return [v.x,top,v.z]}
   const zigzag=(from,to,by,reach,h)=>{const run=[];for(let d=from,s=1;d<=to;d+=by,s=-s)run.push(pole(d,s*reach,h));return run}
   festoon(scene,[zigzag(-46,-14,16,13.4,12.6),zigzag(12,76,16,13.4,12.6),zigzag(516,606,18,13.6,12)],{gap:3.4,bulb:.5,glow:3.1})
   kit.pennants([[112,15],[254,15],[352,14],[414,15],[630,15],[706,15]],{colors:['#d2492a','#2f7d7c','#f2dfb8','#e8a23a','#34506e'],time:clock,string,post:(v,h)=>rod(timber[0],[v.x,terrain(v.x,v.z)-.5,v.z],[v.x,h+.3,v.z],.3,.22,8)})
   kit.chevrons({ink:'#1f2224',paper:'#f4b92e',back:timber[1]})
 }
 // ---- Parts boxes and paper windmills beside the road
 for(const [k,[d,s,out]] of [[-34,1,5],[84,-1,5],[162,1,6],[372,-1,6],[496,1,6],[624,1,6],[722,1,6],[728,-1,6],[822,1,6]].entries()){
   const {p}=beside(d),v=beside(d,s*((s>0?p.right:p.left)+out));if(free(v.x,v.z)<1.5)continue
   const y=terrain(v.x,v.z)-.15,a=v.turn+(k%3-1)*.3;claim(v.x,v.z,5)
   const top=carton(v.x,y,v.z,5.2,3.8,4.4,a,{print:k});carton(v.x+.4,top,v.z-.2,3.6,2.8,3.4,a+.35,{print:k+1,open:k%2===0});carton(v.x+cos(a)*5,y,v.z-sin(a)*5,3.6,3,3.6,a-.4,{print:k+2,open:k%2===1})
 }
 {
   const spots=[];for(const [d,s] of [[142,-1],[196,1],[336,-1],[382,1],[640,-1],[690,-1]]){const {p}=beside(d);for(const k of [0,2.6]){const v=beside(d+k,s*((s>0?p.right:p.left)+2.6+k*.4));spots.push([v.x,terrain(v.x,v.z),v.z,1.5+(k?.35:0),v.turn+.2*s])}}
   kit.pinwheels(spots,{colors:[0xe06a24,0xf2dfb8,0x3a7f86,0xf4b92e],moving})
 }
 return {signal,voices}
}
