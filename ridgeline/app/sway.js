// The body of a vehicle in a race: how it leans out of a bend, squats when it is
// pushed, dives on the brakes and sinks into its springs on a landing. The arcade
// steering of kart.js moves a car as a whole, so its real suspension hardly notices.
// This works out what the driver would feel from the way the car moves, and tilts
// the body over the wheels to match, more than real, as racing games do.
// Only the drawing changes: physics, the room and the camera know nothing of it,
// and the wheels stay where they are on the road. Tested by tests/sway.test.mjs.
import {Vector3,Quaternion} from './node_modules/three/build/three.module.js'
const {sin,cos,tanh,exp,min,max,PI}=Math
// `roll` and `pitch` in radians and `heave` in units at full force, `beat` is how
// often a second the body would bounce, `calm` how soon it stops.
export const SWAY={
 car:{roll:.135,pitch:.065,heave:.035,beat:2.5,calm:.55},
 truck:{roll:.125,pitch:.08,heave:.07,beat:1.8,calm:.55},
 // A bike leans into bends by itself, see motorbike.js.
 bike:{roll:0,pitch:.07,heave:.04,beat:2.2,calm:.55}}
// Up and down it only dips: a car that lands sinks once and comes back to rest.
const DIP={beat:2.4,calm:1}
const WHIP={reach:.5,beat:3.4,calm:.13}
export const styleOf=model=>model.bike?SWAY.bike:model.road?SWAY.car:SWAY.truck
const spring=(s,to,{beat,calm},dt)=>{const w=2*PI*beat;s.v+=(w*w*(to-s.x)-2*calm*w*s.v)*dt;s.x+=s.v*dt}
const rest=()=>({x:0,v:0})
export function createSway(model){
 const style=styleOf(model),v=new Vector3(),at=new Vector3(),d=new Vector3(),nose=new Vector3(),side=new Vector3(),top=new Vector3(),lift=new Vector3(),tilt=new Quaternion(),turn=new Quaternion(),X=new Vector3(1,0,0),Z=new Vector3(0,0,1),mid=new Vector3(),moved=new Vector3()
 const out={p:new Vector3(),q:new Quaternion(),lengths:[],roll:0,pitch:0,heave:0,whip:[0,0]}
 const roll=rest(),pitch=rest(),heave=rest(),wx=rest(),wz=rest()
 let known=false,across=0,along=0,upward=0
 const still=()=>{for(const s of [roll,pitch,heave,wx,wz])s.x=s.v=0;across=along=upward=0}
 return {out,
  // `body` has p, q and v. `lengths` tells how far each wheel hangs below the body,
  // `rev` how hard the motor pulls against a car that is held on the line.
  step(body,lengths,dt,rev=0){
   nose.set(0,0,-1).applyQuaternion(body.q);side.set(1,0,0).applyQuaternion(body.q);top.set(0,1,0).applyQuaternion(body.q)
   d.copy(body.v).sub(v)
   // Put somewhere else, or the first time: there is nothing to feel.
   if(!known||at.distanceToSquared(body.p)>4||!(d.lengthSq()<900)){still();d.set(0,0,0);known=true}
   v.copy(body.v);at.copy(body.p)
   if(dt>0){
    const feel=(now,push,time)=>{const k=exp(-dt/time);return now*k+push/dt*(1-k)}
    // The last pushes count, so the number of steps in a frame does not show.
    across=feel(across,d.dot(side),.07);along=feel(along,d.dot(nose),.13);upward=feel(upward,d.dot(top),.05)
    const shiver=rev*sin(performance.now()*.11)*.16
    const to=[style.roll*tanh(across/13),style.pitch*(tanh(along/9)+rev*.6+shiver),-style.heave*2*tanh(upward/22)]
    const steps=Math.ceil(min(dt,.1)*240),h=min(dt,.1)/steps
    for(let i=0;i<steps;i++){
     spring(roll,to[0],style,h);spring(pitch,to[1],style,h);spring(heave,to[2],DIP,h)
     spring(wx,tanh(along/9)*WHIP.reach,WHIP,h);spring(wz,-tanh(across/13)*WHIP.reach,WHIP,h)
    }
   }
   const limit=(s,most)=>{if(Math.abs(s.x)>most){s.x=Math.sign(s.x)*most;s.v=0}}
   limit(roll,style.roll*1.3);limit(pitch,style.pitch*1.4);limit(heave,style.heave*1.2)
   // A low car leans on its outer wheels, so that its sill does not dip into the road.
   out.roll=roll.x;out.pitch=pitch.x;out.heave=heave.x+(model.road?.2*Math.abs(roll.x):0);out.whip[0]=wx.x;out.whip[1]=wz.x
   tilt.setFromAxisAngle(Z,roll.x).multiply(turn.setFromAxisAngle(X,pitch.x))
   // It turns about the middle of the axles, so the wheels do not slide sideways.
   let hang=0;for(const l of lengths)hang+=l/lengths.length
   mid.set(0,-hang,0);moved.copy(mid).applyQuaternion(tilt)
   out.p.copy(mid).sub(moved);out.p.y+=out.heave
   lift.copy(out.p)
   out.p.applyQuaternion(body.q).add(body.p);out.q.copy(body.q).multiply(tilt)
   turn.copy(tilt).invert()
   lengths.forEach((l,i)=>{const [x,z]=model.corners[i];out.lengths[i]=-mid.set(x,-l,z).sub(lift).applyQuaternion(turn).y})
   return out
  }}
}
// After the vehicle is drawn: wheels upright on the road, and the antenna whips.
export function settle(rig,out){
 if(rig.whip){rig.whip.rotation.x=out.whip[0];rig.whip.rotation.z+=out.whip[1]}
 if(!rig.ride)for(const {mount} of rig.wheels){mount.rotation.order='ZYX';mount.rotation.z=-out.roll}
}
