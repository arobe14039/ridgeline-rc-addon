import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Quaternion} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {createGlide} from '../ridgeline/app/glide.js'
const STEP=1/180,body=()=>({p:new Vector3(),q:new Quaternion(),yaw:0})
for(const hz of [60,75,120,144,165,240])test('a body at full speed moves evenly at '+hz+' Hz',()=>{
 const glide=createGlide(),b=body(),seen=[];let left=0
 for(let i=0;i<hz;i++){
   left+=1/hz
   while(left+1e-10>=STEP){left-=STEP;glide.note(b);b.p.x+=21*STEP}
   const real=b.p.x
   glide.show(b,Math.max(0,left/STEP));seen.push(b.p.x);glide.restore()
   assert.equal(b.p.x,real,'physics carries on from its own state')
 }
 for(let i=6;i<seen.length;i++)assert.ok(Math.abs((seen[i]-seen[i-1])*hz/21-1)<1e-6)
})
test('turning takes the short way round',()=>{
 const glide=createGlide(),b=body();b.yaw=3.1;glide.note(b);b.yaw=-3.1
 glide.show(b,.5);assert.ok(Math.abs(Math.abs(b.yaw)-Math.PI)<1e-9);glide.restore();assert.equal(b.yaw,-3.1)
})
test('a restart is not drawn on the way there, and a move while drawing is kept',()=>{
 const glide=createGlide(),b=body();glide.note(b);b.p.set(30,0,0)
 glide.show(b,.5);assert.equal(b.p.x,30);glide.restore()
 glide.note(b);b.p.x=30.1;glide.show(b,.5);b.p.set(-5,1,0);glide.restore();assert.equal(b.p.x,-5)
 glide.show(body(),.5);glide.restore()
})
test('another player whose body is replaced by news keeps gliding',()=>{
 const glide=createGlide(),rig={};let b=body()
 glide.note(b,rig);const next=body();next.p.x=.1;b=next
 glide.show(b,.5,rig);assert.ok(Math.abs(b.p.x-.05)<1e-9);glide.restore();assert.equal(b.p.x,.1)
})
