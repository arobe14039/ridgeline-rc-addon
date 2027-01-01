// From the home screen to a drive together: one hosts, a friend types the code of four
// letters, the host changes the map and both arrive, and one leaves. Set SHOTS to keep pictures.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[]
 async function open(name,options){
   const context=await b.newContext({reducedMotion:'reduce',...options}),page=await context.newPage()
   page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(name+': '+e.stack))
   await page.addInitScript(name=>{localStorage.driverName??=name;localStorage.quality??='low'},name)
   await page.route('**/game.js',async r=>{const q=await r.fetch();await r.fulfill({response:q,body:(await q.text())+'\nwindow.see=()=>({course,others:others.size,host:host===id,code:lobbyCode,home:home.active,open:panel.open,arriving:!!arrival});window.open_=show'})})
   await page.goto(url);await page.waitForFunction(()=>window.see&&!document.body.classList.contains('loading'))
   return page
 }
 const until=(page,f,arg)=>page.waitForFunction(f,arg,{polling:200}),shot=(page,name)=>process.env.SHOTS&&page.screenshot({path:process.env.SHOTS+'/together-'+name+'.png'})
 try{
   const [ann,bob]=await Promise.all([open('Ann',{viewport:{width:800,height:450}}),open('Bob',{viewport:{width:390,height:700},hasTouch:true,isMobile:true})])
   await ann.click('#hfriends');await ann.click('#hostFriends')
   await until(ann,()=>!see().home&&!see().arriving&&see().code)
   const {code,host}=await ann.evaluate(()=>see());assert.match(code,/^[A-Z]{4}$/);assert.ok(host)
   await ann.evaluate(()=>open_('friends'));assert.equal((await ann.textContent('#lobbyCode')).replace(/\s/g,''),code);await shot(ann,'host');await ann.keyboard.press('Escape')
   // A wrong code says so, the right one joins.
   await bob.tap('#hfriends')
   const type=async text=>{for(const c of text)await bob.evaluate(c=>document.querySelector('.letterPad [data-key='+c+']').click(),c)}
   await type('AEIU');await bob.click('#joinCode');await until(bob,()=>/AEIU/.test(document.querySelector('#panel [role=status]').textContent));await shot(bob,'wrong')
   for(let i=0;i<4;i++)await bob.evaluate(()=>document.querySelector('[data-key=erase]').click())
   await type(code);await bob.click('#joinCode')
   await until(bob,()=>!see().home&&!see().arriving&&see().others===1);await until(ann,()=>see().others===1)
   assert.equal((await bob.evaluate(()=>see())).host,false)
   // The host picks the other map, everybody comes along.
   await ann.evaluate(()=>open_('map'));await ann.click('.mapCard:not([aria-pressed=true])')
   for(const page of [ann,bob])await until(page,()=>see().course===3&&!see().arriving&&see().others===1)
   await shot(ann,'proving');await shot(bob,'proving-phone')
   await bob.evaluate(()=>open_('friends'));await bob.click('#leaveDrive');await bob.click('#leaveDrive')
   await until(ann,()=>see().others===0)
   assert.deepEqual(errors,[]);console.log('Hosting, joining by code, changing the map together and leaving passed')
 }catch(e){for(const [i,c] of b.contexts().entries())if(process.env.SHOTS)await c.pages()[0]?.screenshot({path:process.env.SHOTS+'/together-stop-'+i+'.png'}).catch(()=>{});console.error(errors);throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
