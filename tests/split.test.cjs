const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage()
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.addInitScript(()=>{
   const pads=[0,1].map(index=>({index,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}))
   if(window===parent)window.pads=pads
   navigator.getGamepads=()=>parent.pads
 })
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+
   `\nwindow.peerPaint=()=>[...others.values()].find(r=>r.model.body==='furrowby')?.model.pick.paint;window.peerModels=()=>Array.from(others.values(),r=>r.model.id);window.teleport=teleport;window.toStart=()=>(()=>{const g=events.find(e=>e.course===course&&!e.ring&&eligible(e,sim.model.body)).gates[0];teleport({x:g.x,z:g.z,a:g.a??0});challenge.renew()})();window.fly=()=>{choose(HELI);tick(30);return sim.p.y};window.high=()=>sim.p.y;window.magnet=()=>states.find(([uid])=>uid===id)?.[14]?'Magnet ON':'';window.lens=()=>view;window.held=()=>keys;window.listed=()=>controlRows().map(r=>r.join(' ')).join(', ');window.tick=n=>{for(let i=0;i<n;i++)frame(last+20);return [z,activePad,low,selection,cam.aspect,course]}`
   await r.fulfill({response,body})
 })
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=split-'+Date.now())
 const ready=p=>p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'),null,{timeout:150000,polling:300})
 await ready(page)
 const tick=(p,n=1)=>p.evaluate(n=>tick(n),n)
 const before=await tick(page)
 assert.equal(page.frames().length,1)
 await page.evaluate(()=>pads[1].buttons[2].pressed=true)
 const first=await tick(page)
 assert.equal(first[2],before[2])
 assert.equal(first[4],before[4]/2)
 const guest=page.frames()[1]
 await ready(guest)
 const second=await tick(guest)
 assert.equal(second[1],1)
 assert.equal(second[2],before[2])
 assert.ok(Math.abs(second[4]-first[4])<.01)
 await page.evaluate(()=>{pads[1].buttons[2].pressed=false;pads[1].buttons[7].value=1})
 assert.ok((await tick(guest,50))[0]<second[0]-.5)
 assert.ok(Math.abs((await tick(page,12))[0]-first[0])<.2)
 await page.evaluate(()=>{pads[1].buttons[7].value=0;pads[0].buttons[2].pressed=true})
 assert.notEqual((await tick(page))[2],first[2])
 await page.evaluate(()=>{pads[1].connected=false})
 assert.equal((await tick(page))[1],0)
 assert.equal((await tick(guest))[1],null)
 await page.evaluate(()=>{pads[1].index=3;pads[1].connected=true})
 assert.equal((await tick(page))[1],0)
 assert.equal((await tick(guest))[1],3)
 await page.evaluate(()=>pads[0].connected=false)
 assert.equal((await tick(page))[1],null)
 assert.equal((await tick(guest))[1],3)
 await page.evaluate(()=>pads[0].connected=true)
 assert.equal((await tick(page))[1],0)
 await page.evaluate(()=>{
   const ws=window.friend=new WebSocket(location.origin.replace('http','ws')+'/play'+location.search)
   ws.onmessage=e=>{
     const msg=JSON.parse(e.data)
     if(msg.host){
       const state=Array(53).fill(0);state[17]=13
       state[0]=12;state[6]=state[10]=1
       ws.send(JSON.stringify({revision:msg.revision,state}))
     }
   }
 })
 for(const seat of [page,guest])await seat.waitForFunction(()=>peerModels().length===2)
 await page.evaluate(()=>friend.close())
 await guest.waitForFunction(()=>peerModels().length===1)
 await guest.click('#menu')
 await guest.click('[data-tab=vehicle]')
 await guest.getByRole('button',{name:/Apex 27/}).click()
 assert.equal((await tick(guest))[3],3)
 await guest.click('#menu')
 await guest.click('[data-tab=vehicle]')
 await guest.getByRole('button',{name:/Hay Bale/}).click()
 assert.equal((await tick(guest))[3],4)
 await page.waitForFunction(()=>peerModels().includes('furrowby'))
 assert.equal((await tick(page))[3],before[3])
 await guest.evaluate(()=>setTimeout(()=>document.querySelector('#joinLocal').click()))
 await page.waitForFunction(()=>!document.querySelector('.seatView'));assert.equal((await tick(page))[4],before[4])
 await page.evaluate(()=>pads.length=0)
 await page.keyboard.press('x')
 const other=page.frames()[1]
 await ready(other)
 const start=await tick(other)
 await page.keyboard.down('ArrowUp')
 assert.ok((await tick(other,45))[0]<start[0]-.4)
 await page.keyboard.up('ArrowUp')
 await page.keyboard.down('w')
 assert.ok((await tick(page,60))[0]<first[0]-.4)
 await page.keyboard.up('w')
 // Player two accepts a challenge with / while player one keeps driving.
 await other.evaluate(()=>{toStart();tick(3)})
 assert.equal(await other.isVisible('#challenge'),true)
 assert.equal(await other.textContent('#challengeKey'),'/')
 // Each player's menu lists the keys that work for them.
 assert.match(await other.evaluate(()=>listed()),/Arrow keys.*Right Shift.*Backspace/)
 assert.doesNotMatch(await page.evaluate(()=>listed()),/Arrow keys/)
 // The camera key of player two, also with Shift held. A shortcut of the browser drives nobody.
 const looks=()=>other.evaluate(()=>lens()),seen=await looks()
 await page.keyboard.press('.');assert.equal(await looks(),(seen+1)%3)
 await page.keyboard.down('ShiftRight');await page.keyboard.press('Shift+Period');await page.keyboard.up('ShiftRight');assert.equal(await looks(),(seen+2)%3)
 await page.keyboard.press('.')
 await page.keyboard.down('Meta');await page.keyboard.down('w');assert.equal(await page.evaluate(()=>!!held().w),false);await page.keyboard.up('w');await page.keyboard.up('Meta')
 // Player two flies the helicopter down with the right Shift key and lifts with /.
 const high=await other.evaluate(()=>fly())
 await page.keyboard.down('ShiftRight');await tick(other,40)
 assert.ok(await other.evaluate(()=>high())<high-.2)
 await page.keyboard.up('ShiftRight')
 await page.keyboard.press('/')
 await other.waitForFunction(()=>magnet()==='Magnet ON')
 await page.evaluate(()=>setTimeout(()=>document.querySelector('#joinLocal').click()))
 await page.waitForFunction(()=>!document.querySelector('.seatView'))
 assert.equal(page.frames().length,1)
 assert.deepEqual(errors,[])
 console.log('Split join, independent controllers, vehicles, keyboard, leave and rejoin passed')
 }finally{await b.close()}
})()
