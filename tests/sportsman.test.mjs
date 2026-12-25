import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {sportsman,summit,vehicles,atvInch} from '../ridgeline/app/models.js'
import {tune,stats} from '../ridgeline/app/tuning.js'
import {events,eligible,Lap} from '../ridgeline/app/trials.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard} from '../ridgeline/app/playroom.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {buildYard,wade} from '../ridgeline/app/yard.js'
import {solids,solidField} from '../ridgeline/app/props.js'

const upright=car=>1-2*(car.q.x**2+car.q.z**2)
const heights=[buildWorld().height,surface(paperHeight),playHeight,null,buildYard()]
const yardPosts=solidField(solids(4,heights[4])),kitchenPosts=solidField(solids(1,heights[1]))
test('the Sportsman has the real proportions and may enter crawls',()=>{
 assert.ok(vehicles.includes(sportsman))
 assert.ok(Math.abs(sportsman.wheelbase/atvInch-50.5)<.01)
 assert.ok(Math.abs(sportsman.radius*2/atvInch-26)<.01)
 for(const e of events)assert.equal(eligible(e,'atv'),!e.ring)
})
// Creep towards each gate in 4L. When the short belly hangs on a rock, back up
// and take it with a run, as a driver would.
function attempt(event){
 const car=new Crawler(heights[event.course],tune(sportsman,[])),lap=new Lap(event,STEP)
 car.reset(event.start.x,event.start.z,event.start.a)
 let still=0,back=0,run=0,stuck=0
 for(let i=0;i<115/STEP&&!lap.done;i++){
   const g=event.gates[lap.running?lap.next:0],yaw=Math.atan2(car.p.x-g.x-g.dx*.5,car.p.z-g.z-g.dz*.5)
   still=car.v.length()<.12&&i>2/STEP&&!back&&!run?still+STEP:0
   if(still>1.5){back=1.6;still=0;stuck++}
   const reverse=back>0;if(reverse&&(back-=STEP)<=0){back=0;run=2.5}
   if(run>0)run=Math.max(0,run-STEP)
   const aim=Math.max(-1,Math.min(1,2.5*Math.sin(yaw-car.yaw)))
   car.step(reverse?-1:run?1:Math.max(.25,Math.min(1,(1.3-car.v.length())*2.5)),reverse?0:aim,false,true)
   if(event.course===1){bumpProps(car);kitchenPosts.bump(car)}else if(event.course===2)guard(car,STEP)
   else if(event.course===4){wade(car,STEP);yardPosts.bump(car)}
   lap.step(car)
 }
 return {car,lap,stuck}
}
for(const event of events.filter(e=>e.crawl))test('the Sportsman clears '+event.name+' clean',()=>{
 const {car,lap,stuck}=attempt(event)
 assert.ok(lap.done,'stopped at gate '+lap.next+' '+JSON.stringify(car.p))
 assert.equal(lap.penalty,0)
 assert.ok(stuck<=3,'hung up '+stuck+' times')
 assert.ok(upright(car)>.2)
})
test('the Sportsman outruns the trucks, corners flat out upright and stops',()=>{
 const car=new Crawler(()=>0,sportsman),top=m=>stats(tune(m,[]))['Top speed · 4H'][0]
 assert.ok(top(sportsman)>top(summit)*1.2)
 for(let i=0;i<1400;i++)car.step(1,0)
 assert.ok(Math.abs(car.v.length()*3.6-top(sportsman))<.4)
 for(const turn of [1,-1,1])for(let i=0;i<300;i++){car.step(1,turn);assert.ok(upright(car)>.85,'leaned to '+upright(car))}
 for(let i=0;i<620;i++)car.step(0,0,true)
 assert.ok(car.v.length()<.1&&upright(car)>.99)
})
test('the Sportsman lands a drop on its wheels and climbs a steep bank',()=>{
 const car=new Crawler((x,z)=>z<-8?0:1.2,sportsman)
 for(let i=0;i<900;i++)car.step(.7,0)
 assert.ok(car.p.z<-9&&upright(car)>.95)
 const hill=new Crawler((x,z)=>Math.max(0,-z-3)*.8,sportsman)
 for(let i=0;i<1400;i++)hill.step(.8,0,false,true)
 assert.ok(hill.p.y>3&&upright(hill)>.6)
})
