import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {events} from '../ridgeline/app/trials.js'
import {rank,createTimes as createClient} from '../ridgeline/app/times.js'
import {suggest,tidy} from '../ridgeline/app/driver.js'
const require=createRequire(import.meta.url)
const {createTimes,openStore,MAX_BODY}=require('../ridgeline/app/times.cjs')
const WebSocket=require('../ridgeline/app/node_modules/ws')
const app=fileURLToPath(new URL('../ridgeline/app/',import.meta.url))
const cup=events.find(e=>e.id===1),player=n=>String(n).repeat(32)
const run=(who,name,time,more={})=>({player:player(who),name,event:1,version:cup.version,vehicle:'apex-27',time,
 splits:cup.gates.slice(1).map((_,i)=>(i+1)*time/cup.gates.length),build:[],path:'AAAA',...more})
const folder=()=>openStore(mkdtempSync(join(tmpdir(),'rc-')))
const rows=t=>t.list(1).boards[1].map(r=>[r.name,r.time])

test('the board keeps the three best drivers and their ghosts',()=>{
 const dir=folder(),t=createTimes(dir)
 for(const [who,name,time] of [[1,'Ann',50],[2,'Bo',40],[3,'Cy',60],[4,'Di',45]])assert.equal(t.submit(run(who,name,time)),true)
 assert.deepEqual(rows(t),[['Bo',40],['Di',45],['Ann',50]])
 assert.equal(readdirSync(dir).filter(f=>f.endsWith('.ghost')).length,3)
 assert.equal(t.submit(run(2,'Bo',41)),false,'a slower run changes nothing')
 assert.equal(t.submit(run(2,'Bo',20,{build:Array(26).fill(0).fill(4,7,8)})),null,'an insane motor sets no record')
 const old=t.list(1).boards[1][0].ghost
 assert.equal(t.submit(run(2,'Bo',39,{path:'BBBB'})),true)
 assert.equal(t.ghost(old),null)
 assert.equal(t.ghost(t.list(1).boards[1][0].ghost),'BBBB')
 assert.ok(!JSON.stringify(t.list(1)).includes(player(2)),'player ids stay private')
 // A restart or an update keeps everything.
 const again=createTimes(dir)
 assert.deepEqual(again.list(1),t.list(1))
 assert.equal(again.ghost(again.list(1).boards[1][0].ghost),'BBBB')
})
test('a new name follows its times, and one name is one row',()=>{
 const t=createTimes(null)
 t.submit(run(1,'Ann',50));t.submit(run(2,'Bo',40))
 assert.equal(t.rename(player(1),' Annie '),true)
 assert.deepEqual(rows(t),[['Bo',40],['Annie',50]])
 t.submit(run(3,'BO',38))
 assert.deepEqual(rows(t),[['BO',38],['Annie',50]])
 assert.equal(t.rename(player(1),'  '),null)
 assert.equal(t.rename('nobody','Zed'),null)
})
test('bad runs are refused',()=>{
 const t=createTimes(null)
 for(const bad of [null,{},run(1,'Ann',50,{version:1}),run(1,'',50),run(1,'Ann',-1),run('x','Ann',50),run(1,'Ann',50,{event:99}),
   run(1,'Ann',50,{vehicle:'kart'}),run(1,'Ann',50,{splits:[1]}),run(1,'Ann',50,{path:'<b>'}),run(1,'Ann',10,{splits:run(1,'Ann',50).splits})])
   assert.equal(t.submit(bad),null)
 assert.deepEqual(rows(t),[])
})
test('an unreadable file is set aside and old layouts are dropped',()=>{
 const dir=folder(),file=join(dir,'times.json')
 writeFileSync(file,'{broken')
 const t=createTimes(dir)
 assert.ok(existsSync(file+'.bad'))
 t.submit(run(1,'Ann',50))
 writeFileSync(file,readFileSync(file,'utf8').replace('"version":'+cup.version,'"version":7'))
 assert.deepEqual(rows(createTimes(dir)),[])
})
test('names fit and rows rank by time, one per name',()=>{
 for(let i=0;i<300;i++){const name=suggest();assert.equal(tidy(name),name)}
 assert.equal(tidy('  a \n b  '),'a b')
 assert.deepEqual(rank([{name:'A',time:3},{name:'b',time:2},{name:'B',time:1},{name:'C',time:4},{name:'D',time:5}]).map(r=>r.name+r.time),['B1','A3','C4'])
})
test('the server shares a posted time with everyone connected',async t=>{
 const child=spawn(process.execPath,[app+'server.cjs'],{env:{...process.env,PORT:'0',RC_DATA:mkdtempSync(join(tmpdir(),'rc-'))}})
 t.after(()=>child.kill())
 let log='';for await(const part of child.stdout){log+=part;if(/port \d+/.test(log))break}
 const base='http://127.0.0.1:'+log.match(/port (\d+)/)[1]
 const post=(path,body,type='application/json')=>fetch(base+path,{method:'POST',headers:{'Content-Type':type},body:typeof body==='string'?body:JSON.stringify(body)}).then(r=>r.status)
 const ws=new WebSocket(base.replace('http','ws')+'/play?room=x&driver=Watcher'),heard=[]
 t.after(()=>ws.terminate())
 ws.on('message',m=>heard.push(JSON.parse(m)))
 await once(ws,'open')
 const until=async f=>{for(let i=0;i<100;i++){if(heard.some(f))return true;await new Promise(r=>setTimeout(r,20))}return false}
 assert.ok(await until(m=>m.names&&Object.values(m.names).includes('Watcher')))
 assert.equal(await post('/times',run(1,'Ann',50),'text/plain'),405)
 assert.equal(await post('/times','{'),400)
 assert.equal(await post('/times',run(1,'Ann',50)),204)
 assert.ok(await until(m=>m.times))
 const {boards}=await (await fetch(base+'/times.json?course=1')).json()
 assert.equal(boards[1][0].name,'Ann')
 assert.equal(await (await fetch(base+'/ghosts/'+boards[1][0].ghost)).text(),'AAAA')
 assert.equal((await fetch(base+'/ghosts/..%2f..%2ftimes.json')).status,404)
 assert.equal(await post('/times',run(2,'Bo',45,{vehicle:'summit-01'})),204)
 assert.deepEqual((await (await fetch(base+'/times.json?course=1')).json()).boards[1].map(r=>r.vehicle),['summit-01','apex-27'],'a vehicle taken out of the game keeps its times')
 assert.equal(await post('/driver',{player:player(1),name:'Annie'}),204)
 ws.send(JSON.stringify({revision:0,name:'Zed'}))
 assert.ok(await until(m=>m.names&&Object.values(m.names).includes('Zed')))
 assert.equal(await post('/times','x'.repeat(MAX_BODY+10)).catch(()=>413),413)
 assert.equal((await fetch(base+'/times.json?course=1')).status,200)
})
test('times saved before sharing are sent once, then again to a new server',async t=>{
 const store=new Map(),box={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 const {time,splits}=run(1,'Ann',50)
 store.set('trial:1:apex-27',JSON.stringify({version:cup.version,time,splits,build:[]}))
 let server=createTimes(null)
 const original=globalThis.fetch,posts=[]
 t.after(()=>globalThis.fetch=original)
 globalThis.fetch=async(url,{body}={})=>{
   if(!body)return {ok:true,json:async()=>server.list(1)}
   const data=JSON.parse(body);posts.push(url)
   const good=(url==='/times'?server.submit(data):server.rename(data.player,data.name))!==null
   return {ok:good,status:good?204:400}
 }
 const driver={prefix:'',player:player(1),name:'Ann'}
 const client=createClient({driver,vehicles:['apex-27'],changed(){},store:box})
 const settle=async()=>{await client.load(1);await new Promise(r=>setTimeout(r,20))}
 await settle();await settle()
 assert.deepEqual(posts,['/driver','/times'])
 assert.deepEqual(rows(server),[['Ann',50]])
 driver.name='Annie';await settle()
 assert.deepEqual(rows(server),[['Annie',50]])
 server=createTimes(null);await settle()
 assert.deepEqual(rows(server),[['Annie',50]])
 assert.equal(client.board(1)[0].mine,true)
})

test('a time on a changed layout is sent, though a faster one on the old layout went before, and the finish knows where it went',async t=>{
 const store=new Map(),box={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 const server=createTimes(null),original=globalThis.fetch;t.after(()=>globalThis.fetch=original)
 let mood='well'
 globalThis.fetch=async(url,{body}={})=>{
   if(!body)return {ok:true,json:async()=>({...server.list(1),closed:mood==='closed'})}
   if(mood==='away')throw Error('away')
   const data=JSON.parse(body),good=mood!=='strict'&&(url==='/times'?server.submit(data):server.rename(data.player,data.name))!==null
   return {ok:good,status:good?204:400}
 }
 // What browsers hold from before: a faster time sent for this trial, no word of the layout.
 store.set('timesSent',JSON.stringify({store:server.list(1).store,name:'Ann',times:{1:20}}))
 const client=createClient({driver:{prefix:'',player:player(1),name:'Ann'},vehicles:['apex-27','summit-01'],changed(){},store:box})
 const drive=(time,vehicle='apex-27')=>{const {splits}=run(1,'Ann',time);return client.finish(1,{time,splits,build:[],vehicle,rows:null})}
 assert.equal(await drive(60),'later','no word from the server yet')
 await client.load(1);await new Promise(r=>setTimeout(r,20));assert.deepEqual(rows(server),[['Ann',60]])
 assert.equal(await drive(50),'shared');assert.deepEqual(rows(server),[['Ann',50]])
 assert.equal(await drive(55,'summit-01'),'slower')
 mood='away';assert.equal(await drive(45),'later')
 mood='strict';assert.equal(await drive(44),'refused')
 mood='well';assert.equal(await drive(43),'shared');assert.deepEqual(rows(server),[['Ann',43]])
 mood='closed';await client.load(1);assert.equal(await drive(40),'device')
})
