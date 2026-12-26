// Sign-in, locks and offers in a real browser. Needs a server with an empty data
// folder, its control room on ADMIN_URL (RC_ADMIN_PORT, RC_ADMIN_FROM=127.0.0.1)
// and RC_STRIPE_KEY=sk_test_x. PHONE=1 uses a phone. SHOTS keeps screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',admin=process.env.ADMIN_URL||'http://127.0.0.1:4000'
const phone=process.env.PHONE==='1'
const owner=(name,body)=>fetch(admin+'/api/'+name,{headers:{'X-Remote-User-Id':'test','Content-Type':'application/json'},...body&&{method:'POST',body:JSON.stringify(body)}}).then(async r=>{const data=await r.json();assert.ok(r.ok,data.error);return data})
;(async()=>{
 await owner('content',{key:'vehicle:apex-27',state:'paid'});await owner('content',{key:'course:backyard',state:'paid'})
 await owner('pack',{name:'Weekend pack',about:'',price:499,active:true,items:['vehicle:apex-27','course:backyard']})
 await owner('settings',{address:url})
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[]
 const page=await (await b.newContext(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}})).newPage()
 page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{try{localStorage.driverName??='Tester'}catch{}})
 // Without drawing, this runs in seconds.
 await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+'\nwindow.probe={show,choose,account,get selection(){return selection}}'})})
 const go=async query=>{await page.goto(url+'/'+query);await page.waitForFunction(()=>window.probe)}
 const shot=name=>process.env.SHOTS&&page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
 await go('');await page.click('#homeSettings');await page.click('#accountRow');await page.click('text=Make an account')
 await page.fill('#account [name=email]','ann@example.com');await page.fill('#account [name=password]','purple tractor sings');await page.fill('#account [name=year]','1990')
 await shot('sign-up');await page.click('#account .go');await page.waitForFunction(()=>probe.account.member?.name==='Tester')
 assert.match(await page.textContent('#accountRow'),/ann@example.com/)
 await go('?room=accounts');await page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 await page.evaluate(()=>probe.choose(3));assert.equal(await page.evaluate(()=>probe.selection),3,'free until the locks are on')
 const {list:[{id}]}=await owner('members')
 await owner('mode',{mode:'test'});await owner('edit',{...await owner('member?id='+id),tester:true})
 await page.waitForFunction(()=>probe.account.locked('vehicle',3)&&probe.selection===0)
 await page.evaluate(()=>probe.choose(3));assert.ok(await page.evaluate(()=>probe.account.open&&probe.selection===0));await page.click('#accountClose')
 await page.evaluate(()=>probe.show('course'));await shot('courses');await page.click('#courses .locked')
 assert.match(await page.textContent('#account'),/Weekend pack\$4\.99/);await shot('offer');await page.click('#accountClose')
 await go('?room=accountsrace&mode=race');await page.waitForSelector('.rcars .locked');await shot('race')
 await go('');await page.waitForFunction(()=>!document.body.classList.contains('loading'));await page.click('[data-view=create]');await page.click('#hcourse .locked')
 assert.ok(await page.evaluate(()=>probe.account.open));await page.click('#accountClose')
 await owner('give',{id,item:'vehicle:apex-27'});await page.evaluate(()=>probe.account.reload())
 assert.equal(await page.evaluate(()=>probe.account.locked('vehicle',3)),false)
 // The control room fits its window on every page.
 const room=await b.newPage({viewport:{width:phone?390:1200,height:800},extraHTTPHeaders:{'X-Remote-User-Id':'test'}})
 room.on('pageerror',e=>errors.push(e.message))
 await room.goto(admin+'/');await room.waitForSelector('.switch')
 for(const tab of await room.$$eval('nav button',list=>list.map(b=>b.dataset.tab))){
   await room.click('[data-tab='+tab+']');await room.waitForSelector('[data-tab='+tab+'][aria-current=page]')
   assert.ok(await room.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab+' is too wide')
 }
 assert.deepEqual(errors,[]);await b.close();console.log('accounts ok')
})().catch(e=>{console.error(e);process.exit(1)})
