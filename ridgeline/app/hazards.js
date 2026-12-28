// What moves on the race-only tracks by itself: oranges, robot mowers, tumbleweeds
// and tin robots that cross the road, and more. Where each one is depends only on the time
// since the start, so the room server, the computer drivers and every browser find
// it in the same place. The server decides who was hit (items.js). No renderer or
// DOM imports.
import {raceCourse} from './racecourses.js'
const {sin,cos,abs,PI,max,min,hypot}=Math
// radius: how near the middle of a car may come. effect: see effects.js. A track adds
// kinds of its own with `export const hazardKinds={...}` in its layout file, with
// `voice:[running sound, rate, loudness, reach]`, and draws them with
// `scene.userData.roamers={kind:group=>model}`, see raceitems.js.
export const HAZARDS={
 orange:{turns:false,name:'orange',radius:1.75,effect:'spin'},
 mower:{name:'robot mower',radius:1.85,effect:'spin'},
 tumbleweed:{name:'tumbleweed',radius:1.6,effect:'bump'},
 robot:{name:'tin robot',radius:1.7,effect:'bump'}
}
// [kind, distance round the lap, seconds to cross and come back, where in that it
// starts, and more settings: see MOVES]. Straight or gently bent road, clear of boxes,
// pads and landings, so that everybody sees them in time. `cut:[index, s]` puts one on a
// second road, `s` units from its start. A track that exports
// `hazards` in its layout file, in the same form, uses those instead.
const places={
 6:[['mower',140,10.4,.1],['mower',152,10.4,.6],['mower',606,9.2,0],['mower',617,9.2,.5]],
 7:[['tumbleweed',194,5.6,0],['tumbleweed',206,6.4,.45],['tumbleweed',392,6,.3],['tumbleweed',404,5.2,.8],['tumbleweed',642,6.2,.1],['tumbleweed',655,5.4,.6]],
 8:[['robot',374,11,0],['robot',384,11,.5],['robot',570,9.6,.25],['robot',581,9.6,.75]]
}
// Share of its time in which a tumbleweed is on its way. Then the wind drops.
const GUST=.72
// The ways to move. `u` runs from 0 to 1 in `every` seconds. Each sets `along`, units
// down the road from its place, `side` across it and `up` above it, the speeds in both
// directions, and `here`: false while it cannot be met.
export const MOVES={
 // From side to side and back, slower near the edges. `margin` from the barrier.
 cross(h,u,o){
   const {p,margin=2}=h,a=-p.left+margin,b=p.right-margin,mid=(a+b)/2,half=(b-a)/2
   o.side=mid-half*cos(u*2*PI);o.across=half*sin(u*2*PI)*2*PI/h.every
 },
 // Blown over the barriers and the road, one way, with hops.
 blow(h,u,o){
   const {p}=h,a=-p.left-6,b=p.right+6,t=min(1,u/GUST);o.here=u<GUST
   o.side=a+(b-a)*t;o.across=(b-a)/GUST/h.every
   // It clears the barriers with a big hop, and hops low over the road.
   const off=max(0,-p.left+2.5-o.side,o.side-p.right+2.5)
   o.up=.55*abs(sin(t*PI*5))+min(3,off*1.15)
 },
 // Straight over the road from beyond one side to beyond the other, then away for a
 // while. `way`: 1 to the right, -1 to the left. `share` of the time it is under way,
 // `reach` beyond the barriers. With `long` it can be a train. `hop`: how high it
 // jumps over the barriers, from the floor behind them.
 pass(h,u,o){
   const {p,way=1,share=.5,reach=8}=h,far=reach+h.long,a=-p.left-far,b=p.right+far,t=min(1,u/share);o.here=u<share
   o.side=way>0?a+(b-a)*t:b-(b-a)*t;o.across=way*(b-a)/share/h.every
   if(h.hop){const e=min(abs(o.side+p.left),abs(o.side-p.right))/reach;o.up=h.hop*max(0,1-e*e)}
 },
 // Along the road for `run` units and back, `side` from the middle. With `once` it only
 // goes one way, against the traffic when `run` is negative, and starts again.
 along(h,u,o){
   const {run=40,side=0,once=false,share=1}=h
   if(once){const t=min(1,u/share);o.here=u<share;o.along=run*t;o.down=run/share/h.every}
   else{o.along=run*(.5-.5*cos(u*2*PI));o.down=run*PI*sin(u*2*PI)/h.every}
   o.side=side
 },
 // Hangs from `rope` units up and swings `wide` to both sides of `side`.
 swing(h,u,o){
   const {rope=12,wide=8,side=0}=h,most=Math.asin(min(.95,wide/rope)),a=most*sin(u*2*PI)
   o.side=side+rope*sin(a);o.up=rope*(1-cos(a));o.tilt=a
   o.across=rope*cos(a)*most*cos(u*2*PI)*2*PI/h.every
 },
 // Stands at `side`, bursts for `last` seconds and warns for `warn` seconds before.
 // `o.warn` runs from 0 to 1 in the warning, `o.burst` from 0 to 1 in the burst.
 burst(h,u,o){
   const {side=0,warn=1,last=1.5}=h,t=u*h.every,from=h.every-last
   o.side=side;o.here=t>=from;o.warn=t<from?max(0,1-(from-t)/warn):1;o.burst=o.here?(t-from)/last:0
 }
}
const usual={tumbleweed:'blow'}
export const hazards=[]
for(let course=5;raceCourse(course);course++){
 const track=raceCourse(course),{layout}=track,kinds={...HAZARDS,...track.hazardKinds}
 for(const kind in track.hazardKinds??{})HAZARDS[kind]=track.hazardKinds[kind]
 hazards[course]=(track.hazards??places[course]??[]).map(([kind,distance,every,from=0,more],i)=>({move:usual[kind]??'cross',long:0,high:1.5,...kinds[kind],...more,id:i,kind,distance,every,from,p:more?.cut?layout.besideCut(...more.cut).p:layout.path.findLast(p=>p.distance<=distance),level:layout.level,ground:layout.ground,path:layout.path,length:layout.length}))
}
const wrap=(x,n)=>(x%n+n)%n
// Where it is at `time` seconds: place, height of the road there, how high it is
// above it, which way it goes, how far it is across the road, and whether it is there.
export function hazardAt(h,time,out={}){
 const u=wrap(time/h.every+h.from,1)
 out.along=out.side=out.up=out.across=out.down=out.tilt=out.warn=out.burst=0;out.here=true
 MOVES[h.move](h,u,out)
 let p=h.p,step=0
 if(out.along){
   const n=h.path.length,d=wrap(p.distance+out.along,h.length);let i=Math.min(n-1,Math.floor(d/h.length*n))
   while(i&&h.path[i].distance>d)i--
   while(i<n-1&&h.path[i+1].distance<=d)i++
   p=h.path[i];step=d-p.distance
 }
 const {side}=out,lane=max(-p.left,min(p.right,side)),pace=hypot(out.across,out.down)
 out.p=p;out.speed=out.across||out.down;out.pace=pace
 out.x=p.x+p.dx*step-p.dz*side;out.z=p.z+p.dz*step+p.dx*side;out.y=h.level(p,lane,step)
 if(h.hop&&lane!==side){const floor=h.ground(out.x,out.z);out.y+=(floor-out.y)*min(1,abs(side-lane)/3)}
 if(pace>1e-6){out.dx=(p.dx*out.down-p.dz*out.across)/pace;out.dz=(p.dz*out.down+p.dx*out.across)/pace}
 else{out.dx=-p.dz;out.dz=p.dx}
 return out
}
// The point of its body that is nearest to (x, z). `long` is half its length, along the
// way it goes.
const spot={x:0,z:0}
export function nearest(h,at,x,z){
 const t=h.long?max(-h.long,min(h.long,(x-at.x)*at.dx+(z-at.z)*at.dz)):0
 spot.x=at.x+at.dx*t;spot.z=at.z+at.dz*t;return spot
}
