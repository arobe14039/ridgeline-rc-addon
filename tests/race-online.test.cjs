// A race over a bad connection: another player seen through delay and stalls, a
// connection that is cut, one that goes silent, and a driver who arrives late.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),net=require('node:net')
const url=new URL(process.env.GAME_URL||'http://localhost:3000')
// Everything between the browsers and the server goes through here, in order.
const lines=new Set()
const proxy=net.createServer(browser=>{
 const server=net.connect(+url.port||80,url.hostname),line={browser,server,silent:false}
 lines.add(line)
 for(const [from,to] of [[browser,server],[server,browser]]){
   const queue=[];let last=0
   const deliver=()=>{while(queue.length&&queue[0][0]<=Date.now()){const [,data]=queue.shift();if(!line.silent&&!to.destroyed)to.write(data)}if(queue.length)setTimeout(deliver,Math.max(1,queue[0][0]-Date.now()))}
   from.on('data',data=>{
     last=Math.max(last,Date.now()+40+20*Math.random()+(Math.random()<.01?200:0))
     if(queue.push([last,data])===1)setTimeout(deliver,last-Date.now()+1)
   })
   from.on('error',()=>{})
   from.on('close',()=>{lines.delete(line);setTimeout(()=>to.destroy(),Math.max(0,last-Date.now())+50)})
 }
})
;(async()=>{
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r))
 const room='/?mode=race&room=online-'+Date.now(),errors=[]
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 async function open(name){
   const page=await (await b.newContext({viewport:{width:800,height:600}})).newPage()
   page.setDefaultTimeout(+process.env.WAIT||90000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(name,e.stack)})
   await page.addInitScript(n=>{localStorage.driverName??=n},name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace("import {raceTune,tracks} from './race.js'","import {raceTune,racingLine,tracks,Tracker} from './race.js'")
       .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
let seen=null
function follow(){
 if(seen?.track!==tracks[course])seen=new Tracker(tracks[course])
 return {...racingLine(tracks[course],sim,seen,.7),brake:false}
}
window.state=()=>({id,x:sim.p.x,z:sim.p.z,live:racing.live,driving:racing.driving,watching:racing.watching,others:[...others].map(([uid,o])=>[uid,o.proxy.p.x,o.proxy.p.z]),took:racing.driver(id)?.took,gates:racing.driver(id)?.gates})
window.film=()=>{const list=[];setInterval(()=>list.push({t:performance.timeOrigin+performance.now(),...state()}),30);window.list=list}
setInterval(()=>frame(performance.now()),16)`
     await r.fulfill({response,body})
   })
   await page.goto('http://127.0.0.1:'+proxy.address().port+room)
   return page
 }
 const state=page=>page.evaluate(()=>state())
 try{
 const ann=await open('Ann'),bo=await open('Bo')
 for(const page of [ann,bo]){await page.click('[data-key=car7]');await page.click('#builder .bgo');await page.waitForSelector('.rbuilt')}
 await ann.click('.rgo')
 // ---- Cut off in the lobby: cars, parts and who was ready are kept.
 await bo.waitForFunction(()=>document.querySelectorAll('.rlist .yes').length===1)
 const was=[await state(ann),await state(bo)]
 for(const l of lines){l.browser.destroy();l.server.destroy()}
 for(const [i,page] of [ann,bo].entries())
   await page.waitForFunction(old=>state().id!==old&&document.querySelector('.rbuilt')&&document.querySelectorAll('.rlist li').length===2&&document.querySelectorAll('.rlist .yes').length===1&&[...document.querySelectorAll('.rlist span')].every(e=>!e.textContent.startsWith('Picking')),was[i].id)
 assert.equal(await ann.locator('.rgo').textContent(),'Not ready')
 // ---- A press goes through although the lobby changes under it.
 await ann.locator('[data-key=items]').scrollIntoViewIfNeeded()
 const spot=await ann.locator('[data-key=items]').boundingBox()
 await ann.mouse.move(spot.x+spot.width/2,spot.y+spot.height/2);await ann.mouse.down()
 await bo.evaluate(()=>document.querySelector('[data-key=back]').click());await ann.waitForTimeout(700)
 await ann.mouse.up()
 await ann.waitForFunction(()=>document.querySelector('[data-key=items]').getAttribute('aria-pressed')==='false'&&document.querySelector('.rlist').textContent.includes('Picking'))
 await ann.click('[data-key=items]')
 await bo.click('[data-key=car7]');await bo.click('#builder .bgo');await bo.waitForSelector('.rbuilt')
 await bo.click('.rgo')
 for(const page of [ann,bo]){await page.waitForFunction(()=>window.state().live);await page.evaluate(()=>{window.autopilot=true;film()})}
 // ---- Where Ann sees Bo, against where Bo is.
 await ann.waitForTimeout(9000)
 const [seen,real,{id}]=[await ann.evaluate(()=>list),await bo.evaluate(()=>list),await state(bo)],errors2=[]
 for(const frame of seen.slice(30)){
   const car=frame.others.find(o=>o[0]===id),then=real.reduce((a,c)=>Math.abs(c.t-frame.t)<Math.abs(a.t-frame.t)?c:a)
   if(car&&Math.abs(then.t-frame.t)<25)errors2.push(Math.hypot(car[1]-then.x,car[2]-then.z))
 }
 errors2.sort((a,b)=>a-b)
 console.log('Bo is off by',errors2[errors2.length>>1].toFixed(2),'half of the time, and by',errors2[Math.floor(errors2.length*.95)].toFixed(2),'at worst')
 assert.ok(errors2.length>50&&errors2[errors2.length>>1]<1.5)
 // ---- Cut off: everyone comes back to the same race with the same gates.
 for(const [what,run] of [['cut',()=>{for(const l of lines){l.browser.destroy();l.server.destroy()}}],['silent',()=>{for(const l of lines)l.silent=true}]]){
   const before=[await state(ann),await state(bo)]
   run()
   if(what==='silent')await ann.waitForFunction(()=>/Connection lost/.test(document.querySelector('#raceNote').textContent))
   for(const [i,page] of [ann,bo].entries()){
     await page.waitForFunction(old=>{const s=state();return s.id!==old&&s.driving&&s.others.length===7&&!/Connection/.test(document.querySelector('#raceNote').textContent)},before[i].id)
     const now=await state(page)
     assert.ok(now.gates>=before[i].gates,what)
     assert.equal(await page.locator('#raceOrder li').count(),8)
   }
 }
 // ---- Late: in the place of a computer driver.
 await bo.evaluate(()=>{location.href=location.pathname})
 const cy=await open('Cy')
 await cy.waitForFunction(()=>window.state?.().took&&state().driving)
 const s=await state(cy)
 assert.equal(s.watching,null)
 await cy.evaluate(()=>window.autopilot=true)
 await cy.waitForFunction(p=>Math.hypot(state().x-p.x,state().z-p.z)>6,s)
 assert.deepEqual(errors,[])
 console.log('Lag, lost connections and late drivers passed')
 }finally{await b.close();proxy.close();for(const l of lines){l.browser.destroy();l.server.destroy()}}
})().catch(e=>{console.error(e);process.exit(1)})
