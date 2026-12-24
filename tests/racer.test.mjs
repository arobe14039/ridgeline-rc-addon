import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler} from '../ridgeline/app/physics.js'
import {racer} from '../ridgeline/app/models.js'
import {stats} from '../ridgeline/app/tuning.js'

test('Apex top speed, handbrake slide, grip recovery and straight braking',()=>{
 const car=new Crawler(()=>0,racer)
 const slip=()=>Math.abs(Math.asin((car.v.x*Math.cos(car.yaw)-car.v.z*Math.sin(car.yaw))/car.v.length()))
 for(let i=0;i<1100;i++)car.step(1,0)
 const speed=car.v.length()*3.6
 assert.ok(speed>60&&Math.abs(speed-stats(car.model)['Top speed · 4H'][0])<.1)
 for(let i=0;i<155;i++)car.step(1,1,true)
 assert.ok(slip()>.3&&slip()<.9)
 assert.ok(car.v.length()>12)
 for(let i=0;i<360;i++)car.step(1,0)
 assert.ok(slip()<.05&&car.v.length()>15)
 for(let i=0;i<540;i++)car.step(0,0,true)
 assert.ok(car.v.length()<.1)
})
