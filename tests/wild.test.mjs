import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,roomAt,camp} from '../ridgeline/app/wild.js'
import {buildWorld,openLane} from '../ridgeline/app/world.js'
import {rallyPath} from '../ridgeline/app/rally.js'
import {runways,RUNWAY,flights} from '../ridgeline/app/rings.js'
import {anchors} from '../ridgeline/app/shared.js'
import {events} from '../ridgeline/app/trials.js'
const {hypot,abs,sin,cos}=Math
const ground=buildWorld().height.ground,{things,posts}=plan(ground)

test('boulders, trees and camp leave every way through the desert open',()=>{
 for(const [x,z,r,h] of posts){
   const at=`${x.toFixed(1)},${z.toFixed(1)}`
   if(z<100)assert.ok(openLane(x,z)>r+1.4,'trail '+at)
   assert.ok(rallyPath.every(p=>hypot(p.x-x,p.z-z)>5.4+r),'rally '+at)
   assert.ok(abs(hypot(x,z)-14)>r+1,'lap of camp '+at)
   assert.ok(hypot(x,z)>r+3,'start '+at)
   for(const [u,v] of anchors[0])assert.ok(hypot(u-x,v-z)>r+1.5,'winch point '+at)
   for(const s of runways[0]){
     const u=x-s.x,v=z-s.z
     assert.ok(abs(u*cos(s.a)-v*sin(s.a))>RUNWAY.width/2+r+.6||abs(u*sin(s.a)+v*cos(s.a))>RUNWAY.length/2+8,'runway '+at)
   }
   for(const e of events)if(e.offroad&&e.course===0)for(const p of e.path)assert.ok(hypot(p.x-x,p.z-z)>p.half+r+.3,e.id+' '+at)
   // Nothing solid reaches into a ring.
   const top=ground(x,z)+h
   for(const f of flights)if(f.course===0)for(const g of f.gates)assert.ok(hypot(g.x-x,g.z-z)>r+3.5||(g.y??0)-3.5>top,f.id+' ring '+at)
 }
})
test('the plan is the same for everyone and stands on the ground',()=>{
 assert.deepEqual(plan(ground).posts,posts)
 for(const o of things)assert.ok(o.y-ground(o.x,o.z)<4&&o.y-ground(o.x,o.z)>-2,o.scan)
 assert.ok(roomAt(camp.x,camp.z)>3)
 assert.ok(things.length>600)
})
