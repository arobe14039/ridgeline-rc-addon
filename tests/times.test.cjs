// Two players on one server: names, a shared board, and each other's ghost.
// Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[]
 async function open(options={},path='/'){
   // Separate contexts have separate storage, like two devices.
   const page=await (await b.newContext({viewport:{width:1280,height:720},...options})).newPage()
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
function follow(){
 const e=.2,d=raceLine(x,z),gx=(raceLine(x+e,z)-raceLine(x-e,z))/(2*e),gz=(raceLine(x,z+e)-raceLine(x,z-e))/(2*e)
 const pull=max(-1,min(1,d*.35)),turn=atan2(-(gz-pull*gx),gx+pull*gz)-a
 return {gas:window.gas??.5,steering:max(-1,min(1,atan2(sin(turn),cos(turn))*1.6))}
}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.ghosts=()=>trials.ghosts.length
window.pick=i=>{choose(i);frame(last+20)}
window.until=(text,seconds)=>{for(let i=0;i<seconds*60;i++){frame(last+1000/60);if($('trialNote').textContent.includes(text))return true}return false}
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}`
     await r.fulfill({response,body:body+"\nimport {raceLine} from './tabletop.js'"})
   })
   await page.goto(url+path)
   await page.waitForFunction(()=>window.tick)
   return page
 }
 const shot=async(page,name)=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const online=page=>page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 try{
 // From the home screen, the name comes before the lobby.
 const ann=await open()
 await ann.click('#hquick')
 assert.ok(await ann.isVisible('#driver'))
 assert.ok((await ann.inputValue('#driverName')).length>3,'a name is suggested')
 await ann.screenshot({path:(process.env.SHOTS||'/tmp')+'/name-prompt.png'})
 await ann.click('#driverCancel')
 assert.ok(await ann.isVisible('#home'),'cancel stays on the home screen')
 await ann.click('#hquick')
 await ann.fill('#driverName','')
 await ann.click('#driverSave')
 assert.ok(await ann.isVisible('#driver'),'a blank name is refused')
 // Letters are typed, not driven with.
 await ann.keyboard.type('Annx')
 await ann.keyboard.press('Enter')
 await online(ann)
 assert.equal(ann.frames().length,1)
 assert.equal(await ann.isVisible('#driver'),false)
 // Straight into the room by link, on a phone.
 const bo=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true},'/?room=public')
 assert.ok(await bo.isVisible('#driver'))
 assert.equal(await bo.isVisible('#driverCancel'),false)
 await bo.screenshot({path:(process.env.SHOTS||'/tmp')+'/name-phone.png'})
 await bo.fill('#driverName','Bo')
 await bo.click('#driverSave')
 await online(bo)
 // With somebody else in the room a trial is offered to them first. Starting at once leaves them where they are.
 const alone=async page=>{
   await page.click('#challengeAccept');await page.waitForFunction(()=>{
     tick(1);const ask=[...document.querySelectorAll('.rgCard button')].find(b=>b.textContent.includes('Start now'));ask?.click()
     return document.querySelector('#trial').getClientRects().length})
 }
 // Off the racing line, but close enough for the prompt.
 await bo.evaluate(()=>{pick(3);place(-11,37,-Math.PI/2)})
 assert.equal(await bo.textContent('#challengeDetail'),'No time set yet')
 // Ann sets a time. It reaches Bo's prompt without a reload.
 await ann.evaluate(()=>{pick(3);place(-17,44,-Math.PI/2)})
 await alone(ann)
 assert.ok(await ann.evaluate(()=>{window.autopilot=true;return until('First lap',120)}))
 assert.match(await ann.textContent('#trialBest'),/^Best 0:\d\d\.\d{3}/)
 await shot(ann,'after-lap')
 await bo.waitForFunction(()=>/Annx 0:\d/.test(document.querySelector('#challengeDetail').textContent))
 await shot(bo,'phone-prompt')
 await ann.evaluate(()=>{window.autopilot=false;document.querySelector('#trialExit').click();place(-11,37,0);tick(5)})
 // In free roam Bo sees Ann's car, and in the trial too.
 await bo.waitForFunction(()=>{tick(30);return ghosts()===1})
 await alone(bo)
 await bo.evaluate(()=>{window.autopilot=true;window.gas=.48;tick(400)})
 assert.equal(await bo.evaluate(()=>ghosts()),1)
 await shot(bo,'phone-ghost')
 assert.ok(await bo.evaluate(()=>until('First lap',160)))
 await bo.waitForFunction(()=>/^Best 0:.*(Annx 0:|You lead)/.test(document.querySelector('#trialBest').textContent))
 await shot(bo,'phone-after-lap')
 // Now Bo chases both ghosts: his own and the record.
 assert.equal(await bo.evaluate(()=>{window.gas=.4;tick(420);return ghosts()}),2)
 await bo.setViewportSize({width:844,height:390});await bo.evaluate(()=>tick(2))
 await shot(bo,'two-ghosts')
 // A new name in Settings reaches the room and the old times.
 await ann.click('#menu');await ann.click('[data-tab=settings]');await ann.click('[data-part="Game and controller"]')
 await ann.screenshot({path:(process.env.SHOTS||'/tmp')+'/settings.png'})
 await ann.click('#nameRow')
 await ann.fill('#driverName','Annie');await ann.keyboard.press('Enter');await ann.waitForFunction(()=>!document.querySelector('#driver').open)
 assert.equal(await ann.textContent('#nameRow b'),'Annie')
 assert.ok(await ann.isVisible('#panel'),'the menu stays open')
 await ann.click('[data-tab=drive]');await ann.click('#page-clocked')
 assert.match(await ann.textContent('#trialStart'),/Kitchen Cup.*Annie 0:|Kitchen Cup.*You lead/)
 await ann.screenshot({path:(process.env.SHOTS||'/tmp')+'/boards.png'})
 await bo.evaluate(()=>{window.autopilot=false;document.querySelector('#trialExit').click();document.querySelector('#menu').click();document.querySelector('#page-clocked').click()})
 await bo.waitForFunction(()=>/Annie 0:|You lead/.test(document.querySelector('#trialStart').textContent))
 await bo.screenshot({path:(process.env.SHOTS||'/tmp')+'/boards-phone.png'})
 await bo.click('[data-tab=friends]');assert.match(await bo.textContent('#drivers'),/Annie/)
 // The name is remembered, and only asked for once.
 await ann.goto(url+'/');await ann.waitForFunction(()=>window.tick)
 assert.equal(await ann.evaluate(()=>localStorage.driverName),'Annie')
 await ann.screenshot({path:(process.env.SHOTS||'/tmp')+'/home.png'})
 await ann.click('#hquick');await online(ann)
 assert.deepEqual(errors,[])
 console.log('Names, shared board and shared ghosts passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
