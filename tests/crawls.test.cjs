// Browser check of the crawl trials: prompt, gates, penalties, winch, ghost and
// vehicle limits. Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(60000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('const input=run?{}:controller(dt)','const input=window.autopilot?creep():controller(dt)')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
function creep(){
 const g=trials.next
 if(!g)return {gas:0,steering:0}
 const yaw=atan2(x-g.x-g.dx*.5,z-g.z-g.dz*.5)
 return {gas:max(.25,min(1,(1.3-speed)*2.5)),steering:max(-1,min(1,2.5*sin(yaw-a)))}
}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return [x,z,arrival||joining?-1:course,low]}
window.until=(text,seconds)=>{for(let i=0;i<seconds*60;i++){frame(last+1000/60);if($('trialNote').textContent.includes(text))return $('trialNote').textContent}return null}
window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.approach=id=>{const s=events.find(e=>e.id===id).start;place(s.x,s.z,s.a)}
window.cable=v=>{Object.defineProperty(rescue,'attached',{get:()=>v,configurable:true})}
window.traffic=()=>trials.ghosts.length
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}`
   await r.fulfill({response,body})
 })
 const shot=async name=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const text=id=>page.textContent('#'+id)
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=crawl-'+Date.now()+'&course=0')
 await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await page.evaluate(()=>approach('garden'))
 assert.equal(await text('challengeTitle'),'Devil’s Garden crawl')
 assert.equal(await text('challengeDetail'),'Medium · No time set yet')
 await shot('crawl-challenge')
 await page.keyboard.press('x')
 assert.equal(await text('gear'),'4H')
 // Low range is one shift away, and a retry starts in 4H again.
 await page.keyboard.press('g')
 assert.equal(await text('gear'),'4L')
 await page.keyboard.press('b')
 assert.equal(await text('gear'),'4H')
 // Recover and winch cost time; the run goes on.
 await page.evaluate(()=>{window.autopilot=true;tick(420)})
 await page.keyboard.press('r')
 await page.evaluate(()=>tick(1))
 assert.equal(await text('trialNote'),'+20 s recovery')
 await page.evaluate(()=>{cable(true);tick(3)})
 assert.equal(await text('trialNote'),'+10 s winch')
 assert.match(await text('trialBest'),/· \+30 S$/)
 await shot('crawl-penalty')
 // Start again and finish clean.
 await page.evaluate(()=>cable(false))
 await page.keyboard.press('b')
 assert.equal(await text('trialBest'),'NO BEST YET')
 await page.evaluate(()=>tick(900))
 await shot('crawl')
 assert.match(await page.evaluate(()=>until('First run',90)),/^Clean run · First run \d:\d\d\.\d{3}$/)
 await page.evaluate(()=>{window.autopilot=false;tick(400)})
 assert.equal(await text('trialNote'),'Retry to go again')
 // The saved run drives as a ghost in free roam and shows in the prompt.
 await page.click('#trialExit')
 await page.evaluate(()=>{approach('garden');tick(200)})
 assert.ok(await page.evaluate(()=>traffic())===1)
 assert.equal(await text('challengeDetail'),'Medium')
 assert.match(await text('challengeBoard'),/^1Tester\d:\d\d\.\d{3}$/)
 await shot('crawl-ghost')
 await page.click('#menu')
 assert.equal(await page.locator('#crawls button').count(),4)
 await shot('crawl-menu')
 await page.setViewportSize({width:390,height:780})
 await shot('crawl-menu-phone')
 // The menu resizes with the next layout.
 await page.waitForFunction(()=>[...document.querySelectorAll('#crawls button')].every(b=>b.scrollWidth<=b.clientWidth),null,{timeout:5000})
 await page.setViewportSize({width:1280,height:720})
 await page.click('[data-tab=vehicle]')
 // The drift racer is not offered a crawl.
 await page.getByRole('button',{name:/Apex 27/}).click()
 await page.evaluate(()=>approach('garden'))
 assert.equal(await page.isVisible('#challenge'),false)
 await page.click('#menu')
 assert.equal(await page.locator('#crawls button').count(),0)
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/K10/}).click()
 for(const [button,id,name] of [[2,'flour','Flour Alps crawl'],[3,'blanket','Blanket Mountain crawl'],[5,'widowmaker','The Widowmaker crawl']]){
   await page.click('#menu')
   await page.click('[data-tab=course]')
   await page.click('#courses button:nth-of-type('+button+')')
   await page.waitForFunction(c=>tick(1)[2]===c,button-1)
   await page.evaluate(id=>approach(id),id)
   assert.equal(await text('challengeTitle'),name)
   await page.keyboard.press('x')
   await page.evaluate(()=>{window.autopilot=true;tick(600)})
   await shot(id)
   assert.match(await page.evaluate(()=>until('First run',90)),/^Clean run/)
   await page.evaluate(()=>{window.autopilot=false})
   await page.click('#trialExit')
 }
 assert.deepEqual(errors,[])
 console.log('Crawl prompt, penalties, clean runs, ghost and vehicle limits passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
