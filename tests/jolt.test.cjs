const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage()
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',req=>requests.push(req.url()))
 await page.route('**/game.js',async route=>{
   const response=await route.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+
   `\nwindow.driveState=()=>[sim.wheels.every(w=>Number.isFinite(w.hubSpeed)),sim.model.id,sim.p.z,sim.wheels.map(w=>w.length)]
     window.testFrames=n=>{for(let i=0;i<n;i++)frame(last+20)}`
   await route.fulfill({response,body})
 })
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=jolt')
 await page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 await page.click('#menu')
 assert.equal(await page.locator('#driveEngine,#jolt').count(),0)
 assert.ok(await page.evaluate(()=>driveState()[0]))
 await page.click('#close')
 await page.keyboard.down('w')
 await page.evaluate(()=>testFrames(55))
 await page.keyboard.up('w')
 assert.ok((await page.evaluate(()=>driveState()[2]))< -1)
 await page.reload()
 await page.waitForFunction(()=>window.driveState?.()[0]&&document.querySelector('#players').textContent.includes('ONLINE'))
 for(const [name,id] of [[/Mud Newt/,'thistlejack'],[/Apex 27/,'apex-27'],[/Hay Bale/,'whirligust-88']]){
   await page.click('#menu')
   await page.click('[data-tab=vehicle]')
   await page.getByRole('button',{name}).first().click()
   await page.evaluate(()=>testFrames(80))
   assert.ok(await page.evaluate(()=>driveState()[0]&&driveState()[3].every(Number.isFinite)))
   if(id!=='whirligust-88')assert.equal(await page.evaluate(()=>driveState()[1]),id)
 }
 assert.deepEqual(errors,[])
 assert.ok(requests.some(r=>r.includes('jolt-1.')))
 console.log('Jolt startup, driving, reload, and vehicle switching passed')
 }finally{await b.close()}
})()
