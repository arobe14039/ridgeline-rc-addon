// Deterministic 30 Hz room / 180 Hz client replay. Scripted motion isolates
// prediction from drivetrain differences. Drop snapshots before delivery.
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {collideRigs} from '../ridgeline/app/physics.js'
import {sharedRoom,updateTruck} from '../ridgeline/app/room.js'
import {summit} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {reconcile,advancePeer} from '../ridgeline/app/network.js'
const model=tune(summit,[])
const dt=1/180
let seed=7821
const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
function rig(x,z,vx,vz){
 return {p:new V(x,1,z),v:new V(vx,0,vz),omega:new V(),yaw:0,q:new Q(),age:0,model}
}
const clone=r=>({...r,p:r.p.clone(),v:r.v.clone(),omega:r.omega.clone(),age:0})
const clients=Array.from({length:8},(_,i)=>({id:i+1,readyState:1,bufferedAmount:0,send(data){
 if(this.id===1){const msg=JSON.parse(data);if(msg.world)this.msg=msg}
}}))
const room={drivers:new Set(clients),revision:0,course:3}
const world=sharedRoom(room)
const names=['head-on','side','tow','magnet']
const cycles=Number(process.argv[2]??150)
for(const latency of [0,80,150]){
 const measurements=names.map(()=>[])
 let lost=0,minGap=Infinity
 for(let cycle=0;cycle<cycles;cycle++){
   const cars=[rig(0,-5,0,6),rig(0,5,0,-6),rig(13,-2,3,2),rig(17,2,-3,-2),
     rig(-15,0,0,0),rig(-15,8,0,0),rig(30,0,0,0),rig(30,0,0,0)]
   cars[6].p.y=4.7
   const queues=cars.map(()=>[]),peers=[],hits=cars.map(()=>0)
   let overlap=0
   for(let t=0;t<720;t++){
     const time=t*dt
     const pull=Math.max(0,Math.min(2,time-.5))
     cars[4].p.z=-pull*2;cars[5].p.z=8-pull*1.8
     cars[4].v.z=pull>0&&pull<2?-2:0;cars[5].v.z=cars[4].v.z*.9
     for(let i=6;i<8;i++){
       cars[i].p.y=(i===6?4.7:1)+pull*2
       cars[i].v.y=pull>0&&pull<2?2:0
     }
     if(t%6===0){
       cars.forEach((r,i)=>{
         const a=Array(53).fill(0)
         a[0]=r.p.x;a[1]=r.p.z;a[4]=r.v.x;a[5]=r.v.z;a[6]=r.p.y;a[10]=1;a[17]=i===6?2:0
         updateTruck(clients[i],a)
         const q=queues[i^1]
         if(random()<.01){lost++;return}
         const jitter=(random()-.5)*24
         q.push({due:Math.max(q.at(-1)?.due??0,t+Math.max(0,Math.round((latency+jitter)*.18))),state:clone(r)})
       })
       if(t===6){
         world.action(clients[4],{action:'ask',target:6})
         world.action(clients[5],{action:'accept',target:5})
         world.action(clients[6],{action:'magnet'})
       }
       world.advance(1/30);world.broadcast()
       const msg=clients[0].msg
       assert.equal(msg.revision,room.revision)
       if(t>=6)assert.ok(msg.links.some(l=>l[0]===5&&l[1]===6)&&msg.links.some(l=>l[0]===7&&l[1]===8))
     }
     for(let i=0;i<8;i++){
       const q=queues[i]
       while(q.length&&q[0].due<=t){
         peers[i]=reconcile(peers[i],q.shift().state,latency/1000,(raw,contact,d)=>measurements[i>>1].push(d))
       }
       if(i<4)cars[i].p.addScaledVector(cars[i].v,dt)
       const b=peers[i]
       if(!b)continue
       advancePeer(b,dt)
       if(i<4&&collideRigs(cars[i],b,1-2*(i%2))){if(!b.guard)b.guard=latency/1000+.04;hits[i]++}
     }
     const gap=cars[1].p.z-cars[0].p.z
     minGap=Math.min(gap,minGap)
     overlap=gap<3.05||Math.abs(cars[3].p.x-cars[2].p.x)<model.track+model.width-.04&&Math.abs(cars[3].p.z-cars[2].p.z)<3.05?overlap+1:0
     assert.ok(overlap<90,'persistent overlap')
   }
   assert.ok(hits.slice(0,4).every(Boolean),'both clients must resolve each impact')
   assert.ok(cars[1].p.z>cars[0].p.z&&cars[3].p.x>cars[2].p.x)
   room.revision++;room.course=room.course===3?0:3
   world.reset();world.broadcast()
   assert.deepEqual(clients[0].msg.links,[])
 }
 console.log({latency,lost,minGap,correctionP95:names.map((name,i)=>{
   const a=measurements[i].sort((a,b)=>a-b)
   return [name,+a[Math.floor(.95*a.length)].toFixed(4),+a.at(-1).toFixed(4)]
 })})
}
world.reset(true)
