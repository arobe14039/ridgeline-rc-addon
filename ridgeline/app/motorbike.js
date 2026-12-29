// Two-wheeled physics for the Dirt Cricket 200. Real RC motorcycles stay up with a
// spinning gyro, so balance is a bounded torque about the roll axis. Leaning,
// wheelies, stoppies and slides come from the forces at the two tires.
import {Crawler,STEP,AIR_PITCH,AIR_ROLL,SLIDE,swing,tame,footing,parting,settle,easing} from './physics.js'
import {patchGrip,tractionLimit} from './drivetrain.js'
import {headOf,roofOver,keepUnder} from './covers.js'
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
const {abs,min,max,sin,cos,tan,atan,atan2,asin,hypot,sqrt,sign,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const G=9.81
// Lean controller: stiffness, damping and the most it can push.
const GYRO={hold:280,damp:30,limit:320}
// Sideways acceleration asked for at full steering, and the lean that goes with
// it. The shoulder knobs of a leaned tire bite this much harder than its crown.
const CORNER=16.5,LEAN=1.07,SHOULDER=1.75
// Fastest change of lean, so that a flick from side to side stays planted.
const LEAN_RATE=3.3,LEAN_PUSH=30
// Past this lean the bike is down and slides until the throttle picks it up.
const DOWN=1.4
// Strongest turning push in a slide, and how far the bike still leans into it.
const SWING=45,BACKED=.45
// Grip the rear and front knobs lose in a slide.
const SPIN=.7,FLOAT=.65
// How hard a slide pulls the path round, in units per second squared.
const TURN=12
const FRONT_SPIN=.05,REAR_SPIN=.105
const wrap=a=>atan2(sin(a),cos(a))

export class Motorbike extends Crawler{
 reset(x,z,yaw){
   const m=this.model,h=(X,Z)=>this.height(X,Z)
   this.yaw=yaw
   const s=sin(yaw),c=cos(yaw),b=m.wheelbase/2
   const front=h(x-s*b,z-c*b),rear=h(x+s*b,z+c*b)
   this.q=new Q().setFromAxisAngle(new V(0,1,0),yaw).multiply(new Q().setFromAxisAngle(new V(1,0,0),atan((front-rear)/m.wheelbase)))
   const ride=m.droop-G/(4*m.spring)
   this.p=new V(x,max(h(x,z),(front+rear)/2)+m.radius+ride+.03,z)
   this.v=new V();this.omega=new V()
   this.course=yaw;this.bend=this.grace=0
   this.driftMix=this.steer=this.aim=this.drive=this.spin=this.throttle=0
   this.airTime=this.airControl=this.lean=this.leanRate=0
   this.rolling=this.down=false;this.heldSide=0
   const wheel=z=>({x:0,z,speed:0,spin:0,reaction:0,slip:0,length:ride,load:0,hubSpeed:0,shear:new V()})
   const f=wheel(-b),r=wheel(b)
   this.axles=[f,r]
   // The rest of the game expects four corners: front, rear, front, rear.
   this.wheels=[f,r,f,r]
   for(let i=0;i<130;i++)this.step(0,0,true)
 }
 step(gas,steering,brake=false,low=false,chassis,airPitch=0,airRoll=0){
   tame(this)
   const m=this.model,d=m.drive,dt=STEP,power=this.power??1,hold=this.hold??1,{q,p,v,omega}=this,[inertiaX,inertiaY,inertiaZ]=m.inertia
   const base=this.supportHeight||this.height
   const head=headOf(m),lid=roofOver(this,base,head,m.halfWidth,m.halfLength)
   const h=(x,z)=>base(x,z,p.y,head)
   gas=clamp(+gas||0,-1,1);steering=clamp(+steering||0,-1,1)
   const up=new V(0,1,0).applyQuaternion(q),right=new V(1,0,0).applyQuaternion(q),nose=new V(0,0,-1).applyQuaternion(q)
   if(hypot(nose.x,nose.z)>.2)this.yaw=atan2(-nose.x,-nose.z)
   const ahead=new V(-sin(this.yaw),0,-cos(this.yaw)),aside=new V(cos(this.yaw),0,-sin(this.yaw))
   const pace=v.dot(ahead),drifted=v.dot(aside),ground=hypot(pace,drifted)
   const slipAngle=ground>1.5?atan2(drifted,abs(pace)):0
   // Lean to the left is positive, like steering.
   const lean=atan2(right.y,up.y)
   if(this.down?abs(lean)<.4:abs(lean)>DOWN)this.down=!this.down

   // The bars turn less with speed, to the lean the tires can carry.
   // Into a slide they give back what it takes to catch it.
   const counter=steering*slipAngle<0?min(.5,abs(slipAngle)):0
   const lock=max(min(d.lock,atan(m.wheelbase*CORNER/max(1,pace*pace))),counter)
   const slew=d.rate*dt
   this.aim+=clamp(steering*lock-this.aim,-slew,slew)
   // The bike leans first; the front wheel only turns as far as that lean holds.
   const held=max(atan(m.wheelbase*(5+G*tan(min(LEAN,max(0,lean*sign(this.aim)))))/max(1,pace*pace)),counter)
   this.steer+=clamp(clamp(this.aim,-held,held)-this.steer,-slew*(1+this.driftMix),slew*(1+this.driftMix))

   // Throttle. Reverse is a slow walk; at speed it brakes instead.
   const stopping=gas<0&&pace>.8
   if(stopping){brake=true}
   // The brake kicks the rear wheel out. The throttle and the bars keep it out.
   // With the throttle on, the rear wheel spins through the slide; without it, it locks.
   const kick=brake&&!stopping&&abs(steering)>.12&&pace>2
   this.grace=kick?SLIDE.grace:max(0,this.grace-dt)
   const into=gas>.3&&abs(steering)>.12&&pace>2,sliding=kick||this.driftMix>.3&&into&&steering*slipAngle> -.02&&(this.grace>0||abs(slipAngle)>.1)
   const powered=sliding&&gas>.3
   const ask=brake&&!powered?0:gas
   this.throttle+=clamp(ask-this.throttle,-d.ramp*2*dt,d.ramp*dt)
   if(!ask)this.throttle=0
   const target=this.throttle*(this.throttle<0?2.6:low?d.low:d.high)*power

   const force=new V(0,-G,0),torque=new V(),floor=new V()
   const apply=(r,f)=>{force.add(f);torque.add(new V().crossVectors(r,f))}
   const velocity=r=>new V().crossVectors(omega,r).add(v)
   const normal=(x,z,e)=>new V(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize()
   // A peg that brushes the ground in a corner scrapes. A bike on its side digs in.
   const scrape=this.down?480:240
   let touching=false
   for(const [x,y,z,size] of m.shell){
     const r=new V(x,y,z).applyQuaternion(q),X=p.x+r.x,Z=p.z+r.z,depth=h(X,Z)+size-p.y-r.y
     if(depth<=0)continue
     touching=true;floor.y+=1
     const n=normal(X,Z,.1),vel=velocity(r),vn=vel.dot(n),load=clamp(scrape*depth*n.y-13*vn,0,this.down?80:26)*parting(vn)
     vel.addScaledVector(n,-vn).multiplyScalar(-min(12,(this.down?.55:.2)*load/max(.001,vel.length())))
     apply(r,vel.addScaledVector(n,load))
   }

   const crown=m.width/2,disc=m.radius-crown
   const contact=new V(0,0,0)
   for(const [index,w] of this.axles.entries()){
     const mount=new V(0,0,w.z).applyQuaternion(q),angle=index?0:this.steer
     // Turned about a leaning axis, the wheel points less far round on the ground.
     const bar=atan(tan(angle)/max(.45,up.y)),forward=new V(-sin(bar),0,-cos(bar)).applyQuaternion(q)
     const yaw=this.yaw+angle,fx=-sin(yaw),fz=-cos(yaw)
     const X=p.x+mount.x-up.x*w.length,Z=p.z+mount.z-up.z*w.length
     const n=footing(h,X,Z,.22),alignment=up.dot(n)
     w.reaction=w.slip=0
     const before=w.length
     // A leaning wheel stands on the shoulder of its tire, so its hub drops.
     const tilt=clamp(right.dot(n),-1,1),reach=crown+disc*sqrt(1-tilt*tilt)
     let top=h(X,Z)+reach
     for(let i=-3;i<=3;i++)if(i){
       const s=i*.29*reach
       top=max(top,h(X+s*fx,Z+s*fz)+sqrt(reach*reach-s*s))
     }
     const gap=alignment>.25?(p.y+mount.y-top)*n.y/alignment:Infinity
     if(gap>=m.droop){
       w.load=0;w.shear.set(0,0,0)
       w.length+=min(m.droop-w.length,3.5*dt);w.hubSpeed=(before-w.length)/dt
       continue
     }
     w.length=clamp(gap,m.bump,m.droop);w.hubSpeed=(before-w.length)/dt
     const foot=mount.addScaledVector(up,-w.length)
     // From the hub down the tilted wheel, then round the crown to the ground.
     const spoke=n.clone().addScaledVector(right,-n.dot(right)).normalize()
     const r=foot.addScaledVector(spoke,-disc).addScaledVector(n,-crown)
     const vel=velocity(r),vn=vel.dot(n)
     // Two springs, a stiffer rebound, and an oil lock near full compression.
     const squeeze=m.droop-w.length,pack=max(0,squeeze/(m.droop-m.bump)-.62)/.38
     const damper=(vn<0?4.2+13*pack:5.6)*d.damping
     const strut=2*m.spring*squeeze*(1+.8*pack*pack)-damper*vn+(gap<m.bump?420*(m.bump-gap):0)
     const load=clamp(strut*alignment,0,75)*parting(vn)
     w.load=load/2
     if(!load){w.shear.set(0,0,0);continue}
     contact.addScaledVector(n,load);floor.addScaledVector(n,load)
     forward.projectOnPlane(n).normalize()
     const side=new V().crossVectors(forward,n),run=base.flow?.(X,Z,p.y)
     if(run){vel.x-=run[0];vel.z-=run[1]}
     const speed=vel.dot(forward),lateral=vel.dot(side),slip=speed-w.speed
     w.slip=hypot(slip,lateral)
     w.shear.projectOnPlane(n).addScaledVector(forward,slip*dt).addScaledVector(side,lateral*dt).multiplyScalar(1/(1+abs(w.speed)*dt/.3))
     // Knobs under a locked or spinning rear wheel stop holding sideways.
     const loose=this.driftMix*(index?SPIN:powered?FLOAT:0)
     const limit=hold*(1-loose)*tractionLimit(load/2,d.grip,patchGrip(base.grip,X,Z,fx,fz,m.width),slip,lateral,speed)*2
     const stiffness=d.stiffness??105
     const tire=w.shear.clone().multiplyScalar(-stiffness*1.6).addScaledVector(forward,-5*slip).addScaledVector(side,-9*lateral)
     const across=tire.dot(side),along=tire.dot(forward),used=hypot(along,across/(1+(SHOULDER-1)*(1-this.driftMix)))
     if(used>limit){tire.multiplyScalar(limit/used);w.shear.copy(tire).multiplyScalar(-1/(stiffness*1.6))}
     w.reaction=tire.dot(forward)
     apply(r,tire.addScaledVector(n,load))
   }
   const [front,rear]=this.axles,rolling=front.load+rear.load>0,grounded=rolling||touching
   const support=min(1,2*(front.load+rear.load)/G)

   // Nose angle against the ground, for wheelies and stoppies.
   const slope=grounded&&contact.lengthSq()?contact.normalize():new V(0,1,0)
   const pitch=asin(clamp(nose.dot(slope),-1,1)),pitchRate=omega.dot(right)
   this.pitch=pitch

   // Wheel brakes. The front lets go before the bike goes over the bars.
   const idle=!gas&&abs(pace)<.35
   const hard=brake||idle
   const clamping=powered?[0,0]:[hard?(sliding?6:9)*clamp(1+(pitch+.1)*6,0,1):0,hard?sliding?16:6:0]
   this.driftMix+=clamp((sliding?1:0)-this.driftMix,-5*dt,9*dt)
   front.speed-=front.reaction*dt/FRONT_SPIN
   const pulling=clamp((target-this.drive)*(low?8:3.4),-9,grounded?11.4*easing(d,this.drive,power):11.4)*d.thrust*power*clamp(1-(pitch-.85)*4,0,1)*(abs(lean)>.25&&!this.down?clamp(1.5-(this.drive-pace)/3,.12,1):1)
   const was=this.drive
   this.drive+=dt*((ask?pulling:0)-rear.reaction-d.loss*this.drive)/REAR_SPIN
   const engine=!ask?(this.freewheel?.2:d.drag*.45):0
   const stop=(w,amount)=>w-clamp(w,-amount,amount)
   front.speed=stop(front.speed,(clamping[0]+.05)*dt/FRONT_SPIN)
   this.drive=stop(this.drive,(clamping[1]+engine)*dt/REAR_SPIN)
   if(!Number.isFinite(this.drive))this.drive=0
   rear.speed=this.drive
   for(const w of this.axles)w.spin=(w.spin-w.speed*dt/m.radius)%(2*PI)
   this.spin=rear.spin

   if(grounded){
     // Stay more upright until the rear wheel is back in line.
     const slack=max(this.driftMix,clamp((abs(slipAngle)-.12)*5,0,1))
     // Lean until gravity and cornering force line up through the tires.
     const turn=pace*tan(this.steer)/m.wheelbase,aimed=pace*tan(this.aim)/m.wheelbase
     const wanted=this.down?0:clamp(atan(abs(pace)*clamp(aimed,-CORNER/max(1,abs(pace)),CORNER/max(1,abs(pace)))*sign(pace)/G)*(1-(1-BACKED)*slack),-LEAN,LEAN)
     this.leanRate+=clamp(clamp((wanted-this.lean)*9,-LEAN_RATE,LEAN_RATE)-this.leanRate,-LEAN_PUSH*dt,LEAN_PUSH*dt)
     this.lean+=this.leanRate*dt
     // The rider presses the bike down through a quick change of lean.
     if(rolling)force.y-=2.6*abs(this.leanRate)
     const able=this.down?+(abs(gas)>.15&&ground<3)*.3:min(1,support*1.6+.45)
     // omega about the nose is positive to the right.
     const push=able*clamp(GYRO.hold*wrap(this.lean-lean)-GYRO.damp*(-omega.dot(nose)-this.leanRate),-GYRO.limit,GYRO.limit)
     torque.addScaledVector(nose,-inertiaZ*push)
     if(rolling&&!this.down){
       // Follow the bars. A slide is left alone, then settles.
       const slide=clamp(1-this.driftMix-abs(slipAngle)*1.2,0,1)
       torque.y+=inertiaY*support*(14*slide*(turn-omega.y)-7*(1-slide)*slipAngle*sign(pace||1)*(1-this.driftMix))
       if(sliding){
         torque.y+=inertiaY*support*this.driftMix*swing(this,steering,slipAngle,dt,SWING)
         if(gas>0)force.addScaledVector(new V(v.z,0,-v.x).divideScalar(max(1,hypot(v.x,v.z))),TURN*steering*support*this.driftMix)
       }
       else{torque.y-=inertiaY*support*1.6*omega.y*this.driftMix;this.course=atan2(-v.x,-v.z);this.bend=0}
       // Body weight: lean back on the throttle to lift the front wheel.
       const pull=clamp(Number.isFinite(airPitch)?airPitch:0,-1,1),body=sign(pull)*max(0,abs(pull)-.3)/.7
       if(body>0&&gas>.2&&rear.load)torque.addScaledVector(right,clamp(26*(.62*body-pitch)-7*pitchRate,-6,5.2*body))
       else if(pitch>.1)torque.addScaledVector(right,clamp(-24*(pitch-.1)-5*max(0,pitchRate),-6.5,0))
       if(body<0)torque.addScaledVector(right,2.2*body)
       // Never quite over backwards, nor over the bars.
       if(pitch>.8)torque.addScaledVector(right,-14*(pitch-.8)-2*max(0,pitchRate))
       if(pitch< -.45)torque.addScaledVector(right,-14*(pitch+.45)-2*min(0,pitchRate))
     }
   }
   if(grounded){
     settle(this,floor,force,torque,right,dt)
     this.airTime=this.airControl=0;this.rolling=false
     this.heldSide=abs(airRoll)>AIR_ROLL.dead?sign(airRoll):0
   }else{
     this.airTime+=dt
     // A handful of throttle lifts the nose in the air, the brake drops it.
     torque.addScaledVector(right,.5*REAR_SPIN*m.radius*(this.drive-was)/dt)
     const command=Number.isFinite(airPitch)?clamp(airPitch,-1,1):0
     this.airControl+=clamp(command-this.airControl,-AIR_PITCH.slew*dt,AIR_PITCH.slew*dt)
     if(command){
       const rate=pitchRate*sign(this.airControl),authority=clamp(1-rate/(AIR_PITCH.rate*1.35),0,1)
       torque.addScaledVector(right,inertiaX*AIR_PITCH.acceleration*this.airControl*authority)
     }else if(up.y>.35&&this.airTime>.06){
       // Hands off, the rider's weight brings the bike in line with its flight.
       const path=clamp(atan2(v.y,max(3,ground)),-.7,.6),now=asin(clamp(nose.y,-1,1))
       torque.addScaledVector(right,inertiaX*clamp(16*(path-now)-5*pitchRate,-7,7))
     }
     const stick=Number.isFinite(airRoll)?clamp(airRoll,-1,1):0,tiltBy=sign(stick)*max(0,abs(stick)-AIR_ROLL.dead)/(1-AIR_ROLL.dead)
     if(sign(tiltBy)!==this.heldSide)this.heldSide=0
     const rollRate=omega.dot(nose)
     if(this.airTime>(this.heldSide?AIR_ROLL.held:AIR_ROLL.delay)&&tiltBy)torque.addScaledVector(nose,inertiaZ*clamp((-tiltBy*AIR_ROLL.rate*1.2-rollRate)*AIR_ROLL.gain,-AIR_ROLL.limit,AIR_ROLL.limit))
     else if(up.y>0){
       // Hold the lean over a crest, then come upright for the landing.
       if(this.airTime>.12)this.lean*=1-min(1,5*dt)
       torque.addScaledVector(nose,inertiaZ*clamp(150*wrap(lean-this.lean)-24*rollRate,-90,90))
     }
     if(tiltBy)this.lean=lean
     this.leanRate=0
   }

   // Rigid body. Forces are per unit mass, as in the cars.
   v.addScaledVector(force,dt)
   const back=q.clone().invert(),local=torque.applyQuaternion(back),spin=omega.clone().applyQuaternion(back)
   const I=m.inertia,L=new V(spin.x*I[0],spin.y*I[1],spin.z*I[2]),gyro=new V().crossVectors(spin,L)
   spin.x+=(local.x-gyro.x)*dt/I[0];spin.y+=(local.y-gyro.y)*dt/I[1];spin.z+=(local.z-gyro.z)*dt/I[2]
   spin.multiplyScalar(1-.18*dt)
   if(spin.length()>16)spin.setLength(16)
   omega.copy(spin.applyQuaternion(q))
   p.addScaledVector(v,dt);keepUnder(this,base,lid,head,m.halfWidth,m.halfLength)
   const turnBy=omega.length()*dt
   if(turnBy>1e-9)q.premultiply(new Q().setFromAxisAngle(omega.clone().normalize(),turnBy)).normalize()
 }
}
export const driverOf=model=>model.bike?Motorbike:Crawler
