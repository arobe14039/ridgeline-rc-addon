const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage()
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',req=>requests.push(req.url()))
 await page.route('**/game.js',async route=>{
   const response=await route.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replace('if(selection||course)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+
   `\nwindow.driveState=()=>[!!chassis,sim.model.id,sim.p.z,sim.wheels.map(w=>w.length)]
     window.testFrames=n=>{
     const results=[]
     for(let i=0;i<n;i++){
       frame(last+20)
       const group=scene.children.find(g=>g.children[0]?.isLineSegments&&g.children[1]?.isMesh)
       if(group)results.push(group.children[1].position.y-sim.p.y)
     }
     return results
   }`
   await route.fulfill({response,body})
 })
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=jolt')
 await page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 assert.ok(!requests.some(r=>r.includes('jolt-1.')))
 async function toggle(){
   await page.click('#menu');await page.click('#jolt')
   await page.waitForFunction(()=>!document.querySelector('#panel').open)
 }
 for(let i=0;i<2;i++){
   await toggle()
   const ys=await page.evaluate(()=>testFrames(110))
   assert.ok(ys[0]>2.6&&Math.min(...ys)>1.32&&Math.min(...ys)<1.5)
   assert.ok(Math.max(...ys.slice(32))>1.8)
   await toggle()
   assert.deepEqual(await page.evaluate(()=>testFrames(2)),[])
 }
 await page.click('#menu')
 await page.click('#driveEngine')
 await page.waitForFunction(()=>driveState()[0])
 await page.click('#diff0')
 await page.click('#diff0')
 await page.click('#diff1')
 await page.click('#close')
 await page.keyboard.down('w')
 await page.evaluate(()=>testFrames(55))
 await page.keyboard.up('w')
 assert.ok((await page.evaluate(()=>driveState()[2]))< -1)
 await page.reload()
 await page.waitForFunction(()=>window.driveState?.()[0]&&document.querySelector('#players').textContent.includes('ONLINE'))
 await page.click('#menu')
 assert.equal(await page.textContent('#diff0'),'Front diff · Open')
 assert.equal(await page.textContent('#diff1'),'Rear diff · Limited slip')
 await page.getByRole('button',{name:'1976 Jeep CJ-5'}).click()
 await page.evaluate(()=>testFrames(20))
 assert.equal(await page.evaluate(()=>driveState()[1]),'cj5-1976')
 await page.click('#garageBtn')
 await page.click('#gsave')
 await page.evaluate(()=>testFrames(20))
 assert.ok(await page.evaluate(()=>driveState()[0]&&driveState()[3].every(Number.isFinite)))
 await page.click('#menu')
 assert.equal(await page.textContent('#diff0'),'Front diff · Locked')
 await page.click('#driveEngine')
 assert.ok(await page.isHidden('#diff0'))
 assert.equal(await page.evaluate(()=>driveState()[0]),false)
 assert.deepEqual(errors,[])
 assert.ok(requests.some(r=>r.includes('jolt-1.')))
 console.log('Local WASM, drop, impact, rebound, restart, driving, reload, rig switching and Classic fallback passed')
 }finally{await b.close()}
})()
