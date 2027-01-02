// Browser check of the plane: take-off by keyboard, stunts, crash recovery,
// ring trial, ghost, menu and landing. PLANE='Balsa Biplane' checks the other plane.
// Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(90000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('const input=run?{}:controller(dt)','const input=window.autopilot?steer():controller(dt)')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
let route=null
function steer(){
 route??={path:flightPath(events.find(e=>e.ring&&e.course===course)),at:0}
 return navigate(sim,route.path,route)
}
window.fly=on=>{window.autopilot=on;route=null}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return {x,z,y:sim.p.y,air:sim.air,course,speed,alt:altitude(sim),stunt:sim.stunt,flown:trials.flown,wreck:sim.wreck}}
window.until=(test,seconds)=>{const f=new Function('s','note','return '+test);for(let i=0;i<seconds*60;i++){const s=tick(1);if(f(s,$('trialNote').textContent))return {...s,note:$('trialNote').textContent,after:i/60}}return null}
window.pick=i=>{choose(i);tick(1)}
window.runways=runways;Object.defineProperty(window,'course',{get:()=>course});window.aloft=(x,y,z,a)=>{teleport({x,y,z,a,fly:true});tick(1)}
window.traffic=()=>trials.ghosts.length
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
import {flightPath,navigate} from './rings.js'`
   await r.fulfill({response,body})
 })
 const shot=async name=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const text=id=>page.textContent('#'+id)
 const start=+(process.env.COURSE??1),names=[,'Countertop Rings',,'Training Rings']
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=plane-'+start+'-'+Date.now()+'&course='+start)
 await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 // A car parked anywhere hands over to a plane waiting on a runway.
 await page.click('#menu');await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:process.env.PLANE||'Swift A1'}).click()
 let s=await page.evaluate(()=>tick(30))
 assert.equal(s.air,false);assert.ok(s.alt<.05)
 await page.evaluate(()=>{document.querySelector('#menu').click();[...document.querySelectorAll('.pane button')].find(b=>b.textContent.includes('Main runway')).click();tick(20)})
 assert.equal(await text('challengeTitle'),names[start])
 await shot('plane-runway-'+start)
 // Take off by hand, climb, then roll and loop.
 await page.keyboard.down('w')
 s=await page.evaluate(()=>until('s.air',6))
 assert.ok(s&&s.after<3,'lifts off within three seconds')
 await page.keyboard.down('ArrowDown')
 s=await page.evaluate(()=>until('s.alt>9',8))
 assert.ok(s,'climbs away')
 await page.keyboard.up('ArrowDown');await page.keyboard.up('w')
 await page.keyboard.down('ArrowLeft')
 await page.evaluate(()=>tick(50));await shot('plane-roll-'+start)
 await page.evaluate(()=>tick(130))
 assert.match(await text('cableStatus'),/Barrel roll/)
 await page.keyboard.up('ArrowLeft')
 await page.evaluate(()=>{const {x,z,a}=runways[course][0];aloft(x,12,z,a);tick(20)})
 await page.keyboard.down('ArrowDown');await page.evaluate(()=>tick(95));await shot('plane-loop-'+start)
 await page.evaluate(()=>tick(130))
 assert.match(await text('cableStatus'),/Loop/)
 await page.keyboard.up('ArrowDown')
 s=await page.evaluate(()=>tick(60))
 assert.ok(s.air&&!s.wreck)
 // Recover sets the plane back on a runway.
 await page.keyboard.press('r')
 s=await page.evaluate(()=>tick(5));assert.equal(s.air,false)
 // Ring trial with the demo pilot. A crash resumes at the last ring.
 await page.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#page-clocked').click();document.querySelector('[data-trial$=rings]').click();tick(2)})
 assert.equal(await text('trialNote'),'Take off to start')
 await page.evaluate(()=>fly(true))
 s=await page.evaluate(()=>until('s.flown===4',40));assert.ok(s,'flies three rings')
 await page.evaluate(()=>tick(12));await shot('plane-rings-'+start)
 const before=await text('trialTime')
 await page.keyboard.press('r')
 s=await page.evaluate(()=>tick(1))
 assert.ok(s.air&&s.flown===4);assert.ok(await text('trialTime')>=before)
 await page.evaluate(()=>{fly(true);tick(40)})
 await shot('plane-resume-'+start)
 s=await page.evaluate(()=>until("note.includes('First run')",70))
 assert.ok(s,'finishes the course');console.log(names[start],s.note)
 await page.evaluate(()=>fly(false))
 await page.click('#trialExit')
 await page.evaluate(()=>{document.querySelector('#menu').click();[...document.querySelectorAll('.pane button')].find(b=>b.textContent.includes('Main runway')).click()})
 await page.evaluate(()=>tick(170))
 assert.equal(await page.evaluate(()=>traffic()),1)
 assert.match(await text('challengeDetail'),/Best \d:\d\d\.\d{3}/)
 await shot('plane-ghost-'+start)
 // Fly an approach and land with the flaps out.
 if(start===1){
   await page.evaluate(()=>aloft(54,4.6,118-6,0))
   await page.keyboard.down('s')
   s=await page.evaluate(()=>until('!s.air',12))
   assert.ok(s&&!s.wreck,'lands');assert.ok(Math.abs(s.z-84.6)<12,'on the runway, z '+s.z)
   assert.match(await text('cableStatus'),/landing|Landed/)
   await shot('plane-landed-'+start)
   await page.keyboard.up('s')
   // Flying into the cereal box ends in a crash, then a runway.
   await page.evaluate(()=>aloft(3,5,75,Math.PI))
   assert.ok(await page.evaluate(()=>until('s.wreck>0',5)),'crashes')
   s=await page.evaluate(()=>until('!s.wreck',4));assert.equal(s.air,false)
 }
 // Cars are not offered rings, and planes are not offered laps.
 await page.click('#menu')
 assert.match(await text('page-clocked'),/Ring trials/)
 await shot('plane-menu-'+start)
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Apex 27/}).click()
 s=await page.evaluate(()=>tick(5))
 await page.click('#menu')
 assert.match(await text('page-clocked'),/Time trials/);await page.click('#page-clocked')
 assert.ok(await page.locator('#laps .poster').count()>0);assert.equal(await page.locator('#laps [data-trial$=rings]').count(),0)
 assert.deepEqual(errors,[])
 console.log('Plane take-off, stunts, ring trial, recovery and ghost passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
