import test from 'node:test'
import assert from 'node:assert/strict'
import {sharedRoom,updateTruck,kitchenWorld} from '../ridgeline/app/room.js'
import {items} from '../ridgeline/app/shared.js'

test('loose kitchen props settle and new worlds start clean',async()=>{
 const world=await kitchenWorld()
 try{
  const start=world.snapshot()
  assert.equal(start.length,items.length)
  for(let i=0;i<150;i++)world.step([],1/30)
  const end=world.snapshot()
  assert.ok(end.flat().every(Number.isFinite))
  const second=await kitchenWorld()
  try{assert.deepEqual(second.snapshot(),start)}finally{second.dispose()}
 }finally{world.dispose()}
})

test('tow consent, stale clients, desert anchors and host reset',()=>{
 function client(id){
  const socket={id,readyState:1,bufferedAmount:0,send(data){this.packet=JSON.parse(data)}}
  const a=Array(51).fill(0)
  a[0]=(id-1)*7;a[6]=1;a[10]=1
  updateTruck(socket,a)
  return socket
 }
 const a=client(1),b=client(2)
 const room={course:0,drivers:new Set([a,b]),revision:0}
 const world=sharedRoom(room)
 function act(s,action,target){
  world.action(s,{action,target})
  world.advance(1/30)
  world.broadcast()
  return a.packet.links.length
 }
 assert.equal(act(b,'accept',1),0)
 assert.equal(act(a,'ask',2),0)
 assert.equal(act(a,'accept',2),0)
 assert.equal(act(b,'accept',1),1)
 b.lastUpdate-=3000
 assert.equal(act(b,'accept',1),0)
 assert.equal(act(a,'anchor',0),1)
 assert.equal(act(b,'reset'),1)
 assert.equal(act(a,'reset'),0)
 assert.equal(room.revision,1)
 world.reset(true)
})

test('rock anchors agree with client terrain',async()=>{
 const {buildWorld}=await import('../ridgeline/app/world.js')
 const {anchors}=await import('../ridgeline/app/shared.js')
 const {rockLevels}=await import('../ridgeline/app/room.js')
 const h=buildWorld().height
 assert.deepEqual(anchors[0].map(p=>+h(...p).toFixed(5)),rockLevels)
})

test('magnet requires proximity, ignores aircraft and parked trucks and releases on command',()=>{
 function player(id,x,vehicle,parked=false){
  const s={id,readyState:1,bufferedAmount:0,send(data){this.packet=JSON.parse(data)}}
  const a=Array(51).fill(0)
  a[0]=x;a[6]=vehicle===2?4.7:.65;a[10]=1;a[17]=vehicle;a[45]=+parked
  updateTruck(s,a)
  return s
 }
 const pilot=player(1,0,2),other=player(2,0,2),garage=player(3,0,0,true)
 const thistlejack=player(4,4,1),truck=player(5,5,0)
 const room={course:0,drivers:new Set([pilot,other,garage,thistlejack,truck]),revision:0}
 const world=sharedRoom(room)
 function step(){
  world.advance(1/30);world.broadcast()
  return pilot.packet.links.find(l=>l[0]===pilot.id)
 }
 const toggle=s=>world.action(s,{action:'magnet'})
 assert.equal(step()[14],0)
 toggle(pilot)
 assert.equal(step()[1],0)
 thistlejack.state[1]=.2;truck.state[1]=.9
 assert.equal(step()[1],thistlejack.id)
 toggle(other)
 assert.equal(step()[1],thistlejack.id)
 assert.equal(other.packet.links.find(l=>l[0]===other.id)[1],truck.id)
 toggle(pilot)
 assert.equal(step()[1],0)
 world.action(truck,{action:'release'})
 step()
 assert.ok(!pilot.packet.links.some(l=>l[1]===truck.id))
 world.reset(true)
})

test('thirty rooms at once all have their loose objects',async()=>{
 const rooms=await Promise.all(Array.from({length:30},(_,i)=>kitchenWorld(1+i%2)))
 for(const room of rooms)room.step(new Set(),1/30)
 for(const room of rooms){
   const rows=room.snapshot()
   assert(rows.length&&rows.flat().every(Number.isFinite))
   room.dispose()
 }
 const next=await kitchenWorld(1)
 next.step(new Set(),1/30);assert(next.snapshot().length);next.dispose()
})

test('nobody tows, lifts or pushes toys around a driver in a trial',async()=>{
 const client=(id,x,vehicle=0)=>{
  const s={id,readyState:1,bufferedAmount:0,news:[],send(d){const m=JSON.parse(d);if(m.world)this.packet=m;else this.news.push(m)}}
  s.at=(x,y=vehicle===2?4.7:.65,z=0)=>{const a=Array(51).fill(0);a[0]=x;a[1]=z;a[6]=y;a[10]=1;a[17]=vehicle;updateTruck(s,a)}
  s.at(x);return s
 }
 const a=client(1,0),b=client(2,6),pilot=client(3,0,2),room={course:0,drivers:new Set([a,b,pilot]),revision:0},world=sharedRoom(room)
 const step=(n=1)=>{for(let i=0;i<n;i++){world.advance(1/30);world.broadcast()}}
 step();assert.equal(b.packet.trials,undefined)
 world.action(b,{action:'ask',target:1});step();assert.deepEqual(a.packet.requests,[[2,1]])
 world.trial(a,true);step()
 assert.deepEqual(b.packet.trials,[1]);assert.deepEqual(a.packet.requests,[],'an open offer ends')
 world.action(b,{action:'ask',target:1});step()
 assert.deepEqual(a.packet.requests,[]);assert.match(b.news.at(-1).notice,/is in a trial/)
 const held=()=>{world.action(pilot,{action:'magnet'});for(let i=0;i<60;i++){pilot.at(0,2.6);step()};const l=b.packet.links.find(l=>l[0]===3)[1];world.action(pilot,{action:'magnet'});step();return l}
 assert.equal(held(),0)
 world.trial(a,false);step();assert.equal(b.packet.trials,undefined)
 world.action(b,{action:'ask',target:1});step();assert.deepEqual(a.packet.requests,[[2,1]],'as before after the run')
 world.reset(true)
 // Toys: the same drive through a can, in a trial and outside one.
 const can=items.findIndex(o=>o.kind==='can'),{x,z}=items[can]
 for(const trial of [true,false]){
  const c=client(1,x),room={course:1,drivers:new Set([c]),revision:0},shared=sharedRoom(room);c.at(x-4,.65,z)
  for(let i=0;i<400&&!c.packet?.objects.length;i++){shared.advance(1/30);shared.broadcast();await new Promise(r=>setTimeout(r,10))}
  const from=c.packet.objects.find(o=>o[0]===can);assert.ok(from)
  shared.trial(c,trial);let at=from
  for(let u=-4;u<3;u+=.15){c.at(x+u,.65,z);shared.advance(1/30);shared.broadcast();at=c.packet.objects.find(o=>o[0]===can)??at}
  const moved=Math.hypot(at[1]-from[1],at[3]-from[3]);assert.ok(trial?moved<.05:moved>.5,(trial?'in a trial ':'outside ')+moved)
  shared.reset(true)
 }
})
