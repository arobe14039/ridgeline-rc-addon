// How a car on wheels drives in race mode: drifts that charge a boost, rocket
// starts, tricks off jumps, slipstreams, boost pads, and the help that keeps it
// on its wheels. It works on top of the normal physics, once per physics step.
// The browser runs it for its own car and the server for the computer drivers.
// Free roam and time trials never use it. No renderer or DOM imports.
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
import {tracks,roadSpot} from './race.js'
const {sin,cos,atan2,min,max,abs,hypot,exp,sign}=Math
const clamp=(x,l,h)=>max(l,min(h,x)),wrap=a=>atan2(sin(a),cos(a))
const nose=new V(),up=new V(),axis=new V(),turn=new Q(),aim=new Q(),UP=new V(0,1,0)

// Charge needed for each color of sparks, and the boost it gives in seconds.
export const TIERS=[{charge:.8,boost:.75},{charge:1.9,boost:1.35},{charge:3.3,boost:2.1}]
// Sharpest and widest bend of a drift, as turn per unit of road, and how far the
// car points into it.
const TIGHT=.15,WIDE=.03,SLIDE=.46
// The sharpest bend at full steering without a drift.
const BEND=.07
export const COGS=10,COG=.008
// Seconds before the start in which pressing the throttle gives a rocket start.
export const ROCKET=[2,1.25]
// `time` is how long to follow another car before the boost. A slip out of its wake
// shorter than `grace` costs nothing, a longer one drains the charge over `fade`.
export const DRAFT={near:2,far:13,wide:1.7,time:2.6,grace:.35,fade:1.3}
const TRICK=.5
const FULL=1.34

// Strips on the road that boost every car that drives over them: distance round
// the lap and place across the road, clear of jumps and sharp bends.
const strips=[[[116,0],[284,0],[344,0]],[[78,0],[180,1.6],[374,0]],[[42,0],[285,0],[545,0],[745,0],[900,0],[1045,0],[1300,0]],null,[[14,0],[148,1.6],[240,0]]]
export const PAD={wide:1.5,long:1.7}
export const pads=tracks.map((track,course)=>(track?.pads??strips[course])?.map(([d,side])=>({...roadSpot(track,d,side),d,flat:course!==2})))

export function createKart({random=Math.random}={}){
 let course=-1,bot=false
 let drift=null,left=0,strength=0,span=1,held=false,hop=0,air=0,trick=0,jumped=false,draft=0,wake=0,flipped=0,start=null,stall=0,snap=0,still=0
 let news=[],pad=-1
 const say=(...row)=>{if(news.length<20)news.push(row)}
 function boost(seconds,power=1,why='boost'){
   if(seconds*power<left*strength*.8)return
   left=span=seconds;strength=power;say('boost',why,seconds)
 }
 function clear(){drift=null;left=strength=hop=air=trick=draft=wake=flipped=stall=snap=still=0;held=jumped=false;pad=-1;news=[]}
 return {
   // Which track, and whether a computer drives.
   set(next,computer=false){if(next!==course)clear();course=next;bot=computer},
   clear,boost,cogs:0,catchup:0,
   // Computer drivers never boost past what the next bend allows.
   cap:Infinity,
   // What others need to see: spark color, whether it is boosting, and tricks.
   get look(){return [drift?drift.tier+1:0,left>0?1:0,trick>0?1:0]},
   get drifting(){return drift},get boosting(){return left>0},get tier(){return drift?.tier??0},
   get charge(){return drift?drift.charge:0},
   // How far the slipstream has charged, 0 to 1, and whether the car is in one now.
   get drafting(){return draft},get towed(){return wake>0},get trick(){return trick},get stalled(){return stall>0},
   // What the car did since last asked: [kind, ...].
   news:()=>news.splice(0),
   // Before the start: `before` is the time left, in seconds. Remembers when the
   // throttle went down.
   ready(gas,before){
     if(gas<.4)start=null
     else start??=before
   },
   go(){
     if(start===null)return
     if(start>ROCKET[0]){stall=.7;say('stall')}
     else if(start>=ROCKET[1])boost(1.5,1,'rocket')
     else if(start>.05)boost(.6,.8,'start')
     start=null
   },
   // The driver's inputs, before race items change them. `lost` is a car that a
   // race item has hit.
   controls(sim,c,lost){
     if(bot||!c)return c
     const button=!!c.brake,press=button&&!held
     held=button
     const pace=hypot(sim.v.x,sim.v.z),top=sim.model.drive.high,grounded=sim.wheels.some(w=>w.load>0)
     if(lost){drift=null;hop=0;return c}
     if(press){
       if(!grounded&&!hop){
         if(!jumped&&air>.04){jumped=true;trick=TRICK;say('trick')}
       }else if(grounded&&pace>top*.3&&c.gas>=0){hop=.42;sim.v.y+=1.25;say('hop')}
     }
     // Turn in while the button is down and the slide starts.
     if(button&&!drift&&grounded&&hop<.32&&abs(c.steering)>.28&&pace>top*.38&&c.gas>=0)drift={way:sign(c.steering),charge:0,tier:0,bend:0}
     if(drift){
       if(!button){
         const t=TIERS[drift.tier-1]
         if(t){boost(t.boost,1,'drift'+drift.tier)}
         snap=.3;drift=null
       }else if(pace<top*.24||c.gas<0)drift=null
     }
     // Without a drift the button does nothing: nobody brakes by mistake.
     return {...c,gas:stall?0:drift?max(c.gas,.6):c.gas,brake:false}
   },
   // After effects.before: motor and tires for the next step.
   before(sim){
     const gear=1+COG*this.cogs+this.catchup
     sim.power=(sim.power??1)*(left>0?max(1,1+.38*strength):1)*gear
     if(drift)sim.hold=(sim.hold??1)*.22
     else if(!sim.model.bike)sim.hold=(sim.hold??1)*1.5
   },
   // After the physics step. `riding` is a car on the rail of the loop, `others`
   // the cars around as {p,v}, `c` the inputs of this step.
   after(sim,dt,{riding=false,lost=false,others=[],c={},height=sim.height}={}){
     left=max(0,left-dt);trick=max(0,trick-dt);stall=max(0,stall-dt);snap=max(0,snap-dt);hop=max(0,hop-dt)
     if(riding){air=0;drift=null;return}
     const {p,v,omega,q,model}=sim,bike=model.bike,top=model.drive.high*(1+COG*this.cogs+this.catchup)
     nose.set(0,0,-1).applyQuaternion(q);up.copy(UP).applyQuaternion(q)
     const grounded=sim.wheels.some(w=>w.load>0),pace=hypot(v.x,v.z),steering=clamp(c.steering||0,-1,1)
     // ---- Landing a trick
     if(grounded){
       if(air>.22&&!hop){
         if(jumped)boost(.95,.9,'trick')
         say('land',air)
       }
       air=0;jumped=false
     }else air+=dt
     // ---- Boost pads
     const list=pads[course]
     let on=-1
     if(list)for(let i=0;i<list.length;i++){
       const s=list[i],x=p.x-s.x,z=p.z-s.z
       if(abs(x)+abs(z)>5||!s.flat&&abs(p.y-s.y)>2)continue
       if(abs(x*cos(s.a)-z*sin(s.a))<PAD.wide+.5&&abs(x*sin(s.a)+z*cos(s.a))<PAD.long+.4)on=i
     }
     if(on>=0&&on!==pad&&!lost)boost(1,1.05,'pad')
     pad=on
     // ---- Slipstream
     let towed=false
     if(pace>top*.55&&!lost)for(const o of others){
       const x=o.p.x-p.x,z=o.p.z-p.z,along=(x*v.x+z*v.z)/pace
       if(along>DRAFT.near&&along<DRAFT.far&&abs(o.p.y-p.y)<1.6&&abs(x*v.z-z*v.x)/pace<DRAFT.wide&&(o.v.x*v.x+o.v.z*v.z)/pace>top*.4){towed=true;break}
     }
     wake=lost?0:towed?DRAFT.grace:max(0,wake-dt)
     // It waits while another boost lasts, so each one has to be earned.
     if(!wake)draft=max(0,draft-dt/DRAFT.fade)
     else if(towed&&!left)draft=min(1,draft+dt/DRAFT.time)
     if(draft===1){draft=wake=0;boost(1.5,.95,'draft')}
     // ---- Sugar beside the road
     if(grounded&&!left&&!bike&&tracks[course]?.layout?.rough(p.x,p.z)){
       const most=top*.6
       if(pace>most){const k=exp(-2.6*dt);v.x*=k;v.z*=k}
     }
     // ---- Push
     if(left>0&&!lost&&up.y>.5){
       const along=v.dot(nose)
       if(along<min(this.cap,top*(1+(FULL-1)*strength)))v.addScaledVector(nose,(grounded?.95:.35)*strength*top*dt)
     }
     if(bot&&grounded&&pace>this.cap+.8){const k=exp(-2.2*dt);v.x*=k;v.z*=k}
     if(grounded&&!lost&&up.y>.4){
       if(drift){
         // The car slides round a bend of its own: steer in to tighten it, out to
         // widen it. The tires only follow.
         const inward=steering*drift.way,bend=(WIDE+(TIGHT-WIDE)*((inward+1)/2)**1.3)*drift.way
         drift.bend+=(bend-drift.bend)*min(1,9*dt)
         const rate=drift.bend*max(pace,5),s=sin(rate*dt),k=cos(rate*dt),x=v.x,z=v.z
         // Positive turns left, from -z towards -x.
         v.x=x*k+z*s;v.z=z*k-x*s
         const way=atan2(-v.x,-v.z),slip=wrap(sim.yaw-way),want=SLIDE*drift.way
         omega.y+=(rate+clamp((want-slip)*9,-7,7)-omega.y)*min(1,18*dt)
         if((c.gas??1)>0&&pace<top*.99){const push=1+min(.02,1.1*dt*(1-pace/top)*4);v.x*=push;v.z*=push}
         drift.charge+=dt*(1+.75*max(0,inward))
         const tier=TIERS.filter(t=>drift.charge>=t.charge).length
         if(tier>drift.tier){drift.tier=tier;say('spark',tier)}
       }else if(!bike){
         // Tires that hold their line: sideways speed turns into forward speed.
         const x=cos(sim.yaw),z=-sin(sim.yaw),side=v.x*x+v.z*z,k=1-exp(-(snap?11:5)*dt)
         v.x-=side*x*k;v.z-=side*z*k
         const gain=abs(side)*k*.55*sign(v.dot(nose));v.x+=nose.x*gain;v.z+=nose.z*gain
         if(snap)omega.y*=exp(-6*dt)
         // Real tires run wide at this speed. These follow the wheel.
         const rate=steering*BEND*min(pace,top)*sign(v.dot(nose))
         if(pace>3&&abs(rate)>.3&&omega.y*sign(rate)<abs(rate))omega.y+=(rate-omega.y)*min(1,10*dt)
       }
       if(!bike){
         // Lean against the road, not against the sky, and stop short of a roll.
         const d=.7,h=(x,z)=>height(x,z,p.y),n=axis.set(h(p.x-d,p.z)-h(p.x+d,p.z),2*d,h(p.x,p.z-d)-h(p.x,p.z+d)).normalize()
         const over=n.y>.6?up.clone().cross(n).dot(nose):0,extra=sign(over)*max(0,abs(over)-.07),rate=omega.dot(nose)
         omega.addScaledVector(nose,clamp(extra*70-(extra||drift?rate*7:0),-60,60)*dt)
       }
     }else if(!grounded&&!lost&&!(bike&&up.y>.5)){
       // In the air the stick tilts the car, letting go levels it, and it always
       // comes level again before the ground.
       const fall=max(0,p.y-height(p.x,p.z,p.y)-model.radius-model.droop),soon=(v.y+Math.sqrt(max(0,v.y*v.y+19.62*fall)))/9.81
       const free=bot?0:clamp((soon-.22)*3.5,0,1)
       aim.setFromAxisAngle(UP,sim.yaw)
       turn.setFromAxisAngle(axis.set(1,0,0),clamp(c.airPitch||0,-1,1)*.75*free);aim.multiply(turn)
       turn.setFromAxisAngle(axis.set(0,0,1),clamp(c.airRoll||0,-1,1)*.7*free);aim.multiply(turn)
       // The rotation still to go, as an axis times an angle.
       turn.copy(q).invert().premultiply(aim);if(turn.w<0)turn.set(-turn.x,-turn.y,-turn.z,-turn.w)
       const half=hypot(turn.x,turn.y,turn.z),angle=2*atan2(half,turn.w)
       axis.set(turn.x,turn.y,turn.z).multiplyScalar(half>1e-6?angle/half*8:0).clampLength(0,7)
       const yaw=omega.y
       omega.lerp(axis,min(1,13*dt))
       // A little steering in the air, as everybody expects.
       omega.y=yaw+(steering*1.1-yaw)*min(1,4*dt)
     }
     // ---- Back on its wheels by itself
     flipped=up.y<.4?flipped+dt:0
     if(flipped>(pace>3?.7:.35)){
       flipped=0
       q.setFromAxisAngle(UP,sim.yaw);omega.set(0,0,0);p.y=max(p.y,height(p.x,p.z,p.y+1)+model.radius+model.droop+.25);v.y=max(v.y,1.4)
       if(bike){sim.lean=sim.leanRate=0;sim.down=false}
       say('flip')
     }
   }}
}
