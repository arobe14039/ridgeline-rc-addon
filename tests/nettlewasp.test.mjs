import test from 'node:test'
import assert from 'node:assert/strict'
import {STEP} from '../ridgeline/app/physics.js'
import {Motorbike,driverOf} from '../ridgeline/app/motorbike.js'
import {nettlewasp,racer,vehicles,bikeInch} from '../ridgeline/app/models.js'
import {tune,stats,slots} from '../ridgeline/app/tuning.js'
import {circuits,Lap,eligible,events} from '../ridgeline/app/trials.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard,pilot} from '../ridgeline/app/playroom.js'
import {yardHeight} from '../ridgeline/app/yard.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {rallyPath,rallyStart,rallyHalf,rallyLine} from '../ridgeline/app/rally.js'
import {createStunts} from '../ridgeline/app/stunts.js'
import {driver} from '../ridgeline/app/benchmark.js'

const build=(parts={})=>tune(nettlewasp,slots.map(([n])=>parts[n]??0))
const upright=b=>1-2*(b.q.x**2+b.q.z**2),level=()=>0
const leaning=b=>{const r=b.q.x*b.q.y+b.q.w*b.q.z,u=1-2*(b.q.x**2+b.q.z**2);return Math.atan2(2*r,u)}
const ride=(b,seconds,...input)=>{for(let i=0;i<seconds/STEP;i++)b.step(...input)}

test('the Dirt Cricket keeps its network index and real proportions',()=>{
 assert.equal(vehicles.indexOf(nettlewasp),9)
 assert.equal(driverOf(nettlewasp),Motorbike)
 assert.notEqual(driverOf(racer),Motorbike)
 assert.ok(Math.abs(nettlewasp.wheelbase/bikeInch-56)<.01)
 for(const e of events)assert.equal(eligible(e,'nettlewasp'),!e.ring)
})
test('it balances at rest, on a side slope and parked on a hill',()=>{
 for(const height of [level,(x,z)=>-x*.5,(x,z)=>-z*.3]){
   const b=new Motorbike(height,build()),from=b.p.clone()
   ride(b,4,0,0)
   assert.ok(b.p.distanceTo(from)<.05,'rolled '+b.p.distanceTo(from))
   assert.ok(Math.abs(leaning(b))<.03)
 }
})
test('it leans into turns, more with speed, and flicks over without falling',()=>{
 for(const motor of [0,1,2]){
   const b=new Motorbike(level,build({motor}))
   ride(b,.5,.4,0);ride(b,.4,.2,.3);const slow=leaning(b)
   b.reset(0,0,0);ride(b,3,1,0);ride(b,1,1,1);const left=leaning(b)
   assert.ok(left>.85&&left<1.15&&left>slow,'left '+left+' slow '+slow)
   assert.ok(b.omega.y>.3)
   for(let i=0;i<8;i++){ride(b,.7,1,i%2?1:-1);assert.ok(!b.down&&upright(b)>.4)}
   ride(b,1,1,-1);assert.ok(leaning(b)<-.6&&b.omega.y<-.3)
   ride(b,1.2,1,0);assert.ok(upright(b)>.98)
 }
})
test('it corners hard without the drift button',()=>{
 for(const [speed,radius] of [[4,2],[8,4.2],[11,8]]){
   const b=new Motorbike(level,build()),hold=()=>Math.max(0,Math.min(1,(speed-b.v.length())*1.5+.15))
   for(let i=0;i<5/STEP;i++)b.step(hold(),0)
   for(let i=0;i<2/STEP;i++)b.step(hold(),1)
   const r=b.v.length()/b.omega.y
   assert.ok(!b.down&&r>.8&&r<radius,speed+' m/s turns in '+r)
 }
})
test('top speed matches the garage and the brakes stop it upright',()=>{
 const b=new Motorbike(level,build());ride(b,9,1,0)
 assert.ok(Math.abs(b.v.length()*3.6-stats(b.model)['Top speed · 4H'][0])<1.5,b.v.length()*3.6+' '+stats(b.model)['Top speed · 4H'][0])
 const from=b.p.clone();let nose=0
 for(let i=0;i<4/STEP;i++){b.step(0,0,true);nose=Math.min(nose,b.pitch)}
 assert.ok(b.v.length()<.05&&b.p.distanceTo(from)<26&&nose>-.6)
 ride(b,2,-1,0);assert.ok(b.v.z>1&&b.v.length()<4,'reverses slowly')
})
test('pulling back on the throttle lifts the front wheel and letting go lowers it',()=>{
 const b=new Motorbike(level,build());let high=0
 ride(b,2,1,0);assert.ok(b.pitch<.2)
 b.reset(0,0,0)
 for(let i=0;i<1.4/STEP;i++){b.step(1,0,false,false,null,1);high=Math.max(high,b.pitch)}
 assert.ok(high>.45&&high<1.1&&!b.wheels[0].load,'wheelie '+high)
 ride(b,1,1,0);assert.ok(b.wheels[0].load&&b.pitch<.15)
})
test('it lands a jump, can flip in the air, and gets up after a fall',()=>{
 const ramp=(x,z)=>z<-20&&z>-26?(-20-z)*.45:0
 let b=new Motorbike(ramp,build()),low=1,air=0
 for(let i=0;i<6/STEP;i++){b.step(1,0);low=Math.min(low,upright(b));air=Math.max(air,b.airTime)}
 assert.ok(air>.5&&low>.8,'air '+air+' low '+low)
 b=new Motorbike(ramp,build());let turned=0
 for(let i=0;i<5/STEP;i++){const up=b.airTime>.05;b.step(1,0,false,false,null,up?1:0);if(up)turned+=b.omega.length()*STEP}
 // One flight off this low ramp. It used to bounce into a second one.
 assert.ok(turned>4.3,'turned '+turned)
 b=new Motorbike(level,build());b.p.y+=1;b.omega.z=9;ride(b,.3,0,0,false,false,null,0,-1);ride(b,2,0,0)
 b.q.set(0,0,Math.sin(.75),Math.cos(.75));ride(b,2,0,0)
 assert.ok(b.down&&upright(b)<.5,'stays down')
 ride(b,2,1,0);assert.ok(!b.down&&upright(b)>.95,'gets up')
})
test('bumps under throttle and steering never throw it down',()=>{
 for(let k=0;k<6;k++){
   const b=new Motorbike((x,z)=>.12*Math.sin(z*(1.4+k*.3))+.05*Math.sin(x*3+z),build())
   for(let i=0;i<10/STEP;i++){b.step(1,Math.sin(i/(120+k*40))*.9);assert.ok(!b.down,'wave '+k+' at '+i*STEP)}
 }
})
// Follow the rally road or a course's own test driver for two laps.
function laps(course,seconds,bends=11){
 const height=[buildWorld().height,surface(paperHeight),playHeight][course]
 const b=new Motorbike(height,build()),lap=new Lap(circuits[course],STEP),stunts=createStunts()
 const route=course===1&&driver('cup'),start=course===0?rallyStart:course===1?route.start:circuits[2].start,done=[]
 b.reset(start.x,start.z,start.a)
 const n=rallyPath.length,gap=i=>Math.hypot(rallyPath[i].x-b.p.x,rallyPath[i].z-b.p.z)
 let at=course?0:rallyPath.reduce((a,_,i)=>gap(i)<gap(a)?i:a,0),wide=0,falls=0
 for(let i=0;i<seconds/STEP&&done.length<2;i++){
   let input
   if(!course){
     for(let j=0;j<30&&gap((at+1)%n)<=gap(at);j++)at=(at+1)%n
     const pace=b.v.length(),q=rallyPath[(at+Math.round((2.2+pace*.3)/.4))%n],bend=[0,10,20].some(k=>rallyPath[(at+k)%n].curve)
     input={gas:bend&&pace>bends?-.3:pace<bends+3?1:.5,steering:Math.max(-1,Math.min(1,2.4*Math.sin(Math.atan2(b.p.x-q.x,b.p.z-q.z)-b.yaw)))}
   }else input=course===2?pilot(b):route.controls(b,i)
   const was=b.down
   if(course!==2||!stunts.step(b,input.gas,STEP)){
     b.step(input.gas,input.steering,!!input.brake,false,null,input.airPitch)
     if(course===2)guard(b,STEP);else if(course)bumpProps(b)
   }
   if(b.down&&!was)falls++
   if(!course)wide=Math.max(wide,Math.abs(rallyLine(b.p.x,b.p.z)))
   if(lap.step(b)==='finish')done.push(lap.finished.time)
 }
 console.log(circuits[course].name,done,'falls',falls,'wide',wide)
 return {done,falls,wide}
}
test('it laps the Red Rock Rally on the road',()=>{const r=laps(0,100);assert.equal(r.done.length,2);assert.equal(r.falls,0);assert.ok(r.wide<rallyHalf)})
test('it laps the Kitchen Cup',()=>{const r=laps(1,170);assert.equal(r.done.length,2)})
test('it laps the Playroom Speedway, loop included',()=>{const r=laps(2,340);assert.equal(r.done.length,2)})
