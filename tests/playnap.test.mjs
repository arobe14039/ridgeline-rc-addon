// The shortcut over the bed in the Toybox Grand Prix.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,cups,Tracker,raceTune} from '../ridgeline/app/race.js'
import {COURSE,layout,beside} from '../ridgeline/app/playprix.js'
import {hazards,hazardAt} from '../ridgeline/app/hazards.js'
import {ground} from '../ridgeline/app/bots.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart,stickFor} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
const {min,max,abs,hypot,sin,cos,atan2,sign,round}=Math
const {path}=layout,track=tracks[COURSE],height=ground(COURSE),[cut]=layout.cuts
const wheeled=[...new Set(cups.filter(c=>!c.air).flatMap(c=>c.cars))].map(i=>vehicles[i].id)

// One driver for both ways round, with the power slide of a player. `boostAt`: how far
// into it a boost is used.
function ride(id,short,boostAt=null){
 const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(cut.from-40,-5),tracker=new Tracker(track)
 kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*17,0,-cos(spot.turn)*17)
 let used=false,off=0,t=0,last=0,back=0
 for(;t<18;t+=STEP){
   const p=tracker.find(car.p),d=p.distance,pace=hypot(car.v.x,car.v.z),reach=3.5+pace*.32;let q=beside(d+reach,-5),s=0
   back=max(back,last-d);last=d;assert.ok(tracker.off<max(p.left,p.right)+1.5,id+' counts as off the road at '+d)
   if(short){
     let best=1e9,i=0;cut.path.forEach((p,j)=>{const e=hypot(p.x-car.p.x,p.z-car.p.z);if(e<best){best=e;i=j}})
     s=cut.path[i].s;if(s>14&&s<cut.length-14)off=max(off,best)
     const on=(d<cut.from+4&&s<4?s-(cut.from-d):s)+reach
     if(on>=3&&i<=cut.path.length-10)q=cut.path[min(cut.path.length-1,round(on*cut.path.length/cut.length))]
   }
   if(boostAt!==null&&!used&&(short?s:d-cut.from)>boostAt){used=true;kart.boost(1.6,1)}
   const x=q.x-car.p.x,z=q.z-car.p.z,to=atan2(-x,-z),a=to-car.yaw,arc=2*sin(to-atan2(-car.v.x,-car.v.z))/max(3,hypot(x,z)),now=kart.drifting
   let c={gas:1,steering:max(-1,min(1,2.4*atan2(sin(a),cos(a))))}
   if(now){if(!(arc*now.way<.03))c={gas:1,brake:true,steering:now.way*stickFor(arc*now.way)}}
   else if(abs(arc)>.03&&pace>9)c={gas:1,brake:true,steering:sign(arc)*max(.4,abs(c.steering))}
   c=kart.controls(car,c,false);car.power=car.hold=1;kart.before(car);car.step(c.gas,c.steering,!!c.brake,false);layout.rails(car,STEP);kart.after(car,STEP,{c})
   if(d>cut.to+14&&d<cut.to+80)break
 }
 assert.ok(back<8,id+' falls back by '+back);assert.ok(t<18,id+' gets through');return {t,off}
}
test('every car can turn onto the way past the sleeping bear, and only a boost makes it quicker',()=>{
 for(const id of wheeled){
   const slow=ride(id,true),quick=ride(id,true,24),round=ride(id,false),same=ride(id,false,70)
   if(process.env.SHOW)console.log(id,...[slow,quick,round,same].map(v=>v.t.toFixed(1)))
   for(const way of [slow,quick])assert.ok(way.off<2.5,`${id} runs ${way.off} wide`)
   assert.ok(slow.t>round.t-.2,`${id}: ${slow.t} without a boost, ${round.t} round the bend`)
   assert.ok(quick.t<same.t-1,`${id}: ${quick.t} with a boost, ${same.t} round the bend with the same one`)
 }
})
test('the way past the sleeping bear joins the lap at both ends and counts as part of it',()=>{
 assert.equal(cut.pads?.length??0,0,'no speed pads in a shortcut')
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
