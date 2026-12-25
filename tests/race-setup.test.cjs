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
       '\nwindow.parts=()=>[racing.setup,sim.model.drive.high]'
     await route.fulfill({response,body})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?mode=race&room=garage-'+Date.now())
   await page.click('[data-key=split]')
   const right=page.frameLocator('#copilot')
   await right.locator('.rcars').waitFor()
   const seats=[page,right]
   for(const seat of seats){
     await seat.locator('[data-key=car6]').click()
     assert.ok(await seat.locator('.rgo').isDisabled())
     assert.equal(await seat.locator('.rstats div').count(),3)
   }
   for(const width of [1280,1024,1600]){
     await page.setViewportSize({width,height:720})
     for(const seat of seats){
       const box=await seat.locator('#raceStage').boundingBox()
       for(const key of ['.rconfirm','.rstats','.rchoice','.rgo']){
         const r=await seat.locator(key).boundingBox()
         assert.ok(r.x>=box.x-1&&r.x+r.width<=box.x+box.width+1,key+JSON.stringify(r))
       }
     }
   }
   for(const [i,seat] of seats.entries()){
     await seat.locator(i?'[data-key=prev]':'[data-key=next]').click()
     for(let j=0;j<3;j++){
       assert.ok(await seat.locator('.rgo').isDisabled())
       await seat.locator('.rconfirm').click()
     }
     await seat.locator('.rgo').click()
   }
   await page.waitForSelector('#raceStage',{state:'hidden'})
   const [a,b]=await Promise.all(seats.map(seat=>seat.locator('body').evaluate(()=>window.parts())))
   assert.deepEqual(a[0],[1,0,0])
   assert.deepEqual(b[0],[2,0,0])
   assert.ok(a[1]<b[1])
   assert.deepEqual(errors,[])
   console.log('Split race setup passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
