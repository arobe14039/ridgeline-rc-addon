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
 const jeep=player(4,4,1),truck=player(5,5,0)
 const room={course:0,drivers:new Set([pilot,other,garage,jeep,truck]),revision:0}
 const world=sharedRoom(room)
 function step(){
  world.advance(1/30);world.broadcast()
  return pilot.packet.links.find(l=>l[0]===pilot.id)
 }
 const toggle=s=>world.action(s,{action:'magnet'})
 assert.equal(step()[14],0)
 toggle(pilot)
 assert.equal(step()[1],0)
 jeep.state[1]=.2;truck.state[1]=.9
 assert.equal(step()[1],jeep.id)
 toggle(other)
 assert.equal(step()[1],jeep.id)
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
