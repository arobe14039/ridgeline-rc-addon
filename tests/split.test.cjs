const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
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
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replace('if(selection||course)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+
   `\nwindow.tick=n=>{for(let i=0;i<n;i++)frame(last+20);return [z,activePad,low,selection,cam.aspect,course]}`
   await r.fulfill({response,body})
 })
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=split-'+Date.now())
 const ready=p=>p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'),null,{timeout:60000})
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
 await guest.click('#menu')
 await guest.getByText('Apex 27',{exact:false}).click()
 assert.equal((await tick(guest))[3],3)
 assert.equal((await tick(page))[3],0)
 await guest.click('#joinLocal')
 assert.equal((await tick(page))[4],before[4])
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
 await page.click('#joinLocal')
 assert.equal(page.frames().length,1)
 assert.deepEqual(errors,[])
 console.log('Split join, independent controllers, vehicles, keyboard, leave and rejoin passed')
 }finally{await b.close()}
})()
