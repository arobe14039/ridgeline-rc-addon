// D-pad layout in every vehicle: left retries and right exits a trial, up opens
// Rescue, and none of them clash with the winch, magnet or garage. Set SHOTS to
// a folder to keep a screenshot.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(60000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
navigator.getGamepads=()=>[pad]
window.log=[]
rescue.release=()=>log.push('release');rescue.magnet=()=>log.push('magnet')
const move=rescue.update;rescue.update=(s,m,dt,reel)=>{window.reel=reel;move(s,m,dt,reel)}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.press=i=>{log.length=0;pad.buttons[i].pressed=true;tick(1);const held=reel;pad.buttons[i].pressed=false;tick(1);return {log:[...log],reel:held,menu:panel.open,garage:garage.openNow,trial:trials.active,time:$('trialTime').textContent}}
window.cable=v=>Object.defineProperty(rescue,'attached',{get:()=>v,configurable:true})
window.pick=i=>{choose(i);tick(2)}
window.enter=id=>{startTrial(events.find(e=>e.id===id));tick(2);return trials.active}
window.finish=()=>{const g=trials.event.gates;for(const n of g){sim.p.x=n.x-n.dx*.4;sim.p.y=n.y??sim.p.y;sim.p.z=n.z-n.dz*.4;trials.step(sim,null);sim.p.x=n.x+n.dx*.4;sim.p.z=n.z+n.dz*.4;trials.step(sim,null)}trials.draw(sim,.02,cam);return trials.next}
window.first=()=>events.find(e=>e.course===course&&eligible(e,sim.model.body)).id
window.where=()=>({x,z})
window.facing=()=>orbit;window.screen_=gl.domElement
window.starts=id=>events.find(e=>e.id===id).start
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}`
   await r.fulfill({response,body})
 })
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=dpad-'+Date.now()+'&course=0')
 await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 const press=i=>page.evaluate(i=>press(i),i)
 const [UP,DOWN,LEFT,RIGHT,RB]=[12,13,14,15,5]
 await page.evaluate(()=>tick(2))
 // The finish screen of an offroad trial: retry, then finish again and leave.
 await page.evaluate(()=>{pick(13);enter('prospector')})
 assert.ok(await page.isVisible('#trialRetry + .dpad')&&await page.isVisible('#trialExit + .dpad'))
 await page.evaluate(()=>finish())
 const done=await page.evaluate(()=>[trialNote.textContent,trialTime.textContent])
 console.log('finished:',done)
 if(process.env.SHOTS){
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';i.id='still';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/dpad.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 assert.equal((await press(LEFT)).trial,true)
 const [at,start]=await page.evaluate(()=>[where(),starts('prospector')])
 assert.ok(Math.hypot(at.x-start.x,at.z-start.z)<1,'retry goes back to the start')
 await page.evaluate(()=>finish())
 assert.equal((await press(RIGHT)).trial,false)
 assert.equal(await page.isVisible('#trial'),false)
 for(const vehicle of [1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]){
   await page.evaluate(i=>{cable(false);pick(i)},vehicle)
   const name='vehicle '+vehicle
   let r=await press(RIGHT)
   assert.ok(!r.menu&&!r.garage&&!r.log.length,name+': right is only the horn in free roam')
   // The cross of greetings has the whole D-pad while it is open.
   await press(LEFT)
   assert.ok(await page.isVisible('#talk'),name+': left opens the greetings')
   r=await press(UP)
   assert.ok(!r.menu&&!r.reel&&!await page.isVisible('#talk'),name+': up then says something and opens nothing')
   r=await press(UP)
   assert.equal(r.menu,vehicle!==5&&vehicle!==10&&vehicle!==12,name+': up opens Rescue, except in the planes')
   await page.evaluate(()=>{document.querySelector('#panel').close();tick(1)})
   const id=await page.evaluate(()=>first())
   assert.equal(await page.evaluate(id=>enter(id),id),true)
   assert.equal((await press(LEFT)).trial,true,name+': left retries')
   assert.equal((await press(RIGHT)).trial,false,name+': right exits')
   if(vehicle===5||vehicle===10||vehicle===12)continue
   // On a cable, up and down reel and RB lets go.
   await page.evaluate(()=>{cable(true);tick(1)})
   r=await press(UP);assert.ok(r.reel===-1&&!r.menu&&!r.log.length,name+': up reels in')
   r=await press(DOWN);assert.ok(r.reel===1&&!r.log.length,name+': down pays out')
   r=await press(RB);assert.ok(r.log.includes('release')&&!r.garage,name+': RB detaches')
   await page.evaluate(()=>cable(false))
 }
 // The helicopter reels with up and down. Its magnet is on X only.
 await page.evaluate(()=>pick(2))
 for(const on of [false,true]){
   await page.evaluate(v=>cable(v),on)
   let r=await press(UP);assert.ok(r.reel===-1&&!r.menu&&!r.log.length,'helicopter reels in')
   r=await press(RIGHT);assert.deepEqual(r.log,[],'right leaves the magnet alone')
   assert.deepEqual((await press(2)).log,['magnet'])
 }
 // One finger looks around. Another one that steers must not turn the camera.
 const turned=await page.evaluate(()=>{
   const canvas=screen_,send=(on,type,pointerId,clientX)=>on.dispatchEvent(new PointerEvent(type,{pointerId,clientX,clientY:200,pointerType:'touch',bubbles:true}))
   pick(13);const from=facing(),list=[]
   send(canvas,'pointerdown',21,800);send(canvas,'pointermove',21,790);list.push(facing()-from)
   send(document.body,'pointermove',22,100);send(document.body,'pointerup',22,100);list.push(facing()-from)
   send(canvas,'pointermove',21,780);list.push(facing()-from)
   send(canvas,'pointercancel',21,780);send(canvas,'pointermove',21,500);list.push(facing()-from)
   return list
 })
 turned.forEach((angle,i)=>assert.ok(Math.abs(angle-[.08,.08,.16,.16][i])<1e-6,'the camera turned to '+turned))
 assert.deepEqual(errors,[])
 console.log('D-pad: retry, exit, rescue, winch and magnet do not clash in any vehicle')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
