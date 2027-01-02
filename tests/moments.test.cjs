// Two browsers slide side by side: both read what it was, and the menu keeps it.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',shots=process.env.SHOTS
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],room='/?room=moments'+Date.now()+'&course='+(process.env.COURSE||3)
 async function open(options,name){
   const page=await b.newPage(options)
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(name=>{localStorage.driverName=name},name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replace('now-truth>400','now-truth>4000').replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('sound.honk?.(','window.honks=(window.honks||0)+1;sound.honk?.(')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+20)};window.ready=()=>{tick();return !joining&&!arrival}
window.slide=(z,way)=>{sim.p.x=way;sim.p.z=z;sim.v.set(10,0,0);sim.omega.set(0,0,0);sim.q.setFromAxisAngle(new V(0,1,0),-.8);tick()};window.at=()=>[x,sim.p.y,z,speed];window.put=(x,z)=>{teleport({x,z,a:0});tick(3)}`})
   })
   await page.goto(url+room)
   await page.waitForFunction(()=>window.ready?.())
   return page
 }
 const one=await open({viewport:{width:960,height:600}},'Waffle')
 const two=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true},'Badger')
 const soon=async(page,test)=>{for(let i=0;i<60;i++){if(await page.evaluate(test))return;await one.evaluate(()=>tick());await two.evaluate(()=>tick());await new Promise(r=>setTimeout(r,50))}throw Error('Never: '+test)}
 const shot=async(page,name)=>{if(shots){await page.evaluate(()=>tick());await page.waitForTimeout(400)}if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
 for(const p of [one,two])await p.evaluate(()=>put(-20,0))
 const said=p=>p.textContent('#cableStatus')
 let news=''
 for(let i=0;i<60&&!news.includes('Tandem');i++){
   await Promise.all([one.evaluate(i=>slide(0,-20+i*.5),i),two.evaluate(i=>slide(4,-20+i*.5),i)]);await new Promise(r=>setTimeout(r,25));news=await said(one)
 }
 assert.equal(news,'Tandem slide with Badger. That is 1 of 7 moments')
 await soon(two,()=>document.getElementById('cableStatus').textContent.startsWith('Tandem slide with Waffle'))
 await two.tap('#menu');await two.tap('#page-friends')
 assert.equal(await two.locator('#moments .tile>b',{hasText:'Done'}).count(),1);await two.locator('#moments').scrollIntoViewIfNeeded();await shot(two,'moments')
 assert.deepEqual(errors,[]);await b.close();console.log('Moments pass')
})().catch(e=>{console.error(e);process.exit(1)})
