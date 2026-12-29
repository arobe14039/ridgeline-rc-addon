// The second road of Backyard Supercross, through the vegetable patch.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,Tracker,raceTune} from '../ridgeline/app/race.js'
import {COURSE,layout} from '../ridgeline/app/gardenprix.js'
import {ground} from '../ridgeline/app/bots.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
const {min,max,abs,hypot,sin,cos}=Math,height=ground(COURSE),{beside,path}=layout,[cut]=layout.cuts

// Seconds from before the patch to behind it, for a car that steers along `way`.
function ride(id,{boost=false,lap=false}={}){
 const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(cut.from-14,2),tracker=new Tracker(tracks[COURSE]),pace=17
 kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*pace,0,-cos(spot.turn)*pace)
 let t=0,last=0,back=0,used=false
 for(;t<16;t+=STEP){
   let at=0,best=1e9;cut.path.forEach((p,i)=>{const d=hypot(p.x-car.p.x,p.z-car.p.z);if(d<best){best=d;at=i}})
   const p=tracker.find(car.p),end=lap||at>cut.path.length-10,q=end?beside(p.distance+(lap?13:9),lap?-4:-3):cut.path[min(cut.path.length-1,at+14)],a=Math.atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw
   if(boost&&!used&&(lap?p.distance>cut.from-6:at>36)){used=true;kart.boost(1.6,1)}
   car.power=car.hold=1;kart.before(car);car.step(1,max(-1,min(1,2.2*Math.atan2(sin(a),cos(a)))),false,false);layout.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
   back=max(back,last-p.distance);last=p.distance
   assert.ok(tracker.off<max(p.left,p.right)+1.5,id+' counts as off the road at '+p.distance)
   if(p.distance>cut.to+6)break
 }
 assert.ok(back<8,id+' falls back by '+back);assert.ok(t<15,id+' gets through')
 return t
}

test('the vegetable patch pays off with a boost and never without one',()=>{
 for(const id of ['whirligust-88','apex-27','summit-01','cragjack','skitter-8','clay-comet']){
   const slow=ride(id),quick=ride(id,{boost:true}),lap=ride(id,{lap:true}),rush=ride(id,{lap:true,boost:true})
   if(process.env.SHOW)console.log(id,'patch',slow.toFixed(1),'with a boost',quick.toFixed(1),'lap',lap.toFixed(1),'with a boost',rush.toFixed(1))
   assert.ok(quick<rush-.6,`${id}: ${quick} through the patch, ${rush} round the berm, both with a boost`)
   assert.ok(slow>lap-.7,`${id}: ${slow} through the patch, ${lap} round the berm`)
 }
})
test('the way through the patch is smooth and counts as part of the lap',()=>{
 for(const p of cut.path)for(const o of [-2.5,0,2.5]){const h=d=>height(p.x-p.dz*o+p.dx*d,p.z+p.dx*o+p.dz*d);assert.ok(abs(h(.8)-h(0))<.45,'step at '+p.s)}
 for(const p of cut.path){const m=layout.main({x:p.x,y:0,z:p.z}),n=layout.near(m.x,m.z);assert.ok(n.p.cut===undefined&&abs(n.off)<=max(n.p.left,n.p.right))}
 for(const s of [-1,1])for(const p of path)if(layout.open(p,s))assert.ok(s<0&&p.distance>cut.from-12&&p.distance<cut.to+12,'gap at '+p.distance)
})
