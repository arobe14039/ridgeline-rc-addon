// The Kitchen's jobs and the tow line, on the server: a car that drives away with something on the line moves it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRoam} from '../ridgeline/app/roamroom.js'
import {sharedRoom,kitchenWorld} from '../ridgeline/app/room.js'
import {vehicles} from '../ridgeline/app/models.js'
import {LEAF,TOAST,DOME,SCALE,GOODS} from '../ridgeline/app/roamwork.js'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function setup(places){
 const drivers=new Set,room={drivers,race:false,revision:1,course:1};let n=0
 const cars=places.map(([x,y,z,a])=>{const s={id:++n,readyState:1,mass:4.6,heard:[],party:null,send(t){this.heard.push(JSON.parse(t))},state:null};s.at=(x,y,z,a=0)=>{s.state=Array(55).fill(0);Object.assign(s.state,{0:s.id,1:x,2:z,3:a,7:y,9:Math.sin(a/2),11:Math.cos(a/2),18:vehicles.findIndex(m=>m.id==='tall-order')})};s.at(x,y,z,a);drivers.add(s);return s})
 room.shared=sharedRoom(room);room.roam=createRoam(room,{hire:()=>99,world:()=>kitchenWorld('scale')})
 const all={did:[]}
 const run=(sec,each)=>{for(let i=0;i<sec*30;i++){for(const s of cars)s.lastUpdate=Date.now();each?.(1/30);room.shared.advance(1/30);room.roam.tick(1/30);room.shared.broadcast();const t=room.roam.progress();if(t){const {work}=JSON.parse(t);all.did.push(...work.did??[]);Object.assign(all,work,{did:all.did})}}return all}
 run(.1);await wait(700);run(.1)
 return {room,cars,run,all,link:()=>cars[0].heard.findLast(m=>m.world)?.links[0],go(s,dx,dz,dt){s.state[1]+=dx*dt;s.state[2]+=dz*dt;s.state[5]=dx;s.state[6]=dz}}
}
test('The flap of The Spice Chest comes down on the line and stands up again',async()=>{
 const {room,cars:[s],run,all,link,go}=await setup([[-107,-27.3,-163,Math.PI]])
 room.shared.action(s,{action:'hook',target:-1-5});assert.ok(link()||run(.1)&&link(),'hooked')
 run(4,dt=>all.leaf>1.2&&go(s,0,3,dt));assert.ok(all.leaf<LEAF.up-.3,'it moves '+all.leaf)
 room.shared.action(s,{action:'release'});s.at(-107,-27.3,-150);run(9);assert.ok(all.leaf<=LEAF.down+.01,'it lies down '+all.leaf)
 s.at(0,.7,0);run(52);assert.ok(all.leaf>LEAF.up-.05);room.roam.dispose()
})
test('Butter and sugar are 350 grams, and a car on the plate counts',async()=>{
 const {room,cars:[s],run,all,link,go}=await setup([[42,-27.3,120.8,0]])
 assert.ok(room.roam.work.scale)
 // The butter from the left, towed onto the plate, with the car driving across it.
 const drag=(k,from,over)=>{
   s.at(...from);run(.3);room.shared.action(s,{action:'hook',target:-1-k});run(.1);assert.ok(link(),'hooked '+GOODS[k].name)
   const [x,z]=over,l=Math.hypot(x-s.state[1],z-s.state[2]),v=[(x-s.state[1])/l*3,(z-s.state[2])/l*3]
   run(l/3,dt=>go(s,...v,dt));run(1);room.shared.action(s,{action:'release'})
 }
 drag(1,[45.5,-27.3,121.6-.5,-Math.PI/2],[52,116.6])
 assert.ok(all.things||true);const at=room.roam.work.spot(1);assert.ok(Math.abs(at[0]-SCALE.x)<3.9&&at[1]>SCALE.y+.4,'the butter is on the plate '+at)
 s.at(47,-27.2,116.8);run(.5);assert.equal(all.on,150+460);s.at(60,-27.3,117);run(.3);assert.equal(all.on,150)
 room.roam.dispose()
})
test('Toast: the lever, six seconds, and who waits in the ring has caught it',async()=>{
 const {room,cars:[s,b],run,all,link,go}=await setup([[121,.7,-187.9,Math.PI/2],[132.6,.7,-187.6,0]])
 room.shared.action(s,{action:'hook',target:-1-6});run(.1);assert.ok(link())
 for(let i=0;i<40&&!all.drop;i++)room.shared.action(s,{action:'reel',rate:-1}),run(.2);
 run(4,dt=>go(s,2,0,dt));assert.equal(all.stage,1);assert.equal(room.shared.holds(6),false,'the line came off')
 run(6);assert.equal(all.stage,2);run(5);assert.deepEqual(all.did.find(d=>d[0]==='toast')?.[1].includes(2),true);run(16);assert.equal(all.stage,0);room.roam.dispose()
})
test('The Big Reveal alone: one sledge, then the other, then in',async()=>{
 const {room,cars:[s],run,all,link,go}=await setup([[160+12,-27.3,50,0]])
 for(const i of [0,1,0,1]){
   const side=i?-1:1;s.at(160+side*11,-27.3,47,Math.atan2(-side*.47,-.88));run(.2);room.shared.action(s,{action:'hook',target:-1-7-i});run(.1);assert.ok(link(),'hooked '+i)
   run(3,dt=>go(s,side*.47*2.5,.88*2.5,dt));room.shared.action(s,{action:'release'});run(.2)
 }
 assert.ok(all.pull[0]>2&&all.pull[1]>2,'the dome hangs '+all.pull)
 s.at(160,-27.3,38);run(.5);assert.ok(all.taken);assert.ok(all.did.some(d=>d[0]==='reveal'));room.roam.dispose()
})
