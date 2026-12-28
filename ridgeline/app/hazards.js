// What moves on the race-only tracks by itself: oranges, robot mowers, tumbleweeds
// and tin robots that cross the road. Where each one is depends only on the time
// since the start, so the room server, the computer drivers and every browser find
// it in the same place. The server decides who was hit (items.js). No renderer or
// DOM imports.
import {raceCourse} from './racecourses.js'
const {sin,cos,abs,PI,max,min}=Math
// radius: how near the middle of a car may come. effect: see effects.js.
export const HAZARDS={
 orange:{name:'orange',radius:1.75,effect:'spin'},
 mower:{name:'robot mower',radius:1.85,effect:'spin'},
 tumbleweed:{name:'tumbleweed',radius:1.6,effect:'bump'},
 robot:{name:'tin robot',radius:1.7,effect:'bump'}
}
// [kind, distance round the lap, seconds to cross and come back, where in that it
// starts]. Straight or gently bent road, clear of boxes, pads and landings, so that
// everybody sees them in time.
const places={
 5:[['orange',444,8.4,0],['orange',454,8.4,.5],['orange',603,7.6,.25],['orange',613,7.6,.75]],
 6:[['mower',140,10.4,.1],['mower',152,10.4,.6],['mower',606,9.2,0],['mower',617,9.2,.5]],
 7:[['tumbleweed',194,5.6,0],['tumbleweed',206,6.4,.45],['tumbleweed',392,6,.3],['tumbleweed',404,5.2,.8],['tumbleweed',642,6.2,.1],['tumbleweed',655,5.4,.6]],
 8:[['robot',374,11,0],['robot',384,11,.5],['robot',570,9.6,.25],['robot',581,9.6,.75]]
}
export const hazards=[]
for(const [course,list] of Object.entries(places)){
 const {layout}=raceCourse(+course)
 hazards[course]=list.map(([kind,distance,every,from],i)=>({...HAZARDS[kind],id:i,kind,distance,every,from,p:layout.path.find(p=>p.distance>=distance),level:layout.level,path:layout.path}))
}
// Share of its time in which a tumbleweed is on its way. Then the wind drops.
const GUST=.72
// Where it is at `time` seconds: place, height of the road there, how high it is
// above it, which way it goes, how far it has rolled, and whether it is there.
export function hazardAt(h,time,out={}){
 const {p,kind}=h,u=((time/h.every+h.from)%1+1)%1,wall=kind==='tumbleweed'?[-p.left-6,p.right+6]:[-p.left+2,p.right-2]
 let side,speed,up=0,here=true
 if(kind==='tumbleweed'){
   const t=min(1,u/GUST);here=u<GUST
   side=wall[0]+(wall[1]-wall[0])*t;speed=(wall[1]-wall[0])/GUST/h.every
   // It clears the barriers with a big hop, and hops low over the road.
   const off=max(0,-p.left+2.5-side,side-p.right+2.5)
   up=.55*abs(sin(t*PI*5))+min(3,off*1.15)
 }else{
   const mid=(wall[0]+wall[1])/2,half=(wall[1]-wall[0])/2
   side=mid-half*cos(u*2*PI);speed=half*sin(u*2*PI)*2*PI/h.every
 }
 const lane=max(-p.left,min(p.right,side))
 out.side=side;out.speed=speed;out.up=up;out.here=here
 out.x=p.x-p.dz*side;out.z=p.z+p.dx*side;out.y=h.level(p,lane)
 out.dx=-p.dz*Math.sign(speed||1);out.dz=p.dx*Math.sign(speed||1)
 return out
}
