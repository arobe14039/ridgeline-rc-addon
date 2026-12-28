// What an item does to the car it is used on. The driver's browser runs this
// for its own car and the computer drivers' thread for theirs, once per physics
// step, so both feel the same. Spins, flips and shrinking are only drawn
// (see tumble), so a hit car keeps its line and its driver keeps the view.
// No renderer or DOM imports.
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
import {Tracker,roadSpot} from './race.js'
const {sin,cos,min,max,abs,hypot,PI,exp,atan2}=Math
const clamp=(x,l,h)=>max(l,min(h,x)),wrap=a=>atan2(sin(a),cos(a))
const nose=new V(),up=new V(),turn=new Q(),level=new Q(),Y=new V(0,1,0),X=new V(1,0,0)
// Seconds that each effect lasts.
export const LAST={lipo:1.6,nitro:.95,pull:2.6,wrap:30,monster:7,rocket:4.2,spin:.95,bump:.8,toss:1.25,held:.8,flat:1.5,tiny:4.5,launch:1.3}
// These take the controls away. A flat car still crawls along.
const boosts=['lipo','nitro','pull']
export const knocks=['spin','bump','toss','held']
// Share of its speed that a car keeps through each of them.
const KEEP={spin:.3,bump:.38,toss:.25,held:.12}
const ROCKET=1.85
// The speed a car is off with again after a hit, as a share of its top speed.
const OFF=.6
// A plane that is hit keeps more, or it would fall out of the sky.
const AIR_KEEP=.55
// Upward speed of a car that a spout or a spring in the road throws up: 3 units high,
// 1.6 s in the air, low enough for the barriers to hold it. Time for a stunt.
const THROWN=7.7

// How a car is drawn while an effect lasts: turns about its own axes, height,
// and size across, up and along. `left` is the time left of each effect.
const none={yaw:0,pitch:0,roll:0,lift:0,wide:1,high:1,long:1}
export function tumble(left={},air=false,small=0){
 const out={...none},part=k=>left[k]>0?clamp(1-left[k]/LAST[k],0,1):null
 let u
 // A plane rolls over once and wobbles out of it.
 if(air&&(u=part('spin'))!==null){out.roll=2*PI*(1-(1-u)**2.2);out.pitch=.12*sin(u*11)*(1-u)}
 else if((u=part('spin'))!==null){
   // Slides round once, leaning on its springs.
   out.yaw=2*PI*(1-(1-u)**2.2);out.lift=.14*sin(min(1,u*1.8)*PI);out.roll=.12*sin(u*12)*(1-u)
 }
 if((u=part('bump'))!==null){const e=1-(1-u)**2;out.yaw=.7*sin(e*PI);out.lift=.5*sin(min(1,u*1.35)*PI);out.pitch=.32*sin(u*PI)}
 if((u=part('toss'))!==null){
   // One flip, as off a jump, and down on its springs.
   const f=min(1,u/.86),e=f*f*(3-2*f)
   out.lift=7*f*(1-f);out.pitch=2*PI*e;out.roll=.2*sin(f*PI)
   if(u>.86)out.high=1-.12*sin((u-.86)/.14*PI)
 }
 if((u=part('held'))!==null){const s=1-.6*sin(min(1,u*2.2)*PI/2);out.wide=out.high=out.long=s;out.yaw=u*u*9}
 if((u=part('flat'))!==null){
   // Pressed down on its springs, then up again.
   const back=clamp((u-.75)/.25,0,1),s=.62+.38*(back*back*(3-2*back)+exp(-u*40));out.high=min(1,s);out.wide=out.long=1+.1*(1-out.high)
 }
 // The front runners shrink for a shorter time, so the size comes eased from the caller.
 if(small>.01){const k=1-.34*small;out.wide*=k;out.high*=k;out.long*=k}
 return out
}
export function createEffects(){
 let left={},mine={},early={},clock=0,entry=0,thrown=false,guide=null,along=0,off=0
 const on=name=>(left[name]??0)>0
 const lost=()=>knocks.some(on)
 return {on,get lost(){return lost()},
   get left(){return left},
   // Milliseconds left per effect, from the room server.
   set(fx={}){
     const next=Object.fromEntries(Object.entries(fx).map(([k,ms])=>[k,ms/1000]))
     // What this driver has just used counts before the server has said so.
     for(const k in mine)if(mine[k]>clock&&!next[k]&&on(k))next[k]=left[k]
     // A hit that this browser saw first runs on. The server's clock for it started later.
     for(const k in early)if(early[k]>clock){
       if(k==='wrap')delete next.wrap
       else{if(next[k]&&on(k))next[k]=min(next[k],left[k]);if(k!=='launch')for(const b of boosts)if(!(mine[b]>clock))delete next[b]}
     }
     for(const k in next)if(knocks.includes(k)&&!on(k))entry=0
     if(next.launch&&!on('launch')&&!(early.launch>clock))thrown=true
     left=next
   },
   // Starts one at once, without waiting for the room server.
   begin(name){if(name==='launch')thrown=true;delete early[name];left[name]=LAST[name];mine[name]=clock+.5},
   // This car was hit on this screen. The server hears of it and agrees later.
   knock(name){
     if(name==='launch')thrown=true
     else for(const b of boosts){delete left[b];delete mine[b]}
     if(knocks.includes(name))entry=0
     left[name]=LAST[name];mine[name]=clock+.8;early[name]=clock+1
   },
   // The Bubble Wrap took it, and gives a push.
   pop(){delete left.wrap;delete mine.wrap;early.wrap=clock+1;left.nitro=max(left.nitro??0,.6);mine.nitro=clock+.6},
   clear(){left={};mine={};early={};guide=null;thrown=false},
   // The driver's inputs, or what is left of them.
   controls(c){
     if(lost())return {...c,gas:0,steering:0,brake:false,airPitch:0,airRoll:0}
     let {gas}=c
     if((on('lipo')||on('nitro')||on('pull'))&&gas>=0)gas=1
     return {...c,gas}
   },
   // The same for a pilot, who keeps the stick: a hit costs speed, never the plane.
   flight(c){return lost()?{...c,gas:0}:c.gas>=0&&(on('lipo')||on('nitro')||on('pull'))?{...c,gas:1}:c},
   // Once a physics step for a plane. `sim.help` is push on top of the propeller, see airrace.js.
   soar(sim,dt,aim=null){
     clock+=dt
     const {v,p}=sim,pace=v.length(),up=sim.air&&!sim.wreck
     sim.help=!up||lost()?0:on('lipo')?1.15:on('nitro')?1:on('pull')?.6:on('tiny')?-.3:0
     if(up&&aim&&on('pull')){
       const x=aim.x-p.x,y=aim.y-p.y,z=aim.z-p.z,k=6*dt/(hypot(x,y,z)||1)
       v.x+=x*k;v.y+=y*k*.6;v.z+=z*k
     }
     if(up&&lost()){entry||=pace;if(pace>max(10,entry*AIR_KEEP))v.multiplyScalar(exp(-1.5*dt))}
     else entry=0
     for(const name in left)if((left[name]-=dt)<=0)delete left[name]
   },
   // Motor and tires for the next step.
   before(sim){
     if(thrown){thrown=false;if(!on('rocket'))sim.v.y=max(sim.v.y,THROWN)}
     sim.power=on('lipo')||on('nitro')?1.45:on('flat')?.5:on('tiny')?.78:on('pull')?1.35:on('monster')?1.25:1
     sim.hold=on('monster')?1.15:1
   },
   get flying(){return on('rocket')},
   // Strapped to a rocket, the car follows the road by itself.
   fly(sim,dt,track,height){
     const {p,v,q,model}=sim,top=max(12,model.drive.high)
     if(!guide){
       guide=new Tracker(track);const at=guide.find(p)
       along=at.distance;off=-(p.x-at.x)*at.dz+(p.z-at.z)*at.dx;entry=hypot(v.x,v.z)
     }
     const pace=min(top*ROCKET,max(entry,top*.6));entry=pace+top*2.6*dt
     along+=pace*dt;off*=exp(-1.6*dt)
     const spot=roadSpot(track,along,off),far=roadSpot(track,along+3,off),ride=model.radius+model.droop+.5
     let y=height(spot.x,spot.z,spot.y??p.y)
     // Over a gap it keeps to the line of the road.
     if(spot.y!==undefined&&abs(y-spot.y+1)>1.3)y=spot.y-1
     y+=ride
     const k=1-exp(-13*dt)
     const x=p.x,z=p.z,yaw=atan2(spot.x-far.x,spot.z-far.z)
     p.x+=(spot.x-p.x)*min(1,k*2.4);p.z+=(spot.z-p.z)*min(1,k*2.4);p.y+=(y-p.y)*k
     v.set(-sin(yaw)*pace,0,-cos(yaw)*pace)
     sim.omega.set(0,0,0);sim.yaw+=wrap(yaw-sim.yaw)*k
     q.setFromAxisAngle(Y,sim.yaw).multiply(turn.setFromAxisAngle(X,.13))
     sim.drive=min(pace,top);sim.steer*=.9;sim.throttle=1;sim.airTime=0
     for(const w of sim.wheels){w.speed=sim.drive;w.load=0;w.slip=0;w.shear.set(0,0,0);w.spin=(w.spin-sim.drive*dt/model.radius)%(2*PI)}
   },
   // `aim` is the car a magnet pulls towards, if it is known.
   after(sim,dt,riding=false,aim=null){
     clock+=dt
     const {v,q,model}=sim,top=model.drive.high
     if(guide&&!on('rocket')){guide=null;q.copy(level.setFromAxisAngle(Y,sim.yaw))}
     if(!riding&&!on('rocket')){
       nose.set(0,0,-1).applyQuaternion(q);up.set(0,1,0).applyQuaternion(q)
       const grounded=sim.wheels.some(w=>w.load>0),pace=v.dot(nose),flat=hypot(v.x,v.z)
       if(up.y>.5){
         const push=on('lipo')||on('nitro')?1.05:on('pull')?.55:on('monster')&&!lost()?.18:0
         if(push&&pace<top*(on('monster')&&!on('lipo')&&!on('nitro')?1.18:1.5))v.addScaledVector(nose,push*(grounded?1:.4)*top*dt)
         if(aim&&on('pull')){
           // A sideways tug as well, so the pull bends round a corner.
           const x=aim.x-sim.p.x,z=aim.z-sim.p.z,n=hypot(x,z)||1
           v.x+=x/n*top*.16*dt;v.z+=z/n*top*.16*dt
         }
         const limit=on('flat')?.45:on('tiny')?.8:9
         if(grounded&&flat>top*limit){const k=exp(-3.2*dt);v.x*=k;v.z*=k}
       }
       for(const name of knocks)if(on(name)){
         entry||=max(flat,top*.4)
         if(flat>entry*KEEP[name]){const k=exp(-3.4*dt);v.x*=k;v.z*=k}
         break
       }
       if(!lost())entry=0
     }
     for(const name in left)if((left[name]-=dt)<=0){
       delete left[name]
       // Off again at once: nobody has to build up speed from nothing.
       if(!riding&&knocks.includes(name)&&up.y>.5&&hypot(v.x,v.z)<top*OFF){v.x=-sin(sim.yaw)*top*OFF;v.z=-cos(sim.yaw)*top*OFF}
     }
   }}
}
