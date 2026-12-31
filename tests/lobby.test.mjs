import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {parseCode,filterLobbies,readLobbies,typedCode,isRaceCode} from '../ridgeline/app/home.js'
const require=createRequire(import.meta.url)
const {cleanName,createRoom,listLobbies,newCode,codeOf,findRoom,quickPlay,setListed}=require('../ridgeline/app/lobby.cjs')
const WebSocket=require('../ridgeline/app/node_modules/ws')
const app=fileURLToPath(new URL('../ridgeline/app/',import.meta.url))
const room=(key,query='')=>createRoom(key,new URLSearchParams(query))
const seat=r=>(r.drivers.add({}),r)

test('lobby names are cleaned and limited to 24 characters',()=>{
 assert.equal(cleanName('  Friday \n night\u0000  crawl  '),'Friday night crawl')
 assert.equal(cleanName('x'.repeat(60)).length,24)
 assert.equal(Array.from(cleanName('🚙'.repeat(40))).length,24)
 assert.equal(cleanName(undefined),'')
 assert.equal(room('a','listed=1&name=%20%20').name,'Unnamed lobby')
})

test('listed lobbies appear and private ones never do',()=>{
 const rooms=new Map([
  ['open1',seat(room('open1','listed=1&name=Rock+club&course=0'))],
  ['secret',seat(room('secret','name=Hidden'))],
  ['legacy',seat(room('legacy'))]
 ])
 const list=listLobbies(rooms)
 assert.deepEqual(list.map(l=>l.room),['public','open1'])
 assert.deepEqual(list[1],{room:'open1',name:'Rock club',course:0,drivers:1})
 assert.ok(!JSON.stringify(list).includes('secret'))
})

test('a room comes back on the course it was on before a restart',()=>{
 assert.equal(room('public','on=4').course,4)
 assert.equal(room('abc','course=0&on=3').course,3)
 assert.equal(room('abc','on=9').course,1)
 assert.equal(room('race','on=4').course,1)
 assert.equal(room('abc','mode=race&on=4').course,1)
})

test('the open session is always offered and empty lobbies are not',()=>{
 assert.deepEqual(listLobbies(new Map()),[{room:'public',name:'Open session',course:1,drivers:0}])
 const rooms=new Map([['empty',room('empty','listed=1&name=Ghost')]])
 assert.equal(listLobbies(rooms).length,1)
 const open=seat(room('public','name=Renamed&course=0&listed=0'))
 assert.deepEqual(listLobbies(new Map([['public',open]]))[0],{room:'public',name:'Open session',course:1,drivers:1})
})

test('the list is capped at 50 with the busiest lobbies first',()=>{
 const rooms=new Map()
 for(let i=0;i<80;i++){
  const r=room('r'+i,'listed=1&name=Lobby+'+i)
  for(let n=0;n<=i%5;n++)seat(r)
  rooms.set('r'+i,r)
 }
 const list=listLobbies(rooms)
 assert.equal(list.length,50)
 assert.equal(list[1].drivers,5)
 assert.ok(list.slice(1).every((l,i,a)=>!i||a[i-1].drivers>=l.drivers))
})

test('rooms default to Kitchen Workshop and only accept a valid course',()=>{
 assert.equal(room('a').course,1)
 assert.equal(room('a','course=0').course,0)
 assert.equal(room('a','course=2').course,2)
 assert.equal(room('a','course=7').course,1)
 assert.equal(room('public','course=2').course,1)
})

test('home screen search and room codes',()=>{
 const list=readLobbies([{room:'a',name:'Rock club',course:0,drivers:2},{room:'b',name:'Cup night',course:1,drivers:1},{nope:1},null])
 assert.equal(list.length,2)
 assert.deepEqual(filterLobbies(list,'ROCK').map(l=>l.room),['a'])
 assert.deepEqual(filterLobbies(list,'kitchen').map(l=>l.room),['b'])
 const play=readLobbies([{room:'c',name:'Loop club',course:2,drivers:1},{room:'d',name:'Odd',course:9,drivers:1}])
 assert.deepEqual(play.map(l=>l.course),[2,1])
 assert.deepEqual(filterLobbies(play,'playroom').map(l=>l.room),['c'])
 assert.deepEqual(filterLobbies(list,'  ').length,2)
 assert.equal(filterLobbies(list,'zzz').length,0)
 assert.equal(parseCode('https://rc.example/?room=abc123'),'abc123')
 assert.equal(parseCode('  abc123 '),'abc123')
 assert.equal(parseCode(''),null)
 assert.equal(parseCode('two words'),null)
 assert.equal(parseCode('x'.repeat(65)),null)
})

test('server lists a lobby while it has drivers and old room links still join',async()=>{
 const server=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']})
 try{
  const port=Number(String((await once(server.stdout,'data'))[0]).match(/(\d+)\s*$/)[1])
  const lobbies=async()=>(await fetch('http://127.0.0.1:'+port+'/lobbies.json')).json()
  const join=async query=>{
   const s=new WebSocket('ws://127.0.0.1:'+port+'/play'+query)
   const messages=[]
   s.on('message',m=>messages.push(JSON.parse(m)))
   await once(s,'open')
   while(messages.length<2)await new Promise(r=>setTimeout(r,10))
   return {s,messages}
  }
  const leave=async c=>{c.s.close();await once(c.s,'close');await new Promise(r=>setTimeout(r,50))}
  const host=await join('?room=abc&name=%3Cb%3EClub%3C%2Fb%3E&listed=1&course=0')
  assert.equal(host.messages[1].course,0)
  assert.equal(host.messages[1].host,host.messages[0])
  const hidden=await join('?room=hush&name=Quiet')
  const legacy=await join('?room=old-link')
  assert.equal(legacy.messages[1].course,1)
  // A later visitor cannot rename or relist an existing room.
  const guest=await join('?room=abc&name=Hijack&listed=0')
  const relist=await join('?room=hush&listed=1')
  assert.deepEqual(await lobbies(),[
   {room:'public',name:'Open session',course:1,drivers:0},
   {room:'abc',name:'<b>Club</b>',course:0,drivers:2}
  ])
  for(const c of [host,guest,hidden,legacy,relist])await leave(c)
  assert.deepEqual((await lobbies()).map(l=>l.room),['public'])
 }finally{server.kill()}
})

test('room codes are four clear letters and never one in use',()=>{
 const code=newCode(new Map())
 assert.match(code,/^[BCDFGHJKLMNPQRSTVWXZ]{4}$/)
 const picks=[0,0,0,0,1,1,1,1]
 assert.equal(newCode(new Map([['BBBB',{}]]),()=>picks.shift()),'CCCC')
 assert.ok(isRaceCode(typedCode(' kt-rw ')))
 assert.equal(typedCode(' kt-rw '),'KTRW')
 for(const bad of ['KTR','KTRWX','',null])assert.equal(isRaceCode(bad),false)
})

test('a code finds any lobby that someone is in, and says when it is full',()=>{
 const rooms=new Map([['KTRW',seat(room('KTRW','mode=race'))],['BCDF',room('BCDF','mode=race')],['RMGG',seat(room('RMGG'))],['old-link',seat(room('old-link'))],['public',seat(room('public'))]])
 for(const [key,r] of rooms)r.code=codeOf(rooms,key)
 assert.equal(rooms.get('RMGG').code,'RMGG')
 assert.deepEqual(findRoom(rooms,'KTRW'),{found:true,full:false,room:'KTRW',mode:'race'})
 assert.deepEqual(findRoom(rooms,'RMGG'),{found:true,full:false,room:'RMGG'})
 for(const key of ['old-link','public'])assert.deepEqual(findRoom(rooms,rooms.get(key).code),{found:true,full:false,room:key})
 assert.equal(codeOf(new Map(),'public'),rooms.get('public').code,'the open session keeps its code')
 for(const code of ['BCDF','ZZZZ','public','old-link',null])assert.deepEqual(findRoom(rooms,code),{found:false})
 while(rooms.get('KTRW').drivers.size<8){seat(rooms.get('KTRW'));seat(rooms.get('RMGG'))}
 assert.equal(findRoom(rooms,'RMGG').full,false,'free roam takes sixteen')
 while(rooms.get('RMGG').drivers.size<16)seat(rooms.get('RMGG'))
 assert.equal(findRoom(rooms,'RMGG').full,true)
 assert.deepEqual(findRoom(rooms,'KTRW'),{found:true,full:true,room:'KTRW',mode:'race'})
 assert.ok(!listLobbies(rooms).some(l=>l.room==='KTRW'),'a race with a code is private')
})

test('quick play picks the fullest public lobby with room',()=>{
 const fill=(key,n,query='listed=1')=>{const r=room(key,query);while(r.drivers.size<n)seat(r);return [key,r]}
 assert.deepEqual(quickPlay(new Map()),{room:'public'})
 const rooms=new Map([fill('AAAB',3),fill('AAAC',15),fill('AAAD',16),fill('AAAF',9,''),fill('AAAG',7,'listed=1&mode=race')])
 assert.deepEqual(quickPlay(rooms),{room:'AAAC'})
 assert.deepEqual(quickPlay(rooms,{count:2}),{room:'AAAB'})
 rooms.get('AAAC').removed=new Set(['me'])
 assert.deepEqual(quickPlay(rooms,{seat:'me'}),{room:'AAAB'},'not where the host sent it away')
 const full=new Map([fill('public',16)]),made=quickPlay(full)
 assert.ok(made.create&&made.listed&&/^[A-Z]{4}$/.test(made.room))
})
test('the host opens and closes a lobby, but not the open session or a race',()=>{
 const r=seat(room('KTRW'))
 assert.equal(setListed('KTRW',r,true,'Waffle'),true);assert.equal(r.name,'Waffle’s lobby')
 assert.equal(listLobbies(new Map([['KTRW',r]])).length,2)
 assert.equal(setListed('KTRW',r,true,'Waffle'),false);assert.equal(setListed('KTRW',r,false,'x'),true)
 assert.equal(setListed('public',seat(room('public')),false,'x'),false);assert.equal(setListed('RACE',room('RACE','mode=race'),true,'x'),false)
})
