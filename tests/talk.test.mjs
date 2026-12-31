import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import {createPace,readSay,hornOf,edge,pages,lines,HERE} from '../ridgeline/app/talk.js'
import {vehicles} from '../ridgeline/app/models.js'
const require=createRequire(import.meta.url),WebSocket=require('../ridgeline/app/node_modules/ws')
const app=fileURLToPath(new URL('../ridgeline/app/',import.meta.url))

test('five greetings at once, then three every two seconds',()=>{
 const may=createPace(0)
 assert.equal(Array.from({length:9},()=>may(0)).filter(Boolean).length,5)
 let more=0
 for(let t=100;t<=4000;t+=100)more+=may(t)
 assert.equal(more,6)
})
test('only known lines pass, and a place has to be one',()=>{
 assert.deepEqual(readSay({say:2,at:[1,2,3]}),{say:2})
 assert.deepEqual(readSay({say:HERE,at:[1.23456,2,3]}),{say:HERE,at:[1.23,2,3]})
 for(const bad of [{say:9},{say:-1},{say:'Hi'},{say:HERE},{say:HERE,at:[1,2]},{say:HERE,at:[1,2,1e9]},{}])assert.equal(readSay(bad),null)
 assert.ok(pages.flat().every(n=>lines[n]))
})
test('every vehicle has a horn that exists',()=>{
 for(const {id} of vehicles)assert.ok(existsSync(app+'sounds/horn-'+hornOf(id)[0]+'.mp3'),id)
})
test('a place out of sight points the way along the edge',()=>{
 assert.equal(edge(0,0,false,1000,600).turn,null)
 const right=edge(3,0,false,1000,600)
 assert.equal(right.x,944);assert.ok(Math.abs(right.turn)<.01)
 // Behind on the left is mirrored to the right by the lens.
 assert.ok(edge(.5,0,true,1000,600).x<500)
 for(const [x,y] of [[9,9],[-9,2],[0,-9]]){const e=edge(x,y,false,1000,600);assert.ok(e.x>=56&&e.x<=944&&e.y>=96&&e.y<=450)}
})
test('the server passes greetings on, holds the pace and lets only the host remove',async()=>{
 const server=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']})
 try{
  const port=Number(String((await once(server.stdout,'data'))[0]).match(/(\d+)\s*$/)[1])
  const join=async (seat,more='')=>{
   const s=new WebSocket('ws://127.0.0.1:'+port+'/play?room=chat&seat='+seat+more),said=[]
   let id
   s.on('message',m=>{const v=JSON.parse(m);if(typeof v==='number')id=v;if(v.said)said.push(v);if(v.names)s.room=v})
   s.closed=once(s,'close')
   const first=once(s,'message')
   await Promise.race([first,s.closed])
   return {s,said,get id(){return id},send:v=>s.send(JSON.stringify({revision:0,...v}))}
  }
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),soon=async is=>{for(let i=0;i<60&&!is();i++)await wait(50)}
  const a=await join('a','&party=x'),b=await join('b'),c=await join('c','&party=x')
  for(let i=0;i<9;i++)a.send({say:0})
  a.send({say:2,revision:7})
  for(let i=0;i<60&&(b.said.length<5||!c.said.length);i++)await wait(50)
  assert.equal(b.said.length,5)
  assert.deepEqual(b.said[0],{said:[a.id,0]})
  assert.equal(c.said[0].near,true)
  assert.equal(a.said.length,0)
  b.send({say:HERE,at:[1,2,3]});await soon(()=>a.said.length)
  assert.deepEqual(a.said[0],{said:[b.id,HERE,[1,2,3]]})
  b.send({remove:a.id});await wait(100)
  assert.equal(a.s.readyState,1,'a guest cannot remove')
  b.send({evening:true});await wait(100);assert.ok(!c.s.room.evening,'a guest cannot turn the evening on')
  await wait(700);a.send({evening:true});await soon(()=>c.s.room.evening&&b.s.room.evening);assert.ok(c.s.room.evening&&b.s.room.evening,'the host can, for all')
  a.send({remove:b.id})
  assert.equal((await b.s.closed)[0],4003)
  assert.equal((await (await join('b')).s.closed)[0],4003,'and does not come back')
  a.s.close();c.s.close()
 }finally{server.kill()}
})
