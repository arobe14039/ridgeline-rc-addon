// One browser, two independent race builds on the same chassis.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 // Controls that are off the screen, too small, or on top of each other.
 const problems=seat=>seat.locator('body').evaluate(async()=>{
   await new Promise(r=>setTimeout(r,400))
   const out=[],box=e=>e.getBoundingClientRect(),s=box(document.querySelector('#builder')),all=[...document.querySelectorAll('.bhead h2,.bpart,.btrade,.bstats,.breel,.bfoot button')]
   for(const e of all){const r=box(e);if(r.left<s.left-.5||r.top<s.top-.5||r.right>s.right+.5||r.bottom>s.bottom+.5)out.push(e.className+e.textContent.slice(0,12)+' is off screen')}
   for(const e of document.querySelectorAll('.bfoot button')){const r=box(e);if(r.width<44||r.height<44)out.push(e.textContent+' is small')}
   for(const [i,a] of all.entries())for(const b of all.slice(i+1)){const p=box(a),q=box(b);if(p.right-q.left>1&&q.right-p.left>1&&p.bottom-q.top>1&&q.bottom-p.top>1)out.push(a.className+' covers '+b.className+b.textContent.slice(0,12))}
   const v=box(document.querySelector('.bview'));if(v.width<s.width*.35||v.height<110)out.push('no room for the car: '+v.width+'x'+v.height)
   return out
 })
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const errors=[],only=process.argv[2]
   // One part alone with: node tests/race-setup.test.cjs split, or phone
   if(only!=='phone'){
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
   page.setDefaultTimeout(90000)
   await page.addInitScript(()=>{localStorage.driverName='Alex'})
   await page.route('**/game.js',async route=>{
     const response=await route.fetch()
     const body=(await response.text()).replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+
       '\nwindow.parts=()=>[racing.setup,sim.model.drive.high];window.worn=()=>[car,...others.values()].map(r=>r.race?.now).filter(Boolean).map(String).sort()'
     await route.fulfill({response,body})
   })
   // The stage is left undrawn here: two of them are slow without a graphics card.
   await page.route('**/builder.js*',async route=>{
     const response=await route.fetch(),body=(await response.text()).replace('gl.render(scene,cam)','0')
     await route.fulfill({response,body})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?mode=race&room=garage-'+Date.now())
   await page.click('[data-key=split]')
   const right=page.frameLocator('#copilot')
   await right.locator('.rcars').waitFor()
   const seats=[page,right]
   const step=async(seat,reel,by)=>{for(let i=0;i<by;i++)await seat.locator('#builder [data-key=down'+reel+']').click()}
   for(const seat of seats){
     // Until a car is picked, that is the only thing the lobby asks for.
     assert.equal(await seat.locator('.rsteps [aria-current]').textContent(),'1Pick a car')
     assert.equal(await seat.locator('.rcars [aria-pressed=true]').count(),0,'no car looks picked')
     assert.match(await seat.locator('.rlist .mine').textContent(),/Picking a car/)
     await seat.locator('.rgo').click()
     assert.ok(await seat.locator('body').evaluate(()=>document.activeElement.matches('.rcars button')),'the button leads to the cars')
     await seat.locator('[data-key=car6]').click();await seat.locator('#builder').waitFor()
     assert.equal(await seat.locator('.breel').count(),4)
     assert.equal(await seat.locator('.bcard').count(),9+3*6)
     assert.equal(await seat.locator('.bstats>div').count(),3)
     assert.equal(await seat.locator('.rsteps [aria-current]').textContent(),'2Customize')
     assert.equal(await seat.locator('[data-key=go]').count(),0,'not ready before the car is built')
   }
   // Everything fits on every shape of screen, whole or halved.
   for(const [width,height] of [[1280,720],[1024,768],[1600,720],[844,390]]){
     await page.setViewportSize({width,height})
     for(const seat of seats)assert.deepEqual(await problems(seat),[],width+' halved')
   }
   await page.setViewportSize({width:1280,height:720})
   // Each half turns its own reels.
   await step(page,1,1);await step(right,1,5);await step(right,3,2)
   assert.equal(await page.locator('.bpart').textContent(),'Gold mesh slicks')
   for(const seat of seats)await seat.locator('.bgo').click()
   for(const seat of seats){await seat.locator('.rbuilt').waitFor();assert.equal(await seat.locator('.rsteps [aria-current]').textContent(),'3Ready up');assert.ok(await seat.locator('[data-key=go]').isEnabled())}
   // Going back to the builder keeps the parts, and has to be locked in again.
   await page.locator('.rbuilt [data-key=parts]').click();await page.locator('#builder').waitFor()
   assert.equal(await page.locator('[data-key=go]').count(),0)
   await step(page,2,1);await page.locator('.bgo').click();await page.locator('.rbuilt').waitFor()
   for(const seat of seats)await seat.locator('.rgo').click()
   await page.waitForSelector('#raceStage',{state:'hidden'})
   const [a,b]=await Promise.all(seats.map(seat=>seat.locator('body').evaluate(()=>window.parts())))
   assert.deepEqual(a[0],[0,1,1,0])
   assert.deepEqual(b[0],[0,5,0,2])
   assert.notEqual(a[1],b[1])
   // Each player sees both builds, among the computer drivers' own.
   for(const seat of seats)assert.ok(await seat.locator('body').evaluate(async()=>{
     for(let i=0;i<600;i++){const all=window.worn();if(all.includes('0,1,1,0')&&all.includes('0,5,0,2'))return true;await new Promise(r=>setTimeout(r,100))}
     throw Error('worn: '+window.worn().join(' | '))
   }))
   await page.close()
   }
   if(only!=='split'){
   // Phones and tablets, with the touch targets a thumb needs.
   const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
   phone.setDefaultTimeout(90000);phone.on('pageerror',e=>errors.push(e.message))
   await phone.addInitScript(()=>{localStorage.driverName='Alex'})
   await phone.goto((process.env.GAME_URL||'http://localhost:3000')+'/?mode=race&room=garage-phone-'+Date.now())
   for(const car of [6,7]){
     await phone.tap('[data-key=car'+car+']');await phone.waitForSelector('#builder')
     for(const [width,height] of [[390,844],[320,568],[844,390],[667,375],[820,1180],[1180,820]]){
       await phone.setViewportSize({width,height});assert.deepEqual(await problems(phone),[],width+'x'+height)
     }
     await phone.tap('#builder [data-key=back]');await phone.waitForSelector('.rcars')
   }
   }
   assert.deepEqual(errors,[])
   console.log('Race builder passed',only??'')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
