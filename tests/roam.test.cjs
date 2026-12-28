// In the real game a truck has its fast gears in free roam, its trail gears in an
// offroad trial and in 4L, and its race gears in a race.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const page=await b.newPage({viewport:{width:640,height:360}}),errors=[]
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.stack))
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('const input=run?{}:controller(dt)','const input={gas:window.gas||0,steering:0}')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.ready=()=>{tick();return !joining&&!arrival}
window.pace=()=>{teleport({x:0,z:60,a:0});tick(20);window.gas=1;let v=0;for(let i=0;i<200;i++){tick();v=Math.max(v,sim.v.length())};window.gas=0;return v}
window.gears=()=>{tick();return [sim.model.drive.high,!!sim.model.quick]}
window.pick=choose;window.gearbox=shift
window.trial=()=>startTrial(events.find(e=>e.offroad&&e.course===course));window.leave=endTrial`})
 })
 await page.goto(url+'/?room=roam'+Date.now()+'&course=3')
 await page.waitForFunction(()=>window.ready?.())
 for(const [index,stock] of [[1,7.7],[13,11.6],[17,11.4]]){
   const [fast,slow]=await page.evaluate(i=>{pick(i);const fast=pace();gearbox();const slow=pace();gearbox();return [fast,slow]},index)
   assert.ok(fast>stock*1.8,index+' reaches '+fast);assert.ok(slow<4,index+' in 4L '+slow)
 }
 await page.goto(url+'/?room=roamed'+Date.now()+'&course=0')
 await page.waitForFunction(()=>window.ready?.())
 const seen=await page.evaluate(()=>{pick(1);const roam=gears();trial();const inside=gears();leave();return [roam,inside,gears()]})
 assert.deepEqual(seen.map(([high,quick])=>[+high.toFixed(1),quick]),[[15.4,true],[7.7,false],[15.4,true]])
 assert.deepEqual(errors,[])
 console.log('Trucks are fast in free roam only.')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
