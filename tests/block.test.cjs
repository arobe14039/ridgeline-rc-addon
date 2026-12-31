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
 await guest.click('#online');const row=guest.locator('#drivers li',{hasText:'Waffle'})
 await row.getByRole('button',{name:'Block or report'}).click()
 assert.equal(await guest.evaluate(()=>document.activeElement.textContent),'Block')
 assert.equal(await row.locator('button').evaluateAll(all=>all.every(e=>e.getBoundingClientRect().height>=44)),true)
 if(shots){await row.scrollIntoViewIfNeeded();await guest.screenshot({path:shots+'/block.png'})}
 await row.getByRole('button',{name:'Cancel'}).click();assert.equal(await row.getByRole('button',{name:'Mute'}).count(),1)
 await row.getByRole('button',{name:'Block or report'}).click();await row.getByRole('button',{name:'Report bad driving'}).click()
 await guest.locator('#blocked li',{hasText:'Waffle'}).waitFor();assert.match(await row.textContent(),/Blocked/)
 if(shots){await guest.locator('#blocked').scrollIntoViewIfNeeded();await guest.screenshot({path:shots+'/blocked.png'})}
 assert.equal(await guest.evaluate(()=>JSON.parse(localStorage.blocked).length),1)
 await guest.locator('#blocked button').click();await row.getByRole('button',{name:'Mute'}).waitFor();assert.equal(await guest.locator('#blocked').count(),0)
 console.log('Block, report and unblock work')
 // The host blocks: the other one is out at once.
 await host.click('#online');const other=host.locator('#drivers li',{hasText:'Tea'})
 await other.getByRole('button',{name:'Block or report'}).click();await other.getByRole('button',{name:'Block',exact:true}).click()
 await guest.waitForURL(u=>!u.search.includes(room));console.log('The host keeps a blocked player out')
 assert.deepEqual(errors,[]);await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
