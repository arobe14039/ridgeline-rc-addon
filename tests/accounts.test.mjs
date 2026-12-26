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
const {catalog,keyOf}=require('../ridgeline/app/catalog.js')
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
let next=43100+Math.floor(Math.random()*800)*2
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
 s.on('message',d=>got.push(JSON.parse(d)))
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
 assert.equal(new Set(catalog.map(i=>i.key)).size,18)
 assert.equal(keyOf('vehicle',0),'vehicle:summit-01');assert.equal(keyOf('course',4),'course:backyard')
 for(const i of catalog)assert.ok(fs.existsSync(app+i.picture),i.picture)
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
 for(const [key,state] of [['vehicle:summit-01','paid'],['course:kitchen','paid'],['course:backyard','hidden'],['x','paid']])assert.equal((await alex.post('content',{key,state})).status,400,key)
 for(const key of ['vehicle:gymkhana-sti','course:backyard'])await ok(alex.post('content',{key,state:'paid'}))
 for(const id of ['swift-a1','balsa-biplane'])await ok(alex.post('content',{key:'vehicle:'+id,state:'paid'}))
 assert.match((await alex.post('content',{key:'vehicle:paper-plane',state:'paid'})).data.error,/Flight Cup needs/)
 assert.equal((await alex.post('mode',{mode:'test'})).status,400,'first a pack')
 assert.equal((await alex.post('pack',{name:'Rally',price:0,items:['vehicle:gymkhana-sti']})).status,400)
 await ok(alex.post('pack',{name:'Rally',about:'Go sideways',price:499,active:true,items:['vehicle:gymkhana-sti','course:backyard','vehicle:swift-a1','vehicle:balsa-biplane']}))
 assert.deepEqual((await bob.state()).locked,[],'prepared, but still off')
 await ok(alex.post('mode',{mode:'test'}))
 assert.match((await alex.post('mode',{mode:'on'})).data.error,/connect stripe/)
 const card=(await ok(alex.get('member?id='+annId)))
 const seatA=await seat(server,ann,'room=both'),seatB=await seat(server,bob,'room=both')
 await ok(alex.post('edit',{...card,tester:true}))
 assert.ok(await seatA.until(m=>m.account),'told while playing')
 assert.equal((await ann.state()).locked.length,4);assert.deepEqual((await bob.state()).locked,[])
 seatB.drive(7,5);assert.ok(await seatB.until(m=>Array.isArray(m)&&m.some(r=>r[18]===7)))
 seatA.drive(7,9);seatA.drive(0,3)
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
 const {packs}=await ok(alex.get('packs'))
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
 await ok(alex.post('content',{key:'vehicle:kdx200-1987',state:'hidden'}));assert.deepEqual((await bob.state()).hidden,['vehicle:kdx200-1987'])
 // Signing in while connected: the pass ties this connection to the account.
 const guest=await seat(server,null,'room=late');guest.drive(7,21);assert.ok(await guest.until(m=>Array.isArray(m)&&m[0]?.[1]===21))
 guest.send({pass:(await ann.state()).pass});guest.drive(7,22);guest.drive(0,23)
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
 await ok(ann.post('signup',person('ann@example.com')));await ok(bob.post('signup',person('bob@example.com')))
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
 const p=m.newPurchase(ann,m.packs[0],true),c=await payments.checkout({purchase:p,email:ann.email,address:'https://x.example',managed:false});m.attach(p.id,c.session,c.url)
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
