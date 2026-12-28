// The motor hears the gas pedal during the countdown, while the car waits.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
 page.setDefaultTimeout(+process.env.WAIT||90000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{localStorage.driverName='Ann'})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.log=[]
const plays=sound.update
sound.update=(s,state,pause)=>{window.log.push({left:racing.until,live:racing.live,rev:state.rev??0,pause:!!pause,speed:s.v.length()});return plays(s,state,pause)}
window.live=()=>racing.live
setInterval(()=>frame(last+1000/60),16)`
   await r.fulfill({response,body})
 })
 await page.goto(url+'/?mode=race&room=revs-'+Date.now())
 await page.click('[data-key=car7]')
 await page.click('#builder .bgo');await page.waitForSelector('.rbuilt')
 await page.click('.rgo')
 // On the gas from "3" to "2", off it, then on again through the start.
 const at=n=>page.waitForFunction(n=>document.querySelector('#raceCall').textContent===n,n)
 await at('3');await page.keyboard.down('w')
 await at('2');await page.keyboard.up('w')
 await at('1');await page.keyboard.down('w')
 await page.waitForFunction(()=>window.live());await page.waitForTimeout(1500);await page.keyboard.up('w')
 const log=await page.evaluate(()=>window.log),count=log.filter(f=>f.left>0&&f.left<3),within=(a,b)=>count.filter(f=>f.left<a&&f.left>b)
 assert.ok(count.length>20,'frames in the countdown: '+count.length)
 assert.ok(count.every(f=>!f.pause),'the sound is on during the countdown')
 for(const [a,b,rev] of [[2.7,2.1,1],[1.7,1.1,0],[.7,.05,1]]){
   const part=within(a,b);assert.ok(part.length>3&&part.filter(f=>f.rev===rev).length>part.length*.8,'gas '+rev+' between '+a+' and '+b+': '+part.map(f=>f.rev))
 }
 assert.ok(count.every(f=>f.speed<.5),'the car waits on the grid')
 const after=log.filter(f=>f.live)
 assert.ok(after.length&&after.every(f=>f.rev===0),'after the start the wheels decide')
 assert.ok(after.at(-1).speed>1,'and the car sets off')
 assert.deepEqual(errors,[])
 console.log('Race revs passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
