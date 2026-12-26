// Physics runs in fixed steps, 180 a second, and displays do not. At 144 Hz a
// frame holds one step, one, one and then two, so everything the camera passes
// would jerk along. This draws each body between its last two steps, where it
// really is at the time of the frame. Tested by tests/glide.test.mjs.
import {Vector3,Quaternion} from './node_modules/three/build/three.module.js'
const {sin,cos,atan2}=Math
// Farther than any body goes in one step: it was put somewhere else.
const JUMP=.5
export function createGlide(){
 const known=new WeakMap(),shown=[]
 return {
   // Before a step. News from the room replaces another player's body, so those
   // are kept by vehicle.
   note(body,key=body){
     let k=known.get(key)
     if(!k)known.set(key,k={p:new Vector3(),q:new Quaternion(),yaw:0,trueP:new Vector3(),trueQ:new Quaternion(),trueYaw:0,drawn:new Vector3()})
     k.p.copy(body.p);k.q.copy(body.q);k.yaw=body.yaw
   },
   // For drawing: `part` of the way from the step before to the last one.
   show(body,part,key=body){
     const k=known.get(key)
     if(!k||!(k.p.distanceToSquared(body.p)<JUMP*JUMP))return
     k.trueP.copy(body.p);k.trueQ.copy(body.q);k.trueYaw=body.yaw
     body.p.lerpVectors(k.p,k.trueP,part)
     body.q.slerpQuaternions(k.q,k.trueQ,part)
     const turn=k.trueYaw-k.yaw
     if(Number.isFinite(turn))body.yaw=k.yaw+atan2(sin(turn),cos(turn))*part
     k.drawn.copy(body.p)
     shown.push([body,k])
   },
   // Back to where physics left them, unless drawing moved one on purpose.
   restore(){
     for(const [body,k] of shown){
       if(!k.drawn.equals(body.p))continue
       body.p.copy(k.trueP);body.q.copy(k.trueQ);body.yaw=k.trueYaw
     }
     shown.length=0
   }
 }
}
