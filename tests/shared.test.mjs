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
