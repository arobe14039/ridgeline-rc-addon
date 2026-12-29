import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler} from '../ridgeline/app/physics.js'
import {summit,thistlejack,furrowby,brackenback,racer,vehicles} from '../ridgeline/app/models.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {tune,slots} from '../ridgeline/app/tuning.js'

const flat=model=>new Crawler(()=>0,model)
const run=(car,n,...inputs)=>{for(let i=0;i<n;i++)car.step(...inputs)}
const pitch=({q})=>Math.asin(2*(q.w*q.x-q.y*q.z))
// Angle between the nose and the direction of travel, positive in a left turn.
function slide(car){
 const side=car.v.x*Math.cos(car.yaw)-car.v.z*Math.sin(car.yaw)
 const ahead=-car.v.x*Math.sin(car.yaw)-car.v.z*Math.cos(car.yaw)
 return Math.atan2(side,ahead)
}
function drifting(turn=1){
 const car=flat(racer)
 run(car,1100,1,0)
 run(car,60,1,turn,true)
 run(car,480,1,turn)
 return car
}

test('a tapped handbrake starts a drift that throttle and steering hold',()=>{
 for(const turn of [1,-1]){
   const car=drifting(turn)
   assert.ok(slide(car)*turn>.25&&slide(car)*turn<.6,'angle '+slide(car))
   assert.ok(car.v.length()>12,'speed '+car.v.length())
 }
 const gentle=drifting(.5)
 assert.ok(slide(gentle)>.15&&slide(gentle)<slide(drifting(1)),'less steering holds less angle')
})
test('lifting, straightening and countersteering each end the drift',()=>{
 for(const [gas,turn] of [[0,1],[1,0],[1,-1]]){
   const car=drifting()
   run(car,150,gas,turn)
   // Turning in grip points the nose inside the path, never outside it.
   assert.ok(slide(car)*Math.sign(turn||1)<.12&&Math.abs(slide(car))<.2,gas+' '+turn+' '+slide(car))
   assert.equal(car.driftMix,0)
 }
})
// Every truck and the ATV, then the dirt bike.
const loose=[0,1,4,8,9,11,13,16,17]
const start=index=>new (driverOf(vehicles[index]))(()=>0,vehicles[index])
test('a tapped brake starts a drift in every other land vehicle too',()=>{
 for(const index of loose){
  const {id}=vehicles[index],held=start(index)
  run(held,500,1,0)
  // The front wheels stay turned the way the driver steers, as on the road cars.
  for(let i=0;i<500;i++){
   held.step(1,1,i<50)
   if(i>40)assert.ok(held.steer>.03,`${id} steers itself to ${held.steer}`)
  }
  assert.ok(held.v.length()>7*.7,`${id} keeps its speed`)
  assert.ok(slide(held)>.25&&slide(held)<.75,`${id} holds ${slide(held)}`)
  assert.ok(1-2*(held.q.x**2+held.q.z**2)>.8&&held.v.length()>3,`${id} keeps rolling`)
  const angle=slide(held)
  const left=start(index)
  run(left,500,1,0);run(left,50,1,-1,true);run(left,450,1,-1)
  assert.ok(slide(left)<-.25&&Math.abs(slide(left)+angle)<.15,`${id} drifts both ways`)
  // Full steering the other way throws an eager truck into the next slide.
  for(const end of [[1,0],[1,vehicles[index].eager?-.7:-1]]){
   const car=start(index)
   run(car,500,1,0);run(car,50,1,1,true);run(car,250,1,1);run(car,200,...end)
   assert.equal(car.driftMix,0)
   // The same corner without any drift before it.
   const plain=start(index)
   run(plain,850,1,0);run(plain,200,...end)
   assert.ok(Math.abs(slide(car)-slide(plain))<.08,`${id} hooks up again, ${slide(car)} against ${slide(plain)}`)
  }
 }
})
test('trucks drift only when they roll in high range',()=>{
 for(const index of loose.filter(index=>!vehicles[index].bike)){
  const {id}=vehicles[index]
  const crawl=start(index)
  for(let i=0;i<700;i++){crawl.step(1,1,i>500&&i<560,true);assert.equal(crawl.driftMix,0,id+' in 4L')}
  const slow=start(index)
  for(let i=0;i<300;i++){slow.step(.2,1,i>200,false);assert.equal(slow.driftMix,0,id+' at a crawl')}
  const straight=start(index)
  run(straight,500,1,0);run(straight,250,0,0,true)
  assert.ok(straight.v.length()<.1,id+' brakes straight')
  const turning=start(index)
  run(turning,500,1,0);run(turning,300,0,1,true)
  assert.ok(turning.v.length()<.3,id+' still stops in a turn')
 }
})
test('the front wheels stay turned at top speed, and a fast turn is a hard one',()=>{
 // Largest turning circle allowed at full throttle, in units.
 for(const [index,radius] of [[3,18],[6,15],[7,15],[0,5.5],[1,5.5],[4,5.5],[8,10],[11,5.5],[13,12],[14,18],[15,15],[16,8],[17,13],[18,22]]){
  const {id}=vehicles[index]
  for(const drift of [false,true]){
   const car=start(index)
   run(car,1000,1,0);run(car,60,1,1,drift);run(car,180,1,1)
   assert.ok(car.steer>.3,`${id} wheels at ${car.steer}`)
   let turned=0,length=0,from=Math.atan2(-car.v.x,-car.v.z)
   for(let i=0;i<120;i++){
    car.step(1,1)
    const to=Math.atan2(-car.v.x,-car.v.z)
    turned+=Math.atan2(Math.sin(to-from),Math.cos(to-from));length+=car.v.length()/180;from=to
    assert.ok(1-2*(car.q.x**2+car.q.z**2)>.95,id+' stays flat')
   }
   assert.ok(length/turned>0&&length/turned<radius,`${id}${drift?' in a drift':''} turns in ${length/turned}`)
  }
 }
})
test('steering alone never starts a drift',()=>{
 const car=flat(racer)
 run(car,1100,1,0)
 run(car,540,1,1)
 assert.equal(car.driftMix,0)
 assert.ok(Math.abs(slide(car))<.1)
})
for(const model of [summit,thistlejack,furrowby,brackenback,racer])test(model.id+' pitches with the motor in the air and lands without trampolining',()=>{
 const tilt=(...inputs)=>{
   const car=flat(model)
   run(car,900,.5,0)
   car.p.y=12
   run(car,90,...inputs)
   return pitch(car)
 }
 const steady=tilt(.5,0),gas=tilt(1,0),brake=tilt(0,0,true)
 assert.ok(gas>steady+.01,'throttle lifts the nose')
 assert.ok(brake<steady-.03,'braking drops the nose')
 const car=flat(model)
 car.p.y+=1.5
 let rise=0
 for(let i=0;i<540;i++){car.step(0,0);rise=Math.max(rise,car.v.y)}
 assert.ok(rise<1.4,'rebound '+rise)
 assert.ok(car.v.length()<.01)
})
test('crawler tires settle promptly after a full-speed turn',()=>{
 for(const model of [summit,thistlejack,furrowby,brackenback]){
   const car=flat(model)
   run(car,900,1,0)
   run(car,360,1,.3)
   run(car,45,1,0)
   assert.ok(Math.abs(car.omega.y)<.05,model.id+' '+car.omega.y)
 }
})
const build=(model,parts)=>tune(model,slots.map(([name])=>parts[name]??0))
const upright=({q})=>1-2*(q.x*q.x+q.z*q.z)
test('tall, grippy, fast builds hold full steering on flat ground without rolling over',()=>{
 const parts={motor:2,battery:2,gear:2,tire:1,size:1,lift:1}
 for(const base of [racer,summit,thistlejack,furrowby,brackenback])for(const turn of [()=>1,i=>i%144<72?1:-1]){
   const car=flat(build(base,parts))
   run(car,3000,1,0)
   for(let i=0;i<700;i++){
     car.step(1,turn(i))
     assert.ok(upright(car)>.8,base.id+' leaned over at '+i)
   }
 }
})
test('a fast Apex survives a step in the surface while turning at top speed',()=>{
 const car=new Crawler((x,z)=>z<-12?.1:0,build(racer,{motor:2,battery:2,gear:2}))
 car.reset(0,0,0)
 car.v.z=-32;car.drive=32
 for(const w of car.wheels)w.speed=32
 for(let i=0;i<400;i++){car.step(1,1);assert.ok(upright(car)>.3)}
})
