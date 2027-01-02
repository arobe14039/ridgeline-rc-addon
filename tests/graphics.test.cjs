const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
   const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2})
   page.setDefaultTimeout(90000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/game.js',async route=>{
     const response=await route.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','')+`
      window.graphicsState=()=>[gl.domElement.width,gl.domElement.height,gl.shadowMap.enabled,window.trailTarget?.width??1]
      window.parse=parse;Object.defineProperties(window,{scene:{get:()=>scene},quality:{get:()=>quality}})
      window.sampleRate=fps=>{sampleStart=0;for(let i=0;i<=fps*3;i++)adaptResolution(1000+i*1000/fps)}
      window.draw=()=>{frame(last+16);return [gl.info.render.calls,gl.info.render.triangles]}`
     await route.fulfill({response,body})
   })
   await page.route('**/render.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('function resize(){','window.trailTarget=target;function resize(){')})})
   await page.addInitScript(()=>{localStorage['ridgeline.level']??='high'})
   const state=()=>page.evaluate(()=>graphicsState())
   // Epic's 4K picture of the Kitchen takes more memory than a test machine has.
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=graphics&course=3')
   await page.waitForFunction(()=>window.graphicsState!==undefined)
   // The old reduced setting maps to Low, and unknown values to High.
   assert.deepEqual(await page.evaluate(()=>['laptop','ultra','medium',null,'toString'].map(parse)),['low','ultra','medium','high','high'])
   const near=async(w,h,shadows)=>{
     const [width,height,on]=await state()
     assert.ok(Math.abs(width-w)<=1&&Math.abs(height-h)<=1,width+' x '+height+' instead of '+w+' x '+h)
     assert.equal(on,shadows)
   }
   const draws=async()=>assert.ok((await page.evaluate(()=>draw())).every(n=>n>0))
   const settings=async()=>{await page.click('#menu');await page.click('[data-tab=settings]');await page.click('[data-part=Picture]')}
   const pick=async name=>{await settings();await page.click('#panel [data-graphics='+name+']');assert.equal(await page.getAttribute('#panel [data-graphics='+name+']','aria-pressed'),'true');await page.click('#close')}
   await near(3072,1728,true)
   await pick('ultra')
   await near(3840,2160,true)
   // Auto measures the device. This computer draws in software, so Auto is Low.
   await pick('auto')
   await near(960,540,false)
   await settings();assert.match(await page.textContent('#graphicsNote'),/Now on Low/);await page.click('#close')
   await pick('low')
   await near(960,540,false)
   await page.evaluate(()=>sampleRate(20))
   await near(840,472,false)
   await page.evaluate(()=>{for(let i=0;i<8;i++)sampleRate(60)})
   await near(960,540,false)
   await pick('medium')
   await near(1600,900,true)
   await page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
   await page.reload()
   await page.waitForFunction(()=>window.graphicsState&&document.querySelector('#players').textContent.includes('ONLINE'))
   await near(1600,900,true)
   await page.setViewportSize({width:640,height:360})
   await page.waitForFunction(()=>graphicsState()[0]===640)
   await draws();assert.equal((await state())[3],1)
   await page.click('#menu')
   await page.click('[data-tab=settings]')
   for(const [name,width,shadows,post] of [['low',480,false,false],['high',1024,true,true],['ultra',1280,true,true],['medium',640,true,false],['low',480,false,false]]){
     await page.click('#panel [data-graphics='+name+']')
     assert.equal(await page.getAttribute('#panel [data-graphics='+name+']','aria-pressed'),'true')
     assert.equal(await page.locator('#panel [data-graphics][aria-pressed=true]').count(),1)
     await draws()
     const [w,,on,buffer]=await state()
     assert.deepEqual([w,on,buffer],[width,shadows,post?width:1],name)
     // Scenery drops to simple shading on Low and gets its own materials back.
     assert.equal(await page.evaluate(()=>scene.userData.scenery.every(([mesh,material])=>(mesh.material===material)!==quality.simple)),true)
   }
   await page.click('#close')
   await page.keyboard.press('F8')
   await draws()
   assert.equal((await state())[0],640)
   assert.deepEqual(errors,[])
   console.log('Graphics presets, adaptive resolution, persistence and live rendering passed')
 }finally{await browser.close()}
})()
