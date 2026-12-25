import test from 'node:test'
import assert from 'node:assert/strict'
import {WheelInput,Pedals} from '../ridgeline/app/touch.js'
import {nextFocus} from '../ridgeline/app/menu.js'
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
function pedals(){
 const down=new Set(),log=[]
 return {down,log,pedals:new Pedals((key,on)=>{log.push([key,on]);on?down.add(key):down.delete(key)})}
}
test('a thumb can slide from throttle to brake without lifting',()=>{
 const {pedals:p,down}=pedals()
 p.press(1,'w');assert.deepEqual([...down],['w'])
 p.press(1,'s');assert.deepEqual([...down],['s'])
 p.release(1);assert.equal(down.size,0)
})
test('sliding from throttle onto Drift keeps the throttle on; tapping Drift alone does not',()=>{
 const {pedals:p,down,log}=pedals()
 p.press(1,'w');p.press(1,' ','w')
 assert.deepEqual([...down].sort(),[' ','w'])
 assert.deepEqual(log,[['w',true],[' ',true]])
 p.press(1,'w');assert.deepEqual([...down],['w'])
 p.release(1);p.press(2,' ','w');assert.deepEqual([...down],[' '])
})
test('two fingers on one pedal release it only when both lift',()=>{
 const {pedals:p,down}=pedals()
 p.press(1,'w');p.press(2,'w');p.release(1);assert.ok(down.has('w'))
 p.release(2);assert.equal(down.size,0)
 p.press(1,'w');p.press(2,'s');p.reset();assert.equal(down.size,0)
})
test('menu focus moves to the nearest button in the pressed direction',()=>{
 const box=(left,top,width=100,height=40)=>({left,top,right:left+width,bottom:top+height})
 // Tabs down the left, then a wide button over a row of two.
 const boxes=[box(0,0),box(0,50),box(120,0,210),box(120,50),box(230,50)]
 assert.equal(nextFocus(boxes,0,0,1),1)
 assert.equal(nextFocus(boxes,0,1,0),2)
 assert.equal(nextFocus(boxes,2,0,1),3)
 assert.equal(nextFocus(boxes,3,1,0),4)
 assert.equal(nextFocus(boxes,4,0,-1),2)
 assert.equal(nextFocus(boxes,3,-1,0),1)
 assert.equal(nextFocus(boxes,4,1,0),4)
 assert.equal(nextFocus(boxes,-1,0,1),0)
})
