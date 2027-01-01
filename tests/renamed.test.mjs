// Nothing a player saved under a vehicle's old id gets lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createRequire} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {renamed,currentKey,moveSaved} from '../ridgeline/app/renamed.js'
import {vehicles} from '../ridgeline/app/models.js'
import {events} from '../ridgeline/app/trials.js'
import {itemOf} from '../ridgeline/app/catalog.js'
const require=createRequire(import.meta.url)
const {createMembers}=require('../ridgeline/app/members.cjs')
const {createTimes}=require('../ridgeline/app/times.cjs')
const folder=()=>fs.mkdtempSync(path.join(os.tmpdir(),'renamed-'))
const storage=data=>{
 const map=new Map(Object.entries(data))
 return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),key:i=>[...map.keys()][i]??null,get length(){return map.size}}
}
const event=events[0],run=time=>JSON.stringify({version:event.version,time,build:[],splits:[]})
const [from,to]=['gymkhana-sti','whirligust-88']

test('every old id has a vehicle, and no vehicle still has an old one',()=>{
 for(const [old,id] of Object.entries(renamed)){
   assert.ok(vehicles.some(v=>v.id===id),id)
   assert.ok(!vehicles.some(v=>v.id===old),old)
 }
 assert.equal(currentKey('garage:v1:kdx200-1987:2'),'garage:v1:nettlewasp-200:2')
 assert.equal(currentKey('build:apex-27'),'build:apex-27')
})
test('the browser moves builds, times and the last vehicle, once and without a slower time winning',()=>{
 const store=storage({rig:from,'p2:rig':'cragjack',['build:'+from]:'[1]',['p2:race:'+from]:'[2]',['trial:'+event.id+':'+from]:run(50),
   ['trial:'+event.id+':'+to]:run(60),['p2:trial:'+event.id+':'+from]:run(70),['p2:trial:'+event.id+':'+to]:run(65),
   'build:apex-27':'[3]',sound:'on','ridgeline.account':JSON.stringify({owner:'a',rev:4,seen:{['build:'+from]:7,sound:1}})})
 moveSaved(store)
 const after=Object.fromEntries(store.map)
 assert.equal(after.rig,to);assert.equal(after['p2:rig'],'cragjack')
 assert.equal(after['build:'+to],'[1]');assert.equal(after['p2:race:'+to],'[2]');assert.equal(after['build:apex-27'],'[3]')
 assert.equal(after['trial:'+event.id+':'+to],run(50));assert.equal(after['p2:trial:'+event.id+':'+to],run(65))
 // Players three and four keep theirs apart in the same way.
 for(const seat of ['p3:','p4:']){
  const own=storage({[seat+'rig']:from,[seat+'build:'+from]:'[4]',[seat+'trial:'+event.id+':'+from]:run(70),[seat+'trial:'+event.id+':'+to]:run(65)});moveSaved(own)
  assert.equal(own.getItem(seat+'rig'),to);assert.equal(own.getItem(seat+'build:'+to),'[4]');assert.equal(own.getItem(seat+'trial:'+event.id+':'+to),run(65))
 }
 assert.deepEqual(JSON.parse(after['ridgeline.account']).seen,{['build:'+to]:7,sound:1})
 assert.ok(![...store.map.keys()].some(k=>k.includes(from)))
 moveSaved(store)
 assert.deepEqual(Object.fromEntries(store.map),after)
 moveSaved({getItem(){throw Error('denied')}});moveSaved(storage({'ridgeline.account':'{'}))
})
test('the member file moves locks, packs, purchases, unlocks, counts and saves',()=>{
 // The Gravel Hare is the vehicle the game starts with, and that one is never locked.
 const [from,to]=['cj5-1976','thistlejack']
 const dir=folder(),old='vehicle:'+from,now='vehicle:'+to
 createMembers(dir).close()
 const db=new DatabaseSync(path.join(dir,'members.db')),put=(text,...values)=>db.prepare(text).run(...values)
 put('INSERT INTO content VALUES(?,?)',old,'paid')
 put('INSERT INTO packs(id,name,about,price,items,active,created) VALUES(?,?,?,?,?,1,1)','p','Rally','',300,JSON.stringify([old,'vehicle:apex-27']))
 put('INSERT INTO members(id,email,name,created,seen) VALUES(?,?,?,1,1)','m','a@example.com','Zed')
 put('INSERT INTO grants VALUES(?,?,?,?,?,1)','g','m','p',JSON.stringify([old]),null)
 put('INSERT INTO purchases(id,member,pack,pack_name,items,amount,currency,live,status,created) VALUES(?,?,?,?,?,300,?,1,?,1)','b','m','p','Rally',JSON.stringify([old]),'usd','paid')
 put('INSERT INTO counts VALUES(?,?,?,?)','2026-12-01','vehicle',old,3);put('INSERT INTO counts VALUES(?,?,?,?)','2026-12-01','vehicle',now,4)
 for(const [key,value,rev] of [['rig',from,1],['build:'+from,'[1]',2],['trial:'+event.id+':'+from,run(50),3],['trial:'+event.id+':'+to,run(60),4]])put('INSERT INTO saves VALUES(?,?,?,?)','m',key,value,rev)
 db.close()
 const members=createMembers(dir)
 assert.ok(members.ok,members.failed)
 assert.equal(members.stateOf(now),'paid')
 assert.deepEqual(members.packs.find(p=>p.id==='p').items,[now,'vehicle:apex-27'])
 assert.deepEqual(JSON.parse(members.get('SELECT items FROM grants').items),[now])
 assert.deepEqual(JSON.parse(members.get('SELECT items FROM purchases').items),[now])
 assert.ok(members.owned(members.member('m')).keys.has(now))
 assert.equal(members.get("SELECT SUM(n) AS n FROM counts WHERE id=?",now).n,7)
 const {items}=members.save('m',{since:0,items:{['build:'+from]:'[9]'}})
 assert.deepEqual(items,{rig:to,['build:'+to]:'[1]',['trial:'+event.id+':'+to]:run(50)})
 assert.ok(itemOf(now))
 members.close()
 const again=createMembers(dir);assert.equal(again.get("SELECT SUM(n) AS n FROM counts WHERE id=?",now).n,7);again.close()
})
test('the leaderboard shows old times under the new id and takes them from a page still open',()=>{
 const dir=folder(),e=events.find(e=>!e.offroad&&!e.ring),splits=e.gates.slice(1).map((_,i)=>i+1)
 const row={event:e.id,version:e.version,player:'a'.repeat(32),name:'Zed',vehicle:from,time:500,splits,build:[],at:1,ghost:null}
 fs.writeFileSync(path.join(dir,'times.json'),JSON.stringify({store:'s',entries:[row]}))
 const times=createTimes(dir)
 assert.equal(times.list(e.course).boards[e.id][0].vehicle,to)
 assert.equal(times.submit({...row,player:'b'.repeat(32),name:'Ann',vehicle:'red-bull-rb22',time:400}),true)
 assert.equal(times.list(e.course).boards[e.id][0].vehicle,'fernowl-71')
})
