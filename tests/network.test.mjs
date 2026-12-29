import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {reconcile,advancePeer,touched,easeParts,corrections} from '../ridgeline/app/network.js'
import {Crawler,collideRigs} from '../ridgeline/app/physics.js'
import {summit} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {createDelay,createPing,stamp} from '../ridgeline/app/clock.js'

const packet=(x,epoch=1)=>({p:new V(x,0,0),v:new V(),q:new Q(),yaw:0,age:0,omega:new V(),parked:false,epoch})
test('gradual corrections preserve velocity and recovery epochs snap immediately',()=>{
 const stats=corrections()
 const first=reconcile(null,packet(0),0)
 const next=reconcile(first,packet(1),0,stats.record)
 assert.equal(next.p.x,0)
 advancePeer(next,1/60)
 assert.ok(next.p.x>0&&next.p.x<.5)
 assert.equal(next.v.length(),0)
 for(let i=0;i<170;i++)advancePeer(next,1/180)
 assert.ok(next.p.x>.98&&next.parked)
 const fresh=reconcile(next,packet(2),0)
 assert.equal(fresh.p.x,2)
 assert.equal(reconcile(fresh,packet(3,2),0).p.x,3)
 assert.equal(stats.report().p95Meters,1)
 stats.reset()
 assert.equal(stats.report().samples,0)
})
test('contact guard absorbs stale velocity then expires and takes fresh motion',()=>{
 const stats=corrections()
 const old=reconcile(null,packet(0),0)
 old.guard=.1
 const moving=()=>{const n=packet(-.4);n.v.x=6;return n}
 const peer=reconcile(old,moving(),.1,stats.record)
 assert.equal(peer.v.x,0)
 assert.equal(stats.report().contactSamples,1)
 assert.equal(stats.report().appliedP95Meters,0)
 for(let i=0;i<20;i++)advancePeer(peer,1/180)
 assert.equal(reconcile(peer,moving(),.1).v.x,6)
})
test('heading interpolates across the short arc and prediction stops on silence',()=>{
 const peer=reconcile(null,packet(0),0)
 peer.yaw=Math.PI-.05
 const next=packet(0)
 next.yaw=-Math.PI+.05
 next.v.y=3
 const b=reconcile(peer,next,.1)
 advancePeer(b,1/30)
 assert.ok(Math.abs(b.yaw-Math.PI)<.05&&b.p.y>.1)
 for(let i=0;i<180;i++)advancePeer(b,1/180)
 assert.ok(b.parked&&b.v.length()===0&&b.p.y<1.2,b.p.y)
})

test('news that was held up is known to be late',()=>{
 const delay=createDelay()
 // Another clock, and it starts over on the way.
 for(let t=0;t<9000;t+=33)assert.ok(delay(stamp(t+7700),t+40+t%3)<.0031)
 assert.ok(Math.abs(delay(stamp(9000+7700),9000+290)-.25)<.004)
 assert.ok(delay(stamp(9033+7700),9033+41)<.004)
 assert.equal(delay(undefined,9100),0,'a browser that does not say')
 const ping=createPing()
 for(const ms of [60,55,400])ping.hear(ms)
 assert.equal(ping.hear(70),55)
})
// A car at racing speed on a winding road, seen over a connection that jitters and
// now and then holds everything up for a quarter of a second.
test('a car over a phone connection stays near where it is and never stops dead',()=>{
 const at=t=>{
   const n=20,p=new V(),v=new V()
   let heading=0
   for(let i=0,k=t*180;i<k;i++){heading+=1.4*Math.sin(i/180*1.1)/180;v.set(-Math.sin(heading),0,-Math.cos(heading)).multiplyScalar(n);p.addScaledVector(v,1/180)}
   return {p,v,heading}
 }
 const truth=Array.from({length:12*180},(_,i)=>at(i/180))
 let n=5;const random=()=>(n=n*16807%2147483647)/2147483647
 const mail=[];let last=0
 for(let i=0;i<truth.length;i+=6){last=Math.max(last,i/180+.08+.03*random()+(random()<.02?.25:0));mail.push([last,i])}
 const delay=createDelay(),errors=[]
 let peer=null,slowest=Infinity,before=null
 for(let i=60;i<truth.length;i++){
   const now=i/180
   while(mail.length&&mail[0][0]<=now){
     const [,k]=mail.shift(),{p,v,heading}=truth[k]
     const next={...packet(0),p:p.clone(),v:v.clone(),yaw:heading,stamp:stamp(k/180*1000)}
     peer=reconcile(peer,next,.08+delay(next.stamp,now*1000))
   }
   if(!peer)continue
   advancePeer(peer,1/180)
   if(now>1){errors.push(peer.p.distanceTo(truth[i].p));slowest=Math.min(slowest,peer.p.distanceTo(before)*180)}
   before=peer.p.clone()
 }
 errors.sort((a,b)=>a-b)
 assert.ok(errors[errors.length>>1]<.3,'half of the time within '+errors[errors.length>>1])
 assert.ok(errors[Math.floor(errors.length*.98)]<1.8,'nearly always within '+errors[Math.floor(errors.length*.98)])
 assert.ok(slowest>8,'slowest '+slowest)
})

// Each browser works the crash out for itself. With the throttle held on both sides
// they used to drive through each other once the news took 40 ms and more.
test('two drivers who push against each other over a slow connection stay apart',()=>{
 let n=7;const random=()=>(n=n*16807%2147483647)/2147483647
 for(const way of [.006,.08]){
   const model=tune(summit,[]),sides=[-4,4.5].map((z,i)=>{const car=new Crawler(()=>0,model);car.reset(0,z,i?0:Math.PI);return {car,peer:null,mail:[],delay:createDelay()}})
   let closest=9
   for(let i=0;i<720;i++){
     const now=i/180
     sides.forEach((side,k)=>{
       const {car,mail}=side
       while(mail.length&&mail[0][0]<=now){const next=mail.shift()[1];side.peer=reconcile(side.peer,next,way+side.delay(next.stamp,now*1000))}
       car.step(1,0,false,false)
       if(side.peer){advancePeer(side.peer,1/180);if(collideRigs(car,side.peer,k?1:-1))touched(side.peer,way)}
       if(i%6===k){const to=sides[1-k].mail;to.push([Math.max(to.at(-1)?.[0]??0,now+way+.03*random()),{...packet(0),model,p:car.p.clone(),v:car.v.clone(),q:car.q.clone(),yaw:car.yaw,stamp:now*1000}])}
     })
     if(i>90)closest=Math.min(closest,sides[0].car.p.distanceTo(sides[1].car.p))
   }
   assert.ok(closest>2.6&&closest<3.3,'news takes '+way+' s: '+closest)
 }
})

test('wheels, springs and steering of another car move evenly between two reports',()=>{
 const body=(ms,spin,steer,length)=>{const b=Array(48).fill(0);b[5]=steer;b.fill(length,7,11);b.fill(spin,41,45);b[47]=ms;return b}
 const rig={ready:true,proxy:{age:0,parked:false},body:body(9970,3,.0,.2)}
 easeParts(rig,0)
 // Rolling at 40 radians a second, through half a turn and the start of the clock.
 const seen=[];let last=null,spin=3
 for(let ms=0;ms<1000;ms+=33){
   spin=Math.atan2(Math.sin(spin+1.32),Math.cos(spin+1.32));rig.body=body(ms+3,spin,.3,.3)
   for(let k=0;k<6;k++){const w=easeParts(rig,.0055);if(last!==null&&ms>66)seen.push(Math.atan2(Math.sin(w.spins[0]-last.spin),Math.cos(w.spins[0]-last.spin))/.0055);if(last)assert.ok(Math.abs(w.steer-last.steer)<.03&&Math.abs(w.lengths[2]-last.length)<.016);last={spin:w.spins[0],steer:w.steer,length:w.lengths[2]}}
 }
 assert.ok(seen.every(v=>Math.abs(v-40)<.5),'from '+Math.min(...seen)+' to '+Math.max(...seen))
 assert.ok(Math.abs(last.steer-.3)<.01&&Math.abs(last.length-.3)<.01)
 rig.proxy.parked=true;assert.equal(easeParts(rig,.01).rates[0],0)
})
test('cars pass through each other during a trial, and until they have parted after it',async()=>{
 const {passing}=await import('../ridgeline/app/network.js'),{Vector3}=await import('../ridgeline/app/node_modules/three/build/three.module.js')
 const rig={proxy:{p:new Vector3(1,0,0)}},own=new Vector3()
 assert.equal(passing(rig,false,own),false);assert.equal(passing(rig,true,own),true)
 assert.equal(passing(rig,false,own),true,'still inside each other')
 rig.proxy.p.x=5;assert.equal(passing(rig,false,own),false)
 rig.proxy.p.x=1;assert.equal(passing(rig,false,own),false,'solid again')
})
