// How a car on wheels drives in race mode: drifts that charge a boost, rocket
// starts, tricks off jumps, slipstreams, boost pads, and the help that keeps it
// on its wheels. It works on top of the normal physics, once per physics step.
// The browser runs it for its own car and the server for the computer drivers.
// Free roam and time trials never use it. No renderer or DOM imports.
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
import {tracks,roadSpot} from './race.js'
import {STEP} from './physics.js'
const {sin,cos,atan2,min,max,abs,hypot,exp,sign}=Math
const clamp=(x,l,h)=>max(l,min(h,x)),wrap=a=>atan2(sin(a),cos(a))
const nose=new V(),up=new V(),axis=new V(),turn=new Q(),aim=new Q(),UP=new V(0,1,0)

// Charge needed for each color of sparks, and the boost it gives in seconds.
export const TIERS=[{charge:.8,boost:.75},{charge:1.9,boost:1.35},{charge:3.3,boost:2.1}]
// A power slide. The stick picks the bend, as turn per unit of road: held into the
// slide, let go, or held away from it. The car hangs its tail out by `angle`, more
// in a tight one. `kick` is how fast the tail swings round at the start.
// A slide starts on the line the car is on. A stick held into it tightens it over
// `build` seconds, so that nobody is thrown into the wall by the start. Steering
// out of it always works at once.
// After big air: for how long a car is kept from hopping, how fast it may rise on its
// springs, how firmly that is held, and the climb that counts as another ramp.
export const SETTLE={time:.8,rise:.35,hold:30,ramp:1.6,calm:9}
// How firmly a car that is not drifting stops turning when its driver does.
export const STEADY={play:.12,hold:24}
export const SLIDE={tight:.096,middle:.046,wide:.012,angle:[.36,.48,.62],kick:11,ease:5,build:1.1,soft:.6}
// How fast full steering turns the path of a car in the air, in radians per second.
const AIR=.5
// The sharpest bend at full steering without a drift.
const BEND=.082
// Gearing that brings every vehicle of a cup to about the same lap time.
// Races only, and not for Easy computer drivers, who never go flat out.
// Measured with one good driver alone on the four race tracks.
const EVEN={'kdx200-1987':1.03,'mg-midget-1972':1.01,'gymkhana-sti':.972,'skitter-8':.98,'clay-comet':.99,'apex-27':.955,'summit-01':1.015,'scx30-rubicon':1.012,'cragjack':1.012,'tall-order':1.005,'sportsman-570':1.005}
export const COGS=10,COG=.008
// Each cog picked up gives a little push at once, in shares of top speed.
const KICK=.035
// Seconds before the start in which pressing the throttle gives a rocket start.
export const ROCKET=[2,1.25]
// `time` is how long to follow another car before the boost. A slip out of its wake
// shorter than `grace` costs nothing, a longer one drains the charge over `fade`.
export const DRAFT={near:2,far:13,wide:1.7,time:2.6,grace:.35,fade:1.3}
// A stunt needs a real jump: one that rises this far off the ground, with the
// wheels clear of it by now and this long to go. Over a bump, or just before the
// landing, the button gets a drift ready instead.
export const STUNT={height:.8,clear:.35,time:.42}
const TRICK=.5
// The drift button held without steering winds the springs up: after `wait`, up to
// two colors of sparks. Letting go leaps clear of anything on the road, and landing
// gives the boost. While it winds up the car steers less.
export const LEAP={wait:.3,charge:[1,2.2],boost:[.55,1.05],power:[.75,.9],up:[3.4,4.2],steer:.5}
// The comeback: a tap on the drift button as the car gets over a hit, or is back on
// the road, gives a boost. A tap up to `early` before that counts, or up to `late`
// after it, or `placed` after a recovery. One tap a hit, so hammering the button
// does not help. The first `blink` of a hit does not count at all.
export const BACK={blink:.3,early:.35,late:.28,placed:.75,boost:.8,power:.95}
// How much of its speed a car keeps when it lands on its wheels.
const LANDING={air:.08,time:.3,keep:.95}
const FULL=1.34
// A light hand at the edge of the road, for players on the race tracks: where a car is
// about to leave the road in `ahead` seconds, its line is bent back by up to `most`
// radians a second. Whoever steers off the road in a boost means it: a short cut.
export const EDGE={ahead:.45,room:1.1,gain:.6,most:1.2}

// Strips on the road that boost every car that drives over them: distance round
// the lap and place across the road, clear of jumps and sharp bends.
const strips=[[[116,0],[284,0],[344,0]],[[78,0],[180,1.6],[374,0]],[[42,0],[285,0],[545,0],[745,0],[900,0],[1045,0],[1300,0]],null,[[14,0],[148,1.6],[240,0]]]
export const PAD={wide:1.5,long:1.7}
// What lies on the second roads of a track: `list` of a cut in its layout, as
// [distance from its start, place across].
const branching=(track,list,make)=>(track?.layout?.cuts??[]).flatMap(cut=>(cut[list]??[]).map(([s,side])=>{const {x,z,turn}=track.layout.besideCut(cut.index,s,side);return make({x,z,a:turn},s)}))
export const pads=tracks.map((track,course)=>(track?.pads??strips[course])?.map(([d,side])=>({...roadSpot(track,d,side),d,flat:course!==2})).concat(branching(track,'pads',(p,s)=>({...p,s,flat:true}))))

// The stick that gives a slide this bend, positive into it.
export function stickFor(bend){
 const {tight,middle,wide}=SLIDE
 return bend>middle?min(1,((bend-middle)/(tight-middle))**(1/1.5)):max(-1,(bend-middle)/(middle-wide))
}

export function createKart({random=Math.random,even=true}={}){
 const par=sim=>even?EVEN[sim.model.id]??1:1
 let course=-1,bot=false
 let drift=null,left=0,strength=0,span=1,held=false,hop=0,air=0,trick=0,jumped=false,draft=0,wake=0,flipped=0,start=null,stall=0,snap=0,still=0,room=0,falls=0,tall=0,stunt=1,wish=0,settle=0,zest=1,fuel=false,wound=0,leap=0,armed=false,had=0,hurt=0,tapped=null,chance=0
 // The speed it flies with, and for how long after the landing it still counts.
 const flight={x:0,z:0,left:0}
 let news=[],pad=-1
 const say=(...row)=>{if(news.length<20)news.push(row)}
 function boost(seconds,power=1,why='boost'){
   seconds*=zest
   if(seconds*power<left*strength*.8)return
   left=span=seconds;strength=power;say('boost',why,seconds)
 }
 const coil=()=>LEAP.charge.filter(t=>wound>=t).length
 function clear(){drift=null;hurt=chance=0;tapped=null;wound=leap=0;armed=false;left=strength=hop=air=trick=draft=wake=flipped=stall=snap=still=room=falls=tall=settle=0;held=jumped=false;pad=-1;news=[];flight.left=0}
 function comeback(){chance=0;boost(BACK.boost,BACK.power,'back')}
 return {
   // Which track, and whether a computer drives.
   set(next,computer=false){if(next!==course)clear();course=next;bot=computer},
   clear,boost,
   // Set back on the road after a recovery.
   placed(){chance=BACK.placed},
   get chance(){return chance>0},get hurting(){return hurt>0},
   cogs:0,catchup:0,edge:true,
   // Computer drivers never boost past what the next bend allows.
   cap:Infinity,
   // What others need to see: spark color, whether it is boosting, and
   // its stunt: 1 rolls right, 2 rolls left, 3 flips forward, 4 spins round, 5 leaps.
   get look(){return [drift?drift.tier+1:wound>LEAP.wait?coil()+1:0,left>0?1:0,trick>0?stunt:leap?5:0]},
   get drifting(){return drift},
   // High enough for a stunt right now.
   get airborne(){return tall>STUNT.height&&room>STUNT.clear&&falls>STUNT.time},
   get boosting(){return left>0},get tier(){return drift?.tier??0},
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
     if(!c)return c
     // Computers have a button of their own, and still brake.
     const button=!!(bot?c.slide:c.brake),press=button&&!held
     held=button
     const pace=hypot(sim.v.x,sim.v.z),top=sim.model.drive.high,grounded=sim.wheels.some(w=>w.load>0)
     wish=clamp(c.steering||0,-1,1)
     if(lost){
       if(!hurt)tapped=null
       hurt+=STEP;chance=0
       if(press&&hurt>BACK.blink)tapped??=hurt
       drift=null;hop=wound=leap=0;armed=false;return {...c,brake:false}
     }
     if(hurt){
       if(tapped===null)chance=BACK.late
       else if(hurt-tapped<=BACK.early)comeback()
       else say('missed')
       hurt=0
     }else if(chance>0){
       // The tap for a comeback is no hop.
       if(press){comeback();return {...c,brake:false}}
       if((chance-=STEP)<=0)say('missed')
     }
     if(press){
       if(this.airborne&&!grounded){if(!jumped){jumped=true;trick=TRICK
         // The stick picks the stunt: a roll to that side. Without it, a flip or a spin.
         stunt=abs(c.steering)>.35?c.steering>0?2:1:random()<.5?3:4;say('trick',stunt)}}
       else if(grounded&&pace>top*.3&&c.gas>=0){armed=true;hop=.22;sim.v.y+=2.3;say('hop')}
     }
     // The slide starts at once, in the hop or over a bump, while the button is down.
     if(button&&!jumped&&!drift&&(grounded||hop||room<STUNT.height)&&abs(c.steering)>.2&&pace>top*.34&&c.gas>=0){
       const way=sign(c.steering)
       drift={way,charge:0,tier:0,bend:way*clamp(sim.omega.y*way/max(pace,5),0,SLIDE.middle),angle:0,age:0,stick:0};say('slide')
       // What was wound up is not lost: it goes into the slide.
       drift.charge=min(wound,LEAP.charge[1])*.5;wound=0;armed=false
     }
     // ---- Winding up on a straight, and the leap.
     if(button&&armed&&!drift&&!jumped&&pace>top*.4&&c.gas>=0){
       if(grounded&&!left){const was=coil();wound+=STEP;if(coil()>was)say('spark',coil())}
     }else{
       const tier=button?0:coil()
       if(tier&&grounded&&!drift){leap=tier;sim.v.y=max(sim.v.y,0)+LEAP.up[tier-1];say('leap',tier)}
       wound=0;if(!button)armed=false
     }
     if(drift){
       if(!button){
         const t=TIERS[drift.tier-1]
         if(t)boost(t.boost,1,'drift'+drift.tier)
         snap=.35;drift=null
       }else if(pace<top*.2||c.gas<0)drift=null
     }
     // Without a drift the button does nothing: nobody brakes by mistake.
     if(drift)drift.stick=wish
     // A bike has to lean into the bend it is really going round.
     // In the air its front wheel comes back to the middle: landing on a turned one
     // throws it across the road.
     const calm=wound>LEAP.wait?LEAP.steer:1
     const steering=!sim.model.bike?c.steering*calm:drift?drift.way*clamp(abs(drift.bend)/BEND,.12,1):c.steering*calm*(grounded?1:.15)
     // On a bike the brake lever would kick the rear wheel out, so it slows with both.
     const slow=bot&&!drift&&!!c.brake,bike=!!sim.model.bike
     return {...c,steering,gas:stall?0:drift?max(c.gas,.8):slow&&bike?-1:c.gas,brake:slow&&!bike}
   },
   // After effects.before: motor and tires for the next step.
   before(sim){
     zest=sim.model.drive.zest??1
     // A boost from an item, or Monster Tires.
     fuel=(sim.power??1)>1.2
     const gear=(1+COG*this.cogs+this.catchup)*par(sim)
     sim.power=(sim.power??1)*(left>0?max(1,1+.38*strength):1)*gear
     if(drift)sim.hold=(sim.hold??1)*(sim.model.bike?.1:.22)
     else if(!sim.model.bike)sim.hold=(sim.hold??1)*1.5
   },
   // After the physics step. `riding` is a car on the rail of the loop, `others`
   // the cars around as {p,v}, `c` the inputs of this step.
   after(sim,dt,{riding=false,lost=false,others=[],c={},height=sim.height}={}){
     left=max(0,left-dt);trick=max(0,trick-dt);stall=max(0,stall-dt);snap=max(0,snap-dt);hop=max(0,hop-dt)
     if(riding){air=0;drift=null;return}
     const {p,v,omega,q,model}=sim,bike=model.bike,sharp=model.drive.turn??1,top=model.drive.high*(1+COG*this.cogs+this.catchup)*par(sim)
     nose.set(0,0,-1).applyQuaternion(q);up.copy(UP).applyQuaternion(q)
     const grounded=sim.wheels.some(w=>w.load>0),pace=hypot(v.x,v.z),steering=clamp(c.steering||0,-1,1)
     // ---- How high it is, from the lowest wheel to the road, and for how long yet
     room=grounded?0:max(0,p.y-height(p.x,p.z,p.y)-model.radius-model.droop)
     falls=grounded?0:(v.y+Math.sqrt(max(0,v.y*v.y+19.62*room)))/9.81
     tall=grounded?0:max(tall,room+max(0,v.y)**2/19.62)
     // A wheel wedged under the edge of a ramp must not fire the car into the sky.
     if(v.y>13)v.y=13
     // The hop comes down fast, so the tires bite at once.
     if(hop&&!grounded)v.y-=13*dt
     // ---- Steering in the air bends the flight a little.
     if(!grounded&&air>.12&&!lost&&pace>5){
       const turnBy=wish*AIR*dt,s=sin(turnBy),k=cos(turnBy),x=v.x,z=v.z
       v.x=x*k+z*s;v.z=z*k-x*s
       if(bike&&up.y>.3)q.premultiply(turn.setFromAxisAngle(UP,turnBy))
     }
     // ---- Landing a trick
     if(grounded){
       if(air>.22&&!hop){
         if(jumped)boost(.95,.9,'trick')
         else if(leap)boost(LEAP.boost[leap-1],LEAP.power[leap-1],'leap')
         say('land',air)
       }
       if(air>.3&&!hop)settle=SETTLE.time
       if(air>.1||settle>0||!hop&&v.y<1)leap=0
       air=0;jumped=false
     }else{
       air+=dt
       if(air>LANDING.air){flight.x=v.x;flight.z=v.z;flight.left=LANDING.time}
     }
     // One dip on its springs, and it stays down: no hopping on after big air. The
     // road under it may still rise, so a ramp right after a landing throws it as usual.
     if(settle>0){
       settle-=dt
       const ahead=.7/max(pace,1),y=height(p.x,p.z,p.y),slope=max(height(p.x+v.x*ahead,p.z+v.z*ahead,p.y)-y,y-height(p.x-v.x*ahead,p.z-v.z*ahead,p.y))/ahead
       if(slope>SETTLE.ramp)settle=0
       else if(v.y>max(0,slope)+SETTLE.rise)v.y+=(max(0,slope)+SETTLE.rise-v.y)*min(1,SETTLE.hold*dt)
       // Nor does it rock from nose to tail or from side to side.
       if(!bike&&settle>0&&(!grounded||v.y<=slope+1)){const k=exp(-SETTLE.calm*dt),yaw=omega.y;omega.multiplyScalar(k);omega.y=yaw}
     }
     // The belly scrapes the road after a big jump and would eat half the speed.
     // Whoever lands on the wheels, on open road, keeps what the flight had.
     if(grounded&&flight.left>0){
       flight.left-=dt
       const now=hypot(v.x,v.z),along=(v.x*flight.x+v.z*flight.z)/max(1,now),want=along*LANDING.keep
       if(lost||stall||(c.gas??1)<0||up.y<.6)flight.left=0
       else if(now>2&&now<want&&height(p.x+v.x/now,p.z+v.z/now,p.y)-height(p.x,p.z,p.y)<.6){const k=1+(want/now-1)*min(1,25*dt);v.x*=k;v.z*=k}
     }
     // ---- A cog picked up
     if(this.cogs>had&&!lost&&grounded&&pace>3&&pace<top*1.3){const k=1+KICK*top/pace;v.x*=k;v.z*=k}
     had=this.cogs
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
     // ---- The edge of the road
     const layout=tracks[course]?.layout
     if(this.edge&&!bot&&!lost&&layout&&(grounded||drift)&&pace>top*.35){
       const here=layout.near(p.x,p.z)
       if(here){
         const road=here.p.cut===undefined?layout:layout.cuts[here.p.cut],{path,length}=road,n=path.length,{ahead,room:spare,gain,most}=EDGE,to=here.p.i+Math.round(pace*ahead*n/length)
         const q1=path[road===layout?to%n:min(n-1,to)],turned=omega.y*ahead/2,s=sin(turned),k=cos(turned)
         const x=p.x+(v.x*k+v.z*s)*ahead-q1.x,z=p.z+(v.z*k-v.x*s)*ahead-q1.z
         const off=z*q1.dx-x*q1.dz,over=abs(off)-(q1.half-spare),side=sign(off)
         // Nor where a second road leaves or joins, for whoever steers into it.
         const goes=over>0&&layout.cuts?.length&&(road!==layout&&to>=n||wish*side<-.1&&layout.open(q1,side))
         if(over>0&&!goes&&!((left||fuel)&&wish*side<-.3)){
           const by=side*min(most,over*gain)*dt,a=sin(by),b=cos(by),vx=v.x,vz=v.z
           v.x=vx*b+vz*a;v.z=vz*b-vx*a;q.premultiply(turn.setFromAxisAngle(UP,by))
         }
       }
     }
     // ---- Sugar beside the road
     const rough=grounded&&!left&&!fuel&&tracks[course]?.layout?.rough(p.x,p.z)
     if(rough&&(!bike||rough===2)){
       // Deep all the way on a second road, so that only a boost makes it quicker.
       const deep=rough===2,most=top*(deep?.28:.6)
       if(pace>most){const k=exp(-(deep?4.5:2.6)*dt);v.x*=k;v.z*=k}
     }
     // ---- Lying on its belly, in mud or on a ridge, with little weight on the wheels
     if(!lost&&(c.gas??1)>.3&&pace<top*.45&&up.y>.6&&sim.wheels.reduce((n,w)=>n+w.load,0)<7&&p.y-height(p.x,p.z,p.y)<model.radius+model.droop-.06)v.addScaledVector(nose,22*dt)
     // ---- Push
     if(left>0&&!lost&&up.y>.5){
       const along=v.dot(nose)
       if(along<min(this.cap,top*(1+(FULL-1)*strength)))v.addScaledVector(nose,(grounded?.95:.35)*strength*top*dt)
     }
     if(bot&&grounded&&pace>this.cap+.8){const k=exp(-2.2*dt);v.x*=k;v.z*=k}
     if((grounded||drift&&room<STUNT.height)&&!lost&&up.y>.4){
       if(drift){
         // The car slides round a bend of its own, and the tires only follow. Steer in
         // to tighten it, let go for a long one, steer out to run almost straight.
         const {tight,middle,wide,angle,kick,ease,build,soft}=SLIDE,ready=min(1,drift.age/build),grown=ready*ready*(3-2*ready),held=drift.stick*drift.way
         const inward=held>0?held*grown:held
         const bend=inward>0?middle+(tight-middle)*inward**1.5:middle+(middle-wide)*inward
         drift.age+=dt
         drift.bend+=(bend*sharp*(soft+(1-soft)*grown)*drift.way-drift.bend)*min(1,ease*dt)
         drift.angle+=((inward>0?angle[1]+(angle[2]-angle[1])*inward:angle[1]+(angle[1]-angle[0])*inward)-drift.angle)*min(1,6*dt)
         const rate=drift.bend*max(pace,5),s=sin(rate*dt),k=cos(rate*dt),x=v.x,z=v.z
         // Positive turns left, from -z towards -x.
         v.x=x*k+z*s;v.z=z*k-x*s
         // The tail swings out, a little too far, and settles.
         const way=atan2(-v.x,-v.z),slip=wrap(sim.yaw-way),want=drift.angle*drift.way*(1+.15*exp(-5*drift.age)*sin(min(1,drift.age*3)*Math.PI))
         omega.y+=(rate+clamp((want-slip)*(bike?20:11),-8,8)-omega.y)*min(1,kick*dt)
         // The front wheels stay turned the way the driver steers.
         sim.steer=clamp(drift.way*.12+drift.stick*.3,-.42,.42)
         if((c.gas??1)>0&&pace<top*.99){const push=1+min(.02,1.4*dt*(1-pace/top)*4);v.x*=push;v.z*=push}
         if(grounded||hop)drift.charge+=dt*sharp*(1+.6*max(0,inward)-.25*max(0,-inward))
         const tier=TIERS.filter(t=>drift.charge>=t.charge).length
         if(tier>drift.tier){drift.tier=tier;say('spark',tier)}
       }else{
         // Tires that hold their line: sideways speed turns into forward speed.
         const x=cos(sim.yaw),z=-sin(sim.yaw),side=v.x*x+v.z*z,k=1-exp(-(snap?4.5:5)*dt)
         v.x-=side*x*k;v.z-=side*z*k
         const gain=abs(side)*k*.55*sign(v.dot(nose));v.x+=nose.x*gain;v.z+=nose.z*gain
         // Out of a slide the nose comes back to the way the car goes.
         if(snap){const slip=wrap(sim.yaw-atan2(-v.x,-v.z));omega.y+=(clamp(-slip*7,-5,5)+steering*BEND*sharp*pace-omega.y)*min(1,14*dt)}
         // Real tires run wide at this speed. These follow the wheel.
         const rate=steering*BEND*sharp*min(pace,top)*sign(v.dot(nose))
         if(pace>3&&abs(rate)>.3&&omega.y*sign(rate)<abs(rate))omega.y+=(rate-omega.y)*min(1,(bike?45:10)*dt)
         // Nor do they turn further than the front wheels ask for. A tall truck would
         // go on turning by itself after a drift, up on two wheels, until it spins.
         if(pace>3){
           // At speed they all take the same bend: a short one with a big lock would
           // turn tighter by plain steering than in a slide.
           // A bike would run wide instead: it leans first, and its tires follow late.
           const own=bike?rate:pace*Math.tan(sim.steer)/model.wheelbase,asked=own+(rate-own)*clamp((pace-6)/5,0,1),most=max(rate,asked,0)+STEADY.play,least=min(rate,asked,0)-STEADY.play
           omega.y+=(clamp(omega.y,least,most)-omega.y)*min(1,STEADY.hold*dt)
         }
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
       // Low over a bump the stick only steers.
       const free=bot?0:clamp((falls-.22)*3.5,0,1)*clamp((tall-STUNT.height)*4,0,1)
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
       omega.y=yaw+(steering*1.6-yaw)*min(1,5*dt)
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
