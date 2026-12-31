// The evening in the Kitchen: the host chooses it in the menu, the guest sees it, and it is remembered.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',shots=process.env.SHOTS
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],context=await b.newContext({viewport:{width:844,height:390}})
 await context.addInitScript(()=>{localStorage.driverName??='Waffle'})
 async function open(room){
   const page=await context.newPage();page.setDefaultTimeout(60000)
   page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
   await page.route('**/game.js',async r=>{const s=await r.fetch();await r.fulfill({response:s,body:(await s.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+90)};window.ready=()=>{tick();return !joining&&!arrival};window.dusk=()=>stages[1].dusk.value;window.beams=()=>[stages[1].dusk.lamp.visible,stages[1].dusk.lamp.intensity>0,scene.children.some(o=>o.isSpotLight)]`})})
   await page.goto(url+'/?course=1&room='+room);await page.waitForFunction(()=>window.ready?.());return page
 }
 const name='dusk'+Date.now(),host=await open(name)
 assert.equal(await host.evaluate(()=>dusk()),0,'day at first')
 assert.deepEqual(await host.evaluate(()=>beams()),[false,false,true],'no headlights by day')
 await host.click('#menu');await host.getByRole('tab',{name:'Course'}).click();await host.locator('#light').scrollIntoViewIfNeeded()
 if(shots)await host.screenshot({path:shots+'/dusk-menu.png'})
 await host.click('#light');await host.waitForFunction(()=>{tick();return dusk()>0});await host.evaluate(()=>tick(8))
 const half=await host.evaluate(()=>dusk());assert.ok(half>.1&&half<.9,'it comes slowly')
 await host.evaluate(()=>tick(40));assert.equal(await host.evaluate(()=>dusk()),1)
 await host.waitForFunction(()=>{tick();return beams()[0]&&beams()[1]});console.log('Headlights are on')
 await host.close()
 const next=await open(name+'b');await next.waitForFunction(()=>{tick();return dusk()>0});console.log('Remembered for the next room')
 assert.deepEqual(errors,[]);await b.close();console.log('Evening passes')
})().catch(e=>{console.error(e);process.exit(1)})
