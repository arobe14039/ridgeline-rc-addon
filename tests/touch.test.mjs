import test from 'node:test'
import assert from 'node:assert/strict'
import {WheelInput} from '../ridgeline/app/touch.js'
test('RC wheel gives proportional left and right steering with bounded lock',()=>{
 const wheel=new WheelInput();wheel.begin(1,100)
 assert.equal(wheel.move(1,150,100),-.5)
 assert.equal(wheel.move(1,50,100),.5)
 assert.equal(wheel.move(1,400,100),-1)
 assert.equal(wheel.move(1,-400,100),1)
})
test('a second finger cannot steal the steering wheel from its driver',()=>{
 const wheel=new WheelInput();assert.equal(wheel.begin(1,100),true)
 wheel.move(1,150,100);assert.equal(wheel.begin(2,200),false)
 assert.equal(wheel.move(2,0,100),-.5);wheel.end(2);assert.equal(wheel.value,-.5)
})
test('release, cancellation and reset center the steering for the next touch',()=>{
 const wheel=new WheelInput();wheel.begin(1,100);wheel.move(1,150,100)
 wheel.end(1);assert.equal(wheel.value,0);assert.equal(wheel.pointer,null)
 wheel.begin(2,300);assert.equal(wheel.move(2,300,100),0)
 wheel.move(2,400,100);wheel.reset();assert.equal(wheel.value,0)
})
test('pulling the mobile wheel down raises the nose without changing steering',()=>{
 const wheel=new WheelInput();wheel.begin(1,100,100)
 wheel.move(1,100,100,150);assert.equal(wheel.pitch,.5);assert.equal(wheel.value,0)
 wheel.move(1,150,100,50);assert.equal(wheel.pitch,-.5);assert.equal(wheel.value,-.5)
 wheel.move(2,100,100,300);assert.equal(wheel.pitch,-.5)
 wheel.end(1);assert.equal(wheel.pitch,0)
})