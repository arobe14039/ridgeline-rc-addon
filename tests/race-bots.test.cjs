// One player against seven computer drivers: the grid, the race, the results and
// the next track. Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const page=await (await b.newContext({viewport:{width:1280,height:720}})).newPage()
 page.setDefaultTimeout(+process.env.WAIT||90000)
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 await page.addInitScript(()=>{localStorage.driverName??='Eve'})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace("import {raceTune,tracks} from './race.js'","import {raceTune,racingLine,tracks,Tracker} from './race.js'")
     .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
let seen=null
function follow(){
 if(seen?.track!==tracks[course])seen=new Tracker(tracks[course])
 return {...racingLine(tracks[course],sim,seen,window.pace??.7),brake:false}
}
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.state=()=>({x:sim.p.x,z:sim.p.z,course,live:racing.live,others:[...others.values()].map(o=>({x:o.proxy.p.x,z:o.proxy.p.z,v:o.proxy.v.length(),paint:o.model.settings[0]}))})
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
setInterval(()=>tick(window.rush??1),16)
// The place on screen beside the one that the cars on the road show.
window.spots=[]
const along=p=>{let best=Infinity,at=0;for(const q of tracks[course].path){const c=Math.hypot(q.x-p.x,q.z-p.z);if(c<best){best=c;at=q.distance}}return at}
setInterval(()=>{if(!window.compare)return
 const {length}=tracks[course],me=along(sim.p),ahead=[...others.values()].filter(o=>(along(o.proxy.p)-me+1.5*length)%length-length/2>0).length
 window.spots.push([+document.getElementById('racePlace').textContent,1+ahead])},250)`
   await r.fulfill({response,body})
 })
 const shot=async name=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const state=()=>page.evaluate(()=>state()),text=s=>page.textContent(s)
 await page.goto(url+'/?mode=race&room=bots-'+Date.now())
 await page.waitForSelector('.rgo')
 assert.equal(await text('.rcount b'),'7')
 await page.click('[data-key=level2]');await page.waitForSelector('[data-key=level2][aria-pressed=true]')
 await shot('bots-lobby')
 await page.click('[data-key=car7]')
 await page.click('#builder .bgo');await page.waitForSelector('.rbuilt')
 await page.click('.rgo')
 // ---- On the grid
 await page.waitForFunction(()=>window.tick&&/^[123]$/.test(document.querySelector('#raceCall').textContent)&&state().others.length===7)
 let s=await state()
 assert.ok(s.others.every(o=>o.v<.3),'held on the grid')
 s.others.forEach((o,i)=>{for(const p of [s,...s.others.slice(0,i)])assert.ok(Math.hypot(o.x-p.x,o.z-p.z)>2.2,'on separate grid slots')})
 assert.equal(new Set(s.others.map(o=>o.paint)).size,7)
 assert.equal(await text('#players'),'1 ONLINE')
 await shot('bots-grid')
 await page.waitForSelector('.driverTag.cpu:visible b')
 assert.equal(await page.locator('.driverTag.cpu').count(),7)
 // ---- They all set off together, and the player is a little slower.
 await page.evaluate(()=>{window.autopilot=true})
 await page.waitForFunction(()=>state().live)
 await page.waitForFunction(()=>state().others.filter(o=>o.v>3).length>=6)
 await page.evaluate(()=>{window.compare=true})
 await page.waitForTimeout(2500);await shot('bots-start')
 await page.waitForFunction(()=>document.querySelectorAll('#raceOrder li').length===8)
 await page.waitForTimeout(6000);await shot('bots-racing')
 const places=await page.evaluate(()=>{window.compare=false;return window.spots}),right=places.filter(([a,b])=>Math.abs(a-b)<2).length
 console.log('place on screen right in',right,'of',places.length)
 assert.ok(places.length>20&&right>places.length*.8,'the place on screen follows the cars')
 // Eight names fit beside the other controls.
 // Also under the longest note.
 const long=await page.addStyleTag({content:'#raceNote{font-size:0;padding:7px 14px}#raceNote::after{content:"Missed a checkpoint. Press R to return.";font-size:16px}'})
 for(const [width,height] of [[1280,720],[1024,640],[800,600]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(60)
   const clash=await page.evaluate(()=>{const a=document.querySelector('#raceOrder').getBoundingClientRect();return ['#dash','.tl','#race','#map','#hints'].filter(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width&&a.right>r.left+.5&&r.right>a.left+.5&&a.bottom>r.top+.5&&r.bottom>a.top+.5})})
   assert.deepEqual(clash,[],width+'x'+height)
 }
 await long.evaluate(e=>e.remove())
 await page.setViewportSize({width:1280,height:720})
 // ---- To the flag at several times the speed, so the player wins.
 await page.evaluate(()=>{window.rush=6})
 await page.waitForFunction(()=>/win|place/.test(document.querySelector('#raceCall').textContent))
 assert.match(await text('#raceCall'),/You win/)
 await page.evaluate(()=>window.rush=1)
 await page.waitForSelector('.rtable')
 const rows=await page.$$eval('.rtable:first-of-type li',list=>list.map(e=>e.textContent))
 console.log(rows.slice(0,8))
 assert.equal(rows.slice(0,8).filter(t=>/CPU\+\d/.test(t)).length,7,'each computer driver has a time')
 await shot('bots-results')
 // ---- Next track, without waiting for anyone else
 await page.click('.rgo')
 await page.waitForFunction(()=>state().course===6&&state().live&&state().others.filter(o=>o.v>3).length>=6)
 await page.waitForTimeout(3000);await shot('bots-yard')
 assert.deepEqual(errors,[])
 console.log('Racing against computer drivers passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
