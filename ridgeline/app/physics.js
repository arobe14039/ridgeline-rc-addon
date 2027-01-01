import {advanceAxles,patchGrip,tractionLimit} from './drivetrain.js'
import {tune,noseOf,tailOf,WILD} from './tuning.js'
import {headOf,roofOver,keepUnder} from './covers.js'
import {summit} from './models.js'
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'

export const STEP=1/180
// Rolling distance over which the contact patch renews its stored shear.
const PATCH=.35
// Foam-filled tires return less force on the way out, so landings do not trampoline.
const HYSTERESIS=.4
// Share of wheel and rotor inertia felt by the chassis in the air.
const REACTION=.4
// Rate at which the low Apex sheds body roll while its tires are loaded.
const ROLL_DAMPING=7
// Every vehicle is held near a slide angle, in radians at full steering.
// `gain` closes the angle, `grip` is how firmly and `limit` caps the push.
// `loose` and `float` are the grip the rear and front tires lose, the front only
// with the throttle on so that braking still stops a truck. `turn` pulls the path
// round, in units per second squared, so a slide is never wider than the corner
// without it. `grace` lets a quick tap of the brake grow into a slide, seconds. A vehicle may bring
// its own angle and `loose` in `slide`.
export const SLIDE={angle:.36,gain:5,grip:9,limit:16,loose:.75,float:.8,turn:5,grace:.45}
const ROAD_SLIDE={loose:.5,float:.45,turn:11}
// The front wheels never straighten below this angle at speed, in radians. Tires
// alone would run wide there, so `road` and `truck` add to the cornering force. The
// extra acts at the center of mass: more tire grip would roll the car over instead.
const CORNER={lock:.35,road:11,truck:5}
// Trucks with their free roam gears (`roamTune`): more push off the line, and above
// `from` units per second a harder pull through turns and slides, by `gain` for
// each unit of speed up to `most`. The motor eases off when the front wheels are up
// and the nose passes `rear`, in radians, so a hard start never ends on the roof.
// Past `slip`, in radians, a push of `tail` brings the rear back in line outside drifts.
// Low range knows none of it.
const QUICK={push:1.35,from:7,gain:1.2,most:10,rear:.62,slip:.12,tail:30}
// Turning push for a slide, per unit of yaw inertia. `course` is the rate at
// which the path itself bends; the body follows it at the wanted angle.
export function swing(rig,steering,slipAngle,dt,limit=SLIDE.limit,reach=SLIDE.angle){
  const course=Math.atan2(-rig.v.x,-rig.v.z),bend=Math.atan2(sin(course-rig.course),cos(course-rig.course))/dt
  rig.course=course
  rig.bend+=(clamp(bend,-4,4)-rig.bend)*min(1,dt*10)
  const wanted=rig.bend+SLIDE.gain*(Math.sign(steering)*(.3+.7*abs(steering))*reach-slipAngle)
  return clamp((wanted-rig.omega.y)*SLIDE.grip,-limit,limit)
}
// Responsive player-controlled pitch, never an upright target or extra lift.
export const AIR_PITCH={delay:0,slew:24,acceleration:18,rate:3}
// Side tilt asks for a roll rate. The delay ignores hops over small bumps, the
// dead zone ignores small steering corrections, and steering still held from
// the ground waits longer so that lining up a landing does not tip the car.
export const AIR_ROLL={delay:.1,held:.6,dead:.45,gain:14,limit:20,rate:2.4}
// Riding on the back wheels, for a model with `wheelie`. Full throttle from a
// near stop pops the nose up; pulling the stick back holds it there and pushing
// it forward puts it down. It never tips over backwards by itself.
export const WHEELIE={pop:.42,hold:.78,time:1.1,pace:3.5,gain:26,damping:7,limit:15}
const {abs,min,max,sin,cos,hypot}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
export {heightField} from './height.js'
import {createChassis} from './jolt.js'
// One locally controlled chassis. Other players arrive as snapshot proxies.
const localChassis=await createChassis().catch(error=>{
  if(typeof document!=='undefined'&&!window.boot)document.body.textContent='Jolt could not start. Reload the game to retry.'
  throw error
})
globalThis.boot?.done('physics','Preparing vehicle models')

// Round tread envelope. Sample ahead and behind the hub to roll up ledges.
function treadHeight(h,x,z,fx,fz,{radius,width}){
  const edge=width*.14/.38
  let top=h(x,z)+radius
  for(let i=-3;i<=3;i++){
    const d=i*.125*radius/.44,X=x+d*fx,Z=z+d*fz
    const center=h(X,Z),left=h(X-edge*fz,Z+edge*fx),right=h(X+edge*fz,Z-edge*fx)
    top=max(top,max(center,left-.035,right-.035)+Math.sqrt(radius*radius-d*d))
  }
  return top
}

// Ground slope under a wheel. Past the edge of a board there is nothing to lean
// on, so a tire stands on the board until its middle is over the side. Low road
// cars slip off the side instead.
const DROP=1.2
// After more than `air` seconds off the ground a vehicle lands once and settles. For
// `time` seconds its body may come back up no faster than `rise` along the ground's
// normal, and nose and tail stop slapping up and down. The springs still do the
// work, and every force here is per unit of mass, so weight changes nothing. In
// races kart.js does this instead.
const LANDING={air:.2,time:.8,rise:.8,hold:40,most:90,pitch:16}
export function settle(rig,floor,force,torque,right,dt){
  const {v,omega,model}=rig
  if(rig.airTime>LANDING.air&&!model.kart)rig.soak=LANDING.time
  if(!(rig.soak>0)||!floor.lengthSq())return
  rig.soak-=dt
  floor.normalize()
  const back=v.dot(floor)-LANDING.rise
  if(back>0)force.addScaledVector(floor,-min(LANDING.most,back*LANDING.hold))
  torque.addScaledVector(right,-omega.dot(right)*LANDING.pitch*model.inertia[0])
}
// Contact stops pushing once a vehicle already leaves the ground this fast, in
// units per second along the surface normal. Something that turns up under a
// parked car, or a step hit at full speed, then lifts it instead of firing it off.
const LEAVE=3.5
export const parting=vn=>clamp(2-vn/LEAVE,0,1)
// The motor pulls less the faster it already turns, so top speed takes longer to
// reach. `ease` is the share lost at top speed. Top speed itself stays the
// same, and a boost (`power`) pulls at full strength again.
export const easing=({ease,high},drive,power=1)=>ease?1-ease*clamp(drive/(high*power),0,1):1
export function footing(h,x,z,e,slips=false){
  const y=h(x,z),at=(X,Z)=>{const n=h(X,Z);return !slips&&n<y-DROP?y:n}
  return new V(at(x-e,z)-at(x+e,z),2*e,at(x,z-e)-at(x,z+e)).normalize()
}

// With `rearSteer` the back wheels turn the other way, most near full lock, so a
// long truck turns tight at a crawl and stays calm when fast.
export function steerAngle(steer,x,z,{wheelbase,rearSteer=0}=summit){
  if(z>0){
    if(!rearSteer)return 0
    const back=rearSteer*steer*min(1,abs(steer)/.5)
    return -Math.atan2(wheelbase*Math.tan(back),wheelbase+x*Math.tan(back))
  }
  return Math.atan2(wheelbase*Math.tan(steer),wheelbase+x*Math.tan(steer))
}

// A wild motor can throw a car up a wall. Jumps stay below this climb rate, m/s.
const CLIMB=15
export const tame=sim=>{if(sim.model.pick.motor>=WILD&&sim.v.y>CLIMB)sim.v.y=CLIMB}
export class Crawler {
  constructor(height,model=summit){
    this.diffs=model.road?[1,0]:[0,0]
    this.model=model.drive?model:tune(model,[])
    this.height=height
    this.reset(0,0,0)
  }
  reset(x,z,yaw){
    const {corners,wheelbase,track,radius}=this.model
    this.yaw=yaw
    this.q=new Q().setFromAxisAngle(new V(0,1,0),yaw)
    const heights=corners.map(([u,v])=>this.height(x+u*cos(yaw)+v*sin(yaw),z+v*cos(yaw)-u*sin(yaw)))
    const [lf,lr,rf,rr]=heights
    const normal=new V((lf+lr-rf-rr)/(track+(this.model.rearTrack??track)),1,(lf+rf-lr-rr)/(2*wheelbase)).normalize()
    this.q.multiply(new Q().setFromUnitVectors(new V(0,1,0),normal))
    this.p=new V(x,max(this.height(x,z),(lf+lr+rf+rr)/4)+(radius+.34)/normal.y,z)
    this.v=new V()
    this.omega=new V()
    this.driftMix=this.steer=this.drive=this.spin=this.throttle=0
    this.course=yaw;this.bend=this.grace=this.thrown=this.perch=this.soak=0;this.pop=null
    this.airTime=this.airControl=0
    this.rolling=false;this.heldSide=0
    this.wheels=corners.map(([x,z])=>({x,z,speed:0,spin:0,reaction:0,slip:0,length:this.model.droop-9.81/(4*this.model.spring),load:0,shear:new V()}))
    // Settle the suspension at the recovery point before returning control.
    for(let i=0;i<130;i++)this.step(0,0,true)
  }
  step(gas,steering,brake=false,low=false,chassis=localChassis,airPitch=0,airRoll=0){
    tame(this)
    const {shell,radius}=this.model
    const d=this.model.drive,quick=!!this.model.quick&&!low
    // Race items change these for a moment: motor strength and tire grip.
    const power=this.power??1,hold=this.hold??1
    const dt=STEP,base=this.supportHeight||this.height,{q,p,v,omega}=this
    // Layered courses read the chassis height to tell a deck from a bridge overhead.
    const head=headOf(this.model),half=this.model.track/2,length=this.model.halfLength??1.76,lid=roofOver(this,base,head,half,length)
    // On its side or roof there are no wheels to keep off a wall (roomTop in roomsolid.js).
    const wheels=1-2*(q.x*q.x+q.z*q.z)>.3,h=(x,z)=>base(x,z,p.y,head,wheels)
    h.grip=base.grip;h.flow=base.flow
    const up=new V(0,1,0).applyQuaternion(q)
    chassis.begin(this,up,low)
    const nose=new V(0,0,-1).applyQuaternion(q)
    if(hypot(nose.x,nose.z)>.2)this.yaw=Math.atan2(-nose.x,-nose.z)
    const racing=this.model.road,sideways={...SLIDE,...racing&&ROAD_SLIDE,...this.model.slide}
    const ground=hypot(v.x,v.z),pace=racing?ground:0
    // Handbrake turn: unload the rear contact patches and keep the front tires steering.
    // Trucks slide in 4H once they are rolling. In 4L, on a steep face or at a
    // crawl the brake stays a brake.
    const drift=brake&&abs(steering)>(racing?.08:.12)&&ground>2&&(racing||!low&&up.y>.85&&-v.x*sin(this.yaw)-v.z*cos(this.yaw)>ground*.5)
    const sliding=racing||quick||drift||this.driftMix>0
    const sideSpeed=sliding?v.x*cos(this.yaw)-v.z*sin(this.yaw):0
    const slipAngle=Math.asin(clamp(sideSpeed/max(1,ground),-1,1))
    const slideAssist=clamp((abs(slipAngle)-.25)*3,0,1)
    // Less lock at speed, but always enough to see and to turn hard. Steering into
    // a slide gets as much as it needs.
    const counter=steering*slipAngle<0?min(abs(slipAngle),d.lock):0
    const fast=racing?pace*pace:4*max(0,v.x*v.x+v.z*v.z-60)
    const lock=max(d.lock/(1+(d.fade??.011)*fast),min(d.lock,CORNER.lock),counter)
    // Throttle and steering into the turn carry a slide the handbrake started.
    // Lift, straighten or countersteer and the rear tires hook up again.
    const carry=this.driftMix&&!brake&&(racing||!low)&&steering*slipAngle>0?
      .8*clamp((abs(slipAngle)-.05)*16,0,1)*clamp(gas*1.5-.3,0,1)*min(1,abs(steering)*2):0
    // It needs a moment to swing round after a quick tap.
    // An eager truck also starts one by itself, when full throttle and nearly full
    // steering are held. A quick turn still grips.
    const thrown=this.model.eager&&!low&&!brake&&gas>.9&&abs(steering)>.8&&ground>5&&up.y>.85&&this.wheels.every(w=>w.load>0)
    this.thrown=thrown?this.thrown+dt:0
    const flung=this.thrown>.3
    this.grace=drift||flung?SLIDE.grace:max(0,this.grace-dt)
    const start=this.grace&&!low&&gas>.3&&abs(steering)>.12&&steering*slipAngle> -.02?1:0
    this.driftMix=drift||flung?min(1,this.driftMix+(drift?14:4)*dt):max(min(max(carry,start),this.driftMix),this.driftMix-7*dt)
    const profile=this.model.handling
    const slew=d.rate*dt*(!steering&&profile?profile.center:1)
    this.steer+=clamp(steering*lock-this.steer,-slew,slew)
    if(profile)gas*=1-profile.expo*max(0,1-2*abs(gas))**2
    this.throttle+=clamp(gas-this.throttle,-d.ramp*dt,d.ramp*dt)
    if(brake&&!drift||!gas)this.throttle=0
    // Forces normalized by sprung mass. Inertia is in squared world units.
    const force=new V(),torque=new V(),floor=new V()
    let touching=false,airborne=null,push=0,closing=0
    const apply=(r,f)=>{force.add(f);torque.add(new V().crossVectors(r,f))}
    const velocity=r=>new V().crossVectors(omega,r).add(v)
    const normal=(x,z,e)=>new V(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize()
    function collide(r,size){
      const X=p.x+r.x,Z=p.z+r.z
      const depth=h(X,Z)+size-p.y-r.y
      if(depth<=0)return
      touching=true
      const n=normal(X,Z,.12),vel=velocity(r),vn=vel.dot(n)
      const load=clamp(650*depth*n.y-16*vn,0,95)*parting(vn)
      push+=load;closing=max(closing,-vn);floor.addScaledVector(n,load)
      vel.addScaledVector(n,-vn).multiplyScalar(-min(15,.65*load/max(.001,vel.length())))
      apply(r,vel.addScaledVector(n,load))
    }
    for(const [x,y,z,r] of shell)collide(new V(x,y,z).applyQuaternion(q),r)
    // Many points buried at once add up. Together they may stop the fall and lift.
    const most=(closing*1.5+LEAVE)/dt
    if(push>most){force.multiplyScalar(most/push);torque.multiplyScalar(most/push)}

    let reaction=0
    for(const [index,w] of this.wheels.entries()){
      const mount=new V(w.x,0,w.z).applyQuaternion(q)
      const angle=steerAngle(this.steer,w.x,w.z,this.model)
      const forward=new V(-sin(angle),0,-cos(angle)).applyQuaternion(q)
      const yaw=this.yaw+angle,fx=-sin(yaw),fz=-cos(yaw)
      const X=p.x+mount.x-up.x*w.length,Z=p.z+mount.z-up.z*w.length
      const top=treadHeight(h,X,Z,fx,fz,this.model)
      const n=footing(h,X,Z,.29,racing)
      const alignment=up.dot(n)
      const gap=(p.y+mount.y-top)*n.y/max(.35,alignment)
      w.load=w.reaction=w.slip=0
      if(alignment<.25||gap>=w.length){
        w.shear.set(0,0,0)
        if(alignment<.25)collide(mount.addScaledVector(up,-w.length),radius)
        continue
      }
      const r=mount.addScaledVector(up,-w.length).addScaledVector(n,-radius)
      const vel=velocity(r)
      vel.addScaledVector(up,w.hubSpeed||0)
      const vn=vel.dot(n)
      // Jolt sliders carry spring and damper loads. The tire adds compliance.
      w.load=clamp(260*[1,.8,1.22][this.model.pick.response]*(w.length-gap)*(1-HYSTERESIS*clamp(vn,0,1))-4.4*vn,0,45)*parting(vn)
      if(!w.load){w.shear.set(0,0,0);continue}
      floor.addScaledVector(n,w.load)
      forward.projectOnPlane(n).normalize()
      const side=new V().crossVectors(forward,n),run=h.flow?.(X,Z,p.y)
      // On a belt or a turntable, tires feel their speed over it.
      if(run){vel.x-=run[0];vel.z-=run[1]}
      const speed=vel.dot(forward),lateral=vel.dot(side)
      const slip=speed-w.speed
      w.slip=hypot(slip,lateral)
      // Elastic contact patch stores static friction even at zero velocity.
      // Rolling lays down fresh tread, so stored shear fades with distance.
      w.shear.projectOnPlane(n).addScaledVector(forward,slip*dt).addScaledVector(side,lateral*dt)
        .multiplyScalar(1/(1+abs(w.speed)*dt/PATCH))
      const rear=sliding&&w.z>0
      const slide=w.z<0?(gas>.3?this.driftMix*sideways.float:0):rear?(this.driftMix*sideways.loose+(1-this.driftMix)*(this.model.tail??.18)*min(1,pace/8)*abs(this.throttle*steering)):0
      const limit=hold*(1-slide)*tractionLimit(w.load,d.grip,patchGrip(h.grip,X,Z,fx,fz,this.model.width),slip,lateral,speed)
      const stiffness=d.stiffness??105
      const tire=w.shear.clone().multiplyScalar(-stiffness).addScaledVector(forward,-4*slip).addScaledVector(side,-5*lateral)
      if(tire.length()>limit){
        tire.setLength(limit)
        w.shear.copy(tire).multiplyScalar(-1/stiffness)
      }
      w.reaction=tire.dot(forward)
      reaction+=w.reaction
      tire.addScaledVector(n,w.load)
      chassis.load(index,tire,r.add(p))
    }
    const grounded=touching||this.wheels.some(w=>w.load>0)
    if(grounded){settle(this,floor,force,torque,new V(1,0,0).applyQuaternion(q),dt);this.airTime=this.airControl=0;this.rolling=false;this.heldSide=abs(airRoll)>AIR_ROLL.dead?Math.sign(airRoll):0}
    else{
      this.airTime+=dt
      // The motor reacts against the chassis: spinning the wheels up lifts
      // the nose and stopping them drops it. Steady speed does neither.
      airborne=this.drive
      const command=Number.isFinite(airPitch)?clamp(airPitch,-1,1):0
      if(this.airTime>AIR_PITCH.delay){
        this.airControl+=clamp(command-this.airControl,-AIR_PITCH.slew*dt,AIR_PITCH.slew*dt)
        // Local +X raises the -Z nose. Taper only the player's torque;
        // natural tumbling, gravity and collision impulses remain untouched.
        const right=new V(1,0,0).applyQuaternion(q)
        const rate=omega.dot(right)*Math.sign(this.airControl)
        const quick=this.model.air??1,authority=clamp(1-rate/(AIR_PITCH.rate*quick),0,1)
        torque.addScaledVector(right,this.model.inertia[0]*AIR_PITCH.acceleration*quick*this.airControl*authority)
      }
      // Positive input tilts left, like steering. Once used, centering the
      // stick stops the roll where it is. Untouched jumps tumble naturally.
      const stick=Number.isFinite(airRoll)?clamp(airRoll,-1,1):0
      const tilt=Math.sign(stick)*max(0,abs(stick)-AIR_ROLL.dead)/(1-AIR_ROLL.dead)
      if(Math.sign(tilt)!==this.heldSide)this.heldSide=0
      if(this.airTime>(this.heldSide?AIR_ROLL.held:AIR_ROLL.delay)&&(tilt||this.rolling)){
        this.rolling=true
        const error=-tilt*AIR_ROLL.rate-omega.dot(nose)
        torque.addScaledVector(nose,this.model.inertia[2]*clamp(error*AIR_ROLL.gain,-AIR_ROLL.limit,AIR_ROLL.limit))
      }
    }
    // Locked transfer case, reflected motor inertia, back EMF and ESC drag brake.
    const target=this.throttle*(low?d.low:this.throttle<0?d.reverse??d.high:d.high)*power
    if(racing){
      const support=min(1,this.wheels.reduce((n,w)=>n+w.load,0)/9.81)
      // Rate damping limits spin without cancelling the lateral slide.
      // Settle body roll quickly after bumps and landings, without self-righting.
      if(up.y>.3)torque.addScaledVector(nose,-omega.dot(nose)*support*ROLL_DAMPING*this.model.inertia[2])
      torque.y-=support*(1-this.driftMix)*(omega.y*1.16+slideAssist*slipAngle*5)
    }
    // At twice the speed a truck needs the same calm over bumps, but keeps its flex when slow.
    else if(quick&&up.y>.3){
      const support=min(1,this.wheels.reduce((n,w)=>n+w.load,0)/9.81)
      torque.addScaledVector(nose,-omega.dot(nose)*support*clamp((ground-QUICK.from)/6,0,1)*ROLL_DAMPING*this.model.inertia[2])
      // The tail stays behind the truck in hard turns, quick flicks and when the
      // throttle is let go. Rolling backwards is no slide.
      const ahead=-v.x*sin(this.yaw)-v.z*cos(this.yaw)
      if(ahead>0||abs(sideSpeed)>-ahead)torque.y-=this.model.inertia[1]*support*(1-this.driftMix)*clamp((ground-2)/4,0,1)*clamp((abs(slipAngle)-QUICK.slip)*4,0,1)*(slipAngle*QUICK.tail+omega.y*3)
    }
    if(this.driftMix){
      // Guided only while it slides.
      const support=this.driftMix*min(1,this.wheels.reduce((n,w)=>n+w.load,0)/9.81)
      torque.y+=this.model.inertia[1]*support*swing(this,steering,slipAngle,dt,SLIDE.limit,sideways.angle)
    }else{this.course=Math.atan2(-v.x,-v.z);this.bend=0}
    // Help a hard turn at speed, by as much as the front wheels ask for.
    if(ground>1&&up.y>.6&&!low&&gas>=0&&(!brake||drift)){
      const support=min(1,this.wheels.reduce((n,w)=>n+w.load,0)/9.81)
      const asked=clamp((ground*ground*Math.tan(abs(this.steer))/this.model.wheelbase-9)/6,0,1)
      const more=quick?clamp((ground-QUICK.from)*QUICK.gain,0,QUICK.most):0
      const pull=((racing?CORNER.road*d.grip/1.6:CORNER.truck)+more)*asked*(1-this.driftMix)+(sideways.turn+more)*this.driftMix
      force.addScaledVector(new V(v.z,0,-v.x).divideScalar(ground),pull*steering*support*min(1,hold))
      // Tall, fast builds would lift their inside wheels in such a turn.
      const over=new V().crossVectors(up,new V(0,1,0)).dot(nose),extra=Math.sign(over)*max(0,abs(over)-.1)
      if(extra)torque.addScaledVector(nose,this.model.inertia[2]*asked*(60*extra-6*omega.dot(nose)))
    }
    if(!racing&&this.model.tuned&&grounded){
      const push=clamp(this.throttle,0,1),lean=Number.isFinite(airPitch)?clamp(airPitch,-1,1):0
      if(push<.2)this.pop=null
      else if(this.pop===null)this.pop=ground<WHEELIE.pace?WHEELIE.time:0
      else this.pop=max(0,this.pop-dt)
      // Strong enough to climb a wall, so below or just before a bridge the nose stays down.
      const under=lid<Infinity||base.roof&&[2,4,6].some(d=>base.roof(p.x+nose.x*d,p.z+nose.z*d,p.y,head)<Infinity)
      const lift=low||under?0:(lean>.2?WHEELIE.hold*lean:lean< -.2||!this.pop||abs(steering)>.6?0:WHEELIE.pop)*push*(this.model.wheelie??0)
      if((lift||under)&&this.wheels.some(w=>w.z>0&&w.load>0)&&up.y>.4&&!this.driftMix){
        const right=new V(1,0,0).applyQuaternion(q),slope=Math.asin(clamp(nose.y,-1,1))
        torque.addScaledVector(right,this.model.inertia[0]*clamp((lift-slope)*WHEELIE.gain-omega.dot(right)*WHEELIE.damping,slope>lift?-WHEELIE.limit:0,under?0:WHEELIE.limit))
        // With the front wheels off the ground, lean steers.
        if(this.wheels.every(w=>w.z>0||!w.load))torque.y+=this.model.inertia[1]*clamp((steering*1.1-omega.y)*6,-8,8)
      }
    }
    // Wings press the car down harder the faster it goes.
    if(this.model.downforce&&grounded&&up.y>.3)force.addScaledVector(up,-min(9,this.model.downforce*ground*ground))
    // Fast free roam (`fastTune`): the wings press in a jump as well.
    if(this.model.airDown&&!grounded&&up.y>.3)force.y-=this.model.airDown*ground*ground
    // A Formula car's wings work over a crest too: they pull it back down and keep it
    // level, its nose along its path, and flatten a leap. In races every car flies the same way.
    if(this.model.formula&&!grounded&&!this.model.kart&&up.y>.3&&ground>4){
      const air=min(1,ground/16),right=new V(1,0,0).applyQuaternion(q)
      if(!this.model.airDown)force.y-=min(13,this.model.downforce*ground*ground)+max(0,v.y)*.5
      if(!this.rolling)torque.addScaledVector(nose,this.model.inertia[2]*air*(30*right.y-9*omega.dot(nose)))
      if(!this.airControl)torque.addScaledVector(right,this.model.inertia[0]*air*(26*(clamp(v.y/ground,-.5,.5)-nose.y)-8*omega.dot(right)))
    }
    // Leave slow cross-axle flex free. Dampen rapid loaded roll in turns,
    // never apply a righting torque in the air or once on the door.
    if(profile&&grounded&&up.y>.55&&abs(this.steer)>.02){
      const rollRate=omega.dot(nose)
      const gain=profile.roll*min(1,hypot(v.x,v.z)/5)*min(1,abs(this.steer)*4)
      torque.addScaledVector(nose,-rollRate*gain*this.model.inertia[2])
    }
    if(drift)brake=false
    // Over bumps the rear wheels leave the ground for a moment too. A real jump stays free.
    this.perch=this.wheels.some(w=>w.z>0&&w.load)?.3:max(0,this.perch-dt)
    const rearing=quick&&gas>0&&this.perch&&this.wheels.every(w=>w.z>0||!w.load)?Math.asin(clamp(nose.y,-1,1))+.12*omega.dot(new V(1,0,0).applyQuaternion(q))-QUICK.rear:0
    if(rearing>0)torque.addScaledVector(new V(1,0,0).applyQuaternion(q),-this.model.inertia[0]*min(45,rearing*60))
    const motor=power*d.thrust*(quick?QUICK.push*clamp(1-rearing*5,0,1):1)*clamp((target-this.drive)*(low?10:3),low?-15:-10,low?15:airborne===null?10*easing(d,this.drive,power):10)
    this.drive+=dt*((gas&&!brake?motor:0)-reaction-d.loss*this.drive)/d.spinMass
    if(!gas||brake){
      const drag=(brake?24:this.freewheel?.25:d.drag*(low&&profile?profile.hold:1))*dt/d.spinMass
      this.drive-=clamp(this.drive,-drag,drag)
    }
    if(airborne!==null)torque.addScaledVector(new V(1,0,0).applyQuaternion(q),REACTION*d.spinMass*radius*(this.drive-airborne)/dt)
    this.spin=(this.spin-this.drive*dt/radius)%(2*Math.PI)
    advanceAxles(this.wheels,this.drive,d,this.diffs,brake,radius,dt)
    chassis.integrate(this,force,torque,dt)
    keepUnder(this,base,lid,head,half,length)
  }
}

// Horizontal chassis contact. Test both rigs' side and end planes, then
// check vertical overlap at the contact patch so split-level trails work.
function footprint(rig){
 const {model:m,yaw}=rig
 const right=new V(cos(yaw),0,-sin(yaw)),back=new V(sin(yaw),0,cos(yaw))
 const front=noseOf(m),rear=tailOf(m)
 const center=rig.p.clone().addScaledVector(back,(rear-front)/2)
 const width=m.halfWidth??(max(m.track,m.rearTrack)+m.width)/2
 const length=(rear+front)/2
 const span=n=>abs(right.dot(n))*width+abs(back.dot(n))*length
 const up=new V(0,1,0).applyQuaternion(rig.q)
 function vertical(point){
   const slope=((center.x-point.x)*up.x+(center.z-point.z)*up.z)/max(.55,abs(up.y))
   const y=center.y+clamp(slope,-1,1)*Math.sign(up.y)
   const bottom=m.radius+m.droop-.1,top=m.roof??(m.body==='thistlejack'?1:1.17)
   return up.y>=0?[y-bottom,y+top]:[y-top,y+bottom]
 }
 return {right,back,center,span,vertical}
}

// Only enable roof contact from above. Side strikes still use the
// horizontal impulse solver, so a bumper cannot launch a truck onto a roof.
function above(upper,lower){
 const top=lower.q.x**2+lower.q.z**2>.5?lower.model.radius+lower.model.droop-.1:
   lower.model.roof??(lower.model.body==='thistlejack'?1:1.17)
 return upper.p.y-lower.p.y>top+upper.model.radius-.13
}
export function supportOnRigs(truck,others){
 truck.supportHeight=null
 for(const {proxy:b} of others){
   if(truck.p.distanceToSquared(b.p)>25||!above(truck,b))continue
   const box=footprint(b),base=truck.supportHeight||truck.height
   const width=box.span(box.right),length=box.span(box.back)
   const surface=(x,z,level,head,wheels)=>{
     const dx=x-box.center.x,dz=z-box.center.z
     const y=base(x,z,level,head,wheels)
     if(abs(dx*box.right.x+dz*box.right.z)>width||
        abs(dx*box.back.x+dz*box.back.z)>length)return y
     return max(y,box.vertical({x,z})[1])
   }
   surface.grip=base.grip;surface.roof=base.roof;surface.flow=base.flow
   truck.supportHeight=surface
 }
}

// Contact in races: how fast two cars part that touch side by side (`side`) and nose
// to tail (`end`), in units per second, how firmly they are pushed until they do,
// the share of a real hit that bounces back, how much of it turns them and the most
// it may, in radians per second, and how fast an overlap is taken back: `ease` of it
// per second, `pace` units at most.
export const BUMP={side:2.6,end:.8,push:90,bounce:.25,turn:.25,most:.9,ease:16,pace:6}
// In races (`even`) weight counts for less, so that a monster truck nudges a small car
// instead of throwing it off the road.
const bulk=mass=>1.9*(mass/1.9)**.5
export function collideRigs(a,b,tie=1,even=false){
 if(a.p.distanceToSquared(b.p)>25||above(a,b)||above(b,a))return false
 const A=footprint(a),B=footprint(b),delta=B.center.clone().sub(A.center)
 let depth=Infinity,n
 for(const axis of [A.right,A.back,B.right,B.back]){
   const d=delta.dot(axis),overlap=A.span(axis)+B.span(axis)-abs(d)
   if(overlap<=0)return false
   if(overlap<depth){
     depth=overlap
     n=axis.clone().multiplyScalar(Math.sign(d)||tie)
   }
 }
 const tangent=new V(-n.z,0,n.x)
 const offset=delta.dot(tangent),u=A.span(tangent),v=B.span(tangent)
 const mid=(max(-u,offset-v)+min(u,offset+v))/2
 const point=A.center.clone().addScaledVector(n,A.span(n)-depth/2).addScaledVector(tangent,mid)
 const [lo,hi]=A.vertical(point),[low,high]=B.vertical(point)
 if(hi<=low||high<=lo)return false

 // Resolve equal and opposite impulses at the contact point. A remote
 // vehicle is a short-lived prediction, replaced on its next snapshot.
 function contact(rig){
   const arm=point.clone().sub(rig.p).dot(tangent)
   const mass=rig.parked?0:1/(even?bulk(rig.model.mass):rig.model.mass)
   const inertia=mass/rig.model.inertia[1]
   if(even)return {mass,normal:rig.v.dot(n),effective:mass,
     apply(j,shift){
       rig.p.addScaledVector(n,shift*mass)
       rig.v.addScaledVector(n,j*mass)
       rig.omega.y+=clamp(arm*j*inertia*BUMP.turn,-BUMP.most,BUMP.most)
     }}
   return {mass,normal:rig.v.dot(n)+arm*rig.omega.y,
     effective:mass+arm*arm*inertia,
     apply(j,shift){
       rig.p.addScaledVector(n,shift*mass)
       rig.v.addScaledVector(n,j*mass)
       rig.omega.y+=arm*j*inertia
     }}
 }
 const l=contact(a),r=contact(b)
 if(!l.mass&&!r.mass)return false
 if(even){
   // One bump, and apart again: a firm push builds up until they part, so that they
   // do not rub along together, stopped anew in every step.
   const along=abs(n.dot(A.back)),apart=r.normal-l.normal,closing=max(0,-apart)
   const part=BUMP.side+(BUMP.end-BUMP.side)*along*along
   const j=(closing*(closing>1?1+BUMP.bounce:1)+clamp(part-max(0,apart),0,BUMP.push*STEP))/(l.effective+r.effective)
   // An overlap that a late report brings is taken back over some steps, not at once.
   const back=min(depth,max(.002,min(BUMP.pace*STEP,depth*BUMP.ease*STEP)))/(l.mass+r.mass),alone=b.firm&&l.mass
   l.apply(-j,alone?-back*(l.mass+r.mass)/l.mass:-back)
   r.apply(j,alone?0:back)
   return closing>.6||'touching'
 }
 const closing=max(0,l.normal-r.normal)
 const impulse=closing*(closing>1?1.1:1)/(l.effective+r.effective)
 const shift=depth/(l.mass+r.mass)
 l.apply(-impulse,b.firm&&l.mass?-depth/l.mass:-shift)
 r.apply(impulse,b.firm&&l.mass?0:shift)
 return true
}
