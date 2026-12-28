// Sign-in, locks and the shop in a real browser. Needs a server with an empty data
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
 // The home screen says that nobody is signed in, and leads to a new account.
 await go('');await page.waitForFunction(()=>!document.body.classList.contains('loading'));assert.match(await page.textContent('#haccount p'),/You are not signed in/);await shot('home-guest')
 await page.click('#hsignin');assert.match(await page.textContent('#account'),/Forgot password/);await page.click('#accountClose');await page.click('#hjoin')
 await page.fill('#account [name=email]','ann@example.com');await page.fill('#account [name=password]','purple tractor sings');await page.fill('#account [name=year]','1990')
 await shot('sign-up');await page.click('#account .go');await page.waitForFunction(()=>probe.account.member?.name==='Tester')
 assert.match(await page.textContent('#haccount p'),/TesterSigned in/);assert.equal(await page.isVisible('#hjoin'),false);await shot('home-member')
 await page.click('#hme');assert.match(await page.textContent('#account'),/ann@example.com/);await page.click('text=Change player name');await page.fill('#driverName','Ann');await page.click('#driverSave');await page.waitForFunction(()=>document.querySelector('#haccount b').textContent==='Ann'&&probe.account.member.name==='Ann')
 await page.click('#homeSettings');assert.match(await page.textContent('#accountRow'),/ann@example.com/)
 await go('?room=accounts');await page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 await page.evaluate(()=>probe.choose(3));assert.equal(await page.evaluate(()=>probe.selection),3,'free until the locks are on')
 const {list:[{id}]}=await owner('members')
 await owner('mode',{mode:'test'});await owner('edit',{...await owner('member?id='+id),tester:true})
 await page.waitForFunction(()=>probe.account.locked('vehicle',3)&&probe.selection===13)
 await page.evaluate(()=>probe.choose(3));assert.equal(await page.evaluate(()=>probe.selection),13,'cannot be picked while it is locked')
 // Not in the lists, only in the shop.
 const shown=selector=>page.$$eval(selector,list=>list.filter(b=>b.getClientRects().length).map(b=>b.textContent).join('|'))
 await page.evaluate(()=>probe.show('vehicle'));assert.doesNotMatch(await shown('#vehicles button'),/Apex 27/);assert.match(await shown('#vehicles button'),/Tall Order/)
 assert.match(await shown('.pane .lead button'),/Shop.*Apex 27/);await shot('vehicles')
 await page.evaluate(()=>probe.show('course'));assert.doesNotMatch(await shown('#courses button'),/Backyard/);assert.match(await shown('#courseShop button'),/The Backyard/);await shot('courses')
 await page.click('#courseShop button');assert.match(await page.textContent('#account'),/Weekend pack\$4\.99.*Apex 27.*The Backyard/)
 await page.waitForFunction(()=>[...document.querySelectorAll('#account .pack img')].every(i=>i.complete&&i.naturalWidth));await shot('shop')
 assert.ok(await page.evaluate(()=>{const d=document.querySelector('#account');return d.scrollWidth<=d.clientWidth}),'the shop fits');
 // A controller reaches the buttons in the shop, and B closes it.
 const reached=await page.evaluate(()=>{const seen=new Set();document.querySelector('#account .pack button').focus();for(let i=0;i<8;i++){seen.add(document.activeElement.textContent);probe.account.pad(()=>false,0,1)}probe.account.pad(b=>b===1,0,0);return [...seen].join('|')+'|'+probe.account.open})
 assert.match(reached,/Buy Weekend pack.*Close\|false/);await page.evaluate(()=>probe.account.show('shop'));await page.click('#accountClose')
 await go('?room=accountsrace&mode=race');await page.waitForSelector('.rcars button');assert.doesNotMatch(await shown('.rcars button'),/Apex 27/);await shot('race')
 await go('');await page.waitForFunction(()=>!document.body.classList.contains('loading'));await page.waitForTimeout(1200);await shot('home')
 // Six ways on fit every screen.
 const was=page.viewportSize()
 for(const [width,height] of [[320,568],[360,640],[390,700],[568,320],[667,375],[844,390],[1024,600],[1280,680],[1920,1080]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(150)
   assert.ok(await page.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect(),menu=box('#hmenu');return box('#homeShop').height>=43.5&&menu.top>=box('.hbrand').bottom-4&&!(box('#haccount').bottom>menu.top+1&&box('#haccount').left<menu.right-1)&&menu.bottom<=box('#homeSettings').top+4}),'home with a shop at '+width+' by '+height)
 }
 await page.setViewportSize(was)
 await page.click('[data-view=create]');assert.doesNotMatch(await shown('#hcourse button'),/Backyard/)
 await page.click('#hback');await page.click('#homeShop');assert.ok(await page.evaluate(()=>probe.account.open));await page.click('#accountClose')
 // Given or bought, it joins the lists. The rest stays in the shop.
 await owner('give',{id,item:'vehicle:apex-27'});await page.evaluate(()=>probe.account.reload())
 assert.equal(await page.evaluate(()=>probe.account.locked('vehicle',3)),false)
 await go('?room=accounts');await page.evaluate(()=>probe.show('vehicle'));assert.match(await shown('#vehicles button'),/Apex 27/);assert.equal(await shown('.pane[data-pane=vehicle] .lead button'),'')
 // Signed out while testing: no shop, and everything is free.
 await page.context().clearCookies();await go('');assert.equal(await page.isVisible('#homeShop'),false)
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
