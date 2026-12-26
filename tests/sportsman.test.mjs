import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {sportsman,summit,vehicles,atvInch} from '../ridgeline/app/models.js'
import {tune,stats} from '../ridgeline/app/tuning.js'
import {events,eligible} from '../ridgeline/app/trials.js'

const upright=car=>1-2*(car.q.x**2+car.q.z**2)
test('the Sportsman has the real proportions and may enter offroad trials',()=>{
 assert.ok(vehicles.includes(sportsman))
 assert.ok(Math.abs(sportsman.wheelbase/atvInch-50.5)<.01)
 assert.ok(Math.abs(sportsman.radius*2/atvInch-26)<.01)
 for(const e of events)assert.equal(eligible(e,'atv'),!e.ring)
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
