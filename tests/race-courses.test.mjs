// Every track built for race mode only, after the first: room to race, nothing
// in the way, jumps that land, walls that hold. racetrack.test.mjs has the
// Kitchen Grand Prix and what is special about it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cups,tracks,grid,respawnAt,aside,raceTune,slack,gateAt} from '../ridgeline/app/race.js'
import {createNudge} from '../ridgeline/app/camera.js'
import {raceCourses} from '../ridgeline/app/racecourses.js'
import {ground,createField} from '../ridgeline/app/bots.js'
import {solids,debris} from '../ridgeline/app/props.js'
import {catalog} from '../ridgeline/app/catalog.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
const {min,max,abs,hypot,sin,cos,atan2}=Math
for(const course of raceCourses.slice(6)){
 const {COURSE,title,layout,pads,boxes,cogs,posts,loose,sections,regionAt}=course,{path,length,beside,bounds}=layout,track=tracks[COURSE],height=ground(COURSE)
 const land=[...layout.ramps,...layout.kickers.map(([a,b])=>[a,b])]
 test(title+': only races use it',()=>{
   for(const cup of cups.filter(c=>!c.air))assert.ok(cup.races.some(r=>r.course===COURSE))
   assert.ok(!catalog.some(c=>c.kind==='course'&&c.index===COURSE));assert.equal(track.name??title,title)
 })
 test(title+': wide all the way, no kinks, never too close to itself',()=>{
   for(const p of path){
     assert.ok(p.half>=8&&p.left>=p.half+1&&p.right>=p.half+1,'narrow at '+p.distance)
     assert.ok(abs(p.turn)<1/14,'bend too sharp at '+p.distance)
     assert.ok(p.x>bounds.x0+6&&p.x<bounds.x1-6&&p.z>bounds.z0+6&&p.z<bounds.z1-6,'near the edge at '+p.distance)
   }
   for(let i=0;i<path.length;i+=4)for(let j=i+4;j<path.length;j+=4){
     const a=path[i],b=path[j],along=min(b.distance-a.distance,length-b.distance+a.distance)
     if(along>75&&abs(a.lift-b.lift)<5)assert.ok(hypot(a.x-b.x,a.z-b.z)>max(a.left,a.right)+max(b.left,b.right)+2,`${a.distance|0} meets ${b.distance|0}`)
   }
   // No step in the road outside the jumps.
   for(const p of path)if(!land.some(([a,b])=>p.distance>a-2&&p.distance<b+3)){const q=path[(p.i+2)%path.length];for(const o of [-6,0,6])assert.ok(abs(layout.level(p,o)-layout.level(q,o))<.62,'steep at '+p.distance)}
 })
 test(title+': boosts, boxes and cogs lie on the road, clear of what stands there',()=>{
   const spots=[...pads.map(p=>[...p,1.6]),...cogs.map(p=>[...p,.6]),...boxes.flatMap(([d,from,to,n])=>Array.from({length:n},(_,i)=>[d,from+(to-from)*i/(n-1),1]))]
   for(const [d,side,r] of spots){
     const {x,z,p}=beside(d,side);assert.ok(abs(side)+r<=p.half+.3,`${d},${side} hangs off the road`)
     for(const o of posts)assert.ok(hypot(o[0]-x,o[1]-z)>o[2]+r,`${d},${side} in a post`)
     for(const o of loose)assert.ok(hypot(o.x-x,o.z-z)>(o.wide??.5)+r*.6,`${d},${side} in ${o.id??o.kind}`)
   }
   const slots=Array.from({length:8},(_,i)=>grid(track,i))
   slots.forEach((a,i)=>{assert.ok(abs(layout.near(a.x,a.z).off)<path[0].half-1);for(const b of slots.slice(0,i))assert.ok(hypot(a.x-b.x,a.z-b.z)>2.2)})
 })
 test(title+': both ways round what stands in the road are open',()=>{
   for(const [from,to,half] of layout.islands){
     for(const p of path)if(p.distance>from-2&&p.distance<to+2)for(const s of [-1,1]){
       assert.ok(p.half-half>4,'gap at '+p.distance)
       for(let o=half+1.2;o<p.half;o+=.4)for(const q of posts)assert.ok(hypot(q[0]-(p.x-p.dz*o*s),q[1]-(p.z+p.dx*o*s))>q[2]+.6,'post in the lane at '+p.distance)
     }
     for(let k=0;k<track.gates.length*2;k++){const at=respawnAt(track,k)%length;assert.ok(at<from-20||at>to-9,'a rescue lands at '+at)}
     for(let d=0,side=0;d<length;d+=1){side+=max(-8/34,min(8/34,aside(track,d,0,1)-side));if(d>from-1&&d<to)assert.ok(abs(side)>half+.5,'the mouse hits it at '+d)}
     let last=0
     for(let d=from-16;d<to+12;d+=.5){const p=beside(d,-3.4);layout.aside(p);const n=layout.near(p.x,p.z);if(d>from-1&&d<to+1)assert.ok(abs(n.off)>half+.8,'camera inside at '+d);assert.ok(!last||abs(n.off-last)<.6,'camera jumps at '+d);last=n.off}
   }
 })
 test(title+': the camera eases round it, on the side the car takes',()=>{
   const dt=1/120
   for(const [from,to,half] of layout.islands)for(const pace of [11,18,26])for(const way of [-1,1]){
     const nudge=createNudge();let was=null,speed=null
     for(let d=from-60;d<to+50;d+=pace*dt){
       // The car moves over in time, the lens hangs behind it and cuts the corner.
       const over=t=>way*(half+1.8)*max(0,min(1,(t-from+40)/26,(to+34-t)/26)),car=beside(d,over(d)),at={y:2,...beside(d-6.5,over(d-6.5)*.4)}
       const plain={x:at.x,z:at.z}
       nudge.place(at,car,over(d),layout.aside,dt)
       const n=layout.near(at.x,at.z),along=n.p.distance
       if(along>from&&along<to)assert.ok(n.off*way>half+.45,`${n.off.toFixed(2)} from the middle at ${along}, pace ${pace}`)
       const push=[at.x-plain.x,at.z-plain.z]
       if(was){const v=[(push[0]-was[0])/dt,(push[1]-was[1])/dt];if(speed)assert.ok(hypot(v[0]-speed[0],v[1]-speed[1])<1.2,'a shove at '+d.toFixed(1)+' of '+hypot(v[0]-speed[0],v[1]-speed[1]));speed=v}
       was=push
     }
   }
 })
 test(title+': every jump lands on the road, wheels down',()=>{
   for(const [from,lip,,lo,hi] of [...layout.ramps.map(([a,b,c])=>[a,b,c,-2,2]),...layout.kickers])for(const [id,pace] of [['apex-27',14],['apex-27',21],['gymkhana-sti',18],['summit-01',11],['kdx200-1987',16],['skitter-8',20],['clay-comet',18],['tall-order',12],['cragjack',12],['dust-baron',12],['mg-midget-1972',17],['sportsman-570',12]]){
     const side=(lo+hi)/2,vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),spot=beside(from-6,side),kart=createKart()
     kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*pace,0,-cos(spot.turn)*pace)
     let air=0,most=0
     for(let i=0;i<2.6/STEP;i++){
       const n=layout.near(car.p.x,car.p.z),goal=beside(n.p.distance+9,side*max(0,1-(n.p.distance-lip)/30)),a=atan2(car.p.x-goal.x,car.p.z-goal.z)-car.yaw
       car.power=car.hold=1;kart.before(car);car.step(1,max(-1,min(1,2*atan2(sin(a),cos(a)))),false,false);layout.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
       if(car.wheels.some(w=>w.load>0))air=0;else most=max(most,air+=STEP)
       assert.ok(1-2*(car.q.x**2+car.q.z**2)>.3,`${id} at ${pace} rolls over off the jump at ${from}`)
     }
     const n=layout.near(car.p.x,car.p.z)
     if(process.env.SHOW)console.log(from,id,pace,'air',most.toFixed(2),'ends at',n.p.distance|0,n.off.toFixed(1),'pace',car.v.length().toFixed(1))
     assert.ok(most<2,`${id} at ${pace}: ${most.toFixed(2)} s in the air`)
     assert.ok(n.p.distance>lip+8&&abs(n.off)<max(n.p.right,n.p.left),`${id} at ${pace} ends off the road after ${from}`)
   }
 })
 test(title+': every part of the lap has a name',()=>{for(const [d,name] of sections)assert.equal(regionAt(beside(d+3).x,beside(d+3).z)[0],name)})
 test(title+': the walls turn a car back at any speed, all the way round',()=>{
   const vehicle=vehicles.find(v=>v.id==='apex-27'),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart()
   for(let d=8;d<length;d+=31)for(const side of [-1,1]){
     if(layout.islands.some(([a,b])=>d>a-30&&d<b+8))continue
     const {x,z,p}=beside(d),a=atan2(-p.dx,-p.dz)-side*.7
     kart.set(-1,true);car.reset(x,z,a);car.v.set(-sin(a)*18,0,-cos(a)*18)
     for(let i=0;i<1.6/STEP;i++){car.step(1,0,false,false);layout.rails(car,STEP);const s=layout.near(car.p.x,car.p.z);assert.ok(s&&s.off<s.p.right+.4&&-s.off<s.p.left+.4,`through the wall at ${d} ${side}`)}
     assert.ok(Number.isFinite(car.p.y)&&car.p.y<height(car.p.x,car.p.z)+4,`thrown up at ${d}`)
   }
 })
 test(title+': loose things start inside the walls',()=>{
   assert.equal(debris[COURSE],loose);assert.ok(solids(COURSE,height).length>=posts.length)
   for(const o of loose){const n=layout.near(o.x,o.z);assert.ok(n&&n.off<n.p.right&&-n.off<n.p.left,'in the wall: '+n.p.distance)}
 })
 test(title+': a recovered car is never put back so far that it counts as astray',()=>{
   for(let passed=2;passed<=track.gates.length;passed++)for(const ahead of [0,8,16]){
     const from=gateAt(track,passed-1),behind=from-respawnAt(track,passed,from+ahead)
     assert.ok(behind<slack(track)-4,`gate ${passed}: ${behind} back`)
   }
 })
 test(title+': eight cars of each level finish a lap without getting stuck',()=>{
   for(const level of [0,1,2])for(const cup of cups.filter(c=>!c.air)){
     const bots=Array.from({length:8},(_,i)=>({id:'b'+i,car:cup.cars[i%cup.cars.length],settings:[],skill:i/7,slot:i}))
     const f=createField({course:COURSE,laps:1,bots,level});for(let i=0;i<20;i++)f.step();f.go()
     for(let i=0;i<150/STEP&&!f.field.every(c=>c.time!==null);i++){f.step();f.news()}
     for(const c of f.field){assert.ok(c.time!==null,`${cup.name} level ${level}: car ${c.car} never finished`);assert.ok(c.recoveries<=1,`${cup.name} level ${level}: car ${c.car} recovered ${c.recoveries} times`)}
   }
 })
}
