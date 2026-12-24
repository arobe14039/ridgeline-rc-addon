const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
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
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','')+
       '\nwindow.current=()=>[course,id,host,revision,others.size,low];window.spot=()=>[sim.p.x,sim.p.z];window.requestCourse=course=>socket.send(JSON.stringify({revision,course}))'
     await r.fulfill({response,body})
   })
   await p.goto(url)
   await p.waitForFunction(()=>window.current?.()[2])
   return p
 }
 const host=await join(),guest=await join()
 assert.equal(await host.title(),'Ridgeline RC • Kitchen Workshop')
 assert.equal(await host.textContent('#gear'),'4H')
 assert.equal(await host.evaluate(()=>current()[5]),false)
 await host.keyboard.press('g')
 assert.equal(await host.textContent('#gear'),'4L')
 await host.keyboard.press('g')
 await guest.click('#menu')
 assert.ok(await guest.isDisabled('#courses button:first-of-type'))
 await guest.evaluate(()=>requestCourse(0))
 await host.click('#menu')
 await host.waitForTimeout(100)
 assert.equal(await host.evaluate(()=>current()[0]),1)
 await host.click('#courses button:first-of-type')
 await guest.waitForFunction(()=>current()[0]===0&&current()[4]===1)
 const late=await join()
 assert.equal(await late.evaluate(()=>boot.initial),0)
 await late.waitForFunction(()=>current()[0]===0&&current()[4]===2)
 await host.close()
 await guest.waitForFunction(()=>current()[1]===current()[2])
 await guest.click('#menu')
 await guest.click('#courses button:nth-of-type(2)')
 await late.waitForFunction(()=>current()[0]===1&&current()[4]===1)
 await guest.click('#menu')
 await guest.click('#courses button:last-child')
 await late.waitForFunction(()=>current()[0]===2&&current()[4]===1)
 assert.equal(await late.title(),'Ridgeline RC • Playroom Speedway')
 await guest.click('#menu')
 await guest.getByRole('button',{name:/Apex 27/}).click()
 for(const [name,x,z] of [['Whoop Alley',-122,19],['Double & triple',-96,112],['Vortex climb',118,83],['Big Air',90,-112]]){
   await guest.click('#menu')
   await guest.getByRole('button',{name,exact:true}).click()
   const [X,Z]=await guest.evaluate(()=>spot())
   assert.ok(Math.hypot(X-x,Z-z)<1,name+' shortcut')
 }
 assert.deepEqual(errors,[])
 console.log('Host permissions, synchronized course, late join, handoff and return passed')
 }finally{await b.close()}
})()
