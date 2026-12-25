import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,collideRigs} from '../ridgeline/app/physics.js'
import {summit,cj7} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'

const rig=(base=summit)=>new Crawler(()=>0,tune(base,[]))
test('mixed rigs exchange momentum and separate',()=>{
 const a=rig(),b=rig(cj7)
 b.p.z=3
 a.v.z=7
 b.v.z=0
 assert.ok(collideRigs(a,b))
 assert.ok(b.v.z>a.v.z&&a.v.z<7)
 assert.ok(Math.abs((7-a.v.z)*a.model.mass-b.v.z*b.model.mass)<1e-8)
 assert.ok(b.p.z-a.p.z>=3.1)
})
test('offset side strike turns the other vehicle',()=>{
 const a=rig(),b=rig(cj7)
 a.reset(2.1,.7,Math.PI/2)
 a.v.x=-5
 assert.ok(collideRigs(a,b))
 assert.ok(b.v.x<0&&b.omega.y<0)
})
test('vehicles on different ledges and separated trucks miss',()=>{
 const a=rig(),b=rig()
 b.p.y+=2.5
 assert.equal(collideRigs(a,b),false)
 b.p.copy(a.p);b.p.x+=2.2
 assert.equal(collideRigs(a,b),false)
})

test('truck landing from above rests on another rig and drops after it leaves',async()=>{
 const {supportOnRigs}=await import('../ridgeline/app/physics.js')
 const a=rig(cj7),b=rig()
 a.p.y+=2.3
 for(let i=0;i<400;i++){
  supportOnRigs(a,[{proxy:b}])
  a.step(0,0,true,false)
  assert.equal(collideRigs(a,b),false)
 }
 assert.ok(a.p.y>b.p.y+1.4)
 supportOnRigs(a,[])
 for(let i=0;i<400;i++)a.step(0,0,true,false)
 assert.ok(a.p.y<1)
})
