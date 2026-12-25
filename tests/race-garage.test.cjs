// One browser, two independent race builds on the same chassis.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   const errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
   page.setDefaultTimeout(90000)
   await page.addInitScript(()=>{localStorage.driverName='Alex'})
   await page.route('**/game.js',async route=>{
     const response=await route.fetch()
     const body=(await response.text()).replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+
       '\nwindow.parts=()=>sim.model.settings'
     await route.fulfill({response,body})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?mode=race&room=garage-'+Date.now())
   await page.click('[data-key=split]')
   const right=page.frameLocator('#copilot')
   await right.locator('.rcustom').waitFor()
   const seats=[page,right]
   for(const seat of seats){
     await seat.locator('[data-key=car6]').click()
     await seat.locator('.rcustom').click()
     await seat.locator('#gstage canvas').waitFor()
     assert.equal(await seat.locator('#glist button:visible').filter({hasText:'Motor'}).count(),0)
     assert.equal(await seat.locator('#gsave').textContent(),'Apply & return')
   }
   for(const width of [1280,1024,1600]){
     await page.setViewportSize({width,height:720})
     for(const seat of seats){
       const box=await seat.locator('#garage').boundingBox()
       assert.ok(box.width<=width/2+1)
       for(const key of ['#gsave','#gstats','#glist','#gstage','#goptions']){
         const r=await seat.locator(key).boundingBox()
         assert.ok(r.width>=100&&r.x>=box.x-1&&r.x+r.width<=box.x+box.width+1&&r.y+r.height<=721,key+JSON.stringify(r))
       }
     }
   }
   for(const [i,seat] of seats.entries()){
     await seat.locator('#gchoices button').nth(i+1).click()
     await seat.locator('#gsave').click()
     await seat.locator('.rcustom').waitFor()
     assert.equal(await seat.locator('body').evaluate(()=>window.parts()[0]),i+1)
   }
   await page.click('.rcustom')
   await page.click('#greset')
   await page.click('#gcancel')
   assert.equal(await page.evaluate(()=>window.parts()[0]),1)
   assert.deepEqual(errors,[])
   console.log('Split race garage passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
