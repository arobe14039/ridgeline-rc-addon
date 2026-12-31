// The Kitchen's own room: solid ground, walls that hold, and trials whose starts and restarts stand on it.
import './room.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,fastTune} from '../ridgeline/app/tuning.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {surface,paperHeight,tableRegion} from '../ridgeline/app/tabletop.js'
import {holdInRoom,roomBlocks} from '../ridgeline/app/roomsolid.js'
import {addPart,parts} from '../ridgeline/app/roomparts.js'
import {holdOnRamp} from '../ridgeline/app/megaramp.js'
import {outline} from '../ridgeline/app/props.js'
import {events,scaleOf,pack,unpack} from '../ridgeline/app/trials.js'
import {roomTrials} from '../ridgeline/app/roomtrials.js'
const {abs,max}=Math,ground=surface(paperHeight),cars=['tall-order','fernowl-71'].map(id=>fastTune(tune(vehicles.find(v=>v.id===id),[])))
const laps=roomTrials.filter(e=>!e.ring).map(e=>events.find(o=>o.id===e.id))
test('starts, checkpoints and restarts stand on solid ground with room for a car',()=>{
 for(const e of laps){
   for(const s of [e.start,...e.spots]){assert.ok(abs(ground(s.x,s.z,s.y+.6)-s.y)<.5,e.id+' '+JSON.stringify(s)+' '+ground(s.x,s.z,s.y+.6));assert.ok(!roomBlocks(s.x,s.z,s.y+.7,s.y+1.6),e.id+' blocked '+JSON.stringify(s))}
   // Where Crumbtown Express lies on a bank, the middle of a gate is above the lane's.
   for(const g of e.gates)assert.ok(abs(ground(g.x,g.z,g.y+.6)-g.y)<(e.id==='crumbtown-express'?1.7:.5),e.id+' gate '+JSON.stringify(g)+' '+ground(g.x,g.z,g.y+.6))
 }
})
test('saved ghosts reach the whole room',()=>{
 for(const e of laps){const row=[240,68,-190,0,0,0,1,0,.1,.1,.1,.1],[back]=unpack(pack([row],scaleOf(e)),scaleOf(e));row.forEach((v,i)=>assert.ok(abs(v-back[i])<.02,e.id+' '+i))}
})
test('walls and cupboards hold a car at full speed',()=>{
 for(const m of cars)for(const [x,z,y,a,ok] of [[-128,60,0,Math.PI/2,p=>p.x>-142],[237,60,0,-Math.PI/2,p=>p.x<242],[100,120,-28,Math.PI,p=>p.z<181],[0,140,-28,0,p=>p.z>-197]]){
   const g=(X,Z,Y=y,head)=>ground(X,Z,Y,head);g.grip=ground.grip;g.roof=ground.roof
   const q=new Crawler(g,m);q.reset(x,z,a)
   for(let t=0;t<4;t+=STEP){q.step(1,0,false,false,undefined,0,0);holdOnRamp(q,outline(m));holdInRoom(q,outline(m));assert.ok(ok(q.p)&&Number.isFinite(q.p.y)&&q.p.y>y-3,m.id+' '+[x,z]+' at '+q.p.toArray().map(v=>v.toFixed(1)))}
 }
})
test('something solid that moves joins the ground and leaves it again',()=>{
 const off=addPart({box:{x0:46,x1:48,z0:115,z1:117},top:()=>-20,roof:(x,z,y,head)=>-21>y+head?-21:Infinity})
 assert.equal(ground(47,116,-20),-20);assert.equal(ground.roof(47,116,-28),-21);assert.ok(ground(50,116,-20)<-27);off();assert.equal(parts.length,0);assert.ok(ground(47,116,-20)<-27)
})
test('places have names on every floor',()=>{assert.equal(tableRegion(0,0,0)[0],'Pit Lane');assert.equal(tableRegion(0,0,-28)[0],'Kitchen floor');assert.equal(tableRegion(225,0,63)[0],'The High Line')})
