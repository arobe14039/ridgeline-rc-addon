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
test('pulling back strongly recovers a nose dive within half a second',()=>{
 const dive={angle:-.4,spin:-.5}
 const free=jump(0,.5,dive),pull=jump(1,.5,dive)
 assert.ok(pitch(pull)>pitch(free)+.8,'pull-back must visibly change a short jump')
 assert.ok(pitch(pull)>.2,'pull-back must lift the nose out of the dive')
 assert.ok(pull.omega.x>free.omega.x)
})
test('air pitch responds immediately and a brief pull visibly changes attitude',()=>{
 assert.ok(pitch(jump(1,.08))>.02,'a short pull must respond without a takeoff delay')
 assert.ok(pitch(jump(1,.25))>.25,'a quarter-second pull must visibly raise the nose')
 assert.ok(pitch(jump(1,.5))>pitch(jump(1,.25))+.4,'holding must continue rotating, not stop at level')
 assert.ok(pitch(jump(.5,.25))<pitch(jump(1,.25)),'partial input retains proportional control')
})
test('forward input lowers the nose and control follows the car at any heading',()=>{
 assert.ok(pitch(jump(-1,.25))<-.25)
 assert.ok(pitch(jump(1,.25,{yaw:Math.PI/2}))>.25)
 assert.ok(pitch(jump(1,.25,{model:summit}))>.25)
})
test('air trim does not add lift or propulsion and neutral does not level a dive',()=>{
 // Measure applied forces directly: the sprung hubs can shift the frame
 // slightly during a strong rotation without changing the whole rig's momentum.
 for(const input of [-1,0,1]){
  const c=new Crawler(()=>0,racer);c.p.y=30
  const chassis={begin(){},load(){assert.fail('airborne wheels must not load')},integrate(sim,force,torque){
   assert.equal(force.lengthSq(),0,'air pitch must never apply translational force')
   if(input)assert.ok(torque.x*input>0,'pitch torque must reach the chassis')
  }}
  c.step(0,0,false,false,chassis,input)
 }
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

const bank=c=>Math.asin(new V(1,0,0).applyQuaternion(c.q).y)
for(const model of [racer,summit])test(model.id+' side input tilts that way in the air, stops when centered and combines with pitch',()=>{
 const fly=(roll,seconds,air=0,yaw=0)=>{
  const c=new Crawler(()=>0,model);c.p.y=30
  c.q.setFromAxisAngle(new V(0,1,0),yaw)
  for(let i=0;i<Math.round(seconds/STEP);i++)c.step(0,0,false,false,undefined,air,roll)
  return c
 }
 // Tilting left lifts the right side.
 for(const yaw of [0,Math.PI/2]){
  assert.ok(bank(fly(1,.5,0,yaw))>.4)
  assert.ok(bank(fly(-1,.5,0,yaw))<-.4)
 }
 assert.ok(bank(fly(.4,.5))<bank(fly(1,.5)))
 assert.equal(fly(0,.5).rolling,false)
 const both=fly(1,.35,1)
 assert.ok(pitch(both)>.2&&bank(both)>.2)
 const c=fly(1,.4)
 for(let i=0;i<30;i++)c.step(0,0)
 const held=bank(c)
 for(let i=0;i<60;i++)c.step(0,0)
 assert.ok(Math.abs(bank(c)-held)<.05,'centering holds the tilt')
})
test('side input does nothing on the ground or over a brief hop',()=>{
 const c=new Crawler(()=>0,racer),plain=new Crawler(()=>0,racer)
 for(let i=0;i<360;i++){c.step(1,.5,false,false,undefined,0,1)}
 for(let i=0;i<360;i++){plain.step(1,.5)}
 assert.ok(c.p.distanceTo(plain.p)<1e-6)
 c.reset(0,0,0);c.p.y+=.03
 for(let i=0;i<120;i++)c.step(0,0,false,false,undefined,0,1)
 assert.ok(Math.abs(bank(c))<.01)
})
test('steering held through takeoff waits, a fresh push tilts at once and small corrections never do',()=>{
 const leap=(before,...after)=>{
  const c=new Crawler(()=>0,racer)
  for(let i=0;i<20;i++)c.step(0,0,false,false,undefined,0,before)
  c.p.y=30
  for(const [roll,ticks] of after)for(let i=0;i<ticks;i++)c.step(0,0,false,false,undefined,0,roll)
  return bank(c)
 }
 assert.ok(Math.abs(leap(1,[1,90]))<.01)
 assert.ok(leap(1,[1,160])>.4)
 assert.ok(leap(1,[0,3],[1,87])>.4)
 assert.ok(leap(1,[-1,90])<-.4)
 assert.ok(leap(.05,[1,90])>.4)
 assert.ok(Math.abs(leap(0,[.25,180]))<.01)
})
