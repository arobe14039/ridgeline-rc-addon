// The game's own designs: what each one is good at, and that they stay fair,
// finish the crawls and carry no real names.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Crawler,STEP,steerAngle} from '../ridgeline/app/physics.js'
import {vehicles,tallorder,skitter,comet,cragjack,baron,summit,racer} from '../ridgeline/app/models.js'
import {tune,stats} from '../ridgeline/app/tuning.js'
import {cups,raceTune} from '../ridgeline/app/race.js'
import {events,eligible,Lap} from '../ridgeline/app/trials.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard} from '../ridgeline/app/playroom.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {buildYard,wade} from '../ridgeline/app/yard.js'
import {solids,solidField} from '../ridgeline/app/props.js'

const own=[tallorder,skitter,comet,cragjack,baron]
const heights=[buildWorld().height,surface(paperHeight),playHeight,null,buildYard()]
const yardPosts=solidField(solids(4,heights[4])),kitchenPosts=solidField(solids(1,heights[1]))
const flat=model=>new Crawler(()=>0,model)
const run=(car,n,...inputs)=>{for(let i=0;i<n;i++)car.step(...inputs);return car}
const upright=({q})=>1-2*(q.x**2+q.z**2),nose=({q})=>Math.asin(2*(q.w*q.x-q.y*q.z))
const slide=car=>Math.atan2(car.v.x*Math.cos(car.yaw)-car.v.z*Math.sin(car.yaw),-car.v.x*Math.sin(car.yaw)-car.v.z*Math.cos(car.yaw))
const circle=car=>car.v.length()/Math.abs(car.omega.y)

test('Tall Order pops a wheelie, holds it on the stick and puts it down',()=>{
 const car=flat(tallorder);let top=0
 for(let i=0;i<180;i++){car.step(1,0);top=Math.max(top,nose(car))}
 assert.ok(top>.2&&top<.6,'pops to '+top)
 run(car,500,1,0);assert.ok(Math.abs(nose(car))<.05,'and comes down by itself')
 const held=flat(tallorder);run(held,150,1,0,false,false,undefined,1)
 for(let i=0;i<1200;i++){held.step(1,0,false,false,undefined,1);assert.ok(nose(held)>.25&&nose(held)<1.1,'held at '+nose(held))}
 assert.ok(held.v.length()>10);run(held,200,1,0,false,false,undefined,-1);assert.ok(Math.abs(nose(held))<.05&&upright(held)>.95)
 assert.ok(run(flat(tallorder),700,.5,0).wheels.every(w=>w.load>0),'gentle throttle keeps four wheels down')
})
test('Tall Order flips faster than the other trucks',()=>{
 const time=model=>{const car=flat(model);car.p.y=60;let turned=0,i=0;while(turned<2*Math.PI&&i<900){car.step(0,0,false,false,undefined,1);turned+=car.omega.length()*STEP;i++}return i*STEP}
 assert.ok(time(tallorder)<1.6&&time(tallorder)<time(summit)-.6)
})
test('Dust Baron slides when full throttle and steering are held, and a quick turn grips',()=>{
 const car=run(flat(baron),900,1,0)
 run(car,45,1,1);assert.equal(car.driftMix,0,'a quick turn grips')
 run(car,360,1,1);assert.ok(slide(car)>.3&&slide(car)<.6&&car.v.length()>8.5,'it slides, '+slide(car))
 run(car,150,0,1);assert.equal(car.driftMix,0,'lifting ends it')
 const other=run(run(flat(tallorder),900,1,0),400,1,1);assert.equal(other.driftMix,0)
})
test('Clay Comet slides from the pedal and hooks up when it is lifted',()=>{
 const car=run(flat(comet),900,1,0)
 run(car,600,1,.4);assert.ok(Math.abs(slide(car))<.08,'a little steering grips')
 run(car,500,1,1);assert.ok(slide(car)>.3&&slide(car)<.75,'full steering slides, '+slide(car))
 run(car,150,.3,.4);assert.ok(Math.abs(slide(car))<.16,'lifting grips again, '+slide(car))
 const other=run(run(flat(racer),900,1,0),600,1,1);assert.ok(Math.abs(slide(other))<.08,'the Apex needs the brake for that')
})
test('Cragjack steers with all four wheels and climbs what stops the Summit',()=>{
 assert.ok(steerAngle(.6,.8,1,cragjack)<-.2);assert.equal(steerAngle(.6,.8,1,summit),0)
 assert.ok(Math.abs(steerAngle(.1,.8,1,cragjack))<.02,'hardly at speed')
 const slow=model=>circle(run(flat(model),900,.25,1));assert.ok(slow(cragjack)<slow(summit)*.75)
 const climbs=(model,degrees)=>{const k=Math.tan(degrees*Math.PI/180),car=new Crawler((x,z)=>z<-3?(-3-z)*k:0,model);run(car,1500,1,0,false,true);return car.p.z<-14}
 assert.ok(climbs(cragjack,40)&&!climbs(summit,40))
})
test('Dust Baron floats over bumps that shake the other trucks',()=>{
 const shake=model=>{const car=new Crawler((x,z)=>z<-10?.16*(1-Math.cos((z+10)*2*Math.PI/3.2))/2:0,model);let sum=0,n=0
  while(car.p.z>-70&&n<4000){car.step(Math.max(0,Math.min(1,(6.5-car.v.length())*2)),0);if(car.p.z<-20)sum+=Math.abs(car.omega.x);n++}return sum/n}
 assert.ok(shake(baron)<shake(summit)*.8,shake(baron)+' against '+shake(summit))
})
test('Skitter flies level off a jump and can be pitched quickly',()=>{
 const car=new Crawler((x,z)=>z<-20&&z>-26?(-20-z)*.35:0,skitter);let air=0,worst=1
 for(let i=0;i<1100;i++){car.step(1,0,false,false,undefined,car.airTime>.05?Math.max(-1,Math.min(1,-nose(car)*3-car.omega.x*.6)):0);air=Math.max(air,car.airTime);worst=Math.min(worst,upright(car))}
 assert.ok(air>.5&&worst>.6,`${air} s in the air, ${worst}`)
})
for(const model of own)test(model.id+' stays on its wheels, stops and settles',()=>{
 for(const turn of [()=>1,i=>i%150<75?1:-1]){const car=run(flat(model),900,1,0);for(let i=0;i<900;i++){car.step(1,turn(i));assert.ok(upright(car)>.85,'leaned at '+i)}}
 const car=run(flat(model),900,1,0);run(car,500,0,0,true);assert.ok(car.v.length()<.1)
 const drop=flat(model);drop.p.y+=3;let rise=0;for(let i=0;i<700;i++){drop.step(0,0);rise=Math.max(rise,drop.v.y)}
 assert.ok(rise<1.6&&drop.v.length()<.02,'rebound '+rise)
})
test('no design buys a win: paid ones are not faster than free ones in the same cup',()=>{
 const race=model=>raceTune(tune(model,[])).drive
 assert.ok(race(comet).high<=race(skitter).high&&race(comet).high<=race(racer).high)
 assert.ok(race(baron).high<=race(tallorder).high&&race(baron).thrust<=race(tallorder).thrust)
 for(const model of own)assert.ok(cups.some(c=>c.cars.includes(vehicles.indexOf(model))),model.id+' has a cup')
})
test('trucks may enter crawls, the buggy and the sprint car may not',()=>{
 for(const e of events)for(const model of own)assert.equal(eligible(e,model.body),!e.ring&&!(e.crawl&&model.road),model.id+' '+e.name)
})
// Creep towards each gate in 4L, and take a second run at what stops it.
function attempt(model,event){
 const car=new Crawler(heights[event.course],tune(model,[])),lap=new Lap(event,STEP)
 car.reset(event.start.x,event.start.z,event.start.a)
 let still=0,back=0,speedy=0
 for(let i=0;i<115/STEP&&!lap.done;i++){
   const g=event.gates[lap.running?lap.next:0],yaw=Math.atan2(car.p.x-g.x-g.dx*.5,car.p.z-g.z-g.dz*.5)
   still=car.v.length()<.12&&i>2/STEP&&!back&&!speedy?still+STEP:0
   if(still>1.5){back=1.6;still=0}
   const reverse=back>0;if(reverse&&(back-=STEP)<=0){back=0;speedy=2.5}
   if(speedy>0)speedy=Math.max(0,speedy-STEP)
   const aim=Math.max(-1,Math.min(1,2.5*Math.sin(yaw-car.yaw)))
   car.step(reverse?-1:speedy?1:Math.max(.25,Math.min(1,(1.3-car.v.length())*2.5)),reverse?0:aim,false,true)
   if(event.course===1){bumpProps(car);kitchenPosts.bump(car)}else if(event.course===2)guard(car,STEP)
   else if(event.course===4){wade(car,STEP);yardPosts.bump(car)}
   lap.step(car)
 }
 return {car,lap}
}
for(const event of events.filter(e=>e.crawl))for(const model of [cragjack,tallorder,baron])test(model.id+' finishes '+event.name,()=>{
 const {car,lap}=attempt(model,event)
 assert.ok(lap.done&&upright(car)>.2,'stopped at gate '+lap.next+' '+JSON.stringify(car.p))
})
test('every design has a name, a note for the owner, a picture and numbers for the garage',()=>{
 const rights=readFileSync(new URL('../ridgeline/app/rights.cjs',import.meta.url),'utf8')
 for(const model of own){
   assert.ok(rights.includes(`'vehicle:${model.id}':['own'`),model.id)
   assert.ok(readFileSync(new URL(`../ridgeline/app/card-${model.id}.webp`,import.meta.url)).length>5000)
   for(const [name,[value]] of Object.entries(stats(tune(model,[]))))assert.ok(Number.isFinite(value),model.id+' '+name)
 }
})
