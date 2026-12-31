import test from 'node:test'
import assert from 'node:assert/strict'
import {createWire,createReader} from '../ridgeline/app/wire.js'
const state=(id,n=0)=>[id,1.234567+n,-20.98765,3.14159,12.34567,5.55555,-6.66666,.54321,0,.70711,0,.70711,.12345,1.23456,.31234,.3,.3,.3,7,...Array.from({length:26},(_,i)=>i%4),.98765,0,1234,1,2,3,4,3,-.45678,8765.4321]
test('the news arrives as it was sent, rounded, in about half the characters',()=>{
 const wire=createWire(),reader=createReader(),cars=Array.from({length:8},(_,i)=>state(i+1,i)),text=wire.pack(cars)
 reader.learn(JSON.parse(JSON.stringify(wire.fresh)))
 const rows=reader.read(JSON.parse(text(3)))
 assert.equal(rows.length,8);assert.deepEqual(rows[2],[3,3,-21,7],'its own car comes back as a place')
 rows.forEach((row,i)=>{if(i===2)return;assert.equal(row.length,55);row.forEach((v,k)=>assert.ok(Math.abs(v-cars[i][k])<=(k===4||k>=48&&k<52||k===13?.0051:k===54?.051:.00051),k+': '+v))})
 assert.deepEqual(reader.read(rows),rows)
 assert.ok(text(3).length<JSON.stringify(cars).length*.6,text(3).length+' of '+JSON.stringify(cars).length)
 assert.equal(JSON.parse(text(99)).length,8);assert.equal(JSON.parse(text(99))[2].length,30)
})
test('parts are sent once, again when they change, and to whoever comes later',()=>{
 const wire=createWire(),a=state(1),b=state(2)
 wire.pack([a,b]);assert.deepEqual(Object.keys(wire.fresh),['1','2'])
 wire.pack([a.slice(),b]);assert.equal(wire.fresh,null)
 const c=b.slice();c[22]=9
 const text=wire.pack([a,c]);assert.deepEqual(Object.keys(wire.fresh),['2'])
 const late=createReader();assert.deepEqual(late.read(JSON.parse(text(0))),[],'not without the parts')
 late.learn(wire.all);assert.equal(late.read(JSON.parse(text(0)))[1][22],9)
 wire.pack([a]);assert.deepEqual(Object.keys(wire.all),['1'],'gone with the car')
})

test('in a full drive the far cars are told less often, and nobody disappears',()=>{
 const wire=createWire(),reader=createReader(),cars=Array.from({length:16},(_,i)=>{const s=state(i+1);s[1]=i*20;s[2]=0;return s})
 let text=wire.pack(cars);reader.learn(wire.all)
 assert.equal(reader.read(JSON.parse(text(1))).length,16)
 const heard=new Map();let long=0,short=0
 for(let tick=0;tick<60;tick++){
   text=wire.pack(cars);const all=text(1),sent=text(1,tick);long+=all.length;short+=sent.length
   for(const row of JSON.parse(sent))if(row.length>5)heard.set(row[0],(heard.get(row[0])??0)+1)
   const rows=reader.read(JSON.parse(sent));assert.equal(rows.length,16);assert.ok(rows.slice(1).every(r=>r.length===55))
 }
 assert.equal(heard.get(2),60);assert.equal(heard.get(4),60);assert.equal(heard.get(7),20);assert.equal(heard.get(16),10)
 assert.ok(short<long*.5,short+' of '+long)
})
