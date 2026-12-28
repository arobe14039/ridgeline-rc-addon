// The Back gesture of a phone: it closes what is open, opens the menu while
// driving, and leaves only when nothing is left to close. And the screen stays
// on while somebody drives.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const page=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[]
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.stack))
 await page.addInitScript(()=>{
   window.locks=[]
   const wakeLock={request:async()=>{const l={released:false,release:async()=>{l.released=true}};locks.push(l);return l}}
   Object.defineProperty(navigator,'wakeLock',{value:wakeLock,configurable:true})
 })
 await page.route('**/start.html',r=>r.fulfill({contentType:'text/html',body:'<p>Before the game</p>'}))
 await page.goto(url+'/start.html')
 await page.goto(url+'/')
 await page.waitForFunction(()=>document.body.matches('.home:not(.loading)'))
 const back=()=>page.evaluate(()=>{history.back();return new Promise(r=>setTimeout(r,400))})
 const open=()=>page.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id).join())

 // Home: back closes the panel and stays in the game.
 await page.tap('#hmenu [data-view=find]')
 assert.ok(await page.evaluate(()=>document.querySelector('#home').matches('.paneled')),'the list of lobbies is open')
 await back()
 assert.ok(await page.evaluate(()=>document.body.matches('.home')&&!document.querySelector('#home').matches('.paneled')),'back closes it')

 // Driving: back opens the menu, and the link still leads to this room.
 await page.tap('#hquick')
 await page.waitForFunction(()=>!document.body.matches('.home')&&document.querySelector('#players').textContent.includes('ONLINE'))
 const room=page.url()
 assert.match(room,/room=public/)
 await page.touchscreen.tap(420,200)
 await back()
 assert.equal(await open(),'panel','back opens the menu')
 assert.equal(page.url(),room,'the address stays that of the room')
 await page.tap('#tab-online')
 await back()
 assert.equal(await open(),'','back closes the menu')

 // A controller whose buttons the browser cannot name gets an answer.
 await page.evaluate(()=>{navigator.getGamepads=()=>[{index:0,id:'Odd',mapping:'',connected:true,axes:[0,0],buttons:[{pressed:true,value:1}]}]})
 await page.waitForFunction(()=>/does not know the buttons/.test(document.querySelector('#fullscreenStatus').textContent))
 await page.evaluate(()=>{navigator.getGamepads=()=>[]})

 // The screen: on while driving, free again after standing still for a while.
 await page.evaluate(()=>driving())
 await page.waitForFunction(()=>locks.length===1&&!locks[0].released)
 await page.evaluate(()=>{const now=performance.now.bind(performance);performance.now=()=>now()+100000})
 await page.waitForFunction(()=>locks[0].released)

 // Twice in a row, without a touch in between, leaves.
 await page.touchscreen.tap(420,200)
 await back()
 assert.equal(await open(),'panel')
 await Promise.all([page.waitForURL('**/start.html'),page.evaluate(()=>{history.back()})])
 assert.deepEqual(errors,[])
 console.log('Back closes, then opens the menu, then leaves. The screen stays on while driving.')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
