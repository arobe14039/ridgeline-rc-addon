import test from 'node:test'
import assert from 'node:assert/strict'
import {summary,compare} from '../ridgeline/app/metrics.js'
import {driver} from '../ridgeline/app/benchmark.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {racer} from '../ridgeline/app/models.js'
import {surface} from '../ridgeline/app/tabletop.js'

test('frame time percentiles and strict 100 ms threshold',()=>{
 assert.equal(summary([]),null)
 const a=summary([...Array(18).fill(10),100,120])
 assert.deepEqual(a,{frames:20,fps:50,median:10,p95:100,over100:1,worst:120})
 assert.match(compare(a,summary([10])),/-50.0 FPS/)
})
test('same stock Apex controls and physics at 30, 60 and 120 Hz display rates',()=>{
 const height=surface(()=>0)
 function simulate(rate){
   const rig=new Crawler(height,racer)
   const {start,controls}=driver('cup')
   rig.reset(start.x,start.z,start.a)
   let ticks=0
   for(let frame=1;frame<=rate*12;frame++){
     while(ticks<Math.floor(frame/rate/STEP)){
       const command=controls(rig,ticks++)
       rig.step(command.gas,command.steering)
     }
   }
   return [ticks,...rig.p.toArray(),...rig.q.toArray()]
 }
 const reference=simulate(60)
 assert.equal(reference[0],2160)
 for(const hz of [30,120])assert.deepEqual(simulate(hz),reference)
})
