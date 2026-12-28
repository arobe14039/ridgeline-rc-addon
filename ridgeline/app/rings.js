// Runways, flying areas and ring courses for the plane. Data only: the tests
// fly every course against the real terrain.
import {Vector3 as V} from './node_modules/three/build/three.module.js'
import {flightOf,curve} from './wings.js'
import {offTable} from './tabletop.js'
import {desk} from './playroom.js'
import {fence} from './yard.js'
const {abs,sin,cos,hypot,round,atan2}=Math
export const RUNWAY={length:24,width:5.4}
// Centre and take-off heading, on the flattest open ground of each course.
export const runways=[
 [{name:'Dry Lake strip',x:-.1,z:81,a:-1.309}],
 [{name:'Countertop strip',x:54,z:84.6,a:0},{name:'Paddock strip',x:10,z:26.8,a:Math.PI/2}],
 [{name:'Playmat strip',x:-3,z:14,a:0},{name:'Bed Top strip',x:-30.6,z:-42,a:-Math.PI/2}],
 [{name:'Test strip',x:-24,z:44,a:-Math.PI/2}],
 [{name:'Patio strip',x:0,z:81,a:-Math.PI/2}],
 // The courses for races only have none.
 [],[],[],[]
]
// Threshold: wheels just inside the near end.
export function threshold({x,z,a,y},inset=1.9){
 const d=RUNWAY.length/2-inset
 return {x:x+sin(a)*d,z:z+cos(a)*d,a,y}
}
const underDesk=(x,y,z)=>abs(x-desk.x)<desk.w/2+.2&&abs(z-desk.z)<desk.d/2+.2&&y>desk.h-1.6&&y<desk.h-.2
// Past these lines the plane turns itself back. `pad` is the hard stop.
export const zones=[
 {x0:-92,x1:92,z0:-92,z1:182,pad:9,ceiling:44},
 {x0:-64,x1:64,z0:-119,z1:103,pad:14,ceiling:42,open:offTable},
 {x0:-122,x1:122,z0:-110,z1:110,pad:12,ceiling:62,solid:underDesk},
 {x0:-54,x1:54,z0:-54,z1:54,pad:7,ceiling:36},
 {x0:-88,x1:88,z0:-88,z1:88,pad:fence-90,ceiling:52},
 {x0:-128,x1:122,z0:-98,z1:88,pad:14,ceiling:42},
 {x0:-140,x1:136,z0:-104,z1:102,pad:14,ceiling:52},
 {x0:-150,x1:152,z0:-120,z1:118,pad:14,ceiling:62},
 {x0:-136,x1:136,z0:-124,z1:124,pad:14,ceiling:60}
]
// The ground a plane can touch: the desk top counts, the drop beside the
// kitchen counter does not.
export function airGround(course,height){
 const {open}=zones[course]
 if(open)return (x,z,y,head)=>open(x,z)?-40:height(x,z,y,head)
 if(course!==2)return height
 return (x,z,y=Infinity,head)=>{
   const h=height(x,z,y,head)
   return abs(x-desk.x)<desk.w/2&&abs(z-desk.z)<desk.d/2&&y+2>=desk.h?Math.max(h,desk.h):h
 }
}

// Hoops are RING wide where a course gets tight and OPEN where a whole grid
// arrives at once. Boost hoops are small, optional and worth the detour.
export const RING=3.3,OPEN=4.4,GOLD=2.3
// How far outside the hoop still counts: half a wing may clip the paint.
const GRACE=.5
// One lap per course: [x, y, z, radius]. The first hoop is the start and finish
// of every lap. A boost is [hoop before it, share of the way to the next, units
// to the right of the line, units above it].
// `front` is how far past the middle of the runway the first plane starts.
const plans=[
 {id:'canyon-rings',course:0,name:'Canyon Rings',laps:3,front:-1,points:[
  [36,8,62.5,OPEN],[55,10,42,OPEN],[59,9,18,3.8],[45,8,-5],[20,9.5,-13],[-1,10,-33],[-20,16.5,-49],[-42,20,-48],[-57,17,-24],[-61,10.5,4],[-55.3,7.5,26],[-49.7,7.5,44],[-53.5,7.5,60],[-50,8,79],[-29,9.5,90],[2,8,83,OPEN]],
  boosts:[[1,.5,3,-1],[4,.5,-4,-2],[12,.45,0,0]]},
 {id:'counter-rings',course:1,name:'Countertop Rings',laps:3,points:[
  [54,6,50,OPEN],[46,6.5,24,OPEN],[27,6.5,4],[20,10,-18],[2,13.5,-38],[-5,10.5,-58,OPEN],[-8,8.5,-83,OPEN],[-19,11,-98],[-37,13,-93],[-45,12.5,-72],[-37,10,-50],[-22,7.5,-28],[-24,7,-8],[-38,6.5,10],[-34,6,34],[-11,6,48],[10,6.5,63],[34,6.5,71]],
  boosts:[[1,.5,4,-1.5],[9,.5,-3,-2],[14,.5,-4,0]]},
 {id:'bedroom-rings',course:2,name:'Bedroom Rings',laps:3,strip:1,points:[
  [14,13,-44,OPEN],[44,9,-43,OPEN],[78,7.5,-38],[95,8,-14],[96,10,14],[90,11,38],[75,12.5,55.5],[55,13,57],[24,14.5,58],[-8,10,60],[-38,9,54],[-47,10,30],[-44,12.5,6],[-36,18.5,-20]],
  boosts:[[2,.5,4,-2],[8,.55,-4,-2],[11,.5,3,0]]},
 {id:'training-rings',course:3,name:'Training Rings',laps:3,points:[
  [6,5.5,44,OPEN],[33,7,39,OPEN],[45,8.5,16],[32,9,-6],[6,8,-7],[-21,7.5,1],[-43,9,-10],[-42,12,-34],[-19,15,-45],[7,15.5,-37],[12,15,-14],[-5,12,7],[-28,8.5,12.5],[-42.5,7,20.5,3.8],[-43,5.6,35,3.8],[-29,5,44.5,3.8]],
  boosts:[[0,.5,3,0],[4,.5,-3,0],[11,.5,3,-1]]},
 {id:'yard-rings',course:4,name:'Backyard Rings',laps:3,points:[
  [30,6.5,79,OPEN],[54,8,62,OPEN],[63,8,36],[53,6,14],[60,8.5,-12],[63.5,5.5,-41],[58,6.5,-55,3.8],[49,12,-67,OPEN],[35,16.5,-72,OPEN],[20,19.5,-65],[4,21,-60,OPEN],[-26,14,-57],[-50,8,-39],[-59,5.5,-8],[-54,5.5,20],[-30,6.5,40],[-4,6.5,60]],
  boosts:[[2,.5,-4,-1],[13,.5,3,-1],[15,.5,-3,-1]]}
]
const ringAt=([x,y,z,radius=RING],a,b)=>{
 // Face halfway between the way in and the way out.
 const p=hypot(x-a[0],y-a[1],z-a[2]),q=hypot(b[0]-x,b[1]-y,b[2]-z)
 const u=(x-a[0])/p+(b[0]-x)/q,v=((y-a[1])/p+(b[1]-y)/q)*.6,w=(z-a[2])/p+(b[2]-z)/q,n=hypot(u,v,w)
 return {x,y,z,dx:u/n,dy:v/n,dz:w/n,radius,reach:radius+GRACE}
}
// Smooth line through [x, y, z] points, about one point a unit. `start` tells
// where each given point went.
function curveThrough(p,loop){
 const path=[],start=[],n=p.length,at=i=>loop?p[(i+n)%n]:p[i]
 for(let i=0;i<n;i++){
   const b=p[i],a=at(i-1)??b,c=at(i+1)??b.map((v,k)=>v+(v-p[i-1][k])*.6),d=at(i+2)??c
   start.push(path.length)
   const m=Math.ceil(hypot(...b.map((v,k)=>c[k]-v)))
   for(let j=0;j<m;j++){
     const t=j/m
     path.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))))
   }
 }
 return {path,start}
}
export const flightPath=({gates})=>curveThrough(gates.map(g=>[g.x,g.y??0,g.z])).path
// Laps for races: hoops all the way round, the smooth line through them, and
// the runway everyone starts from. Indexed by course.
export const flights=plans.map(({id,course,name,points,laps,boosts,strip=0,front=5})=>{
 const n=points.length,gates=points.map((p,i)=>ringAt(p,points[(i+n-1)%n],points[(i+1)%n]))
 const {path,start}=curveThrough(points.map(p=>p.slice(0,3)),true)
 const length=path.reduce((s,p,i)=>s+hypot(...p.map((v,k)=>v-path[(i+1)%path.length][k])),0)
 const gold=boosts.map(([after,share,side,up])=>{
   const from=start[after],i=Math.round(from+share*((start[after+1]??path.length)-from))
   const [x,y,z]=path[i],[X,Y,Z]=path[(i+1)%path.length],flat=hypot(X-x,Z-z),far=hypot(flat,Y-y)
   return {x:x-(Z-z)/flat*side,y:y+up,z:z+(X-x)/flat*side,dx:(X-x)/far,dy:(Y-y)/far,dz:(Z-z)/far,radius:GOLD,reach:GOLD+GRACE,at:i,side,up}
 })
 return {id,course,name,air:true,laps,gates,path,start,length,boosts:gold,front,strip:runways[course][strip]}
})
// Same shape as every other trial: take off, then one lap. Gate 0 is the
// painted line on the runway, so the take-off counts, and the first hoop is
// also the last.
export const rings=flights.map(({id,course,name,strip,boosts,gates:lap})=>{
 const start=threshold(strip),dx=-sin(strip.a),dz=-cos(strip.a)
 const line={x:start.x+dx*2.6,z:start.z+dz*2.6,dx,dz,half:RUNWAY.width/2+.8}
 const [first]=lap,gates=[line,{...first,...ringAt([first.x,first.y,first.z,first.radius],[line.x,0,line.z],[lap[1].x,lap[1].y,lap[1].z])},...lap.slice(1),first]
 // Raise this when handling changes make old ring times unfair.
 let hash=3
 for(const g of [...gates,...boosts])for(const n of [g.x,g.y??0,g.z,g.radius??0])hash=(Math.imul(hash,31)+round(n*20))|0
 const way=gates.map(g=>[g.x,g.y??0,g.z])
 return {id,course,name,ring:true,gates,boosts,start,version:hash>>>0,length:way.slice(1).reduce((s,p,i)=>s+hypot(...p.map((n,k)=>n-way[i][k])),0)}
})
// Fraction of the step at which a plane moving from a to b passes the plane of
// a ring, and how far from its centre. Rings count from either side.
export function pass(ring,a,b){
 const side=p=>(p.x-ring.x)*ring.dx+(p.y-ring.y)*ring.dy+(p.z-ring.z)*ring.dz
 const s0=side(a),s1=side(b)
 if(s0<0===s1<0)return null
 const t=s0/(s0-s1)
 return {t,off:hypot(a.x+(b.x-a.x)*t-ring.x,a.y+(b.y-a.y)*t-ring.y,a.z+(b.z-a.z)*t-ring.z)}
}
// Where to put the plane back after a crash: just past the last ring it flew.
export function resume(event,next){
 const g=event.gates[next-1]
 if(!g?.radius)return null
 return {x:g.x,y:g.y,z:g.z,a:atan2(-g.dx,-g.dz)}
}
const right=new V(),up=new V(),clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
// Stick position that gives a share of the full rate.
function stickFor(rate){
 let a=0,b=1
 for(let i=0;i<12;i++){const m=(a+b)/2;if(curve(m)<abs(rate))a=m;else b=m}
 return Math.sign(rate)*a
}
// lag: seconds a plane takes to answer the stick. look: how far past that to aim.
// corner: turn rate to plan bends with. The rest are how hard it corrects. Found
// by search over all five courses with both planes; tests/flight-race.test.mjs
// flies them all.
export const PILOT={lag:.24,look:.92,corner:1.03,lean:1.15,roll:3.65,climb:2.26,tight:2.34}
// Stick for a point (X, Y, Z), worked out from where the plane will be by the
// time it has answered.
export function aim(s,X,Y,Z){
 const table=flightOf(s.model),{lag}=PILOT,{p,v}=s,flat=hypot(v.x,v.z)||1,pace=Math.max(1,v.length()),spin=clamp(s.omega.y,-3,3)
 const now=atan2(-v.x,-v.z),then=now+spin*lag,mid=now+spin*lag/2
 const dx=X-p.x+sin(mid)*flat*lag,dz=Z-p.z+cos(mid)*flat*lag,far=Math.max(3,hypot(dx,dz)),dy=Y-p.y-v.y*lag
 let turn=atan2(-dx,-dz)-then;turn=atan2(sin(turn),cos(turn))
 right.set(1,0,0).applyQuaternion(s.q);up.set(0,1,0).applyQuaternion(s.q)
 const bank=atan2(right.y,up.y),climb=clamp(clamp(atan2(dy,far)*1.3,-.75,.75)-Math.asin(clamp(v.y/pace,-1,1)),-.6,.6)*PILOT.climb
 const rate=clamp(abs(turn)>1.5?3*Math.sign(turn):2*pace*sin(turn)/far,-PILOT.tight,PILOT.tight)
 // Bank until the turn that comes with it is enough, then pull for the rest.
 const lean=Math.asin(clamp(rate/table.turn*PILOT.lean,-.96,.96)),tilt=sin(bank)
 const pull=(Math.max(0,abs(rate)-table.turn*abs(tilt))*abs(tilt))+climb*Math.max(.25,cos(bank))
 return {turn,steering:stickFor((lean-bank)*PILOT.roll/table.rollRate),pitch:stickFor(pull/table.loopRate)}
}
// Demo pilot. `state` is {at:0} for a new flight.
export function navigate(s,path,state){
 if(!s.air)return {gas:1,steering:0,pitch:s.pace>8?.5:0}
 const gap=i=>hypot(...['x','y','z'].map((k,j)=>path[i][j]-s.p[k]))
 for(let i=state.at;i<Math.min(path.length,state.at+14);i++)if(gap(i)<gap(state.at))state.at=i
 const ahead=round(2+s.v.length()*(PILOT.lag+PILOT.look)),{turn,steering,pitch}=aim(s,...path[Math.min(path.length-1,state.at+ahead)])
 return {gas:abs(turn)>.7?-.2:.1,steering,pitch}
}
