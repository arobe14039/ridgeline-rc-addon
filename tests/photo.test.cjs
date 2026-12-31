// Photo mode with keys, a controller and fingers: look, blur, camera, a saved picture, and the way back.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.env.GAME_URL||'http://localhost:3000',shots=process.env.SHOTS
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[]
 async function open(options){
   const page=await b.newPage(options)
   page.setDefaultTimeout(60000)
   page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
   await page.addInitScript(()=>{
     localStorage.driverName='Waffle';window.pads=[];navigator.getGamepads=()=>window.pads
     window.pad=(down=[],axes=[0,0,0,0])=>{pads=[{index:0,id:'pad',connected:true,mapping:'standard',axes,buttons:Array.from({length:17},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))}]}
   })
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+20)};window.ready=()=>{tick();return !joining&&!arrival}
window.at=()=>({on:photo.on,cam:cam.position.toArray(),fov:cam.fov,car:sim.p.toArray(),box:[bodyBox.min.toArray(),bodyBox.max.toArray()],size:[gl.domElement.width,gl.domElement.height],panel:panel.open})
window.dust=()=>{sim.v.x=6;tick(4)}`})
   })
   await page.goto(url+'/?room=photo'+Date.now()+'&course='+(process.env.COURSE||1)+(process.env.VEHICLE?'&vehicle='+process.env.VEHICLE:''))
   await page.waitForFunction(()=>window.ready?.())
   await page.evaluate(()=>tick(10))
   return page
 }
 const at=page=>page.evaluate(()=>{tick();return at()}),text=(page,id)=>page.textContent('#'+id+' b')
 const shot=async(page,name)=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
 const press=async(page,...down)=>{await page.evaluate(d=>{pad(d);tick();pad();tick()},down)}
 const size=file=>{const d=fs.readFileSync(file);for(let i=2;;){const m=d[i+1],n=d.readUInt16BE(i+2);if(m>=0xc0&&m<=0xc3)return[d.readUInt16BE(i+7),d.readUInt16BE(i+5)];i+=2+n}}
 const part=process.env.PART
 // Keys and mouse.
 if(part!=='phone'){
 const page=await open({viewport:{width:960,height:600},acceptDownloads:true})
 await page.evaluate(()=>dust())
 const before=await at(page)
 await page.keyboard.press('p')
 let now=await at(page);assert.ok(now.on,'P opens it');console.log('body',JSON.stringify(now.box))
 assert.ok(Math.hypot(...now.cam.map((v,i)=>v-before.cam[i]))<1.5,'starts where the camera was')
 await page.evaluate(()=>tick(20));const later=await at(page)
 assert.ok(Math.hypot(...later.car.map((v,i)=>v-now.car[i]))<.01,'alone the game stands still')
 await page.keyboard.down('ArrowRight');await page.evaluate(()=>tick(25));await page.keyboard.up('ArrowRight')
 await page.keyboard.press(']');await page.keyboard.press('=')
 now=await at(page);assert.ok(Math.hypot(...now.cam.map((v,i)=>v-later.cam[i]))>1,'arrows turn')
 assert.equal(await text(page,'photoStyle'),'Toy box');assert.ok(!await page.isVisible('#dash'))
 await page.mouse.move(400,300);await page.mouse.wheel(0,-900);await shot(page,'photo-desk')
 const saved=page.waitForEvent('download');await page.keyboard.press(' ');await page.evaluate(()=>tick())
 const file=await saved,path=shots?shots+'/photo.jpg':await file.path();if(shots)await file.saveAs(path)
 console.log('saved',file.suggestedFilename(),size(path),fs.statSync(path).size);assert.ok(size(path)[0]>=1920)
 assert.deepEqual((await at(page)).size,before.size,'the screen has its own size again')
 await page.keyboard.press('Escape');now=await at(page);assert.ok(!now.on&&!now.panel,'Esc only leaves photo mode');assert.equal(now.fov,before.fov);assert.ok(await page.isVisible('#dash'))
 // Controller, from the menu.
 await page.evaluate(()=>{pad();tick(2)});await press(page,9)
 await page.click('#photoMode');now=await at(page);assert.ok(now.on&&!now.panel)
 const pads=now;await page.evaluate(()=>{pad([],[0,0,1,0]);tick(20);pad();tick()});await press(page,15)
 assert.equal(await text(page,'photoStyle'),'Golden');await shot(page,'photo-pad')
 now=await at(page);assert.ok(Math.hypot(...now.cam.map((v,i)=>v-pads.cam[i]))>1,'right stick turns')
 await press(page,2);assert.ok(!await page.isVisible('#photoBar'));await press(page,2)
 await press(page,1);assert.ok(!(await at(page)).on);await page.close()
 }
 // Fingers.
 if(part!=='desk'){
 const phone=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 await phone.tap('#menu');await phone.evaluate(()=>tick());await shot(phone,'photo-menu');await phone.tap('#photoMode')
 const start=await at(phone);await phone.evaluate(()=>{
   const area=document.getElementById('photoArea');area.setPointerCapture=()=>{}
   const send=(type,id,x,y)=>area.dispatchEvent(new PointerEvent(type,{pointerId:id,clientX:x,clientY:y,bubbles:true}))
   send('pointerdown',1,300,200);send('pointermove',1,400,190);send('pointerdown',2,500,200);send('pointermove',2,600,200);send('pointerup',1,0,0);send('pointerup',2,0,0)
 })
 now=await at(phone);assert.ok(Math.hypot(...now.cam.map((v,i)=>v-start.cam[i]))>.5,'a finger turns')
 await phone.tap('#photoStyle');assert.equal(await text(phone,'photoStyle'),'Toy box')
 await shot(phone,'photo-phone')
 await phone.evaluate(()=>{navigator.canShare=()=>false});await phone.tap('#photoTake');await phone.evaluate(()=>tick());await phone.waitForSelector('#photoDone:not([hidden])');await shot(phone,'photo-done')
 await phone.tap('#photoDone button');await phone.setViewportSize({width:390,height:844});await phone.evaluate(()=>tick(2));await shot(phone,'photo-upright')
 for(const id of ['photoClose','photoStyle','photoBlur','photoTake']){const e=phone.locator('#'+id);if(!await e.isVisible())continue;const r=await e.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=390&&r.y+r.height<=844&&r.height>=44,id+' fits')}
 await phone.tap('#photoClose');assert.ok(!(await at(phone)).on)
 }
 assert.deepEqual(errors,[]);await b.close();console.log('Photo mode passes')
})().catch(e=>{console.error(e);process.exit(1)})
