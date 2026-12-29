// The game starts and plays in browsers that block, fill up or garble storage.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const cases={
 blocked:()=>{for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{configurable:true,get(){throw new DOMException('denied','SecurityError')}})},
 full:()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}},
 broken:()=>{Storage.prototype.getItem=()=>'{'},
 empty:()=>{Storage.prototype.getItem=()=>'null'}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   for(const [name,setup] of Object.entries(cases)){
     const page=await b.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'}),errors=[]
     page.setDefaultTimeout(60000)
     page.on('pageerror',e=>errors.push(e.message))
     await page.addInitScript(setup)
     await page.route('**/game.js',async r=>{
       const response=await r.fetch()
       const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60);return !joining}
window.play=()=>{choose(3);openGarage();garage.close?.();show('settings');panel.close();startTrial(events[0]);endTrial();choose(9);tick(60);return sim.model.id}`
       await r.fulfill({response,body})
     })
     await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=store-'+name+Date.now()+'&course=3')
     await page.waitForFunction(()=>window.tick)
     // Without a saved name the game asks for one.
     if(await page.$('#driver[open]')){await page.fill('#driver input','Zed');await page.keyboard.press('Enter')}
     await page.waitForFunction(()=>tick())
     assert.equal(await page.evaluate(()=>play()),'nettlewasp-200',name)
     assert.deepEqual(errors,[],name)
     await page.close();console.log(name,'ok')
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
