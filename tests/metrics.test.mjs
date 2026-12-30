import test from 'node:test'
import assert from 'node:assert/strict'
import {summary,compare,recent} from '../ridgeline/app/metrics.js'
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
test('overlay FPS follows the last second and slow frames the last ten',()=>{
 assert.equal(recent([]),null)
 assert.equal(recent([20,20]).low,null)
 // Ten seconds at 20 ms push out the older 200 ms frames.
 assert.deepEqual(recent([...Array(9).fill(200),...Array(500).fill(20)]),{fps:50,low:50,median:20,p95:20})
 const a=recent([...Array(300).fill(10),...Array(20).fill(50)])
 assert.deepEqual([a.fps,a.low],[20,20])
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
test('four players start a quarter of a lap apart',()=>{
 const spots=[0,.25,.5,.75].map(from=>driver('split4',from).start)
 for(const [i,a] of spots.entries())for(const b of spots.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>10)
 assert.deepEqual(driver('split',.5).start,spots[2])
})
