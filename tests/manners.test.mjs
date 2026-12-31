// Blocking and reporting: rude names, who is kept apart, and what reaches the control room.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createBlocked} from '../ridgeline/app/blocked.js'
const require=createRequire(import.meta.url),WebSocket=require('../ridgeline/app/node_modules/ws')
const {rude,printOf,readBlocks}=require('../ridgeline/app/manners.cjs')
const turned=t=>t.replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-84)%26+97))
test('Rude names are found, good ones are left alone',()=>{
 for(const name of ['shpx','Shpx3r','gvgf','F h i t'.replace('F h i t','f u v g'),'avttre 9'])assert.ok(rude(turned(name.toLowerCase())),name)
 for(const name of ['Waffle','Spice','Cucumber','Titsworth','Analise','Driver 12','Grape','Therapist','Scunthorpe','Dickens','Sussex'])assert.ok(!rude(name),name)
})
test('The block list keeps prints and ignores junk',()=>{
 const kept={},store={getItem:k=>kept[k]??null,setItem:(k,v)=>{kept[k]=v}},list=createBlocked(store)
 list.add({print:'nonsense',name:'A'});assert.equal(list.list.length,0)
 for(let i=0;i<120;i++)list.add({print:printOf(i),name:'Driver '+i})
 assert.equal(list.list.length,100);assert.deepEqual(list.parts().map(p=>p.length),[40,40,20])
 for(const part of list.parts())assert.ok(JSON.stringify({blocks:part}).length<1024)
 list.remove(printOf(119));assert.equal(list.list.length,99);assert.deepEqual(readBlocks(['x',printOf(1),3]),[printOf(1)])
 kept.blocked='{';assert.deepEqual(list.list,[])
})
test('Blocked players are kept apart and reports reach the owner',async t=>{
 const port=15000+Math.floor(Math.random()*3000)*2,data=fs.mkdtempSync(path.join(os.tmpdir(),'rc-'))
 const child=spawn(process.execPath,['server.cjs'],{cwd:fileURLToPath(new URL('../ridgeline/app/',import.meta.url)),env:{...process.env,PORT:port,RC_DATA:data,RC_ADMIN_PORT:port+1,RC_ADMIN_FROM:'127.0.0.1'},stdio:['ignore','pipe','inherit']})
 const open=[];t.after(()=>{for(const s of open)s.terminate();child.kill()})
 let text='';child.stdout.on('data',d=>text+=d);while(!/listening/.test(text))await once(child.stdout,'data')
 const until=async(what,label)=>{for(let i=0;i<200;i++){const v=await what();if(v)return v;await new Promise(r=>setTimeout(r,20))}assert.fail(label)}
 const players=['a','b','c'].map(c=>c.repeat(32)),prints=players.map(printOf)
 async function join(n,room,name,more=''){
   const s=new WebSocket(`ws://127.0.0.1:${port}/play?room=${room}&seat=s${n}&page=${Math.random()}&party=p${n}${Math.random()}&player=${players[n]}&driver=${encodeURIComponent(name)}${more}`),got=[]
   open.push(s);s.on('message',d=>{const m=JSON.parse(d);if(typeof m==='number')s.uid=m;else got.push(m);if(m.names)Object.assign(s,m)})
   s.on('close',(code,why)=>{s.over=String(why)||code});s.got=got;s.tell=m=>s.send(JSON.stringify({revision:s.revision,...m}))
   await until(()=>s.revision!==undefined||s.over,'joined');return s
 }
 const lobbies=async(n,blocks=[])=>(await (await fetch(`http://127.0.0.1:${port}/lobbies.json`,{headers:{'x-driver':players[n],'x-blocks':blocks.join()}})).json()).map(l=>l.room)
 const quick=async(n,blocks=[])=>(await (await fetch(`http://127.0.0.1:${port}/quick.json?seat=s${n}`,{headers:{'x-driver':players[n],'x-blocks':blocks.join()}})).json()).room
 const admin=async(name,body)=>(await fetch(`http://127.0.0.1:${port+1}/api/${name}`,body?{method:'POST',headers:{'Content-Type':'application/json','x-remote-user-id':'1','x-remote-user-name':'Owner'},body:JSON.stringify(body)}:{headers:{'x-remote-user-id':'1','x-remote-user-name':'Owner'}})).json()
 const bad=turned('shpx')
 // Everybody in one public lobby of a third one, so the host stays out of it.
 const host=await join(2,'KKKK','Waffle','&listed=1&name=Fun'),a=await join(0,'KKKK','Tea'),b=await join(1,'KKKK',bad)
 await until(()=>/^Driver/.test(a.names[b.uid]??''),'a rude name is a number for others')
 b.tell({say:0});await until(()=>a.got.some(m=>m.said),'heard before')
 a.tell({block:b.uid,why:'name'})
 const {blocked}=await until(()=>a.got.find(m=>m.blocked),'an answer');assert.equal(blocked.print,prints[1]);assert.equal(blocked.told,true)
 await until(()=>a.got.some(m=>m.quiet?.includes(b.uid)),'the menu knows')
 const heard=a.got.filter(m=>m.said).length,others=host.got.filter(m=>m.said).length
 await new Promise(r=>setTimeout(r,1500));b.tell({say:0});await until(()=>host.got.filter(m=>m.said).length>others,'others still hear');assert.equal(a.got.filter(m=>m.said).length,heard,'not heard')
 // Quick play stays away from a lobby with that player, the list only from one they host.
 assert.equal(await quick(0),'KKKK');assert.notEqual(await quick(0,[prints[1]]),'KKKK');assert.ok((await lobbies(0,[prints[1]])).includes('KKKK'));assert.ok(!(await lobbies(0,[prints[2]])).includes('KKKK'))
 a.tell({unblock:prints[1]});await until(()=>a.got.some(m=>m.quiet?.length===0),'unblocked')
 // A host who blocks somebody sends them away, and they do not get back in.
 host.tell({block:b.uid});await until(()=>b.over,'sent away');assert.ok(!(await lobbies(1)).includes('KKKK'))
 assert.equal((await join(1,'KKKK','X')).over,'Blocked')
 // The owner sees the report with the name that was typed, and keeps the player out.
 const {players:list}=await admin('reports');assert.equal(list.length,1);assert.equal(list[0].name,bad);assert.deepEqual(list[0].why,[['Rude name',1]]);assert.equal(list[0].by,1)
 const c=await join(1,'public','X');assert.ok((await admin('keepOut',{print:prints[1]})).done);await until(()=>c.over==='Kept out','out at once')
 assert.equal((await join(1,'public','X')).over,'Kept out');assert.deepEqual(await lobbies(1),[])
 const own=await join(1,'LLLL','X','&listed=1');assert.equal(own.over,undefined);assert.equal(own.listed,false,'only private')
 own.tell({listed:true});await new Promise(r=>setTimeout(r,100));assert.equal(own.listed,false)
 assert.equal((await admin('reports')).kept.length,1);await admin('letIn',{print:prints[1]});own.close()
 const again=await join(1,'public','X');assert.equal(again.over,undefined)
})
