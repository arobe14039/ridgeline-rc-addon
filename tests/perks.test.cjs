// What guests and members see with locks on, in a real browser: invitations, joining
// with an emailed code, and builds that follow to a second device. Starts its own
// server. PHONE=1 uses a phone. SHOTS keeps screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {mailbox}=require('./mailbox.cjs')
const phone=process.env.PHONE==='1',port=phone?43960:43950,admin=port+1,url='http://localhost:'+port,app=path.join(__dirname,'../ridgeline/app')
const owner=(name,body)=>fetch('http://127.0.0.1:'+admin+'/api/'+name,{headers:{'X-Remote-User-Id':'test','Content-Type':'application/json'},...body&&{method:'POST',body:JSON.stringify(body)}}).then(async r=>{const data=await r.json();assert.ok(r.ok,data.error);return data})
;(async()=>{
 const mail=await mailbox(),server=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,...mail.env,PORT:port,RC_DATA:fs.mkdtempSync(path.join(os.tmpdir(),'rc-')),RC_ADMIN_PORT:admin,RC_ADMIN_FROM:'127.0.0.1'},stdio:['ignore','pipe','inherit']})
 process.on('exit',()=>server.kill())
 let text='';server.stdout.on('data',d=>text+=d);while(!/listening/.test(text))await once(server.stdout,'data')
 await owner('plan',{});const {packs}=await owner('packs')
 for(const p of packs.filter(p=>p.name!=='Everything Pack'))await owner('pack',{...p,active:true})
 await owner('mode',{mode:'test'})
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[]
 const device=async name=>{
   const page=await (await b.newContext({...phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}},deviceScaleFactor:process.env.SHOTS?2:1})).newPage()
   page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message))
   await page.addInitScript(name=>{try{localStorage.driverName??=name}catch{}},name)
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+'\nwindow.probe={show,choose,account,times,driver,builds,get selection(){return selection}}'})})
   return page
 }
 const go=async(page,query)=>{await page.goto(url+'/'+query);await page.waitForFunction(()=>window.probe)}
 const shot=(page,name)=>process.env.SHOTS&&page.screenshot({path:process.env.SHOTS+'/'+name+(phone?'-phone':'')+'.png'})
 const fits=page=>page.evaluate(()=>{const d=document.querySelector('#account'),r=d.getBoundingClientRect();return d.scrollWidth<=d.clientWidth&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})
 const one=await device('Dusty Otter')
 await go(one,'?preview=guest');await go(one,'?room=perks');await one.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 // Lists say what an account opens, and leave out what is not open.
 await one.evaluate(()=>probe.show('vehicle'));assert.match(await one.textContent('.pane[data-pane=vehicle]'),/Free with an account.*Balsa Biplane/);assert.doesNotMatch(await one.textContent('#vehicles'),/Balsa Biplane|Swift A1/);await shot(one,'vehicles')
 await one.evaluate(()=>probe.show('course'));assert.match(await one.textContent('#courseShop'),/Free with an account.*Red Rock Pass/)
 await one.evaluate(()=>probe.show('settings'));assert.match(await one.textContent('.pane[data-pane=settings]'),/Guest preview/)
 // A build, a best time and three races: each invites once.
 await one.click('#close')
 await one.evaluate(()=>{localStorage.setItem('build:tall-order',JSON.stringify(probe.builds[13].settings.map((v,i)=>i===0?3:v)));probe.account.invite('garage')})
 assert.match(await one.textContent('#account'),/Nice build!.*Balsa Biplane.*Red Rock Pass.*Make a free account.*Not now/);await one.waitForFunction(()=>[...document.querySelectorAll('#account img')].every(i=>i.complete&&i.naturalWidth));assert.ok(await fits(one));await shot(one,'invite')
 await one.click('text=Not now');await one.evaluate(()=>probe.account.invite('garage'));assert.equal(await one.evaluate(()=>probe.account.open),false,'asked once')
 await one.evaluate(()=>probe.account.invite('races'));await one.evaluate(()=>probe.account.hush());assert.equal(await one.evaluate(()=>probe.account.open),false,'a race that starts closes it')
 const event=await one.evaluate(async()=>{
   const {events}=await import(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports[Object.keys(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports).find(k=>k.endsWith('/trials.js'))])
   const e=events.find(e=>e.course===1),run={version:e.version,time:80,splits:e.gates.slice(1).map((_,i)=>i+1),build:[]}
   localStorage.setItem('trial:'+e.id+':tall-order',JSON.stringify(run));probe.times.finish(e.id,{...run,rows:null,vehicle:'tall-order'});return e.id
 })
 await one.waitForFunction(()=>probe.account.open);assert.match(await one.textContent('#account'),/top 3/)
 await one.click('text=Not now');await one.evaluate(()=>probe.show('online'));assert.match(await one.textContent('#boards'),/Dusty Otter.*Only on this device/);await shot(one,'online')
 assert.deepEqual((await (await fetch(url+'/times.json?course=1')).json()).boards[event],[])
 // Joining from there: email, code, name.
 await one.click('text=Join the leaderboard');await shot(one,'join-1');assert.ok(await fits(one))
 await one.fill('#account [name=email]','ann@example.com');await one.click('#account .go');await one.waitForSelector('#account [name=code]');await shot(one,'join-2')
 await one.fill('#account [name=code]',mail.codes.get('ann@example.com'));await one.click('#account .go');await one.waitForSelector('#account [name=year]')
 assert.equal(await one.inputValue('#account [name=name]'),'Dusty Otter');await one.fill('#account [name=year]','1990');assert.ok(await fits(one));await shot(one,'join-3');await one.click('#account .go')
 await one.waitForFunction(()=>probe.account.member?.name==='Dusty Otter'&&!probe.account.open)
 for(let i=0;i<50&&!(await (await fetch(url+'/times.json?course=1')).json()).boards[event].length;i++)await one.waitForTimeout(100)
 assert.equal((await (await fetch(url+'/times.json?course=1')).json()).boards[event][0].name,'Dusty Otter','the time from before counts')
 await one.evaluate(()=>probe.show('vehicle'));assert.match(await one.textContent('#vehicles'),/Balsa Biplane/)
 await one.evaluate(()=>probe.account.show('manage'));assert.ok(await fits(one));await shot(one,'account')
 // A second device: nobody else can take the name, and signing in brings the build.
 const two=await device('Gravel Goat');await go(two,'?preview=guest');await go(two,'?room=perks2');await two.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 await two.evaluate(()=>probe.driver.ask());await two.fill('#driverName','dusty otter');await two.click('#driverSave');await two.waitForFunction(()=>/A member has this name/.test(document.querySelector('#driverError').textContent));await two.click('#driverCancel')
 assert.equal(await two.evaluate(()=>probe.builds[13].settings[0]),0)
 await two.evaluate(()=>probe.account.show('signin'));await two.fill('#account [name=email]','ann@example.com');await two.click('#account .go');await two.waitForSelector('#account [name=code]')
 await two.fill('#account [name=code]',mail.codes.get('ann@example.com'));await two.click('#account .go')
 await two.waitForFunction(()=>probe.builds[13].settings[0]===3&&probe.driver.name==='Dusty Otter')
 assert.equal(await two.evaluate(()=>probe.driver.player),await one.evaluate(()=>probe.driver.player))
 // Signing out leaves the device as new.
 await two.evaluate(()=>probe.account.show('manage'));await Promise.all([two.waitForNavigation(),two.click('#account .go')]);await two.waitForFunction(()=>window.probe)
 assert.deepEqual(await two.evaluate(()=>[localStorage.getItem('build:tall-order'),probe.account.member]),[null,null])
 // The control room: the split, and how to look at it.
 const room=await b.newPage({viewport:{width:phone?390:1200,height:900},extraHTTPHeaders:{'X-Remote-User-Id':'test'}})
 room.on('pageerror',e=>errors.push(e.message));await room.goto('http://127.0.0.1:'+admin+'/');await room.waitForSelector('code');assert.match(await room.textContent('code'),/preview=guest/);await shot(room,'overview')
 await room.click('[data-tab=content]');await room.waitForSelector('.pick');assert.match(await room.textContent('main'),/suggested split.*Red Rock Pass/);assert.ok(await room.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot(room,'content')
 assert.deepEqual(errors,[]);await b.close();mail.close();server.kill();console.log('perks ok')
})().catch(e=>{console.error(e);process.exit(1)})
