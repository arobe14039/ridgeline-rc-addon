// What an item does to the car it is used on. The driver's browser runs this
// for its own car and the computer drivers' thread for theirs, once per physics
// step, so both feel the same. No renderer or DOM imports.
import {Vector3 as V} from './node_modules/three/build/three.module.js'
const {sin,cos,min,max,abs,hypot,PI,exp}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const nose=new V(),up=new V()
export function createEffects(random=Math.random){
 let left={},turned=0,way=1,clock=0,fresh=[]
 const on=name=>(left[name]??0)>0
 const lost=()=>on('spin')||on('bump')||on('held')
 return {on,
   get left(){return left},
   // Milliseconds left per effect, from the room server.
   set(fx={}){
     for(const name in fx)if(!on(name))fresh.push(name)
     left=Object.fromEntries(Object.entries(fx).map(([k,ms])=>[k,ms/1000]))
   },
   clear(){left={};fresh=[]},
   // The driver's inputs, or what is left of them.
   controls(c){
     if(lost())return {...c,gas:0,steering:0,brake:false,airPitch:0,airRoll:0}
     let {gas,steering,brake}=c
     if(on('jam'))steering=clamp(steering*.45+.5*sin(clock*6.1)+.3*sin(clock*14.3+1),-1,1)
     if(on('slide')){steering*=.3;gas*=.4;brake=false}
     else if(on('skid')){steering=clamp(steering*.5+.45*sin(clock*17),-1,1);gas*=.7}
     if((on('lipo')||on('nitro')||on('pull'))&&!brake&&gas>=0)gas=1
     return {...c,gas,steering,brake}
   },
   // Motor and tires for the next step.
   before(sim){
     sim.power=on('lipo')||on('nitro')?1.4:on('stuck')?.4:on('pull')?1.3:on('monster')?1.1:1
     sim.hold=lost()?.12:on('slide')?.16:on('skid')?.34:on('monster')?1.12:1
   },
   // `aim` is the car a magnet pulls towards, if it is known.
   after(sim,dt,riding=false,aim=null){
     clock+=dt
     const {v,omega,q,model}=sim,top=model.drive.high
     if(!riding){
       nose.set(0,0,-1).applyQuaternion(q);up.set(0,1,0).applyQuaternion(q)
       const grounded=sim.wheels.some(w=>w.load>0),pace=v.dot(nose),flat=hypot(v.x,v.z)
       for(const name of fresh.splice(0)){
         if(name==='spin'||name==='bump'||name==='held'){turned=0;way=omega.y<0?-1:1}
         else if(name==='slide')omega.y+=(sim.steer<0?-1:sim.steer>0?1:random()<.5?-1:1)*2.6
       }
       if(grounded&&up.y>.5){
         const push=on('lipo')||on('nitro')?.62:on('pull')?.42:0
         if(push&&pace<top*1.38)v.addScaledVector(nose,push*top*dt)
         if(push&&aim&&on('pull')){
           // A sideways tug as well, so the pull bends round a corner.
           const x=aim.x-sim.p.x,z=aim.z-sim.p.z,n=hypot(x,z)||1
           v.x+=x/n*top*.16*dt;v.z+=z/n*top*.16*dt
         }
         if(on('stuck')&&flat>top*.36){const k=exp(-3.6*dt);v.x*=k;v.z*=k}
       }
       if(lost()&&up.y>.3){
         // Whole turns, so the car comes out of it pointing the way it went.
         const name=on('held')?'held':on('spin')?'spin':'bump',turns=name==='held'?3:1
         const want=clamp((turns*2*PI-turned)/max(.07,left[name]-.04),0,16)*way
         omega.y+=(want-omega.y)*min(1,24*dt)
         turned+=max(0,omega.y*way)*dt
         if(grounded){const k=exp(-(name==='held'?3.4:1.5)*dt);v.x*=k;v.z*=k}
       }
     }
     for(const name in left)if((left[name]-=dt)<=0){
       delete left[name]
       if(riding)continue
       if(name==='spin'||name==='bump'||name==='held')omega.y*=.15
       // The vacuum spits the car back out.
       if(name==='held'){v.y=max(v.y,3.6);v.x-=sin(sim.yaw)*top*.35;v.z-=cos(sim.yaw)*top*.35}
     }
   }}
}
