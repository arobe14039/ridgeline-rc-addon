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
export function layTrack({corners,start,wide,left,right,lift,bank,ramps=[],humps=[],islands=[],kickers=[],bounds,land=()=>0,skirt=0}){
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
 // ---- Nearest place on the road
 const bins=new Map(),key=(i,j)=>i*4096+j,reach=skirt?28:18
 for(const p of path)for(let i=floor((p.x-reach)/BIN);i<=floor((p.x+reach)/BIN);i++)for(let j=floor((p.z-reach)/BIN);j<=floor((p.z+reach)/BIN);j++){
   const k=key(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p)
 }
 const spot={p:null,off:0,along:0}
 function near(x,z){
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
 // Off the road: sugar, which slows a car that is not boosting.
 const rough=(x,z)=>{const s=near(x,z);return !!s&&abs(s.off)>s.p.half+.35}
 // The barrier. Cars slide along it and lose a little speed.
 function rails(rig,dt){
   const {p,v,model}=rig,s=near(p.x,p.z)
   if(!s)return 0
   const {p:o,off}=s,wall=off>0?o.right:o.left
   if(p.y>level(o,clamp(off,-o.left,o.right))+3.2||abs(off)>wall+1.6)return 0
   const fx=-sin(rig.yaw),fz=-cos(rig.yaw),skew=abs(fx*o.dz-fz*o.dx),square=abs(fx*o.dx+fz*o.dz)
   const room=wall-(model.track+model.width)/2*square-skew*(model.halfLength??noseOf(model))
   if(abs(off)<=room)return 0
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
 function aside(p,way=0){
   const s=near(p.x,p.z);if(!s)return
   for(const [from,to,half] of islands){
     const d=s.p.distance+s.along,t=min(ease((d-from+25)/20),ease((to+25-d)/20)),side=way||(s.off<0?-1:1),need=(half+1.1)*t-s.off*side
     if(t>0&&need>0){p.x-=s.p.dz*need*side;p.z+=s.p.dx*need*side}
   }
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
 return {path,length,land,aside,kickers,start,near,level,ground,rough,rails,islands,ramps,bounds,beside,outside,name}
}
