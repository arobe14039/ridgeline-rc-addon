// Computer pilots for flight races. Same interface as the drivers in bots.js, and
// like them they run on the server with the physics the players fly.
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
import {STEP} from './physics.js'
import {vehicles} from './models.js'
import {tune} from './tuning.js'
import {soar,park,launch,crash} from './wings.js'
import {flights,zones,airGround,pass} from './rings.js'
import {airGrid,airSpot,racePilot,Rush,jostle} from './airrace.js'
import {ground,postsOn} from './bots.js'
import {crossing} from './trials.js'
import {reconcile,advancePeer} from './network.js'
import {createDelay} from './clock.js'
import {finishOf,progress,raceTune} from './race.js'
import {createEffects} from './effects.js'
import {BALLOONS} from './skyitems.js'
const {min,max,round,hypot}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const skies=[]
export const warmSky=course=>skies[course]??=airGround(course,ground(course))
// Throttle from the slowest pilot to the quickest, and who goes for the boost
// hoops: pilots above this skill.
export const SKY=[{gas:[.08,.42],greed:2},{gas:[.36,.72],greed:.6},{gas:[.76,1],greed:.3}]

// `bots` are {id,car,settings,skill,slot}. Peers are the players' planes.
export function createSquad({course,laps,bots,level=0}){
 const height=warmSky(course),posts=postsOn(course),track=flights[course],total=finishOf({course,laps,air:true})
 const {gates}=track,n=gates.length,peers=new Map(),news=[],{gas:[slow,fast],greed}=SKY[level]
 let time=0,racing=false,lead=null,hung=[]
 const field=bots.map((bot,i)=>{
   const model=raceTune(tune(vehicles[bot.car],bot.settings))
   const sim={p:new V(),v:new V(),q:new Q(),omega:new V(),height,model,yaw:0,steer:0}
   const car={...bot,sim,rush:new Rush(track),fx:createEffects(),nav:{},side:[-.8,.8,0,-.4,.4][i%5],up:[.4,-.3,0][i%3],passed:0,time:null,
     delay:.1+.45*(1-bot.skill)*((i*7)%5)/4,missed:0,down:0,tries:0,phantom:0,epoch:1,seq:0,last:null,recoveries:0,pace:1}
   put(car,airGrid(track,bot.slot))
   return car
 })
 function put(car,spot){
   if(spot.fly)launch(car.sim,spot);else park(car.sim,spot)
   car.nav.lost=true;car.rush.clear();car.last=null;car.missed=car.down=0
 }
 // From the last hoop, taking it easy. One that still cannot make the next hoop
 // starts again right in front of it.
 function recover(car){
   car.tries++
   put(car,airSpot(track,car.passed,car.slot,car.tries))
   car.phantom=2;car.epoch++;car.recoveries++
 }
 function cross(car){
   car.passed++;car.missed=car.tries=0
   if(car.passed===total)car.time=time
   news.push([car.id,car.passed,round(time*1000)])
 }
 // Balloons in the way: over to the side with more room. The best see them sooner.
 function dodge(car){
   const {p,v}=car.sim,pace=v.length()||1
   let way=0,best=pace*(.7+.5*car.skill)
   for(const d of hung){
     const x=d.x-p.x,y=d.y-p.y,z=d.z-p.z,along=(x*v.x+y*v.y+z*v.z)/pace
     if(along<1||along>best||hypot(x,y,z)**2-along*along>(BALLOONS+1)**2)continue
     best=along;way=(x*v.z-z*v.x)/pace>0?1:-1
   }
   return way*2.6
 }
 function fly(car){
   const c=steer(car)
   // One who eases off for a bend does so in the middle of a boost as well.
   car.easing=c.gas<=0
   return car.fx.lost?{...c,gas:0}:c
 }
 function steer(car){
   if(car.time!==null)return racePilot(car.sim,track,car.nav,{gas:0,side:car.side*2,up:1.5})
   // A big lead makes a pilot ease off, a big gap makes one push.
   const gap=lead===null?0:(progress(track,car.passed,car.sim.p)-lead)*track.length/n
   car.pace=slow+(fast-slow)*clamp(.15+.6*car.skill+.45*clamp(-gap/90,-1,1),0,1)
   if(car.tries)return racePilot(car.sim,track,car.nav,{gas:.3})
   return racePilot(car.sim,track,car.nav,{gas:car.pace,side:hung.length?clamp(car.side+dodge(car),-2.3,2.3):car.side,up:car.up,greedy:car.skill>greed})
 }
 function step(){
   if(racing)time+=STEP
   for(const o of peers.values()){advancePeer(o,STEP);o.fresh=max(0,(o.fresh??0)-STEP)}
   for(const car of field){
     const {sim}=car,go=racing&&time>car.delay
     soar(sim,STEP,go?fly(car):{},zones[course])
     if(sim.crashed||!Number.isFinite(sim.p.lengthSq()+sim.v.lengthSq()+sim.q.lengthSq())){recover(car);continue}
     if(posts.bump(sim)>4&&!sim.wreck)crash(sim)
     car.fx.soar(sim,STEP,aimOf(car));if(car.easing)sim.help=min(0,sim.help)
     car.phantom=max(0,car.phantom-STEP)
     if(!racing)continue
     car.rush.step(sim,STEP,field.filter(o=>o!==car).map(o=>o.sim).concat([...peers.values()]))
     if(!car.phantom){
       for(const o of field)if(o!==car&&!o.phantom)jostle(sim,o.sim,STEP)
       for(const o of peers.values())if(!o.fresh)jostle(sim,o,STEP)
     }
     const a=car.last;car.last={x:sim.p.x,y:sim.p.y,z:sim.p.z}
     if(a&&car.time===null){
       const ring=gates[car.passed%n],near=pass(ring,a,sim.p)
       if(crossing(ring,a,sim.p)>=0)cross(car)
       else if(near&&near.off<ring.radius*4)car.missed=.01
     }
     if(car.missed)car.missed+=STEP
     car.down=go&&!sim.air?car.down+STEP:0
     if(car.missed>1||car.down>5)recover(car)
   }
 }
 // What items do to the pilots, and the balloons in the air: {id: {effect: ms left}}.
 function items(list={},drops=[]){
   for(const car of field)if(list[car.id])car.fx.set(list[car.id])
   hung=drops.filter(d=>d[1]==='balloons').map(([,,x,y,z])=>({x,y,z}))
 }
 // A magnet pulls to the next plane ahead.
 function aimOf(car){
   if(!car.fx.on('pull'))return null
   const far=o=>progress(track,o.passed,o.sim.p),mine=far(car)
   return field.filter(o=>o!==car&&far(o)>mine).sort((a,b)=>far(a)-far(b))[0]?.sim.p??null
 }
 // Players' planes, as the room server has them, and hoops flown by each.
 function hear(rows,flown={},now=0){
   for(const id of peers.keys())if(!rows.some(r=>r[0]===id))peers.delete(id)
   lead=null
   for(const [id,x,z,yaw,,vx,vz,y,qx,qy,qz,qw,...body] of rows){
     const old=peers.get(id),seq=body[35],epoch=body[40]
     if(flown[id]!==undefined)lead=max(lead??0,progress(track,flown[id],{x,y,z}))
     if(old&&seq!==undefined&&old.seq===seq)continue
     const next={seq,p:new V(x,y,z),q:new Q(qx,qy,qz,qw).normalize(),epoch,yaw,v:new V(vx,body[41]??0,vz).clampLength(0,36),omega:new V(),
       parked:!!body[34],age:0,stamp:body[42],delay:old?.delay??createDelay(),fresh:old&&old.epoch!==epoch?2:old?.fresh??0}
     peers.set(id,reconcile(old,next,.03+next.delay(next.stamp,now)))
   }
 }
 const rows=(at=0)=>field.map(car=>{
   const {id,sim,settings,epoch}=car,seq=car.seq=(car.seq+1)%10000
   return [id,sim.p.x,sim.p.z,sim.yaw,sim.v.length(),sim.v.x,sim.v.z,sim.p.y,...sim.q.toArray(),0,0,0,0,0,0,
     car.car,...settings,sim.omega.y,0,seq,0,0,0,0,epoch,sim.v.y,at].map(v=>+v.toFixed(5))
 })
 function drop(id){const at=field.findIndex(car=>car.id===id);if(at>=0)field.splice(at,1)}
 return {step,hear,drop,items,rows,field,go(){racing=true},news:()=>news.splice(0),get time(){return time}}
}
