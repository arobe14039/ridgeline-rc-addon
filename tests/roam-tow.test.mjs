// What the tow line hooks on to, and the solid shapes made from drawn models.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {filled,solidThing,board} from '../ridgeline/app/roamsolid.js'
// roamtow.js itself needs the page's imports; its rule does not.
const text=readFileSync(new URL('../ridgeline/app/roamtow.js',import.meta.url),'utf8')
const {rank}=await import('data:text/javascript,'+encodeURIComponent('const {abs}=Math;'+text.match(/^export const rank=.*$/m)[0]))
test('What lies in line wins over what is only nearer',()=>{
 assert.ok(rank(4,0)<rank(2,2));assert.ok(rank(2,0)<rank(4,0));assert.ok(rank(1,0)<rank(-1,0));assert.ok(rank(3,0,true)<rank(3,0))
})
// A table: a top of 4 x 4 at 2 to 2.2 on a leg of 1 x 1.
const box=(x,y,z,w,h,d)=>{
 const p=[];for(const X of [x-w,x+w])for(const Y of [y-h,y+h])for(const Z of [z-d,z+d])p.push(X,Y,Z)
 return [p,[0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3]]
}
test('A table is solid above and at its leg, free between them',()=>{
 const [p,i]=box(0,2.1,0,2,.1,2),[q,k]=box(0,1,0,.5,1,.5),t=solidThing(filled([...p,...q],[...i,...k.map(v=>v+8)],{step:.1}))
 assert.ok(Math.abs(t.top(1.5,1.5,9)-2.2)<.01);assert.ok(Math.abs(t.low(1.5,1.5,0)-2)<.01)
 assert.equal(t.inWay(1.5,1.5,0,1),false);assert.equal(t.inWay(0,0,0,1),true);assert.equal(t.inWay(5,0,0,1),false);assert.equal(t.top(1.5,1.5,1),-Infinity)
})
test('A flap stands as a wall and lies as a ramp',()=>{
 let a=Math.PI/2;const b=board({x:0,y:0,z:0,long:5,half:1,thick:.1},()=>a)
 assert.equal(b.inWay(0,0,0,1),true);assert.equal(b.inWay(0,3,0,1),false)
 a=.3;assert.ok(Math.abs(b.top(0,3,9)-3*Math.tan(.3))<.01);assert.equal(b.top(2,3,9),-Infinity)
})
