// Four players on one screen go through a race together: lobby, own controllers,
// computer drivers, one who leaves and comes back, results and the next race.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[],began=Date.now()
 const say=text=>console.log(((Date.now()-began)/1000).toFixed(0)+' s  '+text)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.setDefaultTimeout(+process.env.WAIT||150000)
 await page.addInitScript(()=>{
   if(window===parent)window.pads=[0,1,2,3].map(index=>({index,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}))
   navigator.getGamepads=()=>{window.polled=(window.polled||0)+1;return parent.pads}
 })
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   // Frames come from the test, one player at a time, and nothing is drawn.
   const body=(await response.text()).replace(' requestAnimationFrame(frame)\n',' if(!window.still)setTimeout(()=>requestAnimationFrame(frame),60)\n').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')
     .replace('racing.receive(msg.race,','racing.receive(window.news=msg.race,')+
   `\nwindow.me=()=>window.news?.drivers.find(d=>d.id===id);window.host=()=>host===id;window.told=()=>packets;window.pad=()=>activePad
   const packets=[];{const old=things.press;things.press=(...a)=>{packets.push('item');return old(...a)}}
   window.pass=n=>{for(let g=me().gates+1;g<=n;g++)socket.send(JSON.stringify({revision,race:{gate:g,at:9e5}}))}
   window.words=()=>racing.button()`
   await r.fulfill({response,body})
 })
 await page.route('**/builder.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('gl.render(scene,cam)','0')})})
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?mode=race&room=four-'+Date.now())
 // Down and up again, each for as long as it takes everybody's game to look twice.
 const looked=()=>Promise.all(page.frames().map(async f=>{
   const from=await f.evaluate(()=>window.polled||0).catch(()=>0)
   // A part that is still loading does not look yet.
   if(from)await f.waitForFunction(n=>polled>n+2,from)
 }))
 const press=async(pad,button)=>{
   for(const on of [true,false]){
     await page.evaluate(([p,b,on])=>{Object.assign(pads[p].buttons[b],{pressed:on,value:+on})},[pad,button,on])
     await looked()
   }
 }
 const view=async n=>{
   if(n===1)return page.mainFrame()
   const handle=await page.waitForSelector('iframe[data-seat="'+n+'"]')
   return handle.contentFrame()
 }
 const lobby=async n=>{const f=await view(n);await f.waitForFunction(()=>window.news&&window.me?.()&&document.querySelector('#raceStage .rcars'));return f}
 const one=await lobby(1);say('player one is in the lobby')
 // X on a second controller, the button, X again.
 assert.match(await page.textContent('[data-key=split]'),/Split screen/)
 await press(1,2);const two=await lobby(2);say('player two')
 assert.match(await page.textContent('[data-key=split]'),/Add player 3/)
 await page.click('[data-key=split]');const three=await lobby(3);say('player three')
 await press(2,13)
 assert.match(await page.textContent('[data-key=split]'),/Add player 4/)
 await press(3,2);const four=await lobby(4);say('player four')
 const views=[one,two,three,four]
 assert.equal(await page.locator('[data-key=split]').count(),0,'no fifth player')
 assert.equal(await page.locator('[data-key=unsplit]').count(),1)
 assert.deepEqual(await Promise.all(views.map(v=>v.evaluate(()=>pad()))),[0,1,2,3])
 await one.waitForFunction(()=>news.drivers.length===4)
 assert.deepEqual(await one.evaluate(()=>news.drivers.map(d=>d.name)),['Tester','Tester P2','Tester P3','Tester P4'])
 assert.deepEqual(await Promise.all(views.map(v=>v.evaluate(()=>host()))),[true,false,false,false])
 // Every seat has a place of its own on the server.
 assert.equal(new Set(await page.evaluate(()=>['','p2:','p3:','p4:'].map(p=>sessionStorage.getItem(p+'seat')))).size,4)
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT})
 // Pick, customize and ready up, each with the own controller only.
 for(const [i,v] of views.entries()){
   await press(i,0);await v.waitForSelector('#builder')
   for(const other of views)if(other!==v)assert.equal(await other.isVisible('#builder'),false,'only the own quarter')
   await press(i,0);await v.waitForSelector('.rbuilt');say('built '+(i+1))
   await press(i,0)
   if(i<3){await v.waitForFunction(()=>me().ready);assert.deepEqual(await one.evaluate(()=>news.drivers.map(d=>d.ready)),[0,1,2,3].map(k=>k<=i))}
 }
 say('all ready')
 await one.waitForFunction(()=>news.phase!=='lobby')
 let news=await one.evaluate(()=>news)
 assert.equal(news.drivers.filter(d=>d.racing).length,8);assert.equal(news.drivers.filter(d=>d.bot).length,4)
 for(const v of views)await v.waitForFunction(()=>news.phase==='race')
 say('the race is on')
 assert.ok(await one.evaluate(()=>news.drivers.filter(d=>!d.bot).every(d=>d.racing&&d.loaded)),'nobody was left behind while loading')
 await Promise.all(views.map(v=>v.waitForFunction(()=>words()==='A')))
 // An item button is one player's.
 await press(2,2);assert.deepEqual(await Promise.all(views.map(v=>v.evaluate(()=>told().length))),[0,0,1,0])
 // Player three leaves in the middle of it, and comes back to the same place.
 await three.evaluate(()=>pass(2));await one.waitForFunction(()=>news.drivers.find(d=>d.name==='Tester P3').gates===2)
 await three.click('#joinLocal')
 await one.waitForFunction(()=>!news.drivers.find(d=>d.name==='Tester P3')?.id)
 assert.equal(page.frames().length,3)
 for(const v of [one,two,four])assert.deepEqual(await v.evaluate(()=>[news.phase,me().racing]),['race',true])
 assert.equal(await page.evaluate(()=>document.body.classList.contains('quad')),true)
 assert.match(await page.textContent('#freeSeat'),/Player 3/)
 say('player three left, the others drive on')
 await press(2,2);const again=await view(3)
 await again.waitForFunction(()=>window.me?.()?.racing)
 assert.deepEqual(await again.evaluate(()=>[me().gates,me().name]),[2,'Tester P3'])
 assert.equal(await one.evaluate(()=>news.drivers.length),8)
 say('and is back')
 // Everybody is home, then on to the next race when all four have seen the results.
 await again.waitForFunction(()=>document.body.classList.contains('race')&&pad()===2)
 for(const v of [one,two,again,four])await v.evaluate(()=>pass(99))
 for(const v of [one,two,again,four])await v.waitForFunction(()=>news.phase==='results'&&document.querySelector('#raceStage .rtable'))
 say('results')
 assert.ok(await one.evaluate(()=>news.drivers.filter(d=>!d.bot).every(d=>d.points>0)))
 for(const i of [0,1,2])await press(i,0)
 await one.waitForFunction(()=>news.drivers.filter(d=>d.ready).length===3||news.phase!=='results')
 // The last one goes instead: nobody has to wait for a seat that was given up.
 if(await one.evaluate(()=>news.phase==='results')){
   await page.evaluate(()=>localSeat.leave(4))
   await one.waitForFunction(()=>news.phase==='load')
   assert.deepEqual(await one.evaluate(()=>[news.drivers.length,news.drivers.filter(d=>d.bot).length]),[8,5],'a computer driver takes over')
 }
 say('next race')
 await page.evaluate(()=>localSeat.leave())
 assert.equal(page.frames().length,1)
 await one.waitForFunction(()=>news.drivers.filter(d=>d.id&&!d.bot).length===1)
 assert.deepEqual(errors,[])
 console.log('Four players in a race: lobby, controllers, leaving, coming back and results passed')
 }catch(e){
   // What each player saw, for a test that takes minutes to repeat.
   for(const f of b.contexts()[0].pages()[0].frames())console.error(await Promise.race([f.evaluate(()=>[window.pad?.(),window.news?.phase,window.news?.drivers.map(d=>[d.name,d.ready,d.loaded,d.gates].join()),document.activeElement?.textContent.slice(0,40),document.body.className].join(' | ')),new Promise(r=>setTimeout(r,20000,'no answer'))]).catch(e=>e.message))
   throw e
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
