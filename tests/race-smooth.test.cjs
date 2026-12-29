// A real race against seven computer drivers, every frame written down: no car
// may leap. Needs a server (GAME_URL, CHROMIUM). About a minute.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const SECONDS=+process.env.SECS||20
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const page=await (await browser.newContext({viewport:{width:640,height:360}})).newPage(),errors=[]
   page.setDefaultTimeout(+process.env.WAIT||90000);page.on('console',m=>{if(m.type()==='error')console.error(m.text())});page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   const fetched=[];page.on('request',r=>fetched.push(r.url()))
   await page.addInitScript(()=>{localStorage.driverName='Eve';localStorage['ridgeline.level']='low'
     // Which race displays were drawn behind the loading screen.
     window.rehearsed=null
     new MutationObserver(()=>{const stage=document.getElementById('rehearsal');if(stage)window.rehearsed={covered:!document.getElementById('arrival').hidden,ids:[...stage.querySelectorAll('[id]')].filter(o=>!o.hidden).map(o=>o.id)}}).observe(document,{childList:true,subtree:true})
   })
   await page.route('**/game.js',async route=>{
     const response=await route.fetch();let body=await response.text()
     const swap=(a,b)=>{assert.ok(body.includes(a),'game.js has changed: '+a);body=body.replace(a,()=>b)}
     // No drawing, so that a slow machine still runs many frames.
     body=body.replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     swap("import {raceTune,tracks} from './race.js'","import {raceTune,racingLine,tracks,Tracker} from './race.js'")
     swap('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
     swap('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')
     swap(' glide.restore()\n',' witness(now);glide.restore()\n')
     body+=`
let seen=null
const wrote=new Map()
window.leaps=[];window.drawn=0;window.watched=0
function follow(){
 if(seen?.track!==tracks[course])seen=new Tracker(tracks[course])
 return racingLine(tracks[course],sim,seen,.97,0)
}
function witness(now){
 if(!window.autopilot)return
 drawn++
 for(const [id,k] of others){
   const p=k.p.position,old=wrote.get(id),near=p.distanceTo(sim.p)
   const next={x:p.x,z:p.z,t:now,epoch:k.proxy.epoch}
   if(old&&old.epoch===next.epoch&&now-old.t>1&&now-old.t<25){
     const dt=(now-old.t)/1000;next.vx=(p.x-old.x)/dt;next.vz=(p.z-old.z)/dt
     // Far away nobody sees it.
     if(old.vx!==undefined&&near<30){watched++;const jump=Math.hypot(next.vx-old.vx,next.vz-old.vz)*dt;if(jump>.3)leaps.push({id,jump:+jump.toFixed(2),near:+near.toFixed(1)})}
   }
   wrote.set(id,next)
 }
}
window.state=()=>({live:racing.live,n:others.size})
const channel=new MessageChannel()
channel.port1.onmessage=()=>{frame(performance.now());setTimeout(()=>channel.port2.postMessage(0),6)}
channel.port2.postMessage(0)`
     await route.fulfill({response,body})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?mode=race&room=smooth-'+Date.now())
   await page.waitForSelector('.rgo');assert.deepEqual(errors,[]);await page.click('[data-key=level0]')
   await page.click('[data-key=car7]');await page.click('#builder .bgo');await page.waitForSelector('.rbuilt');await page.click('.rgo')
   await page.waitForFunction(()=>window.state?.().live)
   // A sound that is only fetched when it should be heard is silent that time.
   for(const name of ['items','vacuum','clockwork'])assert.ok(fetched.some(url=>url.includes('sounds/'+name)),'the sound '+name+' is there before the race')
   await page.evaluate(()=>{window.autopilot=true});await page.waitForTimeout(SECONDS*1000)
   const {leaps,drawn,watched,n}=await page.evaluate(()=>({leaps,drawn,watched,n:state().n}))
   console.log(drawn+' frames, '+watched+' looks at '+n+' other cars, leaps: '+JSON.stringify(leaps.slice(0,8)))
   assert.deepEqual(errors,[]);assert.ok(n>0&&watched>300,'other cars were near')
   assert.deepEqual(leaps,[],'no car leaps')
   // One that Chrome first draws during a race stops the game for up to 0.2 s.
   const shown=await page.evaluate(()=>({...window.rehearsed,all:['race','itemSlot','raceOrder','raceCall','raceRush','raceFlash'].flatMap(id=>[id,...[...document.getElementById(id).querySelectorAll('[id]')].map(o=>o.id)]),left:!!document.getElementById('rehearsal')}))
   assert.ok(shown.covered&&!shown.left,'race displays are drawn once behind the loading screen')
   assert.deepEqual(shown.all.filter(id=>!shown.ids.includes(id)),[],'and none is missing')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
