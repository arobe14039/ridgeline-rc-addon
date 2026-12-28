// The real server: compressed files, one page per course, and seats given back
// when a device disappears without a word.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {request} from 'node:http'
import {connect} from 'node:net'
import {gunzipSync} from 'node:zlib'
import {mkdtempSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import WebSocket from '../ridgeline/app/node_modules/ws/wrapper.mjs'
const app=fileURLToPath(new URL('../ridgeline/app/',import.meta.url)),port=20000+Math.floor(Math.random()*12000)
const get=(path,headers={},method='GET')=>new Promise((done,fail)=>request({port,path,headers,method},r=>{
 const parts=[];r.on('data',p=>parts.push(p));r.on('end',()=>done({status:r.statusCode,headers:r.headers,body:Buffer.concat(parts)}))
}).on('error',fail).end())
const wait=ms=>new Promise(r=>setTimeout(r,ms))
test('server',async t=>{
 const server=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,PORT:port,RC_BEAT:'400',RC_DATA:mkdtempSync(tmpdir()+'/ridgeline-server-')},stdio:['ignore','pipe','inherit']})
 try{
   await once(server.stdout,'data')
   await t.test('sends small files to browsers that can unpack them',async()=>{
     const page=(await get('/')).body.toString(),three=page.match(/href="(\/content\/node_modules\/three\/build\/three\.core\.js[^"]+)"/)[1]
     const plain=await get(three);let small
     for(let i=0;i<200&&!(small=await get(three,{'Accept-Encoding':'gzip, deflate'})).headers['content-encoding'];i++)await wait(200)
     assert.equal(small.headers['content-encoding'],'gzip')
     assert.ok(small.body.length<plain.body.length*.35)
     assert.ok(gunzipSync(small.body).equals(plain.body))
     assert.ok(plain.body.equals(readFileSync(app+'node_modules/three/build/three.core.js')))
     assert.match(small.headers['cache-control'],/immutable/);assert.equal(small.headers.vary,'Accept-Encoding')
     const head=await get(three,{},'HEAD');assert.equal(head.body.length,0);assert.equal(+head.headers['content-length'],plain.body.length)
   })
   await t.test('names every module once, and only ones it has',async()=>{
     const page=(await get('/?room=a&course=4')).body.toString()
     assert.match(page,/const initial=4,/)
     const list=[...page.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(m=>m[1])
     assert.ok(list.length>70);assert.equal(new Set(list).size,list.length)
     for(const path of list)assert.equal((await get(path)).status,200,path)
   })
   await t.test('hands out every picture in the folder',async()=>{
     const page=(await get('/')).body.toString()
     const lost=readdirSync(app).filter(file=>/\.(jpg|webp|png)$/.test(file)&&!page.includes('/'+file+'?v='))
     assert.deepEqual(lost,[],'list them in server.cjs')
   })
   await t.test('gives the seat of a silent device back',async()=>{
     const open=async()=>{const s=new WebSocket('ws://127.0.0.1:'+port+'/?room=quiet&listed=1&name=Quiet');await once(s,'open');return s}
     const alive=await open(),gone=await open()
     gone._receiver.removeAllListeners('ping')
     const count=async()=>JSON.parse((await get('/lobbies.json')).body).find(l=>l.room==='quiet')?.drivers
     assert.equal(await count(),2)
     for(let i=0;i<40&&await count()>1;i++)await wait(150)
     assert.equal(await count(),1);assert.equal(alive.readyState,WebSocket.OPEN)
     alive.close();gone.terminate()
   })
   await t.test('stays up whatever a visitor sends',async()=>{
     const raw=path=>new Promise(done=>{
       const s=connect(port,'127.0.0.1',()=>s.write('GET '+path+' HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n'))
       // Then something that is no message at all.
       s.once('data',()=>{s.write(Buffer.alloc(400,255));setTimeout(()=>s.destroy(),60)});s.on('error',()=>{});s.on('close',done)
     })
     for(const path of ['//:99999999','//[','http://[::','/?room=%','/play'])await raw(path)
     const seats=[]
     for(let i=0;i<8;i++){const s=new WebSocket('ws://127.0.0.1:'+port+'/play?room=crowd');await once(s,'open');seats.push(s)}
     await raw('/play?room=crowd')
     assert.equal((await get('/build.json')).status,200)
     for(const s of seats)s.close()
   })
   await t.test('keeps a race for whoever lost the connection, for a while',async()=>{
     const open=async more=>{const s=new WebSocket('ws://127.0.0.1:'+port+'/?room=held&mode=race&'+more);s.news=[];s.on('message',m=>{m=JSON.parse(m);if(m.race)s.news.push(m.race);if(m.revision!==undefined)s.revision=m.revision});await once(s,'open');return s}
     const until=async f=>{for(let i=0;i<200&&!f();i++)await wait(25);assert.ok(f())}
     const say=(s,race)=>s.send(JSON.stringify({revision:s.revision,race}))
     const a=await open('seat=seat-aaaaaaaa&page=page-one');await until(()=>a.news.length)
     say(a,{extra:0});say(a,{setup:[0,0,0,0],ready:true});await until(()=>a.news.at(-1).phase==='load')
     // The new connection comes before the old one is known to be dead.
     const b=await open('seat=seat-aaaaaaaa&page=page-one');await until(()=>b.news.length)
     assert.equal(b.news[0].phase,'load');assert.equal(b.news.at(-1).drivers.length,1);await until(()=>a.readyState===3)
     b.terminate();await wait(100)
     const c=await open('seat=seat-aaaaaaaa&page=page-two');await until(()=>c.news.length);assert.notEqual(c.news[0].phase,'lobby')
     c.terminate();await wait(100)
     const d=await open('seat=seat-bbbbbbbb');await until(()=>d.news.length);assert.equal(d.news[0].phase,'lobby','a stranger starts afresh')
     say(d,{extra:0});say(d,{setup:[0,0,0,0],ready:true});await until(()=>d.news.at(-1).phase==='load')
     d.close(4001);await wait(100)
     const e=await open('seat=seat-bbbbbbbb');await until(()=>e.news.length);assert.equal(e.news[0].phase,'lobby','left on purpose');e.close()
   })
   // Parts travel once, then the rows are short.
   const watcher=new WebSocket('ws://127.0.0.1:'+port+'/?room=rows'),heard=[];watcher.on('message',m=>heard.push(JSON.parse(m)));await once(watcher,'open')
   const driver=new WebSocket('ws://127.0.0.1:'+port+'/?room=rows');driver.on('message',m=>{m=JSON.parse(m);if(m.revision!==undefined)driver.revision=m.revision});await once(driver,'open')
   const state=Array(54).fill(0);state[0]=3;state[17]=13;state[19]=2
   for(let i=0;i<40&&!heard.some(m=>Array.isArray(m)&&m.length);i++){driver.send(JSON.stringify({revision:driver.revision,state}));await new Promise(r=>setTimeout(r,50))}
   const first=heard.findIndex(m=>Array.isArray(m)&&m.length),parts=heard.findIndex(m=>m.fits&&Object.keys(m.fits).length)
   assert.ok(first>0&&parts>=0&&parts<first,'parts come before the first row');assert.equal(heard[first][0].length,30)
   watcher.close();driver.close()
   const last=new WebSocket('ws://127.0.0.1:'+port+'/?room=end');await once(last,'open')
   const hung=once(last,'close'),left=once(server,'exit')
   server.kill('SIGTERM')
   assert.equal((await hung)[0],1012);assert.equal((await left)[0],0)
 }finally{server.kill('SIGKILL')}
})
