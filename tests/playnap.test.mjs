// The shortcut over the bed in the Toybox Grand Prix.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,racingLine,Tracker,raceTune} from '../ridgeline/app/race.js'
import {COURSE,layout,beside} from '../ridgeline/app/playprix.js'
import {hazards,hazardAt} from '../ridgeline/app/hazards.js'
import {ground} from '../ridgeline/app/bots.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
const {min,max,abs,hypot,sin,cos}=Math
const {path}=layout,track=tracks[COURSE],height=ground(COURSE)

test('the way past the sleeping bear is open, joins the lap at both ends and counts as part of it',()=>{
 const [cut]=layout.cuts,ride=(id,{boost=false,pace=17}={})=>{
   const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(cut.from-14,-4),tracker=new Tracker(track)
   kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*pace,0,-cos(spot.turn)*pace)
   let t=0,last=0,back=0,used=false
   for(;t<14;t+=STEP){
     let near=0,best=1e9;cut.path.forEach((p,i)=>{const d=hypot(p.x-car.p.x,p.z-car.p.z);if(d<best){best=d;near=i}})
     const p=tracker.find(car.p),end=near>cut.path.length-10,q=end?beside(p.distance+9,-3):cut.path[min(cut.path.length-1,near+16)],a=Math.atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw
     if(boost&&!used&&near>30){used=true;kart.boost(1.6,1)}
     car.power=car.hold=1;kart.before(car);car.step(1,max(-1,min(1,2.2*Math.atan2(sin(a),cos(a)))),false,false);layout.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
     back=max(back,last-p.distance);last=p.distance
     assert.ok(tracker.off<max(p.left,p.right)+1.5,id+' counts as off the road at '+p.distance)
     if(p.distance>cut.to+6)break
   }
   assert.ok(back<8,id+' falls back by '+back);assert.ok(t<13,id+' gets through');return t
 }
 // The same way round the bend, with the line that computer drivers take.
 const lap=id=>{
   const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(cut.from-14,-4),tracker=new Tracker(track)
   kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*17,0,-cos(spot.turn)*17)
   for(let t=0;t<20;t+=STEP){
     const {steering}=racingLine(track,car,tracker);car.power=car.hold=1;kart.before(car);car.step(1,steering,false,false);layout.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
     if(tracker.find(car.p).distance>cut.to+6)return t
   }
   return Infinity
 }
 for(const id of ['gymkhana-sti','apex-27','summit-01','cragjack','skitter-8']){
   const slow=ride(id),quick=ride(id,{boost:true}),round=lap(id);if(process.env.SHOW)console.log(id,slow.toFixed(1),quick.toFixed(1),'round',round.toFixed(1))
   assert.ok(quick<round-.7,`${id}: ${quick} with a boost, ${round} round the bend`);assert.ok(slow>round-.4,`${id}: ${slow} without one, ${round} round the bend`)
 }
 // Smooth from the lap onto it, everywhere.
 for(const p of cut.path)for(const o of [-2.5,0,2.5]){const h=d=>height(p.x-p.dz*o+p.dx*d,p.z+p.dx*o+p.dz*d);assert.ok(abs(h(.8)-h(0))<.4,'step at '+p.s)}
 // Every gate it runs past can be crossed on it, and the barrier is left out only there.
 for(const p of cut.path){const m=layout.main({x:p.x,y:0,z:p.z}),n=layout.near(m.x,m.z);assert.ok(n.p.cut===undefined&&abs(n.off)<=max(n.p.left,n.p.right))}
 for(const s of [-1,1])for(const p of path)if(layout.open(p,s))assert.ok(s<0&&p.distance>cut.from-12&&p.distance<cut.to+12,'gap at '+p.distance)
})

test('the bear leaves room to pass on the far side, and is still most of the time',()=>{
 const h=hazards[COURSE].find(h=>h.kind==='kick');let out=0
 assert.ok(h.p.right-(h.side+h.radius)>2.4,'room for a car');for(let t=0;t<h.every;t+=.01)out+=hazardAt(h,t).here?.01:0
 assert.ok(out/h.every<.4)
})
