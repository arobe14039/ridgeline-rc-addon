// Drives an offroad trial the way a player does: from checkpoint to checkpoint,
// taking a fault and trying again at another pace. Shared by the tests.
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {Lap,Watch,restart} from '../ridgeline/app/trials.js'
import {byCourse} from '../ridgeline/app/stages.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {bumpProps} from '../ridgeline/app/tabletop.js'
import {guard} from '../ridgeline/app/playroom.js'
import {wade} from '../ridgeline/app/yard.js'
const {abs,min,max,sin,cos,hypot,atan2}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
export const PACES=[1,.8,.6,1.4,.7,1.8,.5,1.2,.9,2.2]
// Steering, throttle and lean along the line of a trial.
export function follow(car,path,at,k){
 const speed=hypot(car.v.x,car.v.z),here=path[at],reach=1.4+speed*.22
 let j=at,s=0
 while(j<path.length-1&&s<reach){s+=hypot(path[j+1].x-path[j].x,path[j+1].z-path[j].z);j++}
 const q=path[j],soon=path[min(path.length-1,at+9)]
 // A bike takes the left rail.
 const off=car.model.bike?-(q.rail??here.rail??soon.rail??0):0
 let x=q.x+off*cos(q.a),z=q.z-off*sin(q.a)
 if(j===path.length-1){x-=sin(q.a)*2;z-=cos(q.a)*2}
 let e=atan2(car.p.x-x,car.p.z-z)-car.yaw;e=atan2(sin(e),cos(e))
 const nose=new V(0,0,-1).applyQuaternion(car.q),slope=clamp((path[min(path.length-1,at+3)].y-here.y)/1.5,-.6,.6)
 // On a lift there is nothing to do but wait until it is up.
 const wait=here.lift&&path[min(path.length-1,at+5)]?.lift!==here.lift&&here.lift.y<here.lift.home+here.lift.rise-.08
 const forward=-car.v.x*sin(car.yaw)-car.v.z*cos(car.yaw)
 // A ferry leaves once a driver is aboard, and is left when it has arrived.
 const f=here.ferry
 if(f&&f.sail<f.far-.08){const t=-(car.p.x-f.x)*f.s-(car.p.z-f.z)*f.c;if(t>-.35)return {gas:clamp((f.rate*.95-forward-t*.8)*1.6,-1,.4),steer:clamp(e*3,-1,1),pitch:0}}
 // Wait for something that swings across, unless it leaves time to get past.
 const ball=soon.swing??here.swing,left=ball?(car.p.x-ball.x)*ball.s+(car.p.z-ball.z)*ball.c:0
 let late=false
 if(left>1.9&&left<3.6+speed*.3){const slow=speed<1.5?.25:0;for(let t=max(0,(left-2.4)/max(2.6,speed)+slow);t<(left+2.3)/3.6+slow*1.6;t+=.06)if(abs(ball.ahead(t))<1.55)late=true}
 return {gas:late?clamp(-forward*1.6,-1,.3):wait?clamp(-forward*1.6,-.4,.4):clamp((here.pace*k-speed)*1.6+.25,-.4,1),steer:clamp(e*3,-1,1),
   pitch:car.airTime>.08?clamp((slope-nose.y)*3-car.omega.dot(new V(1,0,0).applyQuaternion(car.q))*.4,-1,1):0}
}
const posts=[],swept=solidField([])
// One whole run. `control` replaces the driver, `spy`
// sees every step. Returns the finished lap, or
// where it gave up.
export function run(event,model,height,{control,spy,paces=PACES,limit=600,patience=18}={}){
 const kit=byCourse[event.course],lap=new Lap(event,STEP),watch=new Watch(event),field=posts[event.course]??=solidField(solids(event.course,height)),car=new (driverOf(model))(height,model)
 let placed=true
 const place=i=>{const g=restart(event,i);kit.reset(event.id,event.gates[i].at);car.reset(g.x,g.z,g.a);car.v.set(0,0,0);lap.jump();watch.from(i);placed=true}
 place(0);lap.begin(0,car)
 let tries=0,since=0,next=1
 const reasons={}
 for(let t=0;t<limit;t+=STEP){
   const c=control?control(car,t):follow(car,event.path,watch.at,paces[tries%paces.length])
   car.step(c.gas,c.steer,!!c.brake,false,undefined,c.pitch??0,0)
   if(event.course===1)bumpProps(car);else if(event.course===2)guard(car,STEP);else if(event.course===4)wade(car,STEP)
   field.bump(car);field.bump(car,kit.balls)
   kit.move([car],STEP)
   spy?.(car,watch,placed);placed=false
   if(lap.step(car)==='finish')return {done:true,...lap.finished,reasons}
   if(lap.next>next){next=lap.next;tries=0;since=0}
   since+=STEP
   const why=watch.step(car,lap.next,STEP)??(since>patience?'stuck':null)
   if(why){
     reasons[lap.next-1]=(reasons[lap.next-1]??'')+why[0]
     if(++tries>=paces.length||control)return {done:false,gate:lap.next-1,why,faults:lap.faults,reasons}
     lap.fault();place(lap.next-1);since=0
   }
 }
 return {done:false,gate:lap.next-1,why:'time',faults:lap.faults,reasons}
}
// From a standstill at checkpoint i, as after a fault: whether one of these
// speeds takes the vehicle to the next checkpoint.
export function leg(event,model,height,i,speeds){
 const kit=byCourse[event.course],watch=new Watch(event),car=new (driverOf(model))(height,model),g=restart(event,i)
 return speeds.some(k=>{
   kit.reset(event.id,event.gates[i].at);car.reset(g.x,g.z,g.a);car.v.set(0,0,0);watch.from(i)
   for(let t=0;t<25;t+=STEP){
     const c=follow(car,event.path,watch.at,k)
     car.step(c.gas,c.steer,false,false,undefined,c.pitch,0)
     swept.bump(car,kit.balls)
     if(event.course===1)bumpProps(car);else if(event.course===2)guard(car,STEP);else if(event.course===4)wade(car,STEP)
     kit.move([car],STEP)
     if(watch.step(car,i+1,STEP))return false
     if(watch.at>=event.gates[i+1].at-2)return true
   }
   return false
 })
}
