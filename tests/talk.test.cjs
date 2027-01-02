// Horn, greetings, "Come here!" and going to a friend, with two browsers in one room.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',shots=process.env.SHOTS
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],room='/?room=talk'+Date.now()+'&course='+(process.env.COURSE||3)
 async function open(options,name){
   const page=await b.newPage(options)
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(name=>{localStorage.driverName=name},name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('sound.honk?.(','window.honks=(window.honks||0)+1;sound.honk?.(')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+20)};window.ready=()=>{tick();return !joining&&!arrival}
window.at=()=>[x,sim.p.y,z,speed];window.put=(x,z)=>{teleport({x,z,a:0});tick(3)}`})
   })
   await page.goto(url+room)
   await page.waitForFunction(()=>window.ready?.())
   return page
 }
 const one=await open({viewport:{width:960,height:600}},'Waffle')
 // Far from the start: whoever comes later is put down beside the host.
 await one.evaluate(()=>{put(-60,40);tick(20)});await one.waitForTimeout(300);await one.evaluate(()=>tick(3))
 const two=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true},'Badger')
 const soon=async(page,test)=>{for(let i=0;i<60;i++){if(await page.evaluate(test))return;await one.evaluate(()=>tick());await two.evaluate(()=>tick());await new Promise(r=>setTimeout(r,50))}throw Error('Never: '+test)}
 const shot=async(page,name)=>{if(shots){await page.evaluate(()=>tick());await page.waitForTimeout(400)}if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
 const met=await two.evaluate(()=>at());assert.ok(Math.hypot(met[0]+60,met[2]-40)<13,'starts beside the host, not at '+met)
 await one.evaluate(()=>put(0,0));await two.evaluate(()=>put(0,-9))
 await soon(one,()=>[...document.querySelectorAll('.driverTag')].some(t=>t.style.visibility==='visible'))
 // Keys: E is the horn, V opens the cross, a number says it.
 await two.evaluate(()=>{window.honks=0})
 await one.keyboard.press('e');await soon(two,()=>honks===1)
 await one.keyboard.press('v');await soon(one,()=>!document.querySelector('#talk').hidden)
 await shot(one,'cross')
 await one.keyboard.press('1')
 assert.ok(await one.evaluate(()=>document.querySelector('#talk').hidden))
 // The phone's sheet.
 await two.evaluate(()=>document.querySelector('#talkBtn').click());await two.evaluate(()=>tick())
 await shot(two,'sheet')
 const small=await two.evaluate(()=>[...document.querySelectorAll('#talk button')].filter(e=>{const r=e.getBoundingClientRect();return r.height<44||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight}).length)
 assert.equal(small,0)
 await two.evaluate(()=>[...document.querySelectorAll('#talk button')].find(e=>e.textContent==='Hello!').click())
 await soon(one,()=>[...document.querySelectorAll('.driverTag q')].some(q=>!q.hidden&&q.textContent==='Hello!'))
 await shot(one,'bubble')
 // The hub of the wheel is the horn as well, and does not steer.
 await one.evaluate(()=>{window.honks=0})
 const hub=await two.evaluate(()=>{const r=document.querySelector('#steeringWheel').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})
 await two.touchscreen.tap(...hub);await soon(one,()=>honks===1)
 // Come here: a mark for the other one. The horn button and menu stay clear of it.
 await two.evaluate(()=>{document.querySelector('#talkBtn').click();[...document.querySelectorAll('#talk button')].find(e=>e.textContent==='Come here!').click()})
 await soon(one,()=>document.querySelectorAll('.mark-here').length===1)
 await shot(one,'here')
 await one.evaluate(()=>put(-60,40));await soon(one,()=>!!document.querySelector('.mark-here.away'))
 await shot(one,'away')
 // Go there from the Friends page.
 await one.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#tab-friends').click()});await shot(one,'list')
 await one.evaluate(()=>{document.querySelector('#drivers .seat:not(:disabled)').click();[...document.querySelectorAll('#friend button')].find(e=>e.textContent==='Go there').click()})
 await one.evaluate(()=>tick(20))
 const [p,q]=[await one.evaluate(()=>at()),await two.evaluate(()=>at())]
 const d=Math.hypot(p[0]-q[0],p[2]-q[2]);assert.ok(d>4&&d<12.5&&Math.abs(p[1]-q[1])<1,'lands beside the friend: '+d)
 await shot(one,'beside')
 // The host opens the lobby to everybody.
 const listed=async()=>(await (await fetch(url+'/lobbies.json')).json()).filter(l=>/Waffle/.test(l.name)).map(l=>l.drivers)
 assert.deepEqual(await listed(),[])
 await one.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#tab-friends').click();document.querySelector('#whoJoins').click()});await one.waitForTimeout(500)
 assert.deepEqual(await listed(),[2])
 await two.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#tab-friends').click()});await shot(two,'online');assert.ok(await two.evaluate(()=>document.querySelector('#whoJoins').disabled&&/everybody/.test(document.querySelector('#whoJoins').textContent)))
 // The host sends the other one home.
 await one.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#tab-friends').click();document.querySelector('#drivers .seat:not(:disabled)').click();const away=[...document.querySelectorAll('#friend button')].find(e=>e.textContent==='Remove');away.click();away.click()})
 await two.waitForURL(u=>!u.search)
 assert.deepEqual(errors,[])
 console.log('Horn, greetings, marks and visits passed')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
