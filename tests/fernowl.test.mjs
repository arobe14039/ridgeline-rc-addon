// The Quick Finch 71: by far the fastest on free roam and in time trials, planted at
// that speed, and level with the others in a race.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {vehicles,fernowl} from '../ridgeline/app/models.js'
import {tune,roamTune,slots} from '../ridgeline/app/tuning.js'
import {circuits,Lap,eligible,events} from '../ridgeline/app/trials.js'
import {cups,raceTune} from '../ridgeline/app/race.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard,pilot} from '../ridgeline/app/playroom.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {rallyPath,rallyStart,rallyHalf,rallyLine} from '../ridgeline/app/rally.js'
import {createStunts} from '../ridgeline/app/stunts.js'
import {driver} from '../ridgeline/app/benchmark.js'

const upright=({q})=>1-2*(q.x**2+q.z**2)
const build=(model,parts={})=>roamTune(tune(model,slots.map(([n])=>parts[n]??0)))
const flat=model=>new Crawler(()=>0,model)
const run=(car,n,...inputs)=>{for(let i=0;i<n;i++)car.step(...inputs);return car}
const others=vehicles.filter(v=>v!==fernowl&&!v.retired&&!v.bike&&!['heli','plane'].includes(v.body))

test('the Quick Finch has its network index and real proportions',()=>{
 assert.equal(vehicles.indexOf(fernowl),18)
 assert.ok(Math.abs(fernowl.wheelbase/fernowl.unit-340)<.01,'3400 mm at 1:10')
 assert.ok(Math.abs((fernowl.track+fernowl.width)/fernowl.unit-195)<6,'1900 mm at 1:10')
 for(const e of events)assert.equal(eligible(e,fernowl.body),!e.offroad&&!e.ring)
})
test('nothing else on wheels comes close to its speed or pull, with any motor',()=>{
 for(const motor of [0,2,3,4]){
  const speed=model=>run(flat(build(model,{motor})),2700,1,0).v.length(),own=speed(fernowl),best=Math.max(...others.map(speed))
  assert.ok(own>best*(motor?1.02:1.3),`motor ${motor}: ${own} against ${best}`)
 }
 const pull=model=>{const car=flat(build(model));let n=0;while(car.v.length()<14&&n<2000){car.step(1,0);n++}return n*STEP}
 assert.ok(pull(fernowl)<Math.min(...others.map(pull))*.75)
})
test('it corners harder the faster it goes, and brakes and weaves without tipping',()=>{
 const force=v=>{const car=flat(build(fernowl));while(car.v.length()<v)car.step(1,0);for(let i=0;i<400;i++)car.step(car.v.length()<v?1:.1,1);return car.v.length()*Math.abs(car.omega.y)}
 assert.ok(force(20)>force(9)*1.5)
 for(const motor of [0,4])for(const n of [500,1800]){const car=run(flat(build(fernowl,{motor})),n,1,0);for(let i=0;i<900;i++){car.step(1,i%150<75?1:-1);assert.ok(upright(car)>.9)}run(car,900,0,0,true);assert.ok(car.v.length()<.1&&upright(car)>.99)}
})
// The rally road, slowed to `bends` ahead of every bend.
const desert=buildWorld().height
function rally(model,bends){
 const car=new Crawler(desert,model),lap=new Lap(circuits[0],STEP),n=rallyPath.length,done=[],gap=i=>Math.hypot(rallyPath[i].x-car.p.x,rallyPath[i].z-car.p.z)
 car.reset(rallyStart.x,rallyStart.z,rallyStart.a)
 let at=rallyPath.reduce((b,_,i)=>gap(i)<gap(b)?i:b,0),wide=0,low=1
 for(let i=0;i<65/STEP&&done.length<2;i++){
  for(let j=0;j<30&&gap((at+1)%n)<=gap(at);j++)at=(at+1)%n
  const pace=car.v.length(),q=rallyPath[(at+Math.round((2.2+pace*.3)/.4))%n],bend=[0,10,20,...pace>16?[30,40]:[]].some(k=>rallyPath[(at+k)%n].curve)
  car.step(bend&&pace>bends?-.3:!bend||pace<bends-1?1:.5,Math.max(-1,Math.min(1,2.4*Math.sin(Math.atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw))))
  wide=Math.max(wide,Math.abs(rallyLine(car.p.x,car.p.z)));low=Math.min(low,upright(car));if(lap.step(car)==='finish')done.push(lap.finished.time)
 }
 return done.length===2&&wide<rallyHalf&&low>.4?Math.min(...done):Infinity
}
test('it laps the rally far quicker than the quickest of the rest, over every crest on its wheels',()=>{
 const best=id=>Math.min(...[16,18].map(b=>rally(build(vehicles.find(v=>v.id===id)),b))),own=best(fernowl.id),rest=Math.min(...['skitter-8','clay-comet','whirligust-88'].map(best))
 console.log('rally laps',own,rest);assert.ok(own<rest-3)
})
for(const [course,seconds] of [[1,170],[2,340]])test('it laps '+circuits[course].name,()=>{
 const height=course===2?playHeight:surface(paperHeight),car=new Crawler(height,build(fernowl)),lap=new Lap(circuits[course],STEP),stunts=createStunts()
 const route=driver('cup'),start=course===2?circuits[2].start:route.start,done=[]
 car.reset(start.x,start.z,start.a)
 for(let i=0;i<seconds/STEP&&done.length<2;i++){
  // The kitchen driver holds one throttle, set for slower cars.
  const input=course===2?pilot(car):{...route.controls(car,i),gas:.34}
  if(course!==2||!stunts.step(car,input.gas,STEP)){car.step(input.gas,input.steering,!!input.brake,false,undefined,input.airPitch);course===2?guard(car,STEP):bumpProps(car)}
  if(lap.step(car)==='finish')done.push(lap.finished)
 }
 console.log(circuits[course].name,done.map(l=>l.time));assert.equal(done.length,2)
})
test('in a race it has no more speed or grip than the others',()=>{
 assert.ok(cups[0].cars.includes(18))
 const own=raceTune(tune(fernowl,[])),apex=raceTune(tune(vehicles[3],[]))
 assert.ok(own.drive.high<=apex.drive.high*1.02&&own.drive.grip<=apex.drive.grip*1.05)
})
test('it has a note for the owner and a picture',()=>{
 assert.ok(readFileSync(new URL('../ridgeline/app/rights.cjs',import.meta.url),'utf8').includes("'vehicle:fernowl-71':['check'"))
 assert.ok(readFileSync(new URL('../ridgeline/app/card-fernowl-71.webp',import.meta.url)).length>5000)
})
