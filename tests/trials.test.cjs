// Drives real laps in the browser: HUD, saved best, ghost, retry and exit.
// Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(120000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
function follow(){
 if(course===2){const {brake,airPitch,...input}=pilot(sim);input.pitch=airPitch;if(brake)input.brake=true;return input}
 const line=course?raceLine:rallyLine,e=.2,d=line(x,z),gx=(line(x+e,z)-line(x-e,z))/(2*e),gz=(line(x,z+e)-line(x,z-e))/(2*e)
 const pull=max(-1,min(1,d*.35)),turn=atan2(-(gz-pull*gx),gx+pull*gz)-a
 return {gas:window.gas??.5,steering:max(-1,min(1,atan2(sin(turn),cos(turn))*1.6))}
}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return [x,z,arrival||joining?-1:course,selection]}
window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.traffic=()=>trials.ghosts[0]?.toArray()??null
window.until=(text,seconds)=>{for(let i=0;i<seconds*60;i++){frame(last+1000/60);if($('trialNote').textContent.includes(text))return $('trialNote').textContent}return null}
window.astray=()=>{
 for(let i=0;i<3000&&!/ [2-9]\\//.test($('trialBest').textContent);i++)tick(1)
 const event=events.find(e=>e.id===1),i=+$('trialBest').textContent.match(/(\\d+)\\/\\d+$/)[1],g=event.gates[i],shown=!$('checkpoint').hidden
 window.autopilot=false;teleport({x:g.x+12,z:g.z+9,a:1},true);tick(30);recover();tick(2);window.autopilot=true
 return {i,shown,off:Math.hypot(sim.p.x-g.x,sim.p.z-g.z),turn:Math.cos(sim.yaw-Math.atan2(-g.dx,-g.dz)),note:$('trialNote').textContent}
}
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}`
   await r.fulfill({response,body})
 })
 const shot=async name=>{
   if(!process.env.SHOTS)return
   // The HUD is live DOM, so freeze the canvas pixels behind it.
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const text=id=>page.textContent('#'+id)
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=trial-'+Date.now())
 await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await page.click('#menu')
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Apex 27/}).click()
 // The prompt appears near the line and X accepts it instead of joining.
 assert.equal(await page.isVisible('#challenge'),false)
 await page.evaluate(()=>place(-17,44,-Math.PI/2))
 assert.equal(await page.isVisible('#challenge'),true)
 assert.equal(await text('challengeDetail'),'No time set yet')
 assert.equal(await page.isVisible('#joinLocal'),false)
 await shot('challenge')
 await page.keyboard.press('x')
 assert.equal(page.frames().length,1)
 assert.equal(await page.isVisible('#challenge'),false)
 assert.equal(await page.isVisible('#trial'),true)
 assert.equal(await text('trialBest'),'NO BEST YET')
 assert.equal(await text('trialNote'),'Cross the line to start')
 await shot('grid')
 await page.evaluate(()=>window.autopilot=true)
 assert.match(await page.evaluate(()=>until('First lap',120)),/First lap \d:\d\d\.\d{3}$/)
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('trial:1:apex-27')))
 assert.ok(saved.path.length>1000)
 // A recovery keeps the lap running. A practice start cancels it.
 await page.evaluate(()=>tick(120))
 await page.keyboard.press('r')
 await page.evaluate(()=>tick(30))
 assert.notEqual(await text('trialTime'),'0:00.000')
 // It goes back to the last checkpoint, facing the next one, however far you strayed.
 const back=await page.evaluate(()=>astray())
 assert.ok(back.shown&&back.off<2.5&&back.turn>.99,JSON.stringify(back))
 assert.equal(back.note,back.i?'Back to checkpoint '+back.i:'Back to the start line')
 await page.click('#menu')
 await page.getByRole('button',{name:'Waffle Run triple'}).click()
 await page.evaluate(()=>tick(1))
 assert.equal(await text('trialTime'),'0:00.000')
 // Retry, chase the ghost and beat it.
 await page.keyboard.press('b')
 const [x]=await page.evaluate(()=>tick(1))
 assert.ok(Math.abs(x+12)<1)
 await page.evaluate(()=>{window.gas=.45;tick(400)})
 await shot('ghost')
 await page.keyboard.press('b')
 await page.evaluate(()=>{window.gas=.6;tick(300)})
 assert.match(await page.evaluate(()=>until('−',60)),/^−\d/)
 assert.match(await page.evaluate(()=>until('New best',120)),/New best/)
 await shot('best')
 const faster=await page.evaluate(()=>JSON.parse(localStorage.getItem('trial:1:apex-27')))
 assert.ok(faster.time<saved.time)
 // Changing vehicle restarts with that vehicle's own record.
 await page.evaluate(()=>window.autopilot=false)
 await page.click('#menu')
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Tall Order/}).click()
 assert.equal(await text('trialBest'),'NO BEST YET')
 await page.evaluate(()=>tick(2))
 await page.click('#trialExit')
 assert.equal(await page.isVisible('#trial'),false)
 // Leaving a trial at the line does not ask again until the driver returns.
 await page.evaluate(()=>tick(2))
 assert.equal(await page.isVisible('#challenge'),false)
 await page.evaluate(()=>{place(-30,20,Math.PI/2);place(-14,44,-Math.PI/2)})
 assert.match(await text('challengeBoard'),/^1Tester0:\d\d\.\d{3}$/)
 // The fastest lap keeps driving in free roam, here in a different vehicle.
 await page.evaluate(()=>{place(-20,44,-Math.PI/2);tick(30)})
 const one=await page.evaluate(()=>traffic())
 const two=await page.evaluate(()=>{tick(60);return traffic()})
 assert.ok(Math.hypot(two[0]-one[0],two[2]-one[2])>2)
 await page.evaluate(()=>{for(let i=0;i<6000;i++){tick(1);const g=traffic();if(g&&g[0]>-8&&g[0]<-4&&Math.abs(g[2]-44)<3)break}})
 await shot('traffic')
 // A controller already driving accepts with X without shifting.
 await page.evaluate(()=>{window.pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[pad];tick(2);place(-14,44,-Math.PI/2);tick(2);pad.buttons[2].pressed=true;tick(1);pad.buttons[2].pressed=false;tick(1)})
 assert.equal(page.frames().length,1)
 assert.equal(await page.isVisible('#trial'),true)
 assert.equal(await text('gear'),'4H')
 await page.evaluate(()=>{navigator.getGamepads=()=>[];tick(2)})
 await page.click('#trialExit')
 await page.click('#menu')
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Apex 27/}).click()
 await page.click('#menu')
 assert.match(await text('trialStart'),/best 0:\d\d\.\d{3}/)
 await page.click('[data-tab=course]')
 await page.click('#courses button:nth-of-type(3)')
 await page.waitForFunction(()=>tick(1)[2]===2)
 await page.evaluate(()=>place(-52,-50,-Math.PI/2))
 await page.setViewportSize({width:390,height:780})
 await page.evaluate(()=>tick(2))
 await shot('phone-challenge')
 const touch=await page.context().newCDPSession(page)
 await touch.send('Emulation.setEmulatedMedia',{features:[{name:'pointer',value:'coarse'}]})
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true})
 await touch.send('Emulation.setDeviceMetricsOverride',{width:390,height:780,deviceScaleFactor:1,mobile:true})
 await page.waitForFunction(()=>document.querySelector('#challengeAccept').innerText==='Tap to accept')
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false})
 await touch.send('Emulation.clearDeviceMetricsOverride')
 await page.click('#challengeAccept')
 await page.setViewportSize({width:1280,height:720})
 assert.equal(await page.isVisible('#trial'),true)
 await shot('playroom-grid')
 await page.evaluate(()=>window.autopilot=true)
 assert.match(await page.evaluate(()=>until('First lap',200)),/First lap/)
 await page.evaluate(()=>window.autopilot=false)
 await page.keyboard.press('b')
 await page.evaluate(()=>{window.autopilot=true;tick(330)})
 await shot('playroom-ghost')
 await page.setViewportSize({width:390,height:780})
 await page.evaluate(()=>tick(60))
 await shot('phone')
 // Red Rock Rally: prompt, lap, saved ghost past the old map edge.
 await page.evaluate(()=>window.autopilot=false)
 await page.setViewportSize({width:1280,height:720})
 await page.click('#menu')
 await page.click('[data-tab=course]')
 await page.click('#courses button:nth-of-type(1)')
 await page.waitForFunction(()=>tick(1)[2]===0)
 await page.evaluate(()=>place(-6,120,-Math.PI/2))
 assert.equal(await text('challengeTitle'),'Red Rock Rally time trial')
 await page.keyboard.press('x')
 assert.equal(await text('trialNote'),'Cross the line to start')
 await shot('rally-grid')
 await page.evaluate(()=>window.autopilot=true)
 assert.match(await page.evaluate(()=>until('First lap',150)),/First lap/)
 assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('trial:0:apex-27')).path.length>1000))
 await page.evaluate(()=>window.autopilot=false)
 await page.keyboard.press('b')
 await page.evaluate(()=>{window.gas=.45;window.autopilot=true;tick(700)})
 await shot('rally-ghost')
 assert.ok(await page.evaluate(()=>traffic()))
 // The helicopter has no lap.
 await page.setViewportSize({width:1280,height:720})
 await page.evaluate(()=>window.autopilot=false)
 await page.click('#menu')
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Kestrel/}).click()
 assert.equal(await page.isVisible('#trial'),false)
 assert.deepEqual(errors,[])
 console.log('Laps, saved bests, ghost, recovery, retry, vehicle change and exit passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
