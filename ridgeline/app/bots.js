// Computer drivers for race mode. They run the same physics as everyone else, on
// the server, so every player sees the same cars. No renderer or DOM imports.
import {hazards,hazardAt,nearest} from './hazards.js'
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
import {STEP,collideRigs,supportOnRigs} from './physics.js'
import {vehicles,START} from './models.js'
import {tune} from './tuning.js'
import {driverOf} from './motorbike.js'
import {buildWorld} from './world.js'
import {surface,paperHeight,bumpProps} from './tabletop.js'
import {playHeight,guard,pilot} from './playroom.js'
import {buildYard,wade} from './yard.js'
import {raceCourses} from './racecourses.js'
import {labHeight} from './lab.js'
import {createStunts} from './stunts.js'
import {solids,solidField} from './props.js'
import {crossing} from './trials.js'
import {createEffects} from './effects.js'
import {createKart,SLIDE,stickFor} from './kart.js'
import {trapRadius} from './items.js'
import {reconcile,advancePeer,touched} from './network.js'
import {createDelay} from './clock.js'
import {plan,follow,sideAt} from './line.js'
import {speeds} from './speeds.js'
import {tracks,finishOf,grid,roadSpot,respawnAt,slack,gateAt,Tracker,progress,racingLine,raceTune,roadHalf} from './race.js'
const {hypot,sin,cos,atan2,sign,min,max,abs,round}=Math
const wrap=a=>atan2(sin(a),cos(a))
const clamp=(x,l,h)=>max(l,min(h,x))

// Ground of a track that only exists for racing.
export function raceGround(course){
 const {ground}=tracks[course].layout,height=(x,z)=>ground(x,z)
 height.grip=()=>1.06
 return height
}
// ---- Courses -----------------------------------------------------------------
const builders=[()=>buildWorld().height,()=>surface(paperHeight),()=>playHeight,()=>labHeight,buildYard,...raceCourses.slice(5).map((_,i)=>()=>raceGround(5+i))],heights=[],posts=[]
export function ground(course){
 heights[course]??=builders[course]()
 posts[course]??=solidField(solids(course,course===2?(x,z)=>playHeight(x,z,-1):heights[course]))
 return heights[course]
}

export const postsOn=course=>{ground(course);return posts[course]}

// Easy: how hard they push, from the slowest to the quickest.
export const PACE={road:[.56,.9],playroom:[.95,1.15]}
// Medium and Hard follow the racing line. Share of the best speeds, from the
// slowest to the quickest, and the push into bends on the Playroom.
export const LEVELS=[null,{pace:[.72,.82],playroom:[1.03,1.12]},{pace:[.95,1],playroom:[1.12,1.25]}]

// How they play, per level: share of the bends they slide through and of the jumps
// they do a stunt on, of the straights they leap on, how fast they go through a slide and how much of a boost
// they dare to use on a straight.
export const PLAY=[{slide:.45,stunt:.4,leap:0,back:0,pace:.72,boost:1.15},{slide:.75,stunt:.7,leap:.4,back:.35,pace:.86,boost:1.2},{slide:1,stunt:.95,leap:.7,back:.7,pace:1,boost:1.34}]
// Without measured speeds, a car is flat out all the way round.
const FLAT=[20]

// ---- One race ------------------------------------------------------------------
// `bots` are {id,car,settings,skill,slot}. Peers are the players' cars.
export function createField({course,laps,bots,level=0}){
 const height=ground(course),track=tracks[course],total=finishOf({course,laps}),room=track.length/track.gates.length
 const lone=!!track.lone,peers=new Map(),news=[]
 // Race items: what lies on the road, and who drives through other cars.
 let drops=[],giants=new Set()
 // Seconds that whatever crosses the road by itself has been on its way.
 let roam=null
 const roaming=hazards[course]??[],spot={}
 let time=0,racing=false,lead=null
 const field=bots.map((bot,i)=>{
   const model=raceTune(tune(vehicles[bot.car],bot.settings)),sim=new (driverOf(model))(height,model)
   const lane=track.path[0].y===undefined?[-1,1,0][i%3]*min(1.1,roadHalf(track)-1.6)*(lone?3.4:1):0
   const car={...bot,sim,lane,side:lane,tracker:new Tracker(track),stunts:createStunts(),effects:createEffects(),kart:createKart({even:level>0}),bend:0,keen:false,flight:false,chance:bot.slot*7919+13,passed:0,time:null,safe:0,
     delay:.12+.5*(1-bot.skill)*((i*7)%5)/4,stuck:0,idle:0,best:0,off:0,tipped:0,phantom:0,epoch:1,seq:0,last:null,recoveries:0,pace:1}
   car.kart.set(course,true)
   if(level&&course!==2)car.plans=[0,1].map(way=>way&&!lone?null:plan(track,height,speeds[course]?.[vehicles[bot.car].id]??FLAT,way))
   put(car,grid(track,bot.slot))
   return car
 })
 function put(car,{x,z,y,a}){
   car.sim.reset(x,z,a)
   if(y!==undefined)car.sim.p.y=y
   car.kart.clear();car.bend=0;car.keen=car.flight=false;car.mull=0;car.sore=null;car.side=0
   car.stunts.reset();car.tracker.lost=true;car.last=null
 }
 function cross(car){
   car.passed++
   if(car.passed===total)car.time=time
   news.push([car.id,car.passed,round(time*1000)])
 }
 // Back on the road, with the rules a player gets.
 function recover(car){
   if(car.time!==null)put(car,roadSpot(track,track.path[car.tracker.at].distance))
   else{
     const at=respawnAt(track,car.passed,car.safe)
     while(car.passed&&car.passed%track.gates.length&&car.passed<total-1&&at>=gateAt(track,car.passed))cross(car)
     put(car,roadSpot(track,at))
   }
   car.stuck=car.off=car.tipped=car.idle=0;car.best=-Infinity;car.phantom=2;car.epoch++;car.recoveries++
 }
 // Units ahead of the best placed player.
 function gap(car){
   return lead===null?0:(progress(track,car.passed,car.sim.p)-lead)*room
 }
 function traffic(car,here){
   const {p,v}=car.sim,speed=hypot(v.x,v.z)
   let near=null,distance=5+speed*.45
   const look=o=>{
     const x=o.p.x-p.x,z=o.p.z-p.z,along=x*here.dx+z*here.dz
     // Good drivers stay on their side until they are past.
     if(along<=(level?-3.2:.5)||along>distance||abs(o.p.y-p.y)>1.5)return
     const across=-x*here.dz+z*here.dx
     if(abs(across)>(level?2.8:1.7))return
     distance=along;near={across,along,speed:o.v.x*here.dx+o.v.z*here.dz}
   }
   for(const other of field)if(other!==car)look(other.sim)
   for(const o of peers.values())look(o)
   // Hard drivers steer round everything on the road, Medium ones miss half.
   if(level)for(const d of drops)if(level>1||(d.id+car.slot)%2){
     const x=d.p.x-p.x,z=d.p.z-p.z,along=x*here.dx+z*here.dz,across=-x*here.dz+z*here.dx
     if(along>.5&&along<distance+2&&abs(d.p.y-p.y)<1.7&&abs(across)<d.r+1&&(!near||along<near.along))near={across,along,speed:0,trap:d.r}
   }
   // What crosses the road: where it will be by the time the car gets there.
   if(roam!==null&&speed>3)for(const h of roaming)if(level>1||(h.id+car.slot+car.passed)%(level?3:2)){
     let at=hazardAt(h,roam,spot),x=at.x-p.x,z=at.z-p.z,far=x*here.dx+z*here.dz
     if(far<0||far>distance+8+at.pace||abs(x)+abs(z)>60+h.long)continue
     // One that comes along the road meets the car sooner, or later.
     far/=max(.3,1-(at.dx*here.dx+at.dz*here.dz)*at.pace/speed)
     at=hazardAt(h,roam+far/speed,spot)
     const body=nearest(h,at,p.x+here.dx*far,p.z+here.dz*far),u=body.x-p.x,w=body.z-p.z,along=u*here.dx+w*here.dz,across=-u*here.dz+w*here.dx
     if(at.here&&at.up<h.high+.5&&along>.5&&abs(across)<h.radius+1.2&&(!near||along<near.along))near={across,along,speed:0,trap:h.radius}
   }
   return near
 }
 function drive(car){
   const {sim,tracker}=car,p=track.path[tracker.at],half=roadHalf(track,p)
   // Where the road leaves room from here to a little further on.
   let lo=-Infinity,hi=Infinity
   // Half of them pass what stands in the road on the other side, turn about.
   const way=lone?(car.slot+Math.floor(car.passed/track.gates.length))%2:0
   if(car.plans)car.plan=car.plans[way]
   if(lone)for(let k=0;k<=60;k+=10){const p=track.path[(tracker.at+k)%track.path.length],q=way?p.other:p;lo=max(lo,q.lo+2.4);hi=min(hi,q.hi-2.4)}
   const flagged=car.time!==null
   // A big lead makes a driver ease off, a big gap makes one push.
   const chase=clamp(-gap(car)/90,-1,1)
   const better=!flagged&&LEVELS[level]
   const [slow,fast]=better?better[course===2?'playroom':'pace']:course===2?PACE.playroom:PACE.road
   car.pace=flagged?(course===2?.95:.6):slow+(fast-slow)*clamp(.15+.6*car.skill+.45*chase,0,1)
   if(course===2){
     // Two wheels do not take the bends any faster.
     const c=pilot(sim,better&&!vehicles[car.car].bike?car.pace:1);tracker.find(sim.p)
     return {...c,gas:min(1,c.gas*car.pace),brake:!!c.brake}
   }
   const here=track.path[tracker.at],ahead=flagged?null:traffic(car,here)
   const reach=better||lone?half-1.9:min(1.7,max(.4,half-1.3))
   const mine=-(sim.p.x-here.x)*here.dz+(sim.p.z-here.z)*here.dx
   if(better)tracker.find(sim.p)
   const line=better?sideAt(car.plan,track,tracker.at):0
   let target=better?car.lane*.4:lone?clamp(car.lane,lo,hi):car.lane
   if(ahead){
     // Go round on the side with more road.
     const place=mine+ahead.across
     const side=better&&abs(ahead.across)>.8?-Math.sign(ahead.across):place>0?-1:1
     target=clamp(place+side*(ahead.trap?ahead.trap+.9:better?2.2:1.9),lone?lo:-reach,lone?hi:reach)-line
   }
   const slide=(lone?4:2.2)*STEP
   car.side+=clamp(target-car.side,-slide,slide)
   const c=better?follow(car.plan,track,sim,tracker.at,car.pace,car.side):racingLine(track,sim,tracker,car.pace,car.side)
   if(ahead&&!ahead.trap&&ahead.along<3.4&&(!better||ahead.along>1&&abs(ahead.across)<1.4)&&hypot(sim.v.x,sim.v.z)>ahead.speed+.5)c.gas=min(c.gas,.25)
   return c
 }
 function watch(car){
   const {sim,tracker}=car,p=track.path[tracker.at],half=p.right?max(p.left,p.right):roadHalf(track,p),up=1-2*(sim.q.x**2+sim.q.z**2),speed=hypot(sim.v.x,sim.v.z)
   const along=car.passed?((p.distance-gateAt(track,car.passed-1))%track.length+track.length)%track.length:0
   // Something that stands in the road can put a recovered car more than a gate back.
   const behind=along>track.length-slack(track)
   const missed=car.time===null&&car.passed&&along>room+7&&!behind
   if(!missed&&tracker.off<half+1&&up>.7&&speed>1)car.safe=p.distance
   car.stuck=speed<.6&&!car.effects.lost?car.stuck+STEP:0
   car.tipped=up<.35&&speed<2?car.tipped+STEP:0
   car.off=missed||tracker.off>half+2.5?car.off+STEP:0
   // Hopping on the spot against something is no better.
   const far=behind?car.passed*room+along-track.length:progress(track,car.passed,sim.p)*room
   if(far>car.best+1||car.effects.lost){car.best=max(far,car.best);car.idle=0}else car.idle+=STEP
   if(car.time===null&&car.idle>4||car.stuck>2.2||car.tipped>1.4||car.off>(missed?.6:3))recover(car)
 }
 const roll=car=>(car.chance=(car.chance*48271+11)%2147483647)/2147483647
 // Turn per unit of road from `a` to `b` units ahead, positive to the left.
 function bendOf(car,a,b){
   const {path}=track,n=path.length,at=d=>path[(car.tracker.at+round(d*n/track.length))%n],p=at(a),q=at(b)
   return atan2(p.dz*q.dx-p.dx*q.dz,p.dx*q.dx+p.dz*q.dz)/(b-a)
 }
 // The same button a player has: slides through bends, stunts over jumps. The
 // charge, the sparks and the boosts all come from what the car really does.
 function play(car,c){
   const {sim,kart}=car,{p,v}=sim,pace=hypot(v.x,v.z),style=PLAY[level],top=sim.model.drive.high
   if(car.time!==null)return c
   // One decision for each hit: a tap as soon as it is over.
   if(car.effects.lost){car.sore??=roll(car)<style.back;return c}
   if(car.sore!==null){
     const tap=car.sore&&kart.chance
     if(tap||!kart.chance&&!kart.hurting)car.sore=null
     if(tap)return {...c,slide:true}
   }
   if(!sim.wheels.some(w=>w.load>0)){
     // One decision for each jump.
     if(kart.airborne&&!car.flight){car.flight=true;if(roll(car)<style.stunt&&abs(bendOf(car,pace*.5,pace*.5+12))<.05)return {...c,slide:true}}
     return {...c,slide:!!kart.drifting}
   }
   car.flight=false
   const soon=bendOf(car,2,3+pace*.8),way=sign(soon),now=kart.drifting
   // Where the car wants to be a little further on, and the arc that takes it there.
   const reach=3.5+pace*.32,n=track.path.length,at=(car.tracker.at+round(reach*n/track.length))%n,q=track.path[at]
   const side=car.plan?sideAt(car.plan,track,at)+car.side:car.side,x=q.x-q.dz*side-p.x,z=q.z+q.dx*side-p.z
   const arc=2*sin(wrap(atan2(-x,-z)-atan2(-v.x,-v.z)))/max(3,hypot(x,z))
   if(now){
     const left=bendOf(car,1,2+pace*.4)*now.way
     // Out of the bend, or on the way off the road: let go.
     if(left<.016&&arc*now.way<.045||arc*now.way<-.03)return c
     return {...c,gas:1,slide:true,steering:now.way*stickFor(arc*now.way)}
   }
   // One decision for each bend.
   if(abs(soon)<.025)car.bend=0
   else if(way!==car.bend&&abs(soon)>.036){car.bend=way;car.keen=roll(car)<style.slide;car.mull=0}
   // A bend that goes on and on, such as a spiral, gets a second thought. Easy drivers do not bother.
   else if(level&&!car.keen&&way===car.bend&&abs(soon)>.036&&(car.mull+=STEP)>1.2){car.mull=0;car.keen=roll(car)<style.slide}
   if(car.bend&&car.keen&&arc*way>.028&&pace>top*.45)return {...c,gas:1,slide:true,steering:way*max(.3,abs(c.steering))}
   // A long straight: wind up for a leap, and let go in time for the next bend.
   const open=far=>{for(let d=2;d<far;d+=5)if(abs(bendOf(car,d,d+5))>.022)return false;return abs(c.steering)<.3&&c.gas>.5}
   if(car.wind)car.wind=(car.wound+=STEP)<2.35&&open(pace*1.1)
   else if(!open(pace*.7))car.straight=false
   else if(track.layout&&!car.straight&&!kart.boosting&&open(pace*2.6)){car.straight=true;car.wound=0;car.wind=roll(car)<style.leap}
   if(car.wind)return {...c,slide:true,steering:clamp(c.steering,-.18,.18)}
   return c
 }
 // The most speed a boost may give here: a lot on a straight, little before a bend.
 function dare(car,limit){
   const {sim,kart}=car,pace=hypot(sim.v.x,sim.v.z),style=PLAY[level],top=sim.model.drive.high
   // About to run wide: ease off instead.
   // A bike has to lean over first, so its rider looks further ahead.
   const bike=!!sim.model.bike,t=bike?.7:.55,{path}=track,q=path[(car.tracker.at+round(pace*t*path.length/track.length))%path.length]
   const wide=abs(-(sim.p.x+sim.v.x*t-q.x)*q.dz+(sim.p.z+sim.v.z*t-q.z)*q.dx)-roadHalf(track,q)
   if(wide>(bike?-1:.3))limit*=max(.6,.92-.08*max(0,wide))
   let bend=0
   for(let d=2;d<4+pace*1.1;d+=5)bend=max(bend,abs(bendOf(car,d,d+5)))
   // A hairpin tighter than the tightest slide has to be taken slower.
   if(wide<=.3&&kart.drifting)return max(limit,top*style.pace*min(1,(SLIDE.tight*.8/bend)**1.3))
   return limit*(kart.boosting&&bend<.035?style.boost:1.04)
 }
 function step(){
   if(racing)time+=STEP
   if(roam!==null)roam+=STEP
   for(const o of peers.values())advancePeer(o,STEP)
   for(const car of field){
     const {sim}=car,go=racing&&time>car.delay
     const {effects,kart}=car,want=go?play(car,drive(car)):{gas:0,steering:0,brake:true},c=effects.controls(go?kart.controls(sim,want,effects.lost):want)
     effects.before(sim);kart.before(sim)
     let riding=true
     if(effects.flying)effects.fly(sim,STEP,track,height)
     else if(course!==2||!car.stunts.step(sim,c.gas,STEP)){
       riding=false
       supportOnRigs(sim,field.filter(o=>o!==car).map(o=>({proxy:o.sim})))
       sim.step(c.gas,c.steering,!!c.brake,false,undefined,c.airPitch??0,c.airRoll??0)
       if(course===2)guard(sim,STEP);else if(course===1)bumpProps(sim);else if(course===4)wade(sim,STEP);else track.layout?.rails(sim,STEP)
     }
     effects.after(sim,STEP,riding)
     if(go&&!effects.flying){
       if(!car.went){car.went=true;if(level&&car.skill>(level>1?.15:.5))kart.boost(level>1?1.5:.6,1,'start')}
       const lead=gap(car);kart.cap=dare(car,c.limit??sim.model.drive.high);kart.catchup=level?clamp(-lead/900,-.03,.05):0
       kart.after(sim,STEP,{riding,lost:effects.lost,c,others:rivals(car),height:sim.height})
     }
     if(!Number.isFinite(sim.p.lengthSq()+sim.v.lengthSq()+sim.q.lengthSq())){recover(car);continue}
     if(!car.stunts.riding)posts[course].bump(sim)
     car.phantom=max(0,car.phantom-STEP)
     if(!car.phantom)for(const [id,o] of peers)if(!(o.fresh>0)&&!giants.has(car.id)&&!giants.has(id)&&collideRigs(sim,o,car.id<id?1:-1,true))touched(o,.03)
     if(!racing)continue
     const a=car.last,m=track.layout?.main(sim.p)??sim.p;car.last={x:m.x,y:m.y,z:m.z}
     if(a&&car.time===null&&crossing(track.gates[car.passed%track.gates.length],a,car.last)>=0)cross(car)
     if(go)watch(car)
   }
   for(let i=0;i<field.length;i++)for(let j=0;j<i;j++)if(!field[i].phantom&&!field[j].phantom&&!giants.has(field[i].id)&&!giants.has(field[j].id))collideRigs(field[i].sim,field[j].sim,1,true)
   for(const o of peers.values())o.fresh=max(0,(o.fresh??0)-STEP)
 }
 // Players' cars, as the room server has them, and gates passed by each.
 function hear(rows,gates={},now=0){
   for(const id of peers.keys())if(!rows.some(r=>r[0]===id))peers.delete(id)
   lead=null
   for(const [id,x,z,yaw,,vx,vz,y,qx,qy,qz,qw,...body] of rows){
     const old=peers.get(id),settings=body.slice(7,33),[turn=0,parked=0,seq]=body.slice(33)
     if(gates[id]!==undefined)lead=max(lead??0,progress(track,gates[id],{x,z}))
     if(old&&seq!==undefined&&old.seq===seq)continue
     const key=body[6]+':'+settings,epoch=body[40]
     const next={model:old?.key===key?old.model:tune(vehicles[body[6]]??vehicles[START],settings),key,seq,p:new V(x,y,z),q:new Q(qx,qy,qz,qw).normalize(),
       epoch,yaw,v:new V(vx,body[41]??0,vz).clampLength(0,36),omega:new V(0,clamp(turn,-8,8),0),parked:!!parked,age:0,stamp:body[42],delay:old?.delay??createDelay(),fresh:old&&old.epoch!==epoch?2:old?.fresh??0}
     peers.set(id,reconcile(old,next,.03+next.delay(next.stamp,now)))
   }
 }
 function items(fx,list,big,cogs={},ms=null){
   roam=ms===null?null:ms/1000
   for(const car of field){car.effects.set(fx[car.id]);car.kart.cogs=cogs[car.id]??0}
   drops=list.map(([id,kind,x,y,z])=>({id,p:{x,y,z},r:trapRadius(kind)}));giants=new Set(big)
 }
 const near=[]
 function rivals(car){
   near.length=0
   for(const o of field)if(o!==car)near.push(o.sim)
   for(const o of peers.values())near.push(o)
   return near
 }
 // What the others see: sparks, a boost, a stunt.
 const looks=()=>Object.fromEntries(field.map(car=>[car.id,car.kart.look]))
 // One row per car, in the format the players' browsers send.
 const rows=(at=0)=>field.map(({id,sim,car,settings,epoch,...o},i)=>{
   const seq=field[i].seq=(field[i].seq+1)%10000
   return [id,sim.p.x,sim.p.z,sim.yaw,sim.v.length(),sim.v.x,sim.v.z,sim.p.y,...sim.q.toArray(),sim.steer,sim.spin,...sim.wheels.map(w=>w.length),
     car,...settings,sim.omega.y,0,seq,...sim.wheels.map(w=>w.spin),epoch,sim.v.y,at].map(v=>+v.toFixed(5))
 })
 function drop(id){const at=field.findIndex(car=>car.id===id);if(at>=0)field.splice(at,1)}
 return {step,hear,drop,items,rows,looks,field,go(){racing=true},news:()=>news.splice(0),get time(){return time}}
}
