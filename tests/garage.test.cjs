// The free-roam garage: every card on every vehicle, what a pick does for others
// in the room, and builds kept from the garage before 1.86.0.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const url=(process.env.GAME_URL||'http://localhost:3000')+'/?room=garage-'+Date.now()
 const errors=[]
 const open=async before=>{
  const page=await b.newPage()
  page.setDefaultTimeout(60000);page.on('pageerror',err=>errors.push(String(err)))
  if(before)await page.addInitScript(before)
  await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('gl.render(scene,cam)','void 0').replaceAll('gl.compileAsync(','Promise.resolve(').replace('requestAnimationFrame(frame)','').replace('if(quality.post)trailCamera','if(false)trailCamera')+
`
window.rigsNow=()=>[car,...others.values()].map(o=>o.model.settings)
window.worn=()=>[car,...others.values()].map(o=>String(o.race?.now??''))
window.tick=n=>{while(n--)frame(last+1000/60)}
window.go=index=>{choose(index);tick(2);openGarage();tick(2)}
window.rides=fleet.map((m,i)=>[i,m.id,m.body]).filter(([i,,body])=>!fleet[i].retired&&!['plane','heli'].includes(body))
window.stage=builder.scene
window.pad={mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
window.press=i=>{pad.buttons[i].pressed=true;tick(1);pad.buttons[i].pressed=false;tick(1)}
setInterval(()=>tick(2),50)`
   await r.fulfill({response,body})
  })
  await page.route('**/builder.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replaceAll('gl.render(','void(')})})
  await page.goto(url);await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
  return page
 }
 // Builds of the earlier garage: one in use on Tall Order, one in slot 2.
 const used=Array(26).fill(0),kept=Array(26).fill(0)
 Object.assign(used,{0:5,1:1,3:1,4:1,16:2,20:1,24:2});Object.assign(kept,{3:2,7:1,14:2})
 const a=await open(`localStorage['build:tall-order']??='${JSON.stringify(used)}';localStorage['garage:v1:tall-order:1']??='${JSON.stringify(kept)}'`)
 const peer=await open()
 const text=s=>a.textContent('#builder '+s),spin=(reel,n,by='down')=>a.evaluate(([reel,n,by])=>{for(let i=0;i<n;i++)document.querySelector('#builder [data-key='+by+reel+']').click()},[reel,n,by])
 const current=()=>a.evaluate(()=>rigsNow()[0]),shut=()=>a.waitForFunction(()=>!document.body.classList.contains('editing'))
 await a.click('#garageBtn');await a.waitForSelector('#builder')
 assert.deepEqual([await a.locator('.breel').count(),await a.locator('.bfoot button').count(),await a.locator('.bstats>div').count()],[5,3,3])
 assert.equal(await text('.bpart'),'My old color')
 // Nothing changes until Drive, and an untouched old build stays as it is.
 await spin(0,1);await a.click('[data-key=back]');await shut();assert.deepEqual(await current(),used)
 await a.click('#garageBtn');await a.click('.bgo');await shut();assert.deepEqual(await current(),used)
 // Reset picks the first card of each reel. The old build is still there next time.
 await a.click('#garageBtn');await a.click('[data-key=mix]')
 assert.equal(await text('.bpart'),'Factory')
 await a.click('.bgo');await shut();assert.ok((await current()).every(n=>n===0))
 await a.reload();await a.waitForFunction(()=>window.tick);await a.click('#garageBtn')
 const cards=await a.locator('.bcard').evaluateAll(list=>list.map(c=>c.getAttribute('aria-label')))
 for(const name of ['My old color','My old wheels','My old body','My old setup','Saved 2 wheels','Saved 2 setup'])assert.ok(cards.includes(name),name)
 // Everyone in the room sees new parts, and they survive a reload.
 await spin(1,1);assert.equal(await text('.bpart'),'Beadlock claws')
 await spin(2,2);assert.equal(await text('.bpart'),'Rescue')
 await a.click('.bgo');await shut()
 await peer.waitForFunction(()=>worn()[1]==='0,1,2,2',null,{timeout:20000})
 const built=await current();assert.deepEqual([built[5],built[16],built[17]],[3,4,4])
 await a.reload();await a.waitForFunction(()=>window.tick);assert.deepEqual(await current(),built);assert.equal(await a.evaluate(()=>worn()[0]),'0,1,2,2')
 // Keyboard and controller.
 await a.keyboard.press('e');await a.waitForSelector('#builder')
 for(const k of ['ArrowLeft','ArrowDown'])await a.keyboard.press(k)
 assert.equal(await text('.bpart'),'Climber')
 await a.keyboard.press('Escape');await shut();assert.deepEqual(await current(),built)
 await a.evaluate(()=>{navigator.getGamepads=()=>[pad];document.hasFocus=()=>true;tick(2);press(5)});await a.waitForSelector('#builder')
 await a.evaluate(()=>{press(15);press(13)});assert.equal(await text('.bpart'),'Dish step pins')
 await a.evaluate(()=>press(3));assert.equal(await text('.bpart'),'Factory')
 await a.evaluate(()=>press(1));await shut();assert.deepEqual(await current(),built)
 // A wild motor goes on, and the last reel is one step left of the first.
 await a.click('#garageBtn');await spin(3,4);assert.equal(await text('.bpart'),'Insane');await a.click('.bgo');await shut()
 assert.equal((await current())[7],4)
 // Every card on every vehicle.
 const seen=await a.evaluate(()=>rides.map(([index,id])=>{
  go(index)
  if(!document.body.classList.contains('editing'))throw Error(id+' did not open')
  let count=0
  document.querySelectorAll('.breel').forEach((reel,r)=>{
   const n=reel.querySelectorAll('.bcard').length,first=reel.querySelector('[aria-selected=true]')
   for(let i=0;i<n;i++){
    reel.querySelector('.down').click();tick(3);count++
    stage.updateMatrixWorld()
    stage.traverseVisible(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(id+' has a part in no place')})
   }
   if(reel.querySelector('[aria-selected=true]')!==first)throw Error(id+' did not come round')
  })
  document.querySelector('#builder [data-key=back]').click()
  return id+' '+count
 }))
 assert.ok(seen.length>=9);console.log(seen.join(', '))
 assert.deepEqual(errors,[])
 console.log('Garage passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
