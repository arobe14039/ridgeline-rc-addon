const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const url=(process.env.GAME_URL||'http://localhost:3000')+'/?room=course-'+Date.now()
 const errors=[]
 async function join(){
   const p=await b.newPage()
   p.setDefaultTimeout(90000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   await p.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+
       '\nwindow.events=events;window.current=()=>[course,id,host,revision,others.size,low];window.spot=()=>[sim.p.x,sim.p.z];window.requestCourse=course=>socket.send(JSON.stringify({revision,course}))'
     await r.fulfill({response,body})
   })
   await p.goto(url)
   await p.waitForFunction(()=>window.current?.()[2])
   return p
 }
 const host=await join(),guest=await join()
 assert.equal(await host.title(),'Ridgeline RC • Kitchen')
 assert.equal(await host.textContent('#gear'),'4H')
 assert.equal(await host.evaluate(()=>current()[5]),false)
 await host.keyboard.press('g')
 assert.equal(await host.textContent('#gear'),'4L')
 await host.keyboard.press('g')
 await guest.click('#menu')
 await guest.click('[data-tab=map]')
 assert.ok(await guest.isDisabled('#courses button:nth-of-type(2)'))
 await guest.evaluate(()=>requestCourse(3))
 await host.click('#menu')
 await host.waitForTimeout(100)
 assert.equal(await host.evaluate(()=>current()[0]),1)
 await host.click('[data-tab=map]')
 await host.click('#courses button:nth-of-type(2)')
 await guest.waitForFunction(()=>current()[0]===3&&current()[4]===1)
 assert.equal(await guest.title(),'Ridgeline RC • Proving Ground')
 const late=await join()
 assert.equal(await late.evaluate(()=>boot.initial),3)
 await late.waitForFunction(()=>current()[0]===3&&current()[4]===2)
 // The host leaves, and the next one chooses.
 await host.close()
 await guest.waitForFunction(()=>current()[1]===current()[2])
 await guest.evaluate(()=>{document.querySelector('#panel').close()})
 // Every handling test sets the vehicle down at its start.
 await guest.click('#menu');await guest.click('[data-tab=tests]')
 const count=await guest.locator('#stations button').count();assert.ok(count>10)
 const seen=new Set()
 for(const n of [0,1,2,count-1]){
   if(n)await guest.click('#menu').then(()=>guest.click('[data-tab=tests]'))
   await guest.locator('#stations button').nth(n).click();seen.add((await guest.evaluate(()=>spot())).map(Math.round).join())
 }
 assert.equal(seen.size,4)
 await guest.click('#menu');await guest.click('[data-tab=map]');await guest.click('#courses button:nth-of-type(1)')
 await late.waitForFunction(()=>current()[0]===1&&current()[4]===1)
 assert.deepEqual(errors,[])
 console.log('Host permissions, synchronized course, late join, handoff and return passed')
 }finally{await b.close()}
})()
