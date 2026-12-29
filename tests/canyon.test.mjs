// Red Rock Canyon Run: the tunnel that cuts off the trestle.
import test from 'node:test'
import assert from 'node:assert/strict'
import {COURSE,layout,cave,hazards,hazardKinds} from '../ridgeline/app/canyonprix.js'
import {tracks,Tracker,raceTune} from '../ridgeline/app/race.js'
import {ground} from '../ridgeline/app/bots.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart} from '../ridgeline/app/kart.js'
import {pads} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
const {min,max,abs,hypot,sin,cos,atan2}=Math,{path,beside}=layout,[cut]=layout.cuts,height=ground(COURSE)

const ride=(id,{boost=false,pace=17}={})=>{
 const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(cut.from-14,-2),tracker=new Tracker(tracks[COURSE])
 kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*pace,0,-cos(spot.turn)*pace)
 let t=0,last=0,back=0,used=false,inside=0
 for(;t<14;t+=STEP){
   let near=0,best=1e9;cut.path.forEach((p,i)=>{const d=hypot(p.x-car.p.x,p.z-car.p.z);if(d<best){best=d;near=i}})
   const s=cut.path[near].s,p=tracker.find(car.p),q=near>cut.path.length-10?beside(p.distance+9,-3):cut.path[min(cut.path.length-1,near+14)],a=atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw
   if(best<3&&s>cave.from&&s<cave.to)inside+=STEP
   if(boost&&!used&&p.distance>cut.from-6){used=true;kart.boost(1.6,1)}
   car.power=car.hold=1;kart.before(car);car.step(1,max(-1,min(1,2.2*atan2(sin(a),cos(a)))),false,false);layout.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
   back=max(back,last-p.distance);last=p.distance
   assert.ok(tracker.off<max(p.left,p.right)+1.5,id+' counts as off the road at '+p.distance)
   if(p.distance>cut.to+6)break
 }
 assert.ok(inside>1,id+' takes the tunnel');assert.ok(back<8,id+' falls back by '+back);return t
}

test('every car gets through the tunnel, and a boost pays there',()=>{
 for(const id of ['whirligust-88','apex-27','cragjack','skitter-8']){const slow=ride(id),quick=ride(id,{boost:true});assert.ok(slow<8.5,`${id} takes ${slow}`);assert.ok(quick<slow-.15,`${id}: ${slow} without a boost, ${quick} with one`)}
 assert.ok(ride('tall-order')<8.5)
})
test('the tunnel joins the lap smoothly, and the barrier is open only there',()=>{
 for(const p of cut.path)for(const o of [-2.5,0,2.5]){const h=d=>height(p.x-p.dz*o+p.dx*d,p.z+p.dx*o+p.dz*d);assert.ok(abs(h(.8)-h(0))<.4,'step at '+p.s)}
 for(const p of cut.path){const m=layout.main({x:p.x,y:0,z:p.z}),n=layout.near(m.x,m.z);assert.ok(n.p.cut===undefined&&abs(n.off)<=max(n.p.left,n.p.right))}
 for(const s of [-1,1])for(const p of path)if(layout.open(p,s))assert.ok(s<0&&p.distance>cut.from-12&&p.distance<cut.to+12,'gap at '+p.distance)
})
test('the tunnel has no boost pads',()=>{assert.equal(cut.pads?.length??0,0);assert.ok(!pads[COURSE].some(p=>p.s!==undefined))})
test('the stamps stand in the tunnel and leave time to pass',()=>{
 const [kind,,every,,at]=hazards.find(([kind])=>kind==='stamp');assert.ok(at.cut[1]>cave.from&&at.cut[1]<cave.to)
 const {warn,last}=hazardKinds[kind];assert.ok(last<every*.4);assert.ok(warn>=1)
})
test('cars keep their speed when they land from the river leap',()=>{
 for(const id of ['whirligust-88','apex-27','cragjack','skitter-8','tall-order']){
   const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(200,0)
   kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*20,0,-cos(spot.turn)*20)
   let air=0,longest=0,speed=0,least=99,since=0
   for(let t=0;t<9&&since<.35;t+=STEP){
     const d=layout.near(car.p.x,car.p.z).p.distance,q=beside(d+9,0),a=atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw,pace=hypot(car.v.x,car.v.z)
     car.power=car.hold=1;kart.before(car);car.step(1,max(-1,min(1,2*atan2(sin(a),cos(a)))),false,false);layout.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
     if(since||d>280&&air>.6&&car.wheels.some(w=>w.load>0)){speed||=pace;longest=max(longest,air);since+=STEP;least=min(least,hypot(car.v.x,car.v.z))}
     air=car.wheels.some(w=>w.load>0)?0:air+STEP
   }
   assert.ok(longest>1,id+' flies '+longest);assert.ok(least>speed*.85,`${id} falls from ${speed} to ${least}`)
 }
})
