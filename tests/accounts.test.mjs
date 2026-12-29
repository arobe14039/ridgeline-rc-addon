// Accounts, unlocks, payments and the control room, against a real server and a
// stand-in for Stripe.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {createHmac} from 'node:crypto'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const require=createRequire(import.meta.url)
const WebSocket=require('../ridgeline/app/node_modules/ws')
const {createMembers,passwordProblem,cleanEmail}=require('../ridgeline/app/members.cjs')
const {csv}=require('../ridgeline/app/admin.cjs')
const {catalog,itemOf,keyOf,ALWAYS_FREE}=require('../ridgeline/app/catalog.js')
const {vehicles,START}=require('../ridgeline/app/models.js')
const {cups}=require('../ridgeline/app/race.js')
const {mailbox}=require('./mailbox.cjs')
const app=fileURLToPath(new URL('../ridgeline/app/',import.meta.url))
const folder=()=>fs.mkdtempSync(path.join(os.tmpdir(),'rc-'))
const words='purple tractor sings loudly'

// Just enough of Stripe: checkouts are paid when the test says so.
async function stripe(){
 const sessions=new Map(),payments=new Map(),seen=[]
 const server=createServer(async(req,res)=>{
   let body='';for await(const part of req)body+=part
   const form=Object.fromEntries(new URLSearchParams(body)),url=new URL(req.url,'http://x'),send=data=>res.end(JSON.stringify(data))
   seen.push({path:url.pathname,form,key:req.headers.authorization})
   if(url.pathname==='/v1/checkout/sessions'&&req.method==='POST'){
     const id='cs_'+(sessions.size+1),s={id,url:'https://checkout.example/'+id,status:'open',payment_status:'unpaid',client_reference_id:form.client_reference_id,payment_intent:null}
     sessions.set(id,s);return send(s)
   }
   if(url.pathname.startsWith('/v1/checkout/sessions/'))return send(sessions.get(url.pathname.split('/').pop()))
   if(url.pathname.startsWith('/v1/payment_intents/'))return send({latest_charge:payments.get(url.pathname.split('/').pop())})
   if(url.pathname==='/v1/refunds'){payments.get(form.payment_intent).refunded=true;return send({id:'re_1'})}
   res.writeHead(404);send({error:{message:'Unknown'}})
 }).listen(0)
 await once(server,'listening');running.add(server);server.unref()
 return {url:'http://localhost:'+server.address().port,sessions,payments,seen,close:()=>server.close(),
   pay(id){const s=sessions.get(id);Object.assign(s,{status:'complete',payment_status:'paid',payment_intent:'pi_'+id,amount_total:540,total_details:{amount_tax:41}});payments.set('pi_'+id,{refunded:false,disputed:false})}}
}
// A failed test must not leave servers behind.
const running=new Set()
test.afterEach(()=>{for(const c of running)c.close?c.close():c.kill();running.clear()})
// Below 32768, where the system hands out ports for listen(0) itself.
let next=11000+Math.floor(Math.random()*4000)*2
async function start(data=folder(),env={}){
 const port=next++,admin=next++
 const child=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,PORT:port,RC_DATA:data,RC_ADMIN_PORT:admin,RC_ADMIN_FROM:'127.0.0.1',...env},stdio:['ignore','pipe','inherit']})
 running.add(child)
 let text='';child.stdout.on('data',d=>text+=d)
 while(!/listening/.test(text))await once(child.stdout,'data')
 const url='http://127.0.0.1:'+port
 const browser=()=>{
   let cookie=''
   const go=async(route,options={})=>{
     const r=await fetch(url+route,{...options,headers:{...options.headers,...cookie&&{Cookie:cookie}}})
     const set=r.headers.get('set-cookie')
     if(set)cookie=/rc_session=;/.test(set)?'':set.split(';')[0]
     return {status:r.status,set,data:await r.json().catch(()=>null)}
   }
   return {go,get cookie(){return cookie},state:()=>go('/account.json').then(r=>r.data),post:(action,body={},headers={})=>go('/account/'+action,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)})}
 }
 const owner=(user='u1')=>{
   const headers={'X-Remote-User-Id':user,'X-Remote-User-Display-Name':user}
   const read=async r=>({status:r.status,data:await r.json().catch(()=>null)})
   return {get:(name)=>fetch('http://127.0.0.1:'+admin+'/api/'+name,{headers}).then(read),raw:name=>fetch('http://127.0.0.1:'+admin+'/api/'+name,{headers}).then(r=>r.text()),
     post:(name,body={})=>fetch('http://127.0.0.1:'+admin+'/api/'+name,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)}).then(read)}
 }
 return {url,port,admin,browser,owner,data,async stop(){if(child.exitCode===null){child.kill();await once(child,'exit')}}}
}
const person=(email,name='Ann')=>({email,password:words,name,year:1990})
async function ok(promise){const r=await promise;assert.equal(r.status,200,JSON.stringify(r.data));return r.data}
// A seat in a room that keeps the messages it gets.
async function seat(server,browser,query='room=quiet'){
 const s=new WebSocket('ws://127.0.0.1:'+server.port+'/play?'+query,{headers:browser?.cookie?{Cookie:browser.cookie}:{}}),got=[]
 // The own car comes back short: id, place and vehicle.
 s.on('message',d=>{const m=JSON.parse(d);if(Array.isArray(m))for(const r of m)if(r.length===4)r[18]=r[3];got.push(m)})
 await once(s,'open')
 const until=async(test,ms=3000)=>{for(const end=Date.now()+ms;Date.now()<end;await new Promise(r=>setTimeout(r,20))){const hit=got.findLast(test);if(hit)return hit}return null}
 const room=await until(m=>m.host)
 return {s,got,until,room,drive(vehicle,x=1){const a=Array(47).fill(0);a[0]=x;a[17]=vehicle;s.send(JSON.stringify({revision:got.findLast(m=>m.host).revision,state:a}))},send:m=>s.send(JSON.stringify({revision:got.findLast(m=>m.host).revision,...m})),close:()=>s.close()}
}

test('emails and passwords are checked',()=>{
 assert.equal(cleanEmail('  Ann@Example.COM '),'ann@example.com')
 for(const bad of ['ann','ann@','a b@c.de','ann@example','<x>@y.zz',null])assert.equal(cleanEmail(bad),null)
 assert.equal(passwordProblem(words),null)
 for(const bad of ['short','password123','1234567890','aaaaaaaaaaaa','ridgeline1234',undefined])assert.ok(passwordProblem(bad),String(bad))
 assert.ok(passwordProblem('annabelle12','annabelle@example.com'))
})
test('every item has one lasting name',()=>{
 assert.equal(new Set(catalog.map(i=>i.key)).size,23)
 assert.equal(keyOf('vehicle',13),'vehicle:tall-order');assert.equal(keyOf('course',4),'course:backyard')
 for(const i of catalog)assert.ok(fs.existsSync(app+i.picture),i.picture)
})
test('a vehicle taken out of the game keeps its number, and nobody can use it',()=>{
 assert.deepEqual(vehicles.flatMap((m,i)=>m.retired?[m.id+' '+i]:[]),['summit-01 0'])
 assert.ok(!catalog.some(i=>i.index===0&&i.kind==='vehicle'));assert.equal(itemOf('vehicle:summit-01').name,'Summit 01')
 assert.ok(cups.every(c=>c.cars.every(i=>i>0&&!vehicles[i].retired)));assert.ok(!vehicles[START].retired&&ALWAYS_FREE.includes(keyOf('vehicle',START)))
})
test('spreadsheet formulas in names are harmless',()=>assert.equal(csv([['=1+1','a"b']]),'"\'=1+1","a""b"'))

test('a new server locks nothing and asks nobody to sign in',async()=>{
 const server=await start()
 const state=await server.browser().state()
 assert.deepEqual([state.member,state.locked,state.hidden,state.store],[null,[],[],false])
 const a=await seat(server);for(const v of [7,12]){a.drive(v,v);assert.ok(await a.until(m=>Array.isArray(m)&&m[0]?.[18]===v))}
 a.close();await server.stop()
})

test('without a place to keep accounts the game still runs',async()=>{
 const server=await start('/nowhere/at/all')
 assert.deepEqual((await server.browser().state()).accounts,false)
 assert.equal((await server.browser().post('signup',person('a@example.com'))).status,503)
 const a=await seat(server);a.drive(7);assert.ok(await a.until(Array.isArray));a.close()
 await server.stop()
})

test('sign up, sign in, change password, export and delete',async()=>{
 const server=await start(),ann=server.browser()
 assert.equal((await ann.post('signup',{...person('kid@example.com'),year:new Date().getFullYear()-10})).status,403)
 assert.equal((await ann.post('signup',{...person('ann@example.com'),password:'short'})).status,400)
 const made=await ann.post('signup',person('Ann@Example.com'))
 assert.equal(made.data.member.email,'ann@example.com')
 assert.match(made.set,/HttpOnly; SameSite=Lax/);assert.doesNotMatch(made.set,/Secure/)
 assert.match((await server.browser().post('login',person('ann@example.com'),{'X-Forwarded-Proto':'https'})).set,/Secure/)
 assert.equal((await server.browser().post('signup',person('ann@example.com'))).status,409)
 // The same answer for a wrong password and an unknown address.
 const wrong=await server.browser().post('login',{email:'ann@example.com',password:'nope nope nope'}),unknown=await server.browser().post('login',{email:'who@example.com',password:words})
 assert.deepEqual([wrong.status,wrong.data],[unknown.status,unknown.data])
 // Another site cannot post, whatever it tries.
 assert.equal((await ann.post('logout',{},{'Sec-Fetch-Site':'cross-site'})).status,405)
 assert.equal((await ann.go('/account/logout',{method:'POST',headers:{'Content-Type':'text/plain'},body:'{}'})).status,405)
 const phone=server.browser();await ok(phone.post('login',person('ann@example.com')))
 assert.equal((await ann.post('password',{old:'wrong wrong wrong',password:'another good phrase'})).status,400)
 await ok(ann.post('password',{old:words,password:'another good phrase'}))
 assert.equal((await phone.state()).member,null,'other devices are signed out')
 assert.equal((await ann.state()).member.name,'Ann')
 await ok(ann.post('name',{name:'Annie'}))
 const copy=(await ann.go('/account/export')).data
 assert.equal(copy.account.name,'Annie');assert.doesNotMatch(JSON.stringify(copy),/scrypt/)
 // Nothing in the file gives a password or a sign-in away.
 const file=fs.readFileSync(server.data+'/members/members.db','latin1')
 assert.ok(!file.includes('another good phrase')&&!file.includes(ann.cookie.split('=')[1]))
 assert.equal((await ann.post('delete',{old:words})).status,400)
 await ok(ann.post('delete',{old:'another good phrase'}))
 assert.equal((await ann.state()).member,null)
 assert.equal((await ann.post('login',{email:'ann@example.com',password:'another good phrase'})).status,401)
 await ok(ann.post('signup',person('ann@example.com')))
 await server.stop()
})

test('guessing passwords is stopped',async()=>{
 const server=await start(),ann=server.browser()
 await ok(ann.post('signup',person('ann@example.com')))
 const codes=[]
 for(let i=0;i<11;i++)codes.push((await server.browser().post('login',{email:'ann@example.com',password:'guess number '+i})).status)
 assert.deepEqual([codes[9],codes[10]],[401,429])
 assert.equal((await server.browser().post('login',person('ann@example.com'))).status,429)
 await server.stop()
})

test('codes work once, for five tries and a short time',async()=>{
 let t=Date.now()
 const m=createMembers(folder(),{now:()=>t}),ann=await m.signUp(person('ann@example.com'))
 let code=m.newCode(ann.id,'verify')
 assert.ok(!m.useCode(ann.id,'reset',code)&&m.useCode(ann.id,'verify',' '+code+' ')&&!m.useCode(ann.id,'verify',code))
 code=m.newCode(ann.id,'verify')
 for(let i=0;i<5;i++)assert.ok(!m.useCode(ann.id,'verify','x'))
 assert.ok(!m.useCode(ann.id,'verify',code))
 code=m.newCode(ann.id,'verify');t+=16*60000
 assert.ok(!m.useCode(ann.id,'verify',code))
 const token=m.startSession(ann.id)
 assert.equal(m.session(token).id,ann.id);t+=91*86400000;assert.equal(m.session(token),null)
 m.close()
})

test('the control room can be read while a race runs on a track of its own',async()=>{
 const server=await start(folder()),alex=server.owner('alex'),race=await seat(server,null,'room=cup&mode=race&name=Ann')
 race.send({race:{car:3}});race.send({race:{setup:[0,0,0,0]}});race.send({race:{ready:true}})
 assert.ok(await race.until(m=>m.course>4),'the first race is on a track that nobody can buy')
 const {rooms}=await ok(alex.get('live'));assert.equal(rooms.length,1);assert.match(rooms[0].course,/Grand Prix/);assert.equal(rooms[0].drivers.length,1)
 assert.equal((await ok(alex.get('overview'))).playing,1)
 race.close();await server.stop()
})
test('the control room is for the owner and those let in',async()=>{
 const server=await start(folder())
 assert.equal((await fetch('http://127.0.0.1:'+server.admin+'/api/overview')).status,403,'nobody without a Home Assistant name')
 const alex=server.owner('alex'),sam=server.owner('sam')
 await ok(alex.get('overview'))
 assert.equal((await sam.get('members')).status,403);assert.equal((await sam.get('members.csv')).status,403)
 assert.equal((await sam.post('mode',{mode:'on'})).status,403);assert.equal((await sam.post('staff',{id:'sam',allow:true})).status,403)
 await ok(alex.post('staff',{id:'sam',allow:true}))
 await ok(sam.get('overview'));assert.equal((await sam.post('staff',{id:'alex',allow:false})).status,400)
 // The players' port has none of it.
 for(const route of ['/admin.html','/admin.js','/admin.cjs','/api/overview','/members.cjs'])assert.equal((await fetch(server.url+route)).status,404,route)
 await server.stop()
 const shut=await start(folder(),{RC_ADMIN_FROM:'172.30.32.2'})
 assert.equal((await shut.owner().get('overview')).status,403,'only through Home Assistant')
 await shut.stop()
})

test('testers see locks first, and the server holds them',async()=>{
 const server=await start(),alex=server.owner(),ann=server.browser(),bob=server.browser()
 await ok(ann.post('signup',person('ann@example.com')));await ok(bob.post('signup',person('bob@example.com','Bob')))
 const [a,b]=['ann@','bob@'].map(q=>alex.get('members?q='+q)),annId=(await ok(a)).list[0].id;assert.equal((await ok(b)).total,1)
 // Rules that keep the free game whole.
 for(const [key,state] of [['vehicle:tall-order','paid'],['vehicle:summit-01','paid'],['course:kitchen','paid'],['course:backyard','hidden'],['x','paid']])assert.equal((await alex.post('content',{key,state})).status,400,key)
 for(const key of ['vehicle:whirligust-88','course:backyard'])await ok(alex.post('content',{key,state:'paid'}))
 for(const id of ['swift-a1','balsa-biplane'])await ok(alex.post('content',{key:'vehicle:'+id,state:'paid'}))
 assert.match((await alex.post('content',{key:'vehicle:paper-plane',state:'paid'})).data.error,/Flight Cup needs/)
 assert.equal((await alex.post('mode',{mode:'test'})).status,400,'first a pack')
 assert.equal((await alex.post('pack',{name:'Rally',price:0,items:['vehicle:whirligust-88']})).status,400)
 await ok(alex.post('pack',{name:'Rally',about:'Go sideways',price:499,active:true,items:['vehicle:whirligust-88','course:backyard','vehicle:swift-a1','vehicle:balsa-biplane']}))
 assert.deepEqual((await bob.state()).locked,[],'prepared, but still off')
 await ok(alex.post('mode',{mode:'test'}))
 assert.match((await alex.post('mode',{mode:'on'})).data.error,/connect stripe/)
 const card=(await ok(alex.get('member?id='+annId)))
 const seatA=await seat(server,ann,'room=both'),seatB=await seat(server,bob,'room=both')
 await ok(alex.post('edit',{...card,tester:true}))
 assert.ok(await seatA.until(m=>m.account),'told while playing')
 assert.equal((await ann.state()).locked.length,4);assert.deepEqual((await bob.state()).locked,[])
 seatB.drive(7,5);assert.ok(await seatB.until(m=>Array.isArray(m)&&m.some(r=>r[18]===7)))
 seatA.drive(7,9);seatA.drive(13,3)
 assert.ok(await seatB.until(m=>Array.isArray(m)&&m.some(r=>r[1]===3)));assert.ok(!seatB.got.some(m=>Array.isArray(m)&&m.some(r=>r[1]===9)),'a locked car stays out')
 seatA.send({course:4});assert.match((await seatA.until(m=>m.notice)).notice,/Backyard is locked/)
 seatA.send({course:2});assert.ok(await seatA.until(m=>m.course===2))
 const own=await seat(server,ann,'room=mine&course=4');assert.equal(own.room.course,1);own.close()
 // Races: a locked car cannot be picked, the others can.
 const race=await seat(server,ann,'room=cup&mode=race')
 const mine=async()=>{await new Promise(r=>setTimeout(r,150));return race.got.findLast(m=>m.race).race.drivers.find(d=>!d.bot).car}
 assert.equal(await mine(),3);race.send({race:{car:7}});assert.equal(await mine(),3);race.send({race:{car:6}});assert.equal(await mine(),6)
 race.close()
 // A gift opens it, also on the running connection.
 const packs=(await ok(alex.get('packs'))).packs.filter(p=>p.active)
 await ok(alex.post('give',{id:annId,pack:packs[0].id}))
 assert.deepEqual((await ann.state()).locked,[])
 seatA.drive(7,11);assert.ok(await seatB.until(m=>Array.isArray(m)&&m.some(r=>r[1]===11)))
 // Something added later belongs to those who have the pack.
 await ok(alex.post('content',{key:'vehicle:apex-27',state:'paid'}))
 assert.deepEqual((await ann.state()).locked,['vehicle:apex-27'])
 await ok(alex.post('pack',{...packs[0],items:['vehicle:apex-27']}))
 assert.deepEqual((await ann.state()).locked,[],'and nothing is taken away')
 const {owns}=await ok(alex.get('member?id='+annId))
 await ok(alex.post('takeBack',{id:annId,grant:owns[0].id}));assert.equal((await ann.state()).locked.length,5)
 // Hidden is for everyone, whatever the locks say.
 await ok(alex.post('content',{key:'vehicle:nettlewasp-200',state:'hidden'}));assert.deepEqual((await bob.state()).hidden,['vehicle:nettlewasp-200'])
 // Signing in while connected: the pass ties this connection to the account.
 const guest=await seat(server,null,'room=late');guest.drive(7,21);assert.ok(await guest.until(m=>Array.isArray(m)&&m[0]?.[1]===21))
 guest.send({pass:(await ann.state()).pass});guest.drive(7,22);guest.drive(13,23)
 assert.ok(await guest.until(m=>Array.isArray(m)&&m[0]?.[1]===23));assert.ok(!guest.got.some(m=>Array.isArray(m)&&m[0]?.[1]===22))
 for(const s of [seatA,seatB,guest])s.close()
 // A blocked member is out at once.
 await ok(alex.post('edit',{...card,blocked:true}));assert.equal((await ann.state()).member,null);assert.equal((await ann.post('login',person('ann@example.com'))).status,403)
 assert.ok((await ok(alex.get('log'))).list.length>8)
 await server.stop()
})

test('a reset code from the owner lets a member back in',async()=>{
 const server=await start(),alex=server.owner(),ann=server.browser()
 await ok(ann.post('signup',person('ann@example.com')))
 const {id}=(await ok(alex.get('members'))).list[0],{code}=await ok(alex.post('resetCode',{id})),fresh=server.browser()
 assert.equal((await fresh.post('reset',{email:'ann@example.com',code:'BBBBBBBBBB',password:'a brand new phrase'})).status,400)
 assert.equal((await ok(fresh.post('reset',{email:'ann@example.com',code:code.toLowerCase(),password:'a brand new phrase'}))).member.verified,false)
 assert.equal((await ann.state()).member,null)
 assert.equal((await fresh.post('reset',{email:'ann@example.com',code,password:'yet another phrase'})).status,400,'only once')
 await server.stop()
})

test('buying, refunds and practice money',async()=>{
 const pay=await stripe(),data=folder(),secret='whsec_test'
 let server=await start(data,{STRIPE_API:pay.url,RC_STRIPE_KEY:'sk_test_abc',RC_STRIPE_WEBHOOK_SECRET:secret})
 const alex=server.owner(),ann=server.browser(),bob=server.browser()
 await ok(ann.post('signup',person('ann@example.com')));await ok(bob.post('signup',person('bob@example.com','Bob')))
 await ok(alex.post('content',{key:'vehicle:apex-27',state:'paid'}))
 await ok(alex.post('pack',{name:'Drift',about:'',price:499,active:true,items:['vehicle:apex-27']}))
 await ok(alex.post('settings',{address:'https://play.example.com/some/page'}))
 await ok(alex.post('mode',{mode:'test'}))
 const card=await ok(alex.get('member?id='+(await ok(alex.get('members?q=ann@'))).list[0].id))
 await ok(alex.post('edit',{...card,tester:true}))
 const pack=(await ann.state()).store.packs[0].id
 assert.equal((await server.browser().post('buy',{pack})).status,401);assert.equal((await bob.post('buy',{pack})).status,400,'not on sale to others')
 const {url}=await ok(ann.post('buy',{pack}));assert.equal((await ok(ann.post('buy',{pack}))).url,url,'a second press opens the same page')
 const {form,key}=pay.seen.find(s=>s.form.mode)
 assert.equal(key,'Bearer sk_test_abc')
 assert.deepEqual([form['line_items[0][price_data][unit_amount]'],form['line_items[0][price_data][currency]'],form['managed_payments[enabled]'],form.customer_email],['499','usd','true','ann@example.com'])
 const purchase=form.client_reference_id;assert.equal(form.success_url,'https://play.example.com/?bought='+purchase)
 assert.equal((await ok(ann.post('confirm',{purchase}))).status,'pending');assert.equal((await ann.state()).locked.length,1,'coming back is not paying')
 assert.equal((await bob.post('confirm',{purchase})).status,404)
 pay.pay('cs_1')
 // Stripe's message only counts when it is signed.
 const hook=(body,sign=secret,at=Math.floor(Date.now()/1000))=>fetch(server.url+'/stripe/webhook',{method:'POST',headers:{'Stripe-Signature':'t='+at+',v1='+createHmac('sha256',sign).update(at+'.'+body).digest('hex')},body})
 const paid=JSON.stringify({type:'checkout.session.completed',data:{object:{id:'cs_1'}}})
 assert.equal((await hook(paid,'whsec_wrong')).status,400);assert.equal((await hook(paid,secret,1000)).status,400);assert.equal((await ann.state()).locked.length,1)
 assert.equal((await hook(paid)).status,200);assert.equal((await hook(paid)).status,200)
 let state=await ann.state();assert.deepEqual([state.locked,state.store.packs[0].owned],[[],true]);assert.equal((await ann.post('buy',{pack})).status,400)
 let sales=await ok(alex.get('sales'));assert.equal(sales.list.length,1);assert.deepEqual([sales.list[0].amount,sales.list[0].tax,sales.list[0].live],[540,41,false])
 assert.equal((await ok(alex.get('overview'))).total.n,0,'practice money is not income')
 // A practice purchase is worth nothing to someone who is not a tester.
 await ok(alex.post('edit',{...card,tester:false}));assert.deepEqual((await ok(alex.get('member?id='+card.id))).owns[0].practice,true)
 await ok(alex.post('edit',{...card,tester:true}))
 await ok(alex.post('refund',{id:purchase}));assert.equal((await ann.state()).locked.length,1);assert.equal((await alex.post('refund',{id:purchase})).status,400)
 await server.stop()

 // The real thing: a live key, everything on the list done.
 server=await start(data,{STRIPE_API:pay.url,RC_STRIPE_KEY:'rk_live_abc',RC_MAIL_HOST:'localhost',RC_MAIL_FROM:'game@example.com'})
 const boss=server.owner()
 await ok(boss.post('settings',{owner:'Alex',contact:'help@example.com'}));await ok(boss.post('settings',{termsReviewed:true}));assert.equal((await boss.post('mode',{mode:'on'})).status,400)
 await ok(boss.post('settings',{rightsReviewed:true}));await ok(boss.post('mode',{mode:'on'}))
 assert.equal((await server.browser().state()).locked.length,1,'also for guests');assert.ok((await server.browser().state()).store.open)
 const cat=server.browser();await ok(cat.post('login',person('bob@example.com')))
 assert.equal((await cat.post('buy',{pack})).status,403,'first the email')
 const bobCard=await ok(boss.get('member?id='+(await ok(boss.get('members?q=bob@'))).list[0].id));await ok(boss.post('edit',{...bobCard,verified:true}))
 await ok(cat.post('buy',{pack}));pay.pay('cs_2')
 const live=pay.seen.findLast(s=>s.form.mode).form.client_reference_id
 assert.equal((await ok(cat.post('confirm',{purchase:live}))).status,'paid');assert.deepEqual((await cat.state()).locked,[])
 assert.equal((await ok(boss.get('overview'))).total.total,499)
 // Deleting an account keeps the sale without the person.
 await ok(boss.post('remove',{id:bobCard.id}))
 sales=await ok(boss.get('sales'));assert.equal(sales.list.find(s=>s.id===live).who,'Deleted account');assert.ok(!(await boss.raw('members.csv')).includes('bob@'))
 await server.stop();pay.close()
})

test('refunds made in Stripe are found without a message, and unpaid checkouts settle',async()=>{
 const pay=await stripe(),dir=folder(),{createPayments}=await (async()=>{process.env.STRIPE_API=pay.url;return require('../ridgeline/app/payments.cjs')})(),{createAccounts}=require('../ridgeline/app/account.cjs')
 let t=Date.now()
 const m=createMembers(dir,{now:()=>t}),payments=createPayments({key:'sk_live_x'}),accounts=createAccounts({members:m,mail:{ready:false},payments}),ann=await m.signUp(person('ann@example.com'))
 m.setState('vehicle:apex-27','paid');m.savePack({name:'Drift',price:499,items:['vehicle:apex-27'],active:true})
 const p=m.newPurchase(ann,m.packs.find(p=>p.active),true),c=await payments.checkout({purchase:p,email:ann.email,address:'https://x.example',managed:false});m.attach(p.id,c.session,c.url)
 await accounts.sweep();assert.equal(m.owned(ann).keys.size,0)
 pay.pay(c.session);await accounts.sweep();assert.equal(m.owned(ann).keys.size,1)
 pay.payments.get('pi_'+c.session).disputed=true
 m.run('UPDATE purchases SET checked=0');await accounts.sweep()
 assert.equal(m.purchase(p.id).status,'disputed');assert.equal(m.owned(ann).keys.size,0)
 m.close();pay.close()
})

test('a damaged file is put back from the last copy',async()=>{
 const dir=folder();let m=createMembers(dir)
 await m.signUp(person('ann@example.com'));m.tidy();m.close()
 fs.writeFileSync(dir+'/members.db','not a database at all, sorry'.repeat(500))
 m=createMembers(dir);assert.ok(m.ok);assert.ok(m.byEmail('ann@example.com'));m.close()
})

test('an emailed code is enough to join, come back and leave',async()=>{
 const mail=await mailbox(),server=await start(folder(),mail.env),ann=server.browser(),email='ann@example.com'
 assert.equal((await ann.post('enter',{email:'nope'})).status,400)
 await ok(ann.post('enter',{email}));const code=mail.codes.get(email);assert.match(code,/^\d{6}$/)
 assert.equal((await ann.post('redeem',{email,code:code==='000000'?'111111':'000000'})).status,400)
 const {ticket}=await ok(ann.post('redeem',{email,code}))
 assert.match(ticket,/^[A-Z]{10}$/);assert.equal((await ann.state()).member,null,'no account before the name')
 assert.equal((await ann.post('redeem',{email,code})).status,400,'a code works once')
 assert.equal((await ann.post('join',{email,ticket,name:'Ann',year:new Date().getFullYear()-9})).status,403)
 assert.equal((await ann.post('join',{email:'other@example.com',ticket,name:'Ann',year:1990})).status,400,'only for the address that got the code')
 const made=await ok(ann.post('join',{email,ticket,name:'Ann',year:1990}))
 assert.deepEqual([made.member.name,made.member.verified,made.member.password],['Ann',true,false])
 // A second device signs in with a code and needs nothing else.
 const phone=server.browser();await ok(phone.post('enter',{email}))
 assert.equal((await ok(phone.post('redeem',{email,code:mail.codes.get(email)}))).member.name,'Ann')
 // No password can open it, not even an empty one.
 for(const password of ['',null,'null',words])assert.equal((await server.browser().post('login',{email,password})).status,401)
 // Leaving takes a code of its own.
 assert.equal((await ann.post('delete',{old:''})).status,400)
 await ok(ann.post('sure'));await ok(ann.post('delete',{code:mail.codes.get(email)}));assert.equal((await phone.state()).member,null)
 await server.stop();mail.close()
})

test('a player name belongs to one member',async()=>{
 const server=await start(),ann=server.browser(),bob=server.browser(),alex=server.owner()
 await ok(ann.post('signup',person('ann@example.com','Dusty Otter')))
 assert.equal((await bob.post('signup',person('bob@example.com','dusty  OTTER'))).status,409)
 await ok(bob.post('signup',person('bob@example.com','Bob')));assert.equal((await bob.post('name',{name:'Dusty Otter'})).status,409)
 const free=async(b,name)=>(await b.go('/name.json?name='+encodeURIComponent(name))).data.free
 assert.deepEqual([await free(bob,'DUSTY otter'),await free(ann,'Dusty Otter'),await free(bob,'Someone')],[false,true,true])
 // A guest under that name gets another one, and is told. The member keeps it.
 const guest=await seat(server,null,'room=n&driver=Dusty%20Otter'),own=await seat(server,ann,'room=n&driver=Dusty%20Otter')
 assert.match((await guest.until(m=>m.notice)).notice,/A member has the name Dusty Otter/)
 const names=Object.values((await own.until(m=>m.names&&Object.keys(m.names).length===2)).names)
 assert.equal(names.filter(n=>n==='Dusty Otter').length,1);assert.ok(names.every(n=>n.length<=16))
 // Signing in on the open connection gives the name back.
 guest.send({pass:(await ann.state()).pass});assert.ok(await own.until(m=>m.names&&Object.values(m.names).every(n=>n==='Dusty Otter')))
 guest.close();own.close()
 const card=(await ok(alex.get('members?q=bob@'))).list[0]
 assert.equal((await alex.post('edit',{...card,name:'Dusty Otter'})).status,400)
 // It is free again once the account is gone.
 await ok(ann.post('delete',{old:words}));await ok(bob.post('name',{name:'Dusty Otter'}))
 await server.stop()
})

const events=(await import('../ridgeline/app/trials.js')).events,{createSync}=await import('../ridgeline/app/sync.js'),{MAX_VALUE,merge}=await import('../ridgeline/app/saves.js')
const lapOf=(time,event=events[0],extra={})=>JSON.stringify({version:event.version,time,splits:[1],build:[0],...extra})
function device(b,values={}){
 const map=new Map(Object.entries(values)),store={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)}
 return {map,store,saves:createSync({store,async post(action,body){const r=await b.post(action,body);if(r.status!==200)throw Error(r.data?.error);return r.data}})}
}
test('builds, best times and settings follow an account',async()=>{
 const server=await start(),ann=server.browser(),bob=server.browser(),id='trial:'+events[0].id+':apex-27',other='trial:'+events[1].id+':apex-27'
 const a='a'.repeat(32),b='b'.repeat(32),long='x'.repeat(50000)
 const {member}=await ok(ann.post('signup',person('ann@example.com')))
 const pc=device(ann,{driverId:a,'build:apex-27':'[1]',[id]:lapOf(60,events[0],{path:long}),volume:'.5','ridgeline.level':'high'})
 assert.equal((await pc.saves.run(member.id)).size,0);assert.ok(!pc.saves.changed())
 // A phone that was used before: its slower time and its build give way, its new things are added.
 const phoneB=server.browser();await ok(phoneB.post('login',person('ann@example.com')))
 const phone=device(phoneB,{driverId:b,timesSent:'{}','build:apex-27':'[2]','build:summit-01':'[3]',[id]:lapOf(70,events[0],{path:long}),[other]:lapOf(40,events[1])})
 const got=await phone.saves.run(member.id)
 assert.deepEqual([...got].sort(),['build:apex-27','driverId',id].sort())
 assert.deepEqual([phone.map.get('driverId'),phone.map.get('build:apex-27'),JSON.parse(phone.map.get(id)).time,phone.map.has('timesSent'),phone.map.has('volume')],[a,'[1]',60,false,false])
 assert.deepEqual([...await pc.saves.run(member.id)].sort(),['build:summit-01',other].sort());assert.equal(JSON.parse(pc.map.get(id)).path,long,'the driven path stays')
 // Later changes win, a slower time never does.
 phone.map.set('build:apex-27','[9]');phone.map.set(id,lapOf(65));assert.ok(phone.saves.changed())
 await phone.saves.run(member.id);assert.equal(JSON.parse(phone.map.get(id)).time,60)
 await pc.saves.run(member.id);assert.equal(pc.map.get('build:apex-27'),'[9]')
 // Changed while the answer is on its way: the newer value stays and goes next.
 pc.map.set('rig','summit-01');const slow=pc.saves.run(member.id);pc.map.set('rig','apex-27');await slow
 assert.equal(pc.map.get('rig'),'apex-27');assert.ok(pc.saves.changed());await pc.saves.run(member.id);await phone.saves.run(member.id);assert.equal(phone.map.get('rig'),'apex-27')
 // A time from a page or a server with another layout never pushes out one that counts.
 const gone=JSON.stringify({...JSON.parse(lapOf(20)),version:1}),older=JSON.stringify({...JSON.parse(lapOf(30)),version:2})
 for(const fresh of [true,false]){assert.equal(merge(id,gone,lapOf(50),fresh),lapOf(50));assert.equal(merge(id,lapOf(50),gone,fresh),lapOf(50));assert.equal(merge(id,gone,older,fresh),older)}
 {
   const store=device(ann,{[id]:lapOf(50)}),behind=createSync({store:store.store,post:async()=>({saved:{rev:9,items:{[id]:gone}}})})
   await behind.run('someone');assert.equal(JSON.parse(store.map.get(id)).time,50)
 }
 // Someone else signs in on this device and takes nothing along.
 const bobs=(await ok(bob.post('signup',person('bob@example.com','Bob')))).member,shared=device(bob,Object.fromEntries(pc.map))
 await shared.saves.run(bobs.id);assert.ok(!shared.map.has(id)&&!shared.map.has('build:apex-27'));assert.equal(shared.map.get('volume'),'.5')
 // Junk is not kept.
 const junk=(await ok(ann.post('save',{since:0,items:{evil:'1','build:x':'y'.repeat(MAX_VALUE+1),driverId:'zz',[id]:'{"time":-1}','build:ok':'[4]'}}))).saved
 const copy=(await ann.go('/account/export')).data.saved
 assert.ok(junk&&copy['build:ok']&&!copy.evil&&!copy['build:x']&&copy.driverId===a)
 assert.equal((await server.browser().post('save',{since:0,items:{}})).status,401)
 await server.stop()
})

test('a guest preview shows locks, gifts and the members’ leaderboard',async()=>{
 const server=await start(),alex=server.owner(),ann=server.browser()
 // The packs of the plan wait as drafts, and only once.
 const packs=(await ok(alex.get('packs'))).packs;for(const name of ['Sky Pack','Track Pack','Everything Pack'])assert.equal(packs.filter(p=>p.name===name&&!p.active).length,1)
 await ok(alex.post('removePack',{id:packs[0].id}))
 await ok(alex.post('plan'));await ok(alex.post('pack',{...packs.find(p=>p.name==='Everything Pack'),items:(await ok(alex.get('content'))).items.filter(i=>i.state==='paid').map(i=>i.key),active:true}))
 const preview=headers=>({headers:{Cookie:'rc_preview=1',...headers}})
 const look=async()=>(await fetch(server.url+'/account.json',preview())).json()
 assert.deepEqual([(await look()).locked,(await look()).live],[[],false],'nothing while locks are off')
 await ok(alex.post('mode',{mode:'test'}))
 const guest=await look();assert.ok(guest.preview&&guest.live&&guest.perks.includes('course:red-rock')&&guest.locked.includes('vehicle:swift-a1')&&guest.locked.includes('course:red-rock'))
 assert.deepEqual([(await server.browser().state()).locked,(await server.browser().state()).live],[[],false],'only for who asks')
 assert.match((await fetch(server.url+'/?preview=guest')).headers.get('set-cookie'),/rc_preview=1/)
 // Times: a guest keeps them, a member shares them.
 const event=events[0],lap={event:event.id,version:event.version,vehicle:'apex-27',time:99,splits:event.gates.slice(1).map((_,i)=>i+1),build:[],path:null,player:'c'.repeat(32),name:'Cat'}
 const send=(headers,body=lap)=>fetch(server.url+'/times',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}).then(r=>r.status)
 const board=async cookie=>(await fetch(server.url+'/times.json?course='+event.course,{headers:{Cookie:cookie}})).json()
 assert.equal(await send({Cookie:'rc_preview=1'}),403);assert.equal((await board('rc_preview=1')).closed,true)
 await ok(ann.post('signup',person('ann@example.com','Cat')))
 const both=ann.cookie+'; rc_preview=1';assert.equal(await send({Cookie:both}),204)
 const seen=await board(both);assert.equal(seen.closed,false);assert.equal(seen.boards[event.id][0].name,'Cat')
 const member=await (await fetch(server.url+'/account.json',{headers:{Cookie:both}})).json();assert.ok(!member.locked.includes('course:red-rock')&&member.locked.includes('vehicle:swift-a1')&&!member.perks.length)
 // Without locks a guest still shares, but not under a member's name.
 assert.equal(await send({},{...lap,player:'d'.repeat(32),time:98}),204);assert.equal((await board('')).boards[event.id][0].name,'Cat ddd')
 // Times from before joining move to the account's own seat, the faster one stays.
 await ok(ann.post('save',{since:0,items:{driverId:'c'.repeat(32)}}));await ok(ann.post('save',{since:0,was:'d'.repeat(32),items:{driverId:'d'.repeat(32)}}))
 const rows=(await ok(alex.get('times'))).list;assert.deepEqual(rows.map(r=>[r.player[0],r.time,r.name]),[['c',98,'Cat']])
 await server.stop()
 const again=await start(server.data),after=(await ok(again.owner().get('packs'))).packs;assert.ok(!after.some(p=>p.name===packs[0].name),'a removed draft stays away')
 await again.stop()
})
