// Builds a race-only track from a short description: a smooth wide road with
// banked bends, sugar along both edges, and a barrier all the way round.
// grandprix.js holds the first one. No renderer or DOM imports: the browser
// physics, the room server and the tests share this file.
import {noseOf} from './tuning.js'
const {min,max,abs,sin,cos,tan,atan2,hypot,sign,sqrt,exp,floor,ceil,round,PI}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
// Share of the speed of a straight hit on a wall that goes on along it.
const GLANCE=.4
const PITCH=.5,CELL=.4,BIN=6
// Values along the lap: [[distance, value], ...], eased from one to the next.
export function profile(keys,length){
 const list=[...keys].sort((a,b)=>a[0]-b[0]),n=list.length
 return d=>{
   if(n===1)return list[0][1]
   d=(d%length+length)%length
   let i=list.findIndex(k=>k[0]>d)-1
   if(i===-2)i=n-1
   const a=list[(i+n)%n],b=list[(i+1+n)%n],gap=(b[0]-a[0]+length)%length||length,at=(d-a[0]+length)%length
   return a[1]+(b[1]-a[1])*ease(at/gap)
 }
}
// The same along a road that is no loop: the first and last value hold.
const steady=keys=>d=>{const i=keys.findIndex(k=>k[0]>d);if(i<1)return keys[i?keys.length-1:0][1];const a=keys[i-1],b=keys[i];return a[1]+(b[1]-a[1])*ease((d-a[0])/(b[0]-a[0]))}
// Straight lines between `corners` [x, z, radius], rounded off, starting on the
// line at `start`. Returns points `PITCH` apart.
function centreline(corners,start){
 const n=corners.length,raw=[]
 const bends=corners.map((b,i)=>{
   const a=corners[(i+n-1)%n],c=corners[(i+1)%n],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],p=hypot(...u),q=hypot(...v)
   u[0]/=p;u[1]/=p;v[0]/=q;v[1]/=q
   const turn=atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),t=b[2]*tan(abs(turn)/2)
   return {r:b[2],turn,u,from:[b[0]-u[0]*t,b[1]-u[1]*t],to:[b[0]+v[0]*t,b[1]+v[1]*t]}
 })
 bends.forEach((b,i)=>{
   const next=bends[(i+1)%n],k=sign(b.turn),cx=b.from[0]-b.u[1]*k*b.r,cz=b.from[1]+b.u[0]*k*b.r,a=atan2(b.from[1]-cz,b.from[0]-cx)
   for(let j=0,m=ceil(b.r*abs(b.turn)/.25);j<m;j++)raw.push([cx+b.r*cos(a+b.turn*j/m),cz+b.r*sin(a+b.turn*j/m)])
   const x=next.from[0]-b.to[0],z=next.from[1]-b.to[1],l=hypot(x,z)
   for(let j=0,m=ceil(l/.25);j<m;j++)raw.push([b.to[0]+x*j/m,b.to[1]+z*j/m])
 })
 const even=(list,pitch)=>{
   let total=0
   const at=list.map((p,i)=>{const q=list[(i+1)%list.length],d=total;total+=hypot(q[0]-p[0],q[1]-p[1]);return d}),m=round(total/pitch),out=[]
   for(let i=0,k=0;i<m;i++){
     const d=i*total/m
     while(k+1<list.length&&at[k+1]<=d)k++
     const p=list[k],q=list[(k+1)%list.length],l=(at[k+1]??total)-at[k]||1,t=(d-at[k])/l
     out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])
   }
   return out
 }
 // Ease in and out of the bends, as a real road does.
 let list=even(raw,PITCH)
 for(let pass=0;pass<90;pass++)list=list.map((p,i)=>{const a=list[(i+list.length-1)%list.length],b=list[(i+1)%list.length];return [p[0]*.5+(a[0]+b[0])*.25,p[1]*.5+(a[1]+b[1])*.25]})
 list=even(list,PITCH)
 let first=0,best=Infinity
 list.forEach((p,i)=>{const d=hypot(p[0]-start[0],p[1]-start[1]);if(d<best){best=d;first=i}})
 return [...list.slice(first),...list.slice(0,first)]
}
// wide: half of the road. inner, outer: sugar beside it. lift: height of the
// road, bank: how much higher the outer edge is in a bend, crests: jumps as
// [from, lip, height, landing]. humps: [distance, height, width]. islands: things
// in the middle, as [from, to, half, side the computer drivers take]. kickers:
// ramps on part of the road, as [from, lip, height, first and last place across].
// land: height of the ground around, which the road's banks run into over `skirt`.
// tall: where the barrier is higher than 3 units, as [from, to, height], for jumps
// between high sides. cuts: second roads, as {name, from, to, side, end, points, wide, left, right, lift,
// ramps, humps, rough, material, pads, cogs}. One leaves the lap at distance `from` on `side` (1 is
// right, -1 left), runs through `points` [x, z] and comes back at `to` on side `end`.
// Its own distances, for `wide`, `lift` and the others, count from where it starts, in
// the middle of the side of the road. `rough`: all of it slows a car without a boost.
export function layTrack({corners,start,wide,left,right,lift,bank,ramps=[],humps=[],islands=[],kickers=[],cuts=[],tall=[],bounds,land=()=>0,skirt=0}){
 const points=centreline(corners,start),n=points.length,path=[]
 let length=0
 for(let i=0;i<n;i++){
   const [x,z]=points[i],[a,b]=points[(i+1)%n],d=hypot(a-x,b-z)
   path.push({i,x,z,dx:(a-x)/d,dz:(b-z)/d,distance:length,step:d});length+=d
 }
 // Turn per unit of road: positive to the right.
 for(const p of path){const a=path[(p.i+n-6)%n],b=path[(p.i+6)%n];p.turn=(a.dx*b.dz-a.dz*b.dx)/(12*PITCH)}
 const of=keys=>profile(keys,length),W=of(wide),L=of(left),R=of(right),E=of(lift),B=of(bank)
 for(const p of path){
   const d=p.distance
   p.half=W(d);p.left=p.half+L(d);p.right=p.half+R(d);p.bank=B(d);p.lift=E(d)
   for(const [from,lip,high,land] of ramps){
     const u=(d-from)/(lip-from)
     if(d>=from&&d<=lip)p.lift+=high*u*u*(1.6-.6*u)
     // Behind the lip the road falls away faster than a car does.
     else if(d>lip&&d<land)p.lift+=high*(1-ease((d-lip)/(land-lip)))
   }
   for(const [at,high,w] of humps)p.lift+=high*exp(-(((d-at)/w)**2))
   // Where a car can be. An island leaves room on both sides, and the
   // computer drivers are told which side to take.
   p.lo=-p.half;p.hi=p.half
   // The way round on the other side, for some of them.
   const other=p.other={lo:p.lo,hi:p.hi}
   for(const [from,to,half,side,soft=14] of islands){
     const t=min(ease((d-from+soft)/soft),ease((to+soft-d)/soft))
     if(t>0)for(const [o,s] of [[p,side],[other,-side]])s>0?o.lo=max(o.lo,-p.half+(half+p.half)*t):o.hi=min(o.hi,p.half-(half+p.half)*t)
   }
 }
 // ---- Second roads
 // Their points know the `distance` round the lap they stand for and `s`, along
 // themselves.
 const at=d=>path[floor(((d%length+length)%length)/length*n)%n]
 const roads=cuts.map((cut,index)=>{
   const {from,to,side=1,end=side,points:via,wide=3.2,left=.6,right=.6,lift=0,ramps=[],humps=[],soft=46}=cut
   const a=at(from),b=at(to),out=(p,s,k,d)=>[p.x-p.dz*s*k+p.dx*d,p.z+p.dx*s*k+p.dz*d],u=a.half*.45,w=b.half*.45
   const spread=(list,pitch)=>{
     let total=0;const far=list.map((p,i)=>total+=i?hypot(p[0]-list[i-1][0],p[1]-list[i-1][1]):0),m=round(total/pitch),got=[]
     for(let i=0,k=0;i<=m;i++){const d=i*total/m;while(k<list.length-2&&far[k+1]<d)k++;const t=(d-far[k])/(far[k+1]-far[k]||1),p=list[k],q=list[k+1];got.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
     return got
   }
   let line=spread([out(a,side,u,0),out(a,side,u,7),...via,out(b,end,w,-7),out(b,end,w,0)],PITCH)
   for(let pass=0;pass<soft*4;pass++)line=line.map((p,i)=>{const a=line[i-1],b=line[i+1];return a&&b?[p[0]*.5+(a[0]+b[0])*.25,p[1]*.5+(a[1]+b[1])*.25]:p})
   line=spread(line,PITCH)
   const long=(line.length-1)*PITCH,of=v=>typeof v==='number'?()=>v:steady(v),W=of(wide),L=of(left),R=of(right),E=of(lift),gap=(to-from+length)%length
   const list=line.map(([x,z],i)=>{
     const q=line[min(i+1,line.length-1)],o=line[min(i,line.length-2)],d=hypot(q[0]-o[0],q[1]-o[1])||1,s=i*PITCH,half=W(s)
     let high=E(s)
     for(const [from,lip,h,land] of ramps){const u=(s-from)/(lip-from);if(u>=0&&u<=1)high+=h*u*u*(1.6-.6*u);else if(s>lip&&s<land)high+=h*(1-ease((s-lip)/(land-lip)))}
     for(const [at,h,w] of humps)high+=h*exp(-(((s-at)/w)**2))
     return {i,cut:index,s,x,z,dx:(q[0]-o[0])/d,dz:(q[1]-o[1])/d,step:PITCH,distance:(from+gap*s/long)%length,half,left:half+L(s),right:half+R(s),bank:0,lift:high,lo:-half,hi:half}
   })
   for(const p of list){const a=list[max(0,p.i-6)],b=list[min(list.length-1,p.i+6)];p.turn=(a.dx*b.dz-a.dz*b.dx)/((b.i-a.i)*PITCH)}
   return {...cut,index,path:list,length:long,gap}
 })
 // ---- Nearest place on the road
 const bins=new Map(),byRoad=new Map(),key=(i,j)=>i*4096+j,reach=skirt?28:18
 for(const road of roads)for(const p of road.path)for(let i=floor((p.x-reach)/BIN);i<=floor((p.x+reach)/BIN);i++)for(let j=floor((p.z-reach)/BIN);j<=floor((p.z+reach)/BIN);j++){
   const k=key(i,j);if(!byRoad.has(k))byRoad.set(k,[]);byRoad.get(k).push(p)
 }
 for(const p of path)for(let i=floor((p.x-reach)/BIN);i<=floor((p.x+reach)/BIN);i++)for(let j=floor((p.z-reach)/BIN);j<=floor((p.z+reach)/BIN);j++){
   const k=key(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p)
 }
 const spot={p:null,off:0,along:0},branch={p:null,off:0,along:0},aux={p:null,off:0,along:0}
 const beyond=s=>s.off>0?s.off-s.p.right:-s.off-s.p.left
 // The place on a second road, where there is one.
 function onCut(x,z){
   const bin=byRoad.get(key(floor(x/BIN),floor(z/BIN)))
   if(!bin)return null
   let best=Infinity,p=null
   for(const q of bin){const d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;p=q}}
   const along=(x-p.x)*p.dx+(z-p.z)*p.dz
   if(abs(along)>1.5)return null
   branch.p=p;branch.along=along;branch.off=(z-p.z)*p.dx-(x-p.x)*p.dz
   return branch
 }
 // The lap itself goes first where both are, then whichever is nearer to its edge.
 function near(x,z){
   const main=nearMain(x,z,spot)
   if(!roads.length||main&&beyond(main)<=0)return main
   const cut=onCut(x,z)
   return cut&&(!main||beyond(cut)<beyond(main))?cut:main
 }
 function nearMain(x,z,spot){
   const bin=bins.get(key(floor(x/BIN),floor(z/BIN)))
   let best=Infinity,p=null
   if(bin)for(let i=0;i<bin.length;i+=4){const q=bin[i],d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;p=q}}
   if(!p)return null
   for(let k=-4,c=p.i;k<=4;k++){const q=path[(c+k+n)%n],d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;p=q}}
   spot.p=p;spot.off=(z-p.z)*p.dx-(x-p.x)*p.dz;spot.along=(x-p.x)*p.dx+(z-p.z)*p.dz
   return spot
 }
 // How far a kicker lifts the road: a curve up to the lip, then straight down.
 function kick(p,off){
   let high=0
   for(const [from,lip,h,lo,hi] of kickers){
     const d=p.distance;if(d<=from||d>=lip+.6||off<=lo-.5||off>=hi+.5)continue
     const u=min(1,(d-from)/(lip-from)),side=ease(min(off-lo+.5,hi+.5-off)/.8)
     high=max(high,h*u*u*(1.5-.5*u)*side*(d>lip?1-(d-lip)/.6:1))
   }
   return high
 }
 // Height of the road surface at `off` from the middle. The camber leans into
 // the bend like a saucer: flat inside, steeper outside.
 function level(p,off,along=0,bare=false){
   if(p.cut!==undefined){
     const {path:list}=roads[p.cut],q=list[clamp(p.i+(along<0?-1:1),0,list.length-1)],f=clamp(abs(along)/PITCH),own=p.lift*(1-f)+q.lift*f
     // It grows out of the road it leaves.
     const main=nearMain(p.x+p.dx*along-p.dz*off,p.z+p.dz*along+p.dx*off,aux)
     if(!main)return own
     const share=ease(beyond(main)/9)
     return share<1?own*share+level(main.p,clamp(main.off,-main.p.left,main.p.right),main.along,bare)*(1-share):own
   }
   const q=path[(p.i+(along<0?n-1:1))%n],f=clamp(abs(along)/PITCH)
   const at=p=>{const t=clamp((off*sign(p.bank)+p.half)/(p.left+p.half));return p.lift+abs(p.bank)*t**1.6+(bare||!kickers.length?0:kick(p,off))}
   return at(p)*(1-f)+at(q)*f
 }
 // Ground of the whole counter, on a grid, as the tires feel it.
 const {x0,x1,z0,z1}=bounds,cols=round((x1-x0)/CELL),rows=round((z1-z0)/CELL)
 // Made when somebody first drives here, not when the page loads.
 let data=null
 function survey(){
   data=new Float32Array((cols+1)*(rows+1))
   for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
     const x=x0+i*CELL,z=z0+j*CELL,s=near(x,z),wild=land(x,z)
     data[k]=wild
     if(!s)continue
     const over=s.off>0?s.off-s.p.right:-s.off-s.p.left
     // Outdoors a bank of earth runs from the road down to the land around it.
     const share=over<1.2?1:skirt?1-ease((over-1.2)/skirt):0
     if(share>0)data[k]=wild+(level(s.p,clamp(s.off,-s.p.left,s.p.right),s.along)-wild)*share
   }
 }
 const ground=(x,z)=>{
   if(!data)survey()
   const u=(x-x0)/CELL,v=(z-z0)/CELL
   if(!(u>=0&&v>=0&&u<cols&&v<rows))return 0
   const i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*(cols+1)+i
   return (data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+cols+1]*(1-a)+data[k+cols+2]*a)*b
 }
 // Off the road: sugar, which slows a car that is not boosting. 2 on a second road that
 // is all sugar: that slows two wheels as well.
 const rough=(x,z)=>{const s=near(x,z);return !!s&&(s.p.cut!==undefined&&roads[s.p.cut].rough?2:abs(s.off)>s.p.half+.35)}
 const highAt=p=>p.cut===undefined?tall.find(([a,b])=>p.distance>=a&&p.distance<=b)?.[2]??3.2:roads[p.cut].high??3.2
 // The barrier. Cars slide along it and lose a little speed.
 function rails(rig,dt){
   const {p,v,model}=rig,fx=-sin(rig.yaw),fz=-cos(rig.yaw)
   const roomOn=({p:o,off})=>(off>0?o.right:o.left)-(model.track+model.width)/2*abs(fx*o.dx+fz*o.dz)-abs(fx*o.dz-fz*o.dx)*(model.halfLength??noseOf(model))
   let s=nearMain(p.x,p.z,spot)
   // Where two roads meet, a car that has room on either is free.
   const cut=roads.length?onCut(p.x,p.z):null
   if(cut&&(!s||abs(cut.off)-roomOn(cut)<abs(s.off)-roomOn(s)))s=cut
   if(!s)return 0
   const {p:o,off}=s,wall=off>0?o.right:o.left,room=roomOn(s)
   if(abs(off)<=room||abs(off)>wall+1.6||p.y>level(o,clamp(off,-o.left,o.right))+highAt(o))return 0
   const side=sign(off),nx=-o.dz*side,nz=o.dx*side,over=abs(off)-room
   p.x-=nx*over;p.z-=nz*over
   const out=v.x*nx+v.z*nz
   if(out>0){
     v.x-=nx*out*1.15;v.z-=nz*out*1.15
     const k=1-min(.12,out*.011);v.x*=k;v.z*=k
     // Nobody stops dead: part of a straight hit carries the car on along the wall, the
     // way it was going, or the way the nose points.
     if(out>4){
       const along=v.x*o.dx+v.z*o.dz,way=sign(abs(along)>1.5?along:fx*o.dx+fz*o.dz||1),more=max(0,out*GLANCE-max(0,along*way)*.5)*way
       v.x+=o.dx*more;v.z+=o.dz*more
     }
   }
   // It pushes at axle height: the nose turns along the road and nothing rolls.
   const along=v.x*o.dx+v.z*o.dz
   let turn=atan2(-o.dx*sign(along||1),-o.dz*sign(along||1))-rig.yaw
   turn=atan2(sin(turn),cos(turn))
   if(abs(turn)<1.5)rig.omega.y+=(turn*6-rig.omega.y)*min(1,dt*12)
   const roll=rig.omega.x*fx+rig.omega.z*fz,k=min(1,dt*20)
   rig.omega.x-=fx*roll*k;rig.omega.z-=fz*roll*k
   return max(0,out)
 }
 // Moves a camera out of what stands in the road, to the side it is on. It
 // starts early, so a camera that follows a car past it glides out.
 // `way` is the side to pass on, 1 for right and -1 for left. Without it, the nearer one.
 // Returns whether it is right beside one, where it cannot change sides.
 function aside(p,way=0){
   const s=near(p.x,p.z);let beside=false
   if(!s)return beside
   for(const [from,to,half] of islands){
     const d=s.p.distance+s.along,t=min(ease((d-from+25)/20),ease((to+25-d)/20)),side=way||(s.off<0?-1:1),need=(half+1.1)*t-s.off*side
     if(t>0&&need>0){p.x-=s.p.dz*need*side;p.z+=s.p.dx*need*side}
     if(d>from-4&&d<to+1.5)beside=true
   }
   return beside
 }
 // For the rules of the race, which only know the lap: where a car on a second road
 // would be on it.
 const seen={x:0,y:0,z:0}
 function main(p){
   if(!roads.length)return p
   const s=near(p.x,p.z);if(!s||s.p.cut===undefined)return p
   const o=s.p,d=(o.distance+length)%length,q=at(d),off=clamp(s.off,-q.half,q.half),step=d-q.distance
   seen.x=q.x+q.dx*step-q.dz*off;seen.z=q.z+q.dz*step+q.dx*off;seen.y=p.y
   return seen
 }
 // Where a barrier has to be left out: its place is inside another road. `pad` more.
 function open(p,side,pad=0){
   if(!roads.length)return false
   const o=side*((side>0?p.right:p.left)+pad),x=p.x-p.dz*o,z=p.z+p.dx*o
   const s=p.cut===undefined?onCut(x,z):nearMain(x,z,aux)
   return !!s&&beyond(s)<-pad
 }
 // The stretches of a road's barrier that stand, as [first, last] point, `path` of the
 // lap or of a second road.
 function closed(list,side,pad=0){
   const runs=[];let from=null
   for(const p of list){const gap=open(p,side,pad);if(!gap&&from===null)from=p.i;if(gap&&from!==null){runs.push([from,p.i]);from=null}}
   if(from!==null)runs.push([from,list.length-1]);return runs
 }
 // Place on a second road, `s` units from its start.
 const besideCut=(index,s,side=0)=>{const p=roads[index].path[clamp(round(s/PITCH),0,roads[index].path.length-1)];return {x:p.x-p.dz*side,z:p.z+p.dx*side,y:level(p,side),dx:p.dx,dz:p.dz,turn:atan2(-p.dx,-p.dz),p}}
 // The part of each that runs outside the lap, for drawing it.
 for(const road of roads){
   // A car that changes from one to the other should not seem to jump ahead or back.
   const {path:list,from}=road,ahead=d=>(d-from+length)%length,off=list.filter(p=>beyond(nearMain(p.x,p.z,aux)??{off:99,p:{right:0}})>0)
   if(off.length){
     const keys=[[0,0],...[off[0],off.at(-1)].map(p=>[p.i,ahead(nearMain(p.x,p.z,aux)?.p.distance??p.distance)]),[list.length-1,road.gap]]
     if(keys.every((k,i)=>!i||k[1]>keys[i-1][1]))for(const p of list){const i=max(1,keys.findIndex(k=>k[0]>=p.i)),[a,u]=keys[i-1],[b,v]=keys[i];p.distance=(from+u+(v-u)*(p.i-a)/(b-a))%length}
   }
   const free=road.path.filter(p=>[-1,0,1].some(k=>{const o=k*(k>0?p.right:p.left),s=nearMain(p.x-p.dz*o,p.z+p.dx*o,aux);return !s||beyond(s)>0}))
   road.free=[free[0].i,free.at(-1).i]
 }
 // Place beside the road: `side` counts from the middle, positive to the right.
 const beside=(d,side=0)=>{
   const at=(d%length+length)%length,p=path.findLast(p=>p.distance<=at)
   return {x:p.x-p.dz*side,z:p.z+p.dx*side,y:level(p,side),dx:p.dx,dz:p.dz,turn:atan2(-p.dx,-p.dz),p}
 }
 const outside=(x,z,pad=1)=>x<x0+pad||x>x1-pad||z<z0+pad||z>z1-pad
 // Names round the lap: `sections` is [from, name, note, ...] in order, and
 // `off` what everything away from the road is called.
 function name(sections,off){
   const sectionAt=d=>sections.findLast(s=>s[0]<=d)??sections[0]
   const middle=i=>path.findLast(p=>p.distance<=(sections[i][0]+(sections[i+1]?.[0]??length))/2)
   return {sectionAt,places:sections.slice(0,-1).map(([,name,note],i)=>{const p=i?middle(i):path[60];return [name,p.x,p.z,note]}),
     regionAt:(x,z)=>{const s=near(x,z);return [s?sectionAt(s.p.distance)[1]:off]}}
 }
 return {path,length,cuts:roads,main,open,closed,besideCut,tall,land,aside,kickers,start,near,level,ground,rough,rails,islands,ramps,bounds,beside,outside,name}
}
