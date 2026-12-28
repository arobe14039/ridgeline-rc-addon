// Create a race from the home screen, then join it by its short code from
// a phone, a desktop and a controller. Also a wrong code and a full room.
// Set SHOTS to a folder to keep screenshots.
const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[]
 async function open(name,options={},pad=false){
   const page=await (await b.newContext({viewport:{width:1280,height:720},...options})).newPage()
   page.setDefaultTimeout(60000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(([n,pad])=>{
     localStorage.driverName=n
     if(!pad)return
     window.pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
     navigator.getGamepads=()=>[window.pad]
   },[name,pad])
   // Frames advance without drawing, which is slow in a test.
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+'\nwindow.tick=()=>frame(last+1000/60);if(!'+pad+')setInterval(tick,30)'})
   })
   await page.goto(url)
   await page.waitForFunction(()=>window.tick)
   await page.waitForFunction(()=>(tick(),!document.body.classList.contains('loading')))
   return page
 }
 const shot=(page,name)=>process.env.SHOTS&&page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
 const press=(page,button)=>page.evaluate(i=>{pad.buttons[i].pressed=true;tick();pad.buttons[i].pressed=false;tick()},button)
 const racers=(page,n)=>page.waitForFunction(n=>document.querySelectorAll('.rlist li').length===n,n)
 // Nothing on the panel may be cut off sideways, and buttons fit a thumb.
 const fits=async(page,label)=>assert.deepEqual(await page.evaluate(()=>{
   const out=[],box=document.querySelector('#hpanel')
   if(box.scrollWidth>box.clientWidth+1)out.push('scrolls sideways')
   for(const e of box.querySelectorAll('button,input')){
     if(!e.offsetParent)continue
     const r=e.getBoundingClientRect()
     if(r.left<0||r.right>innerWidth+.5)out.push(e.textContent+' is off screen')
     if(r.height<44)out.push(e.textContent+' is small')
   }
   return out
 }),[],label)
 // The code and every button of the lobby stay on screen.
 const lobby=async(page,label)=>assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.rcode,.rhead button')].filter(e=>{
   const r=e.getBoundingClientRect()
   return r.left<0||r.right>document.documentElement.clientWidth+.5||r.top<0||r.height<44
 }).map(e=>e.textContent)),[],label)
 const sockets=[]
 try{
 const phone={...devices['iPhone 13'],defaultBrowserType:undefined}
 const ann=await open('Ann',phone)
 await ann.tap('#hrace');await fits(ann,'race choice');await shot(ann,'phone-choice')
 await ann.tap('#hracenew')
 await ann.waitForSelector('.rcode b')
 const code=await ann.textContent('.rcode b')
 assert.match(code,/^[A-Z]{4}$/)
 assert.equal(new URL(ann.url()).searchParams.get('room'),code)
 await racers(ann,1)
 for(const width of [320,360,390]){await ann.setViewportSize({width,height:700});await lobby(ann,'phone lobby '+width)}
 await shot(ann,'phone-lobby')

 // Lower case, wrong first, then right: it joins on the fourth letter.
 const bob=await open('Bob')
 await bob.click('#hrace');await bob.click('#hracejoin');await fits(bob,'code entry')
 await bob.keyboard.type('aeiu')
 await bob.waitForFunction(()=>/No lobby has the code AEIU/.test(document.querySelector('#hraceError').textContent))
 await shot(bob,'desktop-wrong')
 assert.ok(await bob.isVisible('#home'))
 await bob.keyboard.type(code.toLowerCase())
 await bob.waitForSelector('.rcode b')
 assert.equal(await bob.textContent('.rcode b'),code)
 await racers(ann,2);await racers(bob,2);await lobby(bob,'desktop lobby');await shot(bob,'desktop-lobby')

 // Only the D-pad and A, from the home screen to the race.
 const cat=await open('Cat',{},true)
 await cat.evaluate(()=>document.querySelector('#hrace').focus())
 await press(cat,0);await press(cat,15);await press(cat,0)
 assert.ok(await cat.isVisible('#hkeys'))
 const keys='BCDFGHJKLMNPQRSTVWXZ'
 let at=0
 for(const letter of code){
   const to=keys.indexOf(letter)
   for(;Math.floor(at/7)<Math.floor(to/7);at+=7)await press(cat,13)
   for(;Math.floor(at/7)>Math.floor(to/7);at-=7)await press(cat,12)
   for(;at<to;at++)await press(cat,15)
   for(;at>to;at--)await press(cat,14)
   if(letter===code[3]&&await cat.inputValue('#hracecode')===code.slice(0,3)){await fits(cat,'controller keys');await shot(cat,'pad-keys')}
   await press(cat,0)
 }
 await cat.waitForFunction(()=>{tick();return document.querySelector('.rcode b')})
 await racers(ann,3)

 // B goes back one step at a time.
 const dan=await open('Dan',{},true)
 await dan.evaluate(()=>document.querySelector('#hrace').focus())
 await press(dan,0);await press(dan,15);await press(dan,0);await press(dan,1)
 assert.ok(await dan.isVisible('#hracenew'));await press(dan,1)
 assert.equal(await dan.isVisible('#hpanel'),false)

 // Free roam lobbies have a code too: at the top of the Online tab, for a
 // private lobby and for the open session, and it works from Join with a code.
 const fay=await open('Fay')
 await fay.click('[data-view=create]');await fay.click('#hvisible [data-value="0"]');await fay.click('#hcourse [data-value="4"]');await fay.click('#hcreate .hgo')
 const lobbyCode=async page=>{
   await page.waitForFunction(()=>{tick();return document.querySelector('#players').textContent.includes('ONLINE')})
   await page.click('#menu');await page.click('[data-tab=online]')
   const text=await page.textContent('#lobbyCode b')
   assert.match(text,/^[A-Z]{4}$/)
   assert.ok(await page.evaluate(()=>{const top=s=>document.querySelector(s).getBoundingClientRect().top,pane=document.querySelector('[data-pane=online]');return pane.firstChild.contains(document.querySelector('#lobbyCode'))&&top('#lobbyCode')<=top('#boards')+40}))
   return text
 }
 const roam=await lobbyCode(fay);await shot(fay,'desktop-online')
 assert.equal(new URL(fay.url()).searchParams.get('room'),roam)
 const gus=await open('Gus',phone)
 await gus.tap('[data-view=code]');await fits(gus,'join with a code');await shot(gus,'phone-join');await gus.fill('#hracecode',roam.toLowerCase())
 assert.equal(await lobbyCode(gus),roam);await shot(gus,'phone-online')
 assert.equal(await gus.evaluate(()=>document.body.classList.contains('race')),false)
 await gus.waitForFunction(()=>(tick(),document.querySelector('#title').textContent==='The Backyard'))
 const hal=await open('Hal');await hal.click('#hquick')
 const open1=await lobbyCode(hal)
 const ivy=await open('Ivy',{},true)
 await ivy.evaluate(()=>document.querySelector('[data-view=code]').focus())
 await press(ivy,0);assert.ok(await ivy.isVisible('#hkeys'));await press(ivy,1);assert.equal(await ivy.isVisible('#hpanel'),false)
 await press(ivy,0);await ivy.evaluate(code=>{for(const l of code)[...document.querySelectorAll('#hkeys button')].find(b=>b.textContent===l).click()},open1)
 assert.equal(await lobbyCode(ivy),open1)
 await hal.waitForFunction(()=>(tick(),/2/.test(document.querySelector('#players').textContent)))
 for(const p of [fay,gus,hal,ivy])await p.close()

 // Eight seats taken: the ninth is told so and stays on the home screen.
 for(let i=0;i<5;i++)sockets.push(new (require('../ridgeline/app/node_modules/ws'))(url.replace('http','ws')+'/play?mode=race&room='+code))
 await racers(ann,8)
 const eve=await open('Eve',{viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 await eve.tap('#hrace');await fits(eve,'sideways phone choice');await eve.tap('#hracejoin');await eve.fill('#hracecode',code)
 await eve.waitForFunction(()=>/full/.test(document.querySelector('#hraceError').textContent))
 await fits(eve,'sideways phone');await shot(eve,'phone-full')
 for(const s of sockets.splice(0))s.close()
 await racers(ann,3)
 // The older pane takes a race code as well, and so does a pasted invite here.
 await eve.evaluate(link=>{const i=document.querySelector('#hracecode');i.value=link;i.dispatchEvent(new Event('input'));document.querySelector('#hracego').requestSubmit()},ann.url())
 await eve.waitForSelector('.rcode b');await racers(ann,4);await lobby(eve,'sideways lobby');await shot(eve,'phone-side-lobby')
 assert.deepEqual(errors,[])
 console.log('Race codes: create, wrong, join, controller, full and pasted link passed')
 }finally{for(const s of sockets)s.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
