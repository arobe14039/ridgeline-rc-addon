// Blocking and reporting in the menu: with the keyboard's focus kept, and undone again.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',shots=process.env.SHOTS
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],room='block'+Date.now()
 async function open(name){
   const context=await b.newContext({viewport:{width:844,height:390}})
   await context.addInitScript(n=>{localStorage.driverName??=n;localStorage.graphics='low'},name)
   const page=await context.newPage();page.setDefaultTimeout(45000)
   page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
   await page.route('**/game.js',async r=>{const s=await r.fetch();await r.fulfill({response:s,body:(await s.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+90)};window.ready=()=>{tick();return !joining&&!arrival}`})})
   await page.goto(url+'/?course=1&room='+room);await page.waitForFunction(()=>window.ready?.());return page
 }
 // The second one is a guest, so nobody is sent away.
 const host=await open('Waffle'),guest=await open('Tea')
 const row=(page,name)=>page.locator('#drivers .seat',{hasText:name}),tool=(page,name)=>page.locator('#friend').getByRole('button',{name,exact:true})
 const friends=async page=>{await page.click('#menu');await page.click('#tab-friends')}
 await friends(guest);await row(guest,'Waffle').click()
 assert.equal(await guest.evaluate(()=>document.activeElement.dataset.uid!==undefined),true,'the selection stays on the friend')
 assert.equal(await guest.locator('#friend button').evaluateAll(all=>all.every(e=>e.getBoundingClientRect().height>=44)),true)
 if(shots){await row(guest,'Waffle').scrollIntoViewIfNeeded();await guest.screenshot({path:shots+'/block.png'})}
 await tool(guest,'Mute').click();assert.match(await row(guest,'Waffle').textContent(),/muted/)
 await tool(guest,'Report').click();await tool(guest,'Back').click();assert.equal(await tool(guest,'Block').count(),1)
 await tool(guest,'Report').click();await tool(guest,'Bad driving').click()
 await guest.locator('#blocked').waitFor();assert.match(await row(guest,'Waffle').textContent(),/Blocked/)
 assert.equal(await guest.evaluate(()=>JSON.parse(localStorage.blocked).length),1)
 await guest.click('#blocked');await guest.click('#blocked');await guest.locator('#blocked').waitFor({state:'detached'})
 console.log('Block, report and unblock work')
 // The host blocks: the other one is out at once.
 await friends(host);await row(host,'Tea').click()
 await tool(host,'Block').click();await host.locator('#friend').getByRole('button',{name:/Press again/}).click()
 await guest.waitForURL(u=>!u.search.includes(room));console.log('The host keeps a blocked player out')
 assert.deepEqual(errors,[]);await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
