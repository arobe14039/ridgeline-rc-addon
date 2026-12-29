// Race rules shared by the browser, the room server and the tests: the cup, the
// grid, who is ahead, points and the driver that takes over after the flag.
// No renderer or DOM imports.
import {circuits} from './trials.js'
import {flights} from './rings.js'
import {raceCourses} from './racecourses.js'
import {raceFlight,airGrid,airProgress} from './airrace.js'
import {vehicles} from './models.js'
import {tune,slots} from './tuning.js'
import {validSetup,raceBias,character,WORTH,ZEST} from './raceparts.js'
export {validSetup,raceBias}
const {hypot,sqrt,floor,sin,cos,atan2,min,max,abs,round}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// Race gates reach past the edge of the road, so running wide costs time but
// not the lap. Cutting a corner still misses one.
const WIDE=3
// A track made for racing, see racetrack.js. It exists in race mode only: free
// roam, time trials and pins never list it. `lone`: no other scene has it.
function raceOnly({COURSE:course,title:name,layout,pads,boxes,cogs}){
 const {path,length}=layout,count=round(length/24),gates=Array.from({length:count},(_,i)=>{
   const {x,z,dx,dz,left,right}=path[round(i*path.length/count)]
   return {x,z,dx,dz,half:max(left,right)+1}
 })
 return {id:course,course,name,gates,length,path,layout,lone:true,side:2.7,pads,boxes,cogs}
}
export const tracks=[...circuits.map(c=>c&&{...c,gates:c.gates.map(g=>({...g,half:g.half+WIDE}))}),
 ...raceCourses.slice(5).map(raceOnly)]
// Half the width of the road at a point of its path.
export const roadHalf=(track,p)=>p?.half??track.gates[0].half-WIDE
// One cup for everything on wheels: raceTune brings the trucks up to the pace of the
// cars. `races` lists course and laps in order, all on the tracks made for racing.
// The planes have their own, on every course.
const id=name=>vehicles.findIndex(v=>v.id===name)
const cupOf=(name,note,races,cars)=>({name,note,cars:cars.map(id),races:races.map(([course,laps])=>({course,laps,name:tracks[course].name}))})
export const cups=[
 cupOf('Race Circuit','Four tracks for every car and truck',[[5,3],[6,3],[7,3],[8,3]],['gymkhana-sti','apex-27','mg-midget-1972','kdx200-1987','skitter-8','clay-comet','red-bull-rb22',
   'cj5-1976','scx30-k10','sportsman-570','scx30-rubicon','tall-order','cragjack','dust-baron']),
 {name:'Flight Cup',note:'Five ring races for the planes',air:true,cars:['swift-a1','balsa-biplane','paper-plane'].map(id),
   races:[1,4,0,3,2].map(course=>({course,laps:flights[course].laps,name:flights[course].name,air:true}))}
]
// How good the computer drivers are.
export const levels=['Easy','Medium','Hard']
// Points for first to eighth place.
export const POINTS=[10,8,6,5,4,3,2,1]
// What a race runs on: the road, or the hoops above it.
export const trackOf=({course,air})=>(air?flights:tracks)[course]
// Gate crossings from the start line to the flag, both included.
export const finishOf=race=>race.laps*trackOf(race).gates.length+1

// Spot on the road, `back` units before the start line and `side` to the right.
export function roadSpot(track,distance,side=0){
 const {path,length}=track,at=(distance%length+length)%length
 let i=0,j=path.length-1
 while(i<j){const mid=(i+j+1)>>1;path[mid].distance<=at?i=mid:j=mid-1}
 const p=path[i],step=at-p.distance
 return {x:p.x+p.dx*step-p.dz*side,z:p.z+p.dz*step+p.dx*side,y:p.y===undefined?undefined:p.y+1,a:atan2(-p.dx,-p.dz)}
}
// Two columns, the second half a row behind. Slot 0 is pole position.
const ROW=4.6,SIDE=1.3
export const grid=(track,slot)=>track.air?airGrid(track,slot):roadSpot(track,-3-slot*ROW/2,(slot%2?1:-1)*(track.side??SIDE))

// Places in the road that a car can only clear at speed, such as the loop.
const leaps=track=>track.leaps??=track.path.flatMap((p,i)=>{
 const q=track.path[i+1]
 return q&&hypot(q.x-p.x,q.z-p.z)>2.5?[q.distance]:[]
})
export const gateAt=(track,passed)=>(passed%track.gates.length)*track.length/track.gates.length
// How far before its last gate a car may be without having strayed. Something that
// stands in the road can put a recovered car more than one gate back.
export const slack=track=>max(track.length/track.gates.length,min(64,track.length/4))
// Where a recovered car goes back on the road, as a distance into the lap: the
// last safe place, never ahead of the gates it has passed. From a standstill it
// could not clear a leap, so it goes past one.
export function respawnAt(track,passed,safe){
 if(!passed)return -3
 const from=gateAt(track,passed-1),gap=track.length/track.gates.length
 const along=((safe-from)%track.length+track.length)%track.length
 const at=from+(along<gap+1?along:0),leap=leaps(track).find(d=>at<d+1&&at>d-26)
 // Nor in front of something that stands in the road.
 const block=track.layout?.islands.find(([a,b])=>at>a-36&&at<b+3)
 return block?block[0]-36:leap===undefined?at:leap+6
}
// Follows a car along the road. Decks that cross are told apart by height, and
// by looking near the last place first.
export class Tracker{
 constructor(track){this.track=track;this.at=0;this.lost=true;this.off=0}
 find(p){
   if(this.track.layout)p=this.track.layout.main(p)
   const {path}=this.track,n=path.length
   const cost=q=>hypot(q.x-p.x,q.z-p.z)+(q.y===undefined?0:3*max(0,abs(q.y+.6-p.y)-1.5))
   let best=Infinity,at=this.at
   const look=i=>{const c=cost(path[i]);if(c<best){best=c;at=i}}
   if(!this.lost)for(let k=-12;k<=40;k++)look((this.at+k+n)%n)
   if(this.lost||best>9)for(let i=0;i<n;i++)look(i)
   this.at=at;this.lost=best>14;this.off=best
   return path[at]
 }
}
// Distance raced, in gates: those passed, plus how far along the road to the next
// one. News of a gate comes a moment before or after the car is seen there, so
// a car may be a little short of its last gate or past its next one.
const LATE=8
export function progress(track,passed,p){
 if(track.air)return airProgress(track,passed,p)
 if(track.layout)p=track.layout.main(p)
 const {path,length}=track,n=path.length,room=length/track.gates.length
 // On the grid the one nearest to the line leads.
 if(!passed){const a=track.gates[0];return 1-min(.99,max(0,(a.x-p.x)*a.dx+(a.z-p.z)*a.dz)/60)}
 // The stretch to look at starts a little before the last gate passed.
 const gate=gateAt(track,passed-1),from=(gate-LATE+length)%length,end=room+2*LATE
 let i=floor(from/length*n)
 while(i&&path[i].distance>from)i--
 while(i<n-1&&path[i+1].distance<=from)i++
 let best=Infinity,far=0
 for(let k=0;k<n;k++){
   const a=path[(i+k)%n],b=path[(i+k+1)%n],at=k?((a.distance-from)%length+length)%length:a.distance-from
   if(at>end)break
   const x=b.x-a.x,z=b.z-a.z,long=x*x+z*z,share=max(0,min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(long||1)))
   const off=hypot(a.x+x*share-p.x,a.z+z*share-p.z)
   if(off<best){best=off;far=at+share*sqrt(long)}
 }
 return passed+max(0,min(end,far))/room-LATE/room
}
// Finished cars by time, then everyone else by distance.
export const order=list=>[...list].sort((a,b)=>
 (a.time??Infinity)-(b.time??Infinity)||b.far-a.far||a.slot-b.slot)
// Total points, then the better single results, then the last race.
export const standings=list=>[...list].sort((a,b)=>{
 if(a.points!==b.points)return b.points-a.points
 const p=[...a.places].sort((x,y)=>x-y),q=[...b.places].sort((x,y)=>x-y)
 for(let i=0;i<max(p.length,q.length);i++)if(p[i]!==q[i])return (p[i]??99)-(q[i]??99)
 return (a.places.at(-1)??99)-(b.places.at(-1)??99)||a.slot-b.slot
})
export const nth=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]??'th')

// Where to be across the road to get round what stands in it, for `side` as
// asked. Starts in time to move over.
export function aside(track,at,side,room=1.6,soon=36){
 for(const [from,to,half,way] of track.layout?.islands??[]){
   const d=((at-from+soon)%track.length+track.length)%track.length
   if(d<to-from+soon+2&&abs(side)<half+room)return (abs(side)>.5?Math.sign(side):way)*(half+room)
 }
 return side
}
// Drives a car along the road. `pace` scales how hard it pushes, `side` is how
// far right of the middle it keeps.
export function racingLine(track,car,tracker,pace=1,side=0){
 const {path}=track,n=path.length
 side=aside(track,tracker.find(car.p).distance,side)
 const speed=hypot(car.v.x,car.v.z),spacing=track.length/n
 const ahead=d=>path[(tracker.at+max(1,round(d/spacing)))%n]
 const q=ahead(2.4+speed*.32)
 let turn=atan2(car.p.x-q.x+q.dz*side,car.p.z-q.z-q.dx*side)-car.yaw
 turn=atan2(sin(turn),cos(turn))
 // Slow for the sharpest change of heading in the next stretch.
 const here=path[tracker.at]
 let bend=0
 for(const d of [4,7,10,13,16].map(d=>d*(.5+speed/18))){
   const f=ahead(d),g=ahead(d+3)
   bend=max(bend,abs(f.dx*g.dz-f.dz*g.dx))
 }
 const limit=(bend>.1?7+2/bend:30)*pace
 const facing=-sin(car.yaw)*here.dx-cos(car.yaw)*here.dz
 return {limit,gas:speed>limit?0:min(1,.8*pace),brake:speed>limit+3,steering:clamp(turn*(facing<0?2:2.2)/(1+speed*.02),-1,1)}
}

// ---- Race build ---------------------------------------------------------------
const cosmetic=new Set(['paint','finish','wheel','trim','glass'])
// Everyone races the factory chassis with their own finish. Color 0 keeps the
// paint from the garage; every other part only moves a point between figures.
export function raceTune(model,parts){
 const color=validSetup(parts)?parts[0]:0
 const tuned=tune(model.base,slots.map(([key],i)=>key==='paint'&&color?color:cosmetic.has(key)?model.settings[i]:0))
 const drive={...tuned.drive}
 if(tuned.body==='plane')return Object.freeze({...tuned,flight:raceFlight(model.base?.id??model.id)})
 // Trucks get racing gears. kart.js keeps them on their wheels at that speed.
 if(!tuned.road)Object.assign(drive,{high:RACE.high,thrust:drive.thrust*RACE.thrust,grip:drive.grip*RACE.grip,ramp:5.8,rate:5.4,fade:RACE.fade,drag:4})
 // The slower cars catch up more than half of what they lack, and the Nightjar
 // comes down to the others, so that any of them can win.
 else drive.high=min(FAST,max(drive.high,FAST-(FAST-drive.high)*.45))
 // Its racing slicks stay at home, too.
 if(tuned.formula)Object.assign(drive,{grip:1.56,lock:.62,loss:.115})
 // The climb to top speed: the pull fades on the way, and every vehicle climbs alike.
 drive.ease=CLIMB
 drive.thrust*=PULL[model.base?.id??model.id]??1
 drive.zest=drive.turn=1
 // What the vehicle is good at, and then what its parts add.
 for(const [speed,launch,grip] of [character(model.base).slice(1),raceBias(parts,model.base)]){
   drive.high*=1+speed*WORTH[0]/100
   drive.thrust*=1+launch*WORTH[1]/100
   // As in the best kart games, a quick launch also makes every boost last longer.
   drive.zest*=1+launch*ZEST/100
   // Grip in a race is how tight a bend the car takes, plain or in a drift: kart.js.
   drive.turn*=1+grip*WORTH[2]/100
 }
 // `kart`: kart.js looks after its landings.
 return Object.freeze({...tuned,eager:false,kart:true,drive,...tuned.formula&&{downforce:.004}})
}
const CLIMB=.5
// Measured so that cars and trucks take about 1.65 s to 90% of their top speed. The
// bike takes 1.8: with more pull it falls over.
const PULL={'gymkhana-sti':.973,'apex-27':1.09,'mg-midget-1972':1.145,'skitter-8':.95,'clay-comet':.95,'kdx200-1987':1.3,'cj5-1976':.967,'scx30-k10':.967,'sportsman-570':.805,'scx30-rubicon':.967,'tall-order':.686,'cragjack':.667,'dust-baron':.705,'red-bull-rb22':.64}
const FAST=17.8
const RACE={high:17.5,thrust:1.75,grip:1.12,fade:.0035}
