import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {racer,summit} from '../ridgeline/app/models.js'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'

const pitch=c=>Math.asin(new V(0,0,-1).applyQuaternion(c.q).y)
function jump(input,seconds,{angle=0,spin=0,yaw=0,model=racer}={}){
 const c=new Crawler(()=>0,model);c.p.y=30
 c.q.setFromAxisAngle(new V(0,1,0),yaw).multiply(new Q().setFromAxisAngle(new V(1,0,0),angle))
 c.omega.set(spin,0,0).applyAxisAngle(new V(0,1,0),yaw)
 for(let i=0;i<Math.round(seconds/STEP);i++)c.step(0,0,false,false,undefined,input)
 return c
}
test('pulling back gradually eases a nose dive instead of snapping level',()=>{
 const dive={angle:-.4,spin:-.5}
 const free=jump(0,1,dive),pull=jump(1,1,dive)
 assert.ok(pitch(pull)>pitch(free)+.05)
 assert.ok(pitch(pull)<-.3,'the car must still carry its dive, not auto-level')
 assert.ok(pull.omega.x>free.omega.x)
})
test('air influence is sluggish, not a precision attitude controller',()=>{
 assert.ok(Math.abs(pitch(jump(1,.08)))<.001,'no immediate snap off a lip')
 assert.ok(Math.abs(pitch(jump(1,.25)))<.02,'a brief flick barely changes attitude')
 const held=pitch(jump(1,1))
 assert.ok(held>.04&&held<.21,'one second changes pitch only a few degrees')
 assert.ok(pitch(jump(1,1.5))>held,'holding continues the slow influence')
})
test('forward input lowers the nose and control follows the car at any heading',()=>{
 assert.ok(pitch(jump(-1,1))<-.04)
 assert.ok(pitch(jump(1,1,{yaw:Math.PI/2}))>.04)
 assert.ok(pitch(jump(1,1,{model:summit}))>.04)
})
test('air trim does not add lift or propulsion and neutral does not level a dive',()=>{
 const free=jump(0,1),pull=jump(1,1)
 assert.ok(Math.abs(free.p.y-pull.p.y)<.02)
 assert.ok(Math.hypot(pull.v.x,pull.v.z)<.04)
 assert.ok(pitch(jump(0,1,{angle:-.4,spin:-.5}))<-.7)
})
test('wheel contact and roof contact disable air trim; recovery clears it',()=>{
 const c=new Crawler(()=>0,racer)
 for(let i=0;i<180;i++)c.step(0,0,false,false,undefined,1)
 assert.equal(c.airControl,0);assert.equal(c.airTime,0)
 assert.ok(Math.abs(pitch(c))<.001)
 c.q.set(0,0,1,0);c.p.y=c.model.roof-.1
 c.step(0,0,false,false,undefined,1)
 assert.equal(c.airTime,0)
 c.airControl=1;c.airTime=2;c.reset(0,0,0)
 assert.equal(c.airControl,0);assert.equal(c.airTime,0)
})