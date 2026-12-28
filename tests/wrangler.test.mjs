import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler} from '../ridgeline/app/physics.js'
import {wrangler,cj7,k10,summit,vehicles} from '../ridgeline/app/models.js'
import {tune,stats} from '../ridgeline/app/tuning.js'
import {cups} from '../ridgeline/app/race.js'
import {events,eligible} from '../ridgeline/app/trials.js'

const upright=car=>1-2*(car.q.x**2+car.q.z**2)
test('the Wrangler has the real SCX30 proportions beside an unchanged CJ-7',()=>{
 // Saved picks and network packets hold the index.
 assert.equal(vehicles.indexOf(wrangler),11)
 assert.equal(vehicles[1],cj7)
 const mm=wrangler.mm
 assert.ok(Math.abs(wrangler.wheelbase/mm-99)<.01)
 assert.ok(Math.abs(wrangler.radius*2/mm-34)<.01)
 assert.ok(Math.abs(wrangler.width/mm-12.5)<.01)
 // 2.75 in over the tires.
 assert.ok(Math.abs((wrangler.track+wrangler.width)/mm-70)<.5)
 for(const e of events)assert.equal(eligible(e,'wrangler'),!e.ring)
 const cup=cups.find(c=>c.name==='Race Circuit')
 assert.ok(cup.cars.includes(11)&&cup.cars.includes(1))
})
test('the Wrangler corners flat out upright, keeps pace with the trucks and stops',()=>{
 const car=new Crawler(()=>0,tune(wrangler,[])),top=m=>stats(tune(m,[]))['Top speed · 4H'][0]
 assert.ok(Math.abs(top(wrangler)/top(summit)-1)<.1)
 for(let i=0;i<1400;i++)car.step(1,0)
 for(const turn of [1,-1,1])for(let i=0;i<300;i++){car.step(1,turn);assert.ok(upright(car)>.8,'leaned to '+upright(car))}
 for(let i=0;i<620;i++)car.step(0,0,true)
 assert.ok(car.v.length()<.1&&upright(car)>.99)
})
test('the Wrangler lands a drop on its wheels',()=>{
 for(const model of [wrangler,k10]){
  const car=new Crawler((x,z)=>z<-8?0:1.2,tune(model,[]))
  for(let i=0;i<900;i++)car.step(.7,0)
  assert.ok(car.p.z<-10&&upright(car)>.97,model.id)
 }
})
