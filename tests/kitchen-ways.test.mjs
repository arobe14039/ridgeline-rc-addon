// The two ways of the Kitchen that go with its room: Crumbtown Express under the table, and the mouse's den and tunnel.
import test from 'node:test'
import assert from 'node:assert/strict'
import './room.mjs'
import {surface,paperHeight,offKitchen} from '../ridgeline/app/tabletop.js'
import {roomBlocks,hidden,holdInRoom} from '../ridgeline/app/roomsolid.js'
import {holdOnRamp} from '../ridgeline/app/megaramp.js'
import {roomTrials} from '../ridgeline/app/roomtrials.js'
import {debris,onExpress} from '../ridgeline/app/props.js'
const ground=surface(paperHeight),{abs}=Math
test('Crumbtown Express starts and ends on the dinner table and runs under it',()=>{
 const e=roomTrials.find(e=>e.id==='crumbtown-express');assert.ok(e)
 assert.ok(abs(ground(e.start.x,e.start.z,.6))<.3)
 assert.ok(e.gates.some(g=>g.y<-20&&g.x>60&&g.x<160),'under the table');assert.ok(e.gates.some(g=>g.y<-20&&g.x<54),'through the cupboards')
})
// Along the mouse's way, from its hole in the west to the one in the east: [x, height, z].
const WAY=[[-121,-27.9,-165.5],[-141,-27.9,-164.5],[-151,-27.9,-150],[-151,-30.6,-100],[-119.6,-42.9,-54.1],[-55,-43,-17],[30,-43,54],[100,-43,84]]
test('the mouse hole is open, counts as map and has a floor',()=>{
 for(const [x,y,z] of WAY.filter(([x,y,z])=>hidden(x,z,y)||x>-125)){assert.ok(abs(ground(x,z,y+.4)-y)<.7||y<-29,[x,y,z]+' ground '+ground(x,z,y+.4))}
 assert.ok(!roomBlocks(-121,-165.5,-27.2,-25.6),'the hole is free');assert.ok(!offKitchen(-150,-160,-27.4),'the den is map');assert.ok(offKitchen(-150,0,-27.4),'behind the wall is not')
 assert.ok(roomBlocks(-150,0,-27,-26),'and it is closed')
})
test('who drives on the floor above the tunnel stays there',()=>{for(const [x,z] of [[30,54],[-55,-17]])assert.ok(ground(x,z,-27.4)>-28.6)})
test('nothing lies in the lane of Crumbtown Express',()=>assert.ok(!debris[1].some(o=>!(o.y<-4)&&onExpress(o.x,o.z))))
test('nothing invisible closes the two ends of the mouse hole, and nobody is put back there',()=>{
 for(const [x0,x1,z] of [[-120,-150,-165],[236,250,94]])for(let x=x0;x1<x0?x>x1:x<x1;x+=x1<x0?-.25:.25){
  const rig={p:{x,y:-27.3,z},v:{x:0,z:0},q:{x:0,y:0,z:0,w:1},yaw:0};assert.equal(holdOnRamp(rig,{w:1,front:1.6,rear:1.6,low:-.6,high:.9}),0);assert.equal(rig.p.x,x)
  assert.ok(!offKitchen(x,z,-27.3,.55),[x,z]+' counts as lost')}
})
test('nothing that stands on the worktop reaches down into the cupboards',()=>{
 for(const [x,z] of [[-28,-92],[12,-90],[34,-93],[0,0],[122,-51]])assert.ok(ground(x,z,-Infinity)>-1,[x,z]+' '+ground(x,z,-Infinity))
})
test('the pantry door is open, and the Larder Run has a floor all the way',()=>{
 for(let x=228;x<262;x+=.5){const rig={p:{x,y:-27.1,z:-131},v:{x:0,z:0},q:{x:0,y:0,z:0,w:1},yaw:0};assert.equal(holdOnRamp(rig,{w:1,front:1.6,rear:1.6,low:-.6,high:.9}),0,'fence at '+x);assert.equal(holdInRoom(rig,{w:1,front:1.6,rear:1.6,low:-.6,high:.9}),0,'wall at '+x);assert.ok(!offKitchen(x,-131,-27.4),x+' counts as lost')}
 assert.ok(roomBlocks(243,-150,-27,-26)||offKitchen(243,-150,-27.4),'beside the door is the wall')
 const e=roomTrials.find(e=>e.id==='larder-run');assert.ok(e);for(const g of e.gates)assert.ok(abs(ground(g.x,g.z,g.y+.4)-g.y)<.4,'gate '+g.at)
})
test('a nose that dips toward a rising lane is not stopped as by a wall',()=>{
 const rig={p:{x:283.6528,y:3.2752,z:-169.0524},v:{x:-11.4,z:0},q:{x:0,y:0,z:0,w:1}},a=Math.PI/4,t=-.165;rig.q={w:Math.cos(a)*Math.cos(t),x:Math.cos(a)*Math.sin(t),y:Math.sin(a)*Math.cos(t),z:-Math.sin(a)*Math.sin(t)}
 assert.ok(holdInRoom(rig,{w:1.0422,front:1.4,rear:1.36,low:-.9036,high:1.0608})<1)
})
