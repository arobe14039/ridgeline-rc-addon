// Rules of a flight race that both the browser and the computer pilots need:
// the grid, boost hoops, slipstreams, contact and the racing pilot. No renderer
// or DOM imports.
import {pass,aim,PILOT} from './rings.js'
import {flight,balsa} from './wings.js'
const {hypot,sin,cos,atan2,min,max,round,abs}=Math
const clamp=(x,l,h)=>max(l,min(h,x))

// ---- The planes -----------------------------------------------------------------
// Off the shelf the biplane is a quarter slower, which no pilot can make up. A
// racing motor brings its laps level: it still turns tighter and tops out lower.
const race={'swift-a1':flight,'balsa-biplane':{...balsa,thrust:16.6,drag:.0455}}
// Percentage points of speed, acceleration and turning, from the setup.
export function raceFlight(id,[speed,launch,grip]){
 const table=race[id]??flight,k=1+launch/100,top=(1+speed/100)**2,turn=1+grip/100
 return {...table,thrust:table.thrust*k*top,drag:table.drag*k,turn:table.turn*turn,loopRate:table.loopRate*turn,rollRate:table.rollRate*turn}
}

// ---- The grid ---------------------------------------------------------------------
// Two columns down the runway, the second half a row behind. Slot 0 is in front.
const ROW=5,SIDE=1.45
export function airGrid({strip,front},slot){
 const along=front-slot*ROW/2,side=slot%2?SIDE:-SIDE,{x,z,a,y}=strip
 return {x:x-sin(a)*along+cos(a)*side,z:z-cos(a)*along-sin(a)*side,a,y,strip:true}
}
// Back in the air at the last hoop it flew, or on the grid before the first. Some
// bends are too tight from there, so a second try starts right before the next hoop.
export function airSpot(track,passed,slot=0,tries=0){
 if(tries>1){
   const {path}=track,i=(track.start[passed%track.gates.length]-11+path.length)%path.length,[x,y,z]=path[i],[X,,Z]=path[(i+1)%path.length]
   return {x,y,z,a:atan2(x-X,z-Z),fly:true}
 }
 if(!passed)return airGrid(track,slot)
 const g=track.gates[(passed-1)%track.gates.length]
 return {x:g.x,y:g.y,z:g.z,a:atan2(-g.dx,-g.dz),fly:true}
}
// Hoops flown, plus the share of the way to the next one.
export function airProgress(track,passed,p){
 const {gates}=track,n=gates.length,b=gates[passed%n]
 const span=(p,q)=>hypot(p.x-q.x,(p.y??q.y??0)-(q.y??p.y??0),p.z-q.z),to=span(p,b)
 if(!passed)return clamp(1-to/(span(airGrid(track,7),b)+3),0,.999)
 const from=span(p,gates[(passed-1)%n])
 return passed+min(.999,from/(from+to||1))
}

// ---- Boosts and slipstream -----------------------------------------------------------
export const BOOST=2.2
const PUSH=.75,DRAFT=.24,WAKE=15
export class Rush{
 constructor(track){this.boosts=track.boosts;this.clear()}
 clear(){this.boost=this.draft=0;this.last=null}
 // Once a physics step, after the plane has moved. `others` are {p}. Returns
 // the number of the boost hoop it has just flown, or -1.
 step(s,dt,others=[]){
   const {p,v}=s,a=this.last,pace=v.length()
   this.last={x:p.x,y:p.y,z:p.z}
   this.boost=max(0,this.boost-dt)
   let hit=-1
   if(a&&s.air&&!s.wreck)this.boosts.forEach((ring,i)=>{
     const through=pass(ring,a,p)
     if(through&&through.off<=ring.reach){this.boost=BOOST;hit=i}
   })
   let towed=false
   if(s.air&&!s.wreck&&pace>6)for(const o of others){
     const dx=o.p.x-p.x,dy=o.p.y-p.y,dz=o.p.z-p.z,along=(dx*v.x+dy*v.y+dz*v.z)/pace
     if(along>2.5&&along<WAKE&&dx*dx+dy*dy+dz*dz-along*along<6.5){towed=true;break}
   }
   this.draft=clamp(this.draft+(towed?dt/.5:-dt/.7),0,1)
   s.rush=PUSH*min(1,this.boost/.5)+DRAFT*this.draft
   return hit
 }
}
// Two planes that touch slide apart. Nobody loses a wing to a rival.
export function jostle(s,o,dt){
 if(!s.air||s.wreck)return false
 const dx=s.p.x-o.p.x,dy=s.p.y-o.p.y,dz=s.p.z-o.p.z,far=hypot(dx,dy*1.6,dz)
 if(far>2.4||far<1e-3)return false
 const push=(2.4-far)*26*dt/far
 s.v.x+=dx*push;s.v.y+=dy*push*.6;s.v.z+=dz*push
 return true
}

// ---- The racing pilot ------------------------------------------------------------------
// `nav` is {at} and follows the lap for ever. `side` and `up` move the line,
// `gas` is the throttle.
export function racePilot(s,track,nav,{gas=1,side=0,up=0,greedy=false}={}){
 if(!s.air)return {gas:1,steering:0,pitch:s.pace>7.8?.5:0}
 const {path}=track,n=path.length,{p}=s
 const gap=i=>{const q=path[i%n];return hypot(q[0]-p.x,q[1]-p.y,q[2]-p.z)}
 if(nav.at===undefined||nav.lost){
   let best=Infinity
   for(let i=0;i<n;i++){const d=gap(i);if(d<best){best=d;nav.at=i}}
   nav.lost=false
 }else for(let i=nav.at,best=gap(i),end=i+14;i<end;i++){const d=gap(i);if(d<best){best=d;nav.at=i%n}}
 const pace=s.v.length(),at=d=>path[(nav.at+round(d))%n],heading=d=>{const a=at(d),b=at(d+2);return atan2(b[0]-a[0],b[2]-a[2])}
 const ahead=2+pace*(PILOT.lag+PILOT.look),q=at(ahead),r=at(ahead+1),dx=r[0]-q[0],dz=r[2]-q[2],flat=hypot(dx,dz)||1
 // Swing out through the boost hoops and back.
 if(greedy)for(const b of track.boosts){const w=clamp(1.6-abs(((nav.at+ahead-b.at+n*1.5)%n)-n/2)/8,0,1);side+=(b.side-side)*w;up+=(b.up-up)*w}
 const {turn,steering,pitch}=aim(s,q[0]-dz/flat*side,q[1]+up,q[2]+dx/flat*side)
 // Ease off for the sharpest bend of the next second.
 let bend=0
 for(let d=2;d<pace*.95;d+=3){const w=heading(d+7)-heading(d);bend=max(bend,abs(atan2(sin(w),cos(w)))/7)}
 const top=min(40,PILOT.corner/max(.01,bend))
 return {gas:abs(turn)>1.2||pace>top+1?-.6:pace>top?0:gas,steering,pitch}
}
