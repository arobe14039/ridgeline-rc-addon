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
 [{name:'Patio strip',x:0,z:81,a:-Math.PI/2}]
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
 {x0:-88,x1:88,z0:-88,z1:88,pad:fence-90,ceiling:52}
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

export const RING=3.3
const plans=[
 {id:'canyon-rings',course:0,name:'Canyon Rings',points:[
  [30,9,69],[52,11,47],[58,9,16],[53,12,-14],[47,17,-42],[33,22,-64],[8,27.5,-79],[-19,25,-74],[-41,17,-54],[-48,12,-27],[-50,9,2],[-53,10,28],[-50,11,46],[-37,16,63],[-17,10,76]]},
 {id:'counter-rings',course:1,name:'Countertop Rings',points:[
  [54,5.5,58],[49,8,36],[42,8.5,8],[37,9,-18],[22,12,-36],[0,12.5,-38],[-24,12,-35],[-41,11,-20],[-41,7,6],[-34,7,31],[-16,6.5,45],[5,8.5,55],[25,7,66]]},
 {id:'bedroom-rings',course:2,name:'Bedroom Rings',points:[
  [-2.6,6,-14],[12,11,-38],[34,15.5,-49],[62,12,-37],[86,12,-10],[90,14,24],[80,14,50],[55,13.5,56.5],[28,12,56],[-6,8,61],[-38,8,57],[-59,13,28],[-46,13,2],[-32,20,-24],[-34,20,-46]]},
 {id:'training-rings',course:3,name:'Training Rings',points:[
  [6,5,44],[32,7,36],[42,8,10],[36,9,-18],[12,11,-34],[-16,14,-34],[-38,14,-18],[-44,10,8],[-30,7,28]]},
 {id:'yard-rings',course:4,name:'Backyard Rings',points:[
  [27,7,76],[50,9.5,56],[63,9,26],[61,10,-8],[56,14,-40],[34,20,-64],[2,23.5,-75],[-30,19.5,-64],[-54,13,-44],[-61,9,-12],[-58,7.5,20],[-49,9,48],[-22,8.5,63]]}
]
// Same shape as every other trial. Gate 0 is the painted line on the runway,
// so the take-off counts. The last ring stops the clock.
export const rings=plans.map(({id,course,name,points})=>{
 const strip=runways[course][0],start=threshold(strip)
 const dx=-sin(strip.a),dz=-cos(strip.a)
 const line={x:start.x+dx*2.6,z:start.z+dz*2.6,dx,dz,half:RUNWAY.width/2+.8}
 const way=[[line.x,0,line.z],...points]
 const gates=[line,...points.map(([x,y,z],i)=>{
   const [ax,ay,az]=way[i],[bx,by,bz]=points[i+1]??[2*x-ax,y,2*z-az]
   // Face halfway between the way in and the way out.
   const p=hypot(x-ax,y-ay,z-az),q=hypot(bx-x,by-y,bz-z)
   let u=(x-ax)/p+(bx-x)/q,v=((y-ay)/p+(by-y)/q)*.6,w=(z-az)/p+(bz-z)/q
   const n=hypot(u,v,w)
   return {x,y,z,dx:u/n,dy:v/n,dz:w/n,radius:RING}
 })]
 // Raise this when handling changes make old ring times unfair.
 let hash=2
 for(const g of gates)for(const n of [g.x,g.y??0,g.z])hash=(Math.imul(hash,31)+round(n*20))|0
 return {id,course,name,ring:true,gates,start,version:hash>>>0,length:way.slice(1).reduce((s,p,i)=>s+hypot(...p.map((n,k)=>n-way[i][k])),0)}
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
// Smooth line through the rings, one point about every unit.
export function flightPath({gates}){
 const p=gates.map(g=>[g.x,g.y??0,g.z]),path=[]
 for(let i=0;i<p.length;i++){
   const a=p[i-1]??p[i],b=p[i],c=p[i+1]??p[i].map((v,k)=>v+(v-p[i-1][k])*.6),d=p[i+2]??c
   const n=Math.ceil(hypot(...b.map((v,k)=>c[k]-v)))
   for(let j=0;j<n;j++){
     const t=j/n
     path.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))))
   }
 }
 return path
}
const right=new V(),up=new V(),clamp=(x,m)=>Math.max(-m,Math.min(m,x))
// Stick position that gives a share of the full rate.
function stickFor(rate){
 let a=0,b=1
 for(let i=0;i<12;i++){const m=(a+b)/2;if(curve(m)<abs(rate))a=m;else b=m}
 return Math.sign(rate)*a
}
// Demo pilot. `state` is {at:0} for a new flight.
export function navigate(s,path,state){
 const flight=flightOf(s.model)
 if(!s.air)return {gas:1,steering:0,pitch:s.pace>8?.5:0}
 const gap=i=>hypot(...['x','y','z'].map((k,j)=>path[i][j]-s.p[k]))
 for(let i=state.at;i<Math.min(path.length,state.at+14);i++)if(gap(i)<gap(state.at))state.at=i
 const [X,Y,Z]=path[Math.min(path.length-1,state.at+11)]
 const dx=X-s.p.x,dy=Y-s.p.y,dz=Z-s.p.z,far=hypot(dx,dz),pace=Math.max(1,s.v.length())
 let turn=atan2(-dx,-dz)-atan2(-s.v.x,-s.v.z);turn=atan2(sin(turn),cos(turn))
 right.set(1,0,0).applyQuaternion(s.q);up.set(0,1,0).applyQuaternion(s.q)
 const bank=atan2(right.y,up.y),nose=Math.asin(s.v.y/pace)
 // The turn rate that curves onto the path. Bank for it, and pull back for
 // whatever a banked plane does not give for free.
 const rate=clamp(abs(turn)>1.4?3*Math.sign(turn):2*pace*sin(turn)/Math.max(5,far),2.4)
 const lean=Math.asin(clamp(rate/flight.turn*.7,.93))
 const pull=Math.max(0,abs(rate)-flight.turn*abs(sin(bank)))*abs(sin(bank))+(clamp(atan2(dy,far)*1.2,.7)-nose)*3
 return {gas:abs(turn)>.7?-.2:.2,steering:stickFor((lean-bank)*6/flight.rollRate),pitch:stickFor(pull/flight.loopRate)}
}
