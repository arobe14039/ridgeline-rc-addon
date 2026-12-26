// The real server: compressed files, one page per course, and seats given back
// when a device disappears without a word.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {request} from 'node:http'
import {gunzipSync} from 'node:zlib'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import WebSocket from '../ridgeline/app/node_modules/ws/wrapper.mjs'
const app=fileURLToPath(new URL('../ridgeline/app/',import.meta.url)),port=20000+Math.floor(Math.random()*20000)
const get=(path,headers={},method='GET')=>new Promise((done,fail)=>request({port,path,headers,method},r=>{
 const parts=[];r.on('data',p=>parts.push(p));r.on('end',()=>done({status:r.statusCode,headers:r.headers,body:Buffer.concat(parts)}))
}).on('error',fail).end())
const wait=ms=>new Promise(r=>setTimeout(r,ms))
test('server',async t=>{
 const server=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,PORT:port,RC_BEAT:'150',RC_DATA:mkdtempSync(tmpdir()+'/ridgeline-server-')},stdio:['ignore','pipe','inherit']})
 try{
   await once(server.stdout,'data')
   await t.test('sends small files to browsers that can unpack them',async()=>{
     const page=(await get('/')).body.toString(),three=page.match(/href="(\/content\/node_modules\/three\/build\/three\.core\.js[^"]+)"/)[1]
     const plain=await get(three);let small
     for(let i=0;i<60&&!(small=await get(three,{'Accept-Encoding':'gzip, deflate'})).headers['content-encoding'];i++)await wait(200)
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
   await t.test('gives the seat of a silent device back',async()=>{
     const open=async()=>{const s=new WebSocket('ws://127.0.0.1:'+port+'/?room=quiet&listed=1&name=Quiet');await once(s,'open');return s}
     const alive=await open(),gone=await open()
     gone._receiver.removeAllListeners('ping')
     const count=async()=>JSON.parse((await get('/lobbies.json')).body).find(l=>l.room==='quiet')?.drivers
     assert.equal(await count(),2)
     await wait(1000)
     assert.equal(await count(),1);assert.equal(alive.readyState,WebSocket.OPEN)
     alive.close();gone.terminate()
   })
   const last=new WebSocket('ws://127.0.0.1:'+port+'/?room=end');await once(last,'open')
   const hung=once(last,'close'),left=once(server,'exit')
   server.kill('SIGTERM')
   assert.equal((await hung)[0],1012);assert.equal((await left)[0],0)
 }finally{server.kill('SIGKILL')}
})
