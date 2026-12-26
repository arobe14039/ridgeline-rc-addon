// The Flight Cup in the browser: planes in the lobby, take-off from the grid, laps
// through the hoops against computer pilots, boosts, a missed hoop, a crash, the
// flag and the next course. RACES sets how many races to fly, SHOTS keeps pictures.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',room='flight-'+Date.now(),races=+process.env.RACES||1
;(async()=>{
 const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[]
 async function open(name,options={}){
   const page=await (await b.newContext({viewport:{width:1280,height:720},...options})).newPage()
   page.setDefaultTimeout(+process.env.WAIT||120000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(name,e.stack)})
   await page.addInitScript(n=>{localStorage.driverName??=n},name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
import {racePilot} from './airrace.js'
import {flights} from './rings.js'
let nav={lost:true},on=-1,from=null
function follow(){
 if(on!==course){on=course;nav={lost:true}}
 // Put back at a hoop after a miss or a crash: find the route again.
 if(!from||from.distanceTo(sim.p)>3)nav.lost=true
 from=sim.p.clone()
 return racePilot(sim,flights[course],nav,{gas:.9,greedy:true})
}
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.lose=()=>{nav.lost=true}
window.state=()=>({x:sim.p.x,y:sim.p.y,z:sim.p.z,speed,course,selection,air:sim.air,wreck:sim.wreck,rush:sim.rush,others:others.size,live:racing.live,passed:racing.hoops?.passed,visible:car.p.visible})
window.aloft=(x,y,z,a)=>{teleport({x,y,z,a,fly:true});nav.lost=true}
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
// Follow the wall clock, so the race is as long as for a real player.
let real=performance.now();setInterval(()=>{const now=performance.now();let n=Math.min(30,Math.floor((now-real)/(1000/60)));real+=n*1000/60;if(now-real>1000)real=now;while(n-->0)frame(last+1000/60)},16)`
     await r.fulfill({response,body})
   })
   await page.goto(url+'/?mode=race&room='+room);await page.waitForFunction(()=>window.tick)
   return page
 }
 const shot=async(page,name)=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const text=(page,s)=>page.textContent(s)
 try{
 const ann=await open('Ann')
 await ann.click('[data-key=cup2]')
 await ann.waitForSelector('[data-key=car10]')
 await ann.waitForFunction(()=>state().selection===5)
 assert.equal(await ann.locator('.rtracks li').count(),5);assert.match(await text(ann,'.rcar h3'),/plane/)
 const bo=await open('Bo',{viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 await bo.waitForSelector('[data-key=car10]');await bo.tap('[data-key=car10]')
 await ann.click('[data-key=level1]')
 await shot(ann,'lobby')
 assert.equal(await ann.locator('[data-key=go]').count(),0);assert.equal(await ann.locator('.rsteps li').count(),2)
 await ann.click('[data-key=car5]');await ann.click('[data-key=back]')
 await ann.click('[data-key=car5]');await shot(ann,'setup')
 assert.match(await text(ann,'.rcar h3'),/Your plane/)
 await shot(bo,'lobby-phone')
 await bo.tap('.rgo');await ann.click('.rgo')
 for(let r=0;r<races;r++){
   await ann.waitForFunction(()=>/^[123]$/.test(document.querySelector('#raceCall').textContent))
   let s=await ann.evaluate(()=>state());const other=await bo.evaluate(()=>state())
   assert.equal(s.others,7);assert.ok(!s.air&&s.speed<.3,'held on the grid')
   assert.ok(Math.hypot(s.x-other.x,s.z-other.z)>2.5,'own place on the grid')
   await shot(ann,'grid-'+s.course)
   await ann.evaluate(()=>{window.autopilot=true;lose()});await bo.evaluate(()=>{window.autopilot=true;lose()})
   await ann.waitForFunction(()=>state().passed>=1);await shot(ann,'start-'+s.course)
   await ann.waitForFunction(()=>state().rush>.5);await shot(ann,'boost-'+s.course)
   if(!r){
     await shot(bo,'race-phone')
     // Off the line: a hoop is missed, and one key puts the plane back.
     const before=await ann.evaluate(()=>{const p=state().passed;window.autopilot=false;aloft(0,20,40,0);return p})
     await ann.waitForTimeout(300);await ann.keyboard.press('r')
     s=await ann.evaluate(()=>state());assert.ok(s.air&&s.passed>=before,'back at the last hoop')
     await ann.evaluate(()=>{window.autopilot=true;lose()})
     await ann.waitForFunction(n=>state().passed>n+2,before)
     // A crash does the same by itself.
     await ann.evaluate(()=>{window.autopilot=false;aloft(3,5,75,Math.PI)})
     await ann.waitForFunction(()=>state().wreck>0);await ann.waitForFunction(()=>!state().wreck&&state().air)
     await ann.evaluate(()=>{window.autopilot=true;lose()})
   }
   for(const n of [6,9,12]){await ann.waitForFunction(n=>state().passed>=n,n);await shot(ann,'race-'+s.course+'-'+n)}
   await ann.waitForFunction(()=>/win|place/.test(document.querySelector('#raceCall').textContent),null,{timeout:180000})
   console.log('Course',s.course,await text(ann,'#raceCall'),await text(ann,'#raceTime'))
   await shot(ann,'finish-'+s.course)
   await ann.waitForSelector('.rtable',{timeout:180000})
   assert.equal(await ann.locator('.rtable').first().locator('li').count(),8)
   await shot(ann,'results-'+s.course)
   for(const p of [ann,bo])if(await p.locator('.rgo').count())await p.click('.rgo').catch(()=>{})
 }
 assert.deepEqual(errors,[]);console.log('Flight Cup passed: '+races+' race(s)')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
