// The rules of a dare, from ridgeline-unreal, scripts/roam/dare-test.cpp.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arrives,createTrail,fair,rest,most,lane} from '../ridgeline/app/roamdarerules.js'
const at=(x,y=0,z=0)=>({x,y,z})
test('The mark counts also between two pictures, and not from another floor',()=>{
 assert.ok(arrives(at(-6),at(6),at(0,0,3.9)));assert.ok(!arrives(at(-6),at(6),at(0,0,4.1)));assert.ok(!arrives(at(-6,3),at(6,3),at(0)));assert.ok(arrives(at(1),at(1),at(0)))
})
test('A reset brings back to where one has driven, and nowhere else',()=>{
 const t=createTrail(at(0));for(let x=0;x<=60;x+=.4)assert.ok(t.step(at(x),24,1/60))
 assert.ok(t.step(at(20),0,1/60),'back on the way');assert.ok(!t.step(at(20,0,50),0,1/60),'somewhere new')
})
test('Only a real dare is kept, and the others get their time',()=>{
 assert.ok(fair(20,at(0),at(15)));assert.ok(!fair(2,at(0),at(50)));assert.ok(!fair(181,at(0),at(50)));assert.ok(!fair(20,at(0),at(9)))
 assert.deepEqual([rest(4),rest(40),rest(170)],[20,60,90]);assert.deepEqual([most(4),most(50),most(170)],[90,300,600]);assert.deepEqual([lane(0),lane(4)],[[-0,0],[-5.5,-3]])
})
