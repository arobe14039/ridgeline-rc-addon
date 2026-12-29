// Browser check of the offroad trials: prompt, checkpoints, faults and respawns,
// medals, the ghost, the menu and vehicle limits. Set SHOTS to a folder to keep
// screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const source=readFileSync(__dirname+'/trial-driver.mjs','utf8')
const follow=source.slice(source.indexOf('export function follow'),source.indexOf('const posts=')).replace('export ','')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(60000)
 const errors=[]
 // A steady crawler, so that the pilot's clean run stays clean.
 await page.addInitScript(()=>{localStorage.rig??='thistlejack'})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('const input=run?{}:controller(dt)','const input=window.autopilot?testPilot():controller(dt)')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
const follow=(()=>{const V=sim.p.constructor,{abs,min,max,sin,cos,hypot,atan2}=Math,clamp=(x,l,h)=>max(l,min(h,x));${follow};return follow})()
let at=0
function testPilot(){
 const {path}=trials.event,near=i=>hypot(path[i].x-sim.p.x,path[i].z-sim.p.z)
 let best=max(0,at-8)
 for(let i=best;i<=min(path.length-1,at+14);i++)if(near(i)<near(best))best=i
 at=best
 const {gas,steer,pitch}=follow(sim,path,at,1)
 return {gas,steering:steer,airPitch:pitch}
}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return [x,z,arrival||joining?-1:course,low]}
window.until=(text,seconds)=>{for(let i=0;i<seconds*60;i++){frame(last+1000/60);if($('trialNote').textContent.includes(text))return $('trialNote').textContent}return null}
window.go=on=>{at=0;window.autopilot=on}
window.approach=id=>{const e=events.find(e=>e.id===id),g=e.gates[0];teleport({x:g.x,z:g.z,y:g.y+.8,a:atan2(-g.dx,-g.dz)});frame(last+20)}
window.shove=(dx,dy,dz)=>{sim.p.x+=dx;sim.p.y+=dy;sim.p.z+=dz}
window.where=()=>({at:sim.p.toArray(),speed:sim.v.length(),next:trials.next})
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
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=trial-'+Date.now()+'&course=4')
 await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await page.evaluate(()=>approach('timber-yard'))
 assert.equal(await text('challengeTitle'),'Timber Yard')
 assert.match(await text('challengeDetail'),/^Medium/)
 await shot('trial-challenge')
 await page.keyboard.press('x')
 assert.equal(await text('gear'),'4H')
 assert.equal(await text('trialBest'),'NO BEST YET · GOLD 0:48')
 await page.evaluate(()=>{go(true);tick(420)})
 assert.match(await text('trialBest'),/NO BEST YET/)
 await shot('trial-drive')
 // Knocked off the boards: five seconds, and back at the last checkpoint.
 const before=await page.evaluate(()=>{go(false);shove(5,.5,0);tick(2);return where()})
 assert.match(await text('trialNote'),/\+5 s$/)
 assert.ok(before.speed<4)
 assert.match(await text('trialBest'),/1 FAULT/)
 assert.match(await text('paceText'),/^Gold · \d+ s left$/)
 await shot('trial-fault')
 // Recover does the same.
 await page.keyboard.press('r');await page.evaluate(()=>tick(1))
 assert.match(await text('trialBest'),/2 FAULTS/)
 // A cable ends the run.
 await page.evaluate(()=>{cable(true);tick(3);cable(false)})
 assert.match(await text('trialNote'),/^Run cancelled/)
 // Again, clean to the end.
 await page.keyboard.press('b')
 assert.ok(!/FAULT/.test(await text('trialBest')))
 const done=await page.evaluate(()=>{go(true);return until('First run',110)})
 assert.match(done??'',/^No faults · First run \d:\d\d\.\d{3}$/)
 assert.match(await text('medalName'),/^(Gold|Silver|Platinum)$/)
 await shot('trial-finish')
 // X goes straight on to a trial still to win, and back again.
 const next=await text('trialNextName')
 assert.equal(await page.isVisible('#trialPace'),false)
 assert.ok(await page.isVisible('#trialNext'));await page.keyboard.press('x')
 await page.waitForFunction(name=>document.getElementById('mode').textContent.startsWith(name.toUpperCase()),next,{timeout:5000,polling:100})
 assert.equal(await page.isVisible('#trialMedal'),false)
 await page.evaluate(()=>{go(false);tick(400)})
 // The run drives as a ghost in free roam and shows in the prompt.
 await page.click('#trialExit')
 await page.evaluate(()=>{approach('timber-yard');tick(200)})
 assert.equal(await page.evaluate(()=>traffic()),1)
 assert.match(await text('challengeBoard'),/^1Tester\d:\d\d\.\d{3}$/)
 await page.click('#menu')
 assert.ok(await page.locator('#climbs button').count()>=3)
 assert.match(await page.locator('#climbs button').first().innerText(),/Timber Yard[\s\S]*(Gold|Silver|Platinum)/i)
 assert.ok(await page.locator('#medalCase i').count()>=12)
 assert.equal(await page.locator('#medalCase i:not([data-medal=""])').count(),1)
 assert.match(await text('medalCase'),/^Medals in this vehicle · [01] of \d+ Gold/)
 await shot('trial-menu')
 await page.setViewportSize({width:390,height:780})
 await page.waitForFunction(()=>[...document.querySelectorAll('#climbs button')].every(b=>b.scrollWidth<=b.clientWidth),null,{timeout:5000})
 await shot('trial-menu-phone')
 await page.setViewportSize({width:1280,height:720})
 // The drift racer is not offered a trial.
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Apex 27/}).click()
 await page.evaluate(()=>approach('timber-yard'))
 assert.equal(await page.isVisible('#challenge'),false)
 await page.click('#menu')
 assert.equal(await page.locator('#climbs button').count(),0)
 await page.click('[data-tab=vehicle]')
 await page.getByRole('button',{name:/Hay Bale/}).click()
 for(const [button,id,name] of [[1,'trestle','Broken Trestle'],[2,'chopping-block','Chopping Block'],[3,'shelf-life','Shelf Life']]){
   await page.click('#menu')
   await page.click('[data-tab=course]')
   await page.click('#courses button:nth-of-type('+button+')')
   await page.waitForFunction(c=>tick(1)[2]===c,button-1)
   await page.click('#menu')
   await page.click('#climbs button:has-text("'+name+'")')
   const from=(await page.evaluate(()=>{go(true);tick(900);return where()})).next
   assert.ok(from,name+' is under way')
   await shot(id)
   await page.evaluate(()=>go(false))
   await page.click('#trialExit')
 }
 assert.deepEqual(errors,[])
 console.log('Trial prompt, faults, respawns, medals, ghost, menu and vehicle limits passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
