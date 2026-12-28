import test from 'node:test'
import assert from 'node:assert/strict'
import {createSkyItems,airBoxes,airPoint,AIR_ITEMS,AIR_KINDS,BALLOONS} from '../ridgeline/app/skyitems.js'
import {createSquad} from '../ridgeline/app/pilots.js'
import {createEffects,LAST,tumble} from '../ridgeline/app/effects.js'
import {recruit} from '../ridgeline/app/crew.js'
import {cups,raceTune} from '../ridgeline/app/race.js'
import {flights,airGround,zones} from '../ridgeline/app/rings.js'
import {ground,postsOn} from '../ridgeline/app/bots.js'
import {launch,soar} from '../ridgeline/app/wings.js'
import {airSpot,racePilot,Rush} from '../ridgeline/app/airrace.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {STEP} from '../ridgeline/app/physics.js'
import {Vector3,Quaternion} from '../ridgeline/app/node_modules/three/build/three.module.js'
const cup=cups.find(c=>c.air),seeded=n=>()=>(n=n*16807%2147483647)/2147483647
// Planes that sit on the lap where the test puts them.
function sky(count,course=0,options={}){
 const track=flights[course],items=createSkyItems({course,random:()=>.5,open:false,...options}),planes=[]
 let now=1000
 const put=(car,at,side=0,up=0)=>{
   const p=airPoint(track,at,side,up),q=airPoint(track,at+1,side,up),s=Array(55).fill(0)
   Object.assign(s,{0:car.id,1:p.x,2:p.z,3:p.a,5:(q.x-p.x)*18,6:(q.z-p.z)*18,7:p.y,52:1,53:(q.y-p.y)*18})
   car.state=s;car.at=at;car.passed=track.start.filter(i=>i<=at).length
 }
 for(let i=0;i<count;i++){const car={id:i+1,done:false};put(car,200-i*12);planes.push(car)}
 const run=(ms,move=0)=>{for(let t=0;t<ms;t+=33){now+=33;if(move)for(const c of planes)put(c,c.at+move*.033);items.step(planes,now,.033)}}
 const hand=(i,item)=>{Object.assign(items.cars.get(planes[i]),{item,uses:AIR_ITEMS[item].uses??1,ready:0})}
 run(40)
 return {items,planes,put,run,hand,get now(){return now},fx:i=>items.cars.get(planes[i]).fx,use:(i,way)=>items.use(planes[i],now,way)}
}
for(const {course,name} of cup.races)test(name+' has boxes in clear air',()=>{
 const height=airGround(course,ground(course)),posts=postsOn(course)
 assert.equal(airBoxes[course].length,16)
 for(const b of airBoxes[course]){
   assert.ok(b.y-height(b.x,b.z,b.y)>1.8,'above the ground')
   assert.ok(b.y<zones[course].ceiling-6)
   for(const o of posts.list)assert.ok(Math.hypot(o.x-b.x,o.z-b.z)>o.r+1||b.y-1.2>o.y1||b.y+2.6<o.y0,'clear of a post at '+[o.x,o.z])
 }
})
test('nothing stands in the way of a plane that takes off',()=>{
 for(const {course,strip} of flights)for(const o of postsOn(course).list){
   const dx=o.x-strip.x,dz=o.z-strip.z,along=-dx*Math.sin(strip.a)-dz*Math.cos(strip.a),across=Math.abs(dx*Math.cos(strip.a)-dz*Math.sin(strip.a))
   if(along>-12&&along<28&&o.y0<3)assert.ok(across>o.r+2.4,'course '+course+' has something at '+[o.x,o.z])
 }
})
test('a box in the air gives an item, and comes back',()=>{
 const t=sky(1,0,{open:true}),i=t.items.taken.length&&5
 t.put(t.planes[0],117,-1.1);t.run(66)
 assert.ok(AIR_KINDS.includes(t.items.cars.get(t.planes[0]).item));assert.ok(t.items.taken[i])
 assert.ok(t.items.report(t.now).news.some(n=>n[0]==='box'&&n[2]===i))
 t.put(t.planes[0],143);t.run(1500);assert.ok(!t.items.taken[i])
})
test('nobody gets hit on the runway',()=>{
 const t=sky(2);t.planes[0].passed=0;t.run(40);t.hand(1,'horn');t.put(t.planes[1],200);t.planes[0].passed=0;t.run(40)
 assert.ok(t.use(1));assert.ok(!t.fx(0).spin)
})
test('a paper dart chases the plane ahead, unless something behind it is in the way',()=>{
 for(const held of [false,true]){
   const t=sky(2);t.hand(1,'dart')
   if(held){t.hand(0,'balloons');t.items.hold(t.planes[0],t.now)}
   assert.ok(t.use(1));t.run(3500,18)
   assert.equal(t.items.movers.length,0);assert.equal(!!t.items.cars.get(t.planes[0]).struck,!held)
   if(held)assert.equal(t.items.cars.get(t.planes[0]).item,null)
 }
 const t=sky(2);t.hand(0,'dart');assert.ok(t.use(0));assert.ok(t.fx(0).nitro&&!t.items.movers.length,'the leader has nobody to chase')
})
test('balloons wait behind the plane or are thrown ahead',()=>{
 for(const way of [0,1]){
   const t=sky(2);t.hand(way,'balloons');assert.ok(t.use(way,way))
   const [d]=t.items.drops,gap=Math.hypot(d.x-t.planes[1].state[1],d.z-t.planes[1].state[2])
   assert.ok(gap>BALLOONS);t.run(1000)
   t.put(t.planes[1],200-(way?0:3));t.put(t.planes[1],way?212:t.planes[1].at)
   for(let at=150;at<250&&t.items.drops.length;at+=.6){t.put(t.planes[0],300);t.put(t.planes[1],at);t.run(33)}
   assert.equal(t.items.drops.length,0);assert.ok(t.items.cars.get(t.planes[1]).struck)
 }
})
test('bubble wrap, the horn, the magnet and the zapper work in the air',()=>{
 let t=sky(3);t.put(t.planes[1],197);t.run(33);t.hand(0,'wrap');t.use(0);t.hand(1,'horn');t.use(1)
 assert.ok(!t.fx(0).wrap&&t.fx(0).nitro,'the wrap took the horn');assert.ok(!t.fx(2).spin,'too far away')
 t=sky(2);t.hand(0,'nitro');t.hand(1,'magnet');assert.ok(t.use(1));assert.ok(t.fx(1).pull)
 t.put(t.planes[1],197);t.run(66);assert.equal(t.items.cars.get(t.planes[1]).item,'nitro');assert.equal(t.items.cars.get(t.planes[0]).item,null)
 t=sky(3);t.hand(2,'zapper');t.use(2);assert.ok(t.fx(0).tiny>t.fx(1).tiny&&!t.fx(2).tiny)
})
test('a hit costs a plane speed but never brings it down, and boosts work',()=>{
 for(const car of cup.cars){
   const fly=name=>{
     const track=flights[0],s={p:new Vector3(),v:new Vector3(),q:new Quaternion(),omega:new Vector3(),height:airGround(0,ground(0)),model:raceTune(tune(vehicles[car],[0,0,0])),yaw:0,steer:0},fx=createEffects(),nav={lost:true},rush=new Rush(track)
     launch(s,airSpot(track,1));let slow=99,d=0
     for(let i=0;i<4.5/STEP;i++){if(name&&Math.abs(i*STEP-1)<STEP/2)fx.set({[name]:LAST[name]*1000});soar(s,STEP,fx.flight(racePilot(s,track,nav)),zones[0]);fx.soar(s,STEP);rush.step(s,STEP);assert.ok(!s.crashed&&s.air&&!s.wreck);if(i*STEP>1)slow=Math.min(slow,s.v.length());d+=s.v.length()*STEP}
     return {slow,d}
   }
   const plain=fly(),hit=fly('spin'),fast=fly('lipo'),small=fly('tiny')
   assert.ok(hit.d<plain.d-4&&hit.slow>8.5,vehicles[car].id+' '+[hit.d,plain.d,hit.slow].map(Math.round))
   assert.ok(fast.d>plain.d+7);assert.ok(small.d<plain.d-1.5)
 }
 assert.ok(tumble({spin:.4},true).roll&&!tumble({spin:.4},true).yaw)
})
// How many items one race sees is luck (20 to 42 with the same planes), so the
// limits hold for the mean of three races. Every one must finish cleanly.
for(const level of [0,1,2])test('computer pilots race with items on every course, level '+level,()=>{
 for(const race of cup.races){
   let used=0,hits=0
   for(const luck of [31,32,33]){
   const bots=recruit(8,cup.cars,{names:[],cars:[]},seeded(97)).map((b,i)=>({...b,id:i+1,slot:i})),f=createSquad({...race,level,bots}),items=createSkyItems({course:race.course,level,random:seeded(luck)}),list=f.field.map(c=>({id:c.id,bot:true,c}))
   f.go()
   for(let i=0;i<150/STEP&&f.field.some(c=>c.time===null);i++){
     f.step();if(i%6)continue
     const now=1e6+i*STEP*1000,rows=f.rows();list.forEach((e,k)=>{e.state=rows[k];e.passed=e.c.passed;e.done=e.c.time!==null})
     items.step(list,now,6*STEP);const r=items.report(now)
     for(const n of r?.news??[]){if(n[0]==='use')used++;if(n[0]==='hit')hits++}
     if(r?.cars)f.items(Object.fromEntries(list.map(e=>[e.id,r.cars[e.id]?.fx??{}])),items.drops.map(d=>[d.id,d.kind,d.x,d.y,d.z]))
   }
   assert.ok(f.field.every(c=>c.time!==null),race.name+' finished')
   assert.ok(f.field.reduce((n,c)=>n+c.recoveries,0)<=10,race.name+' rescues '+f.field.map(c=>c.recoveries))
   }
   assert.ok(used>25*3&&hits>8*3&&hits<70*3,race.name+' used '+used/3+', hits '+hits/3)
 }
})
