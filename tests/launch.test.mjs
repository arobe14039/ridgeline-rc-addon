// Things that turn up under a vehicle lift it. They never fire it into the air.
import test from 'node:test'
import assert from 'node:assert/strict'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'

const drivers=vehicles.filter(m=>m.body!=='heli'&&m.body!=='plane').map(m=>tune(m,[]))
for(const model of drivers)test(`${model.id} is lifted gently by an object that appears under it`,()=>{
 let level=0
 const ground=()=>level
 ground.grip=()=>1
 const sim=new (driverOf(model))(ground,model)
 sim.reset(0,0,0)
 for(let n=0;n<90;n++)sim.step(0,0,true)
 const rest=sim.p.y
 level=1.9
 let top=0
 for(let n=0;n<2/STEP;n++){sim.step(0,0,true);top=Math.max(top,sim.p.y)}
 assert(top<rest+1.9+3,`rose to ${top.toFixed(1)}`)
 assert(Math.abs(sim.p.y-rest-1.9)<1,`settled at ${sim.p.y.toFixed(1)}`)
})
