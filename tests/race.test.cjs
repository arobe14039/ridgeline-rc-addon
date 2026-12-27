// Two or three players on one server: lobby, a race driven to the flag, results,
// the next track, a late joiner, and the layout of every race screen.
// Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',room='race-'+Date.now()
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[],problems=[]
 async function open(name,options={},path='/?mode=race&room='+room){
   const page=await (await b.newContext({viewport:{width:1280,height:720},...options})).newPage()
   page.setDefaultTimeout(+process.env.WAIT||120000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(name,e.stack)})
   await page.addInitScript(n=>{localStorage.driverName??=n},name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace("import {raceTune,tracks} from './race.js'","import {raceTune,racingLine,tracks,Tracker} from './race.js'")
       .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
let seen=null
function follow(){
 if(course===2){const {brake,airPitch,...input}=pilot(sim);input.pitch=airPitch;return input}
 if(seen?.track!==tracks[course])seen=new Tracker(tracks[course])
 const c=racingLine(tracks[course],sim,seen,window.pace??.7)
 // A phone holds the throttle by itself when nobody touches it. This driver does.
 return {...c,gas:c.gas||1e-6,brake:false}
}
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.state=()=>({x:sim.p.x,y:sim.p.y,z:sim.p.z,speed,course,selection,others:others.size,watching:racing.watching,visible:car.p.visible,live:racing.live,high:sim.model.drive.high})
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
// Frames keep coming on their own, as in a real tab.
setInterval(()=>{if(!window.paused)tick(window.rush??1)},16)`
     await r.fulfill({response,body})
   })
   await page.goto(url+path)
   await page.waitForFunction(()=>window.tick)
   return page
 }
 const shot=async(page,name)=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 const HUD=['#race','#raceItem','#raceNote','#raceOrder','.tl','.tr>#online','.tr>#menu','#recover','#camera','#dash','#map','#hints','.pedals [data-key=w]','.pedals [data-key=s]','#drift','#steeringWheel']
 async function layout(page,sizes,label,touch){
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});await page.waitForTimeout(60)
     const found=await page.evaluate(([list,touch])=>{
       const out=[],stage=document.querySelector('#raceStage')
       if(!stage.hidden){
         const body=stage.querySelector('.rbody')
         if(body.scrollWidth>body.clientWidth+1||stage.scrollWidth>innerWidth+1)out.push('the screen scrolls sideways')
         if(body.clientHeight<90)out.push('the middle has no room: '+body.clientHeight)
         for(const e of stage.querySelectorAll('.rhead button,.rfoot button')){const r=e.getBoundingClientRect();if(r.left<0||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5)out.push(e.textContent+' is off screen');if(r.width<44||r.height<44)out.push(e.textContent+' is small')}
         return out
       }
       const boxes=list.map(s=>[s,document.querySelector(s)]).filter(([,e])=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(([s,e])=>[s,e.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
       if(boxes.length<5)out.push('controls are missing')
       for(const [s,r] of boxes)if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)out.push(s+' is off screen')
       boxes.forEach(([s,a],i)=>boxes.slice(i+1).forEach(([t,b])=>{if(s!=='#race'||t!=='#raceNote')if(a.right>b.left+.5&&b.right>a.left+.5&&a.bottom>b.top+.5&&b.bottom>a.top+.5)out.push(s+' overlaps '+t)}))
       return out
     },[HUD,touch])
     problems.push(...found.map(p=>label+' '+width+'x'+height+': '+p))
   }
 }
 const phones=[[844,390],[667,375],[390,844],[360,640],[810,1080]],desks=[[1920,1080],[1280,720],[1024,640],[800,600]]
 const text=(page,s)=>page.textContent(s)
 try{
 // ---- Lobby
 const ann=await open('Ann')
 await ann.waitForSelector('.rgo')
 assert.match(await text(ann,'.rgo'),/Pick a car/)
 const bo=await open('Bo',{viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 await ann.waitForFunction(()=>document.querySelectorAll('.rlist li').length===2)
 assert.equal(await bo.isDisabled('[data-key=cup1]'),true)
 // This race is for players only. race-bots.test.cjs has the computer drivers.
 assert.equal(await text(ann,'.rcount b'),'6');assert.equal(await ann.isDisabled('[data-key=more]'),true)
 assert.equal(await bo.isDisabled('[data-key=less]'),true);assert.equal(await bo.isDisabled('[data-key=level2]'),true)
 await ann.click('[data-key=level2]');await bo.waitForSelector('[data-key=level2][aria-pressed=true]')
 await layout(ann,desks,'lobby with computer drivers');await layout(bo,phones,'lobby with computer drivers',true)
 for(let n=5;n>=0;n--){await ann.click('[data-key=less]');await bo.waitForFunction(n=>document.querySelector('.rcount b').textContent===String(n),n)}
 assert.equal(await ann.isDisabled('[data-key=less]'),true)
 // Items would shuffle the places this test counts on. race-items.test.cjs has them.
 await ann.click('[data-key=items]');await bo.waitForSelector('[data-key=items][aria-pressed=false]')
 // The host switches cups, which swaps the cars on offer for everyone.
 await ann.click('[data-key=cup1]')
 await bo.waitForFunction(()=>state().selection===0)
 await ann.click('[data-key=cup0]')
 await bo.waitForSelector('[data-key=car6]')
 await bo.tap('[data-key=car6]');await ann.click('[data-key=car7]')
 // Each builds a different car, one with a mouse and one by touch.
 await ann.click('#builder [data-key=down1]');await bo.tap('#builder [data-key=up2]')
 await ann.waitForFunction(()=>document.querySelector('.bpart').textContent==='Gold mesh slicks')
 await bo.waitForFunction(()=>document.querySelector('.bpart').textContent==='Wheelie bar')
 await ann.click('#builder .bgo');await bo.tap('#builder .bgo')
 await ann.waitForSelector('.rbuilt');await bo.waitForSelector('.rbuilt')
 await ann.waitForFunction(()=>/MG Midget/.test(document.querySelector('.rlist').textContent)&&state().selection===7)
 // The arrow keys and Enter work the lobby.
 await ann.keyboard.press('ArrowDown');await ann.keyboard.press('ArrowUp')
 assert.ok(await ann.evaluate(()=>document.querySelector('#raceStage').contains(document.activeElement)))
 await shot(ann,'lobby');await shot(bo,'lobby-phone')
 await layout(ann,desks,'lobby');await layout(bo,phones,'lobby',true)
 await ann.setViewportSize({width:1280,height:720});await bo.setViewportSize({width:844,height:390})
 await bo.tap('.rgo')
 await ann.waitForFunction(()=>/1 of 2 ready/.test(document.querySelector('.rfoot').textContent))
 // ---- Start
 await ann.click('.rgo')
 await ann.waitForFunction(()=>/^[123]$/.test(document.querySelector('#raceCall').textContent))
 const [p,q]=[await ann.evaluate(()=>state()),await bo.evaluate(()=>state())]
 assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>2,'on separate grid slots')
 await ann.evaluate(()=>window.autopilot=true)
 assert.ok((await ann.evaluate(()=>state())).speed<.3,'held on the grid')
 await shot(ann,'countdown')
 await ann.waitForFunction(()=>state().live)
 await bo.evaluate(()=>{window.autopilot=true;window.pace=.55})
 await ann.waitForFunction(()=>state().speed>4)
 assert.equal(await ann.isVisible('#rescue'),false)
 await ann.waitForFunction(()=>document.querySelectorAll('#raceOrder li').length===2)
 await ann.waitForTimeout(3500)
 await shot(ann,'racing');await shot(bo,'racing-phone')
 await layout(ann,desks,'race');await layout(bo,phones,'race',true)
 await ann.setViewportSize({width:1280,height:720});await bo.setViewportSize({width:844,height:390})
 // R puts the car back on the road, still in the race.
 await ann.evaluate(()=>{window.autopilot=false;place(state().x,state().z-26,0)})
 await ann.waitForFunction(()=>/Off the track|Missed/.test(document.querySelector('#raceNote').textContent))
 await ann.keyboard.press('r')
 await ann.waitForFunction(()=>document.querySelector('#raceNote').textContent==='')
 // The menu keeps to race actions.
 await ann.keyboard.press('Escape')
 assert.equal(await ann.isVisible('#mtabs [data-tab=course]'),false)
 assert.ok(await ann.getByRole('button',{name:'Leave race'}).isVisible())
 await ann.keyboard.press('Escape')
 // ---- Someone arrives late and watches the leader.
 const cy=await open('Cy')
 await cy.waitForFunction(()=>state().watching!==null&&state().others===2)
 assert.equal(await cy.evaluate(()=>state().visible),false)
 assert.match(await text(cy,'#raceNote'),/next race/)
 await ann.evaluate(()=>{window.autopilot=true;window.rush=5;});// On a busy computer more frames at once do not make anyone quicker, so Bo waits
 // at the start of the last lap until Ann is home.
 await bo.evaluate(()=>{window.rush=3;window.waiting=setInterval(()=>{if(/LAP 3/.test(document.querySelector('#raceLap').textContent))window.pace=0},50)})
 await ann.waitForFunction(()=>/LAP 3/.test(document.querySelector('#raceLap').textContent))
 await cy.waitForTimeout(500)
 const lead=await ann.evaluate(()=>state()),view=await cy.evaluate(()=>state())
 console.log('leader',lead.x|0,lead.z|0,'watched',view.x|0,view.z|0)
 await shot(cy,'watching')
 await ann.waitForFunction(()=>/win|place/.test(document.querySelector('#raceCall').textContent))
 // Bo has one lap left, and hurries to make the 45 seconds.
 await ann.evaluate(()=>window.rush=1);await bo.evaluate(()=>{clearInterval(window.waiting);window.rush=6;window.pace=.8})
 await shot(ann,'finish')
 // ---- Results
 await ann.waitForSelector('.rtable')
 await bo.waitForSelector('.rtable')
 assert.match(await text(ann,'.rtable'),/1Ann\d:\d\d\.\d{3}\+10.*2Bo\+\d+\.\d{3}\+8/)
 assert.match(await text(ann,'.rhead'),/You finished 1st/);assert.match(await text(bo,'.rhead'),/You finished 2nd/)
 await shot(ann,'results');await shot(bo,'results-phone')
 for(const page of [ann,bo,cy])await page.evaluate(()=>{window.rush=1;window.paused=false})
 await layout(ann,[[1280,720],[800,600]],'results');await layout(bo,[[390,844],[844,390]],'results',true)
 for(const page of [ann,bo,cy])await page.evaluate(()=>document.querySelector('.rgo:not(.wait)')?.click())
 // ---- The next track, now with three cars
 for(const page of [ann,bo,cy])await page.waitForFunction(()=>state().course===4&&state().others===2&&state().live)
 assert.match(await text(ann,'#mode'),/SPEED CUP 2\/4/)
 assert.equal(await cy.evaluate(()=>state().watching),null)
 await ann.waitForTimeout(1500);await shot(cy,'second-track')
 // A reload keeps the seat, the gates and the points.
 await ann.evaluate(()=>window.rush=2)
 await ann.waitForTimeout(2500)
 await ann.reload();await ann.waitForFunction(()=>window.tick)
 await ann.waitForFunction(()=>state().course===4&&state().live&&/LAP/.test(document.querySelector('#raceLap').textContent))
 // The home screen offers the mode, and free roam is untouched.
 const home=await open('Di',{},'/')
 await home.waitForSelector('#hrace')
 await shot(home,'home')
 await home.click('#hrace');assert.equal(await home.getAttribute('#hraceListed [data-value="0"]','aria-pressed'),'true')
 await home.click('#hback');await home.click('#hquick')
 await home.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
 assert.equal(await home.isVisible('#race'),false);assert.equal(await home.isVisible('#garageBtn'),true)
 assert.equal(await text(home,'#mode'),'FREE ROAM')
 assert.deepEqual(problems,[])
 assert.deepEqual(errors,[])
 console.log('Race lobby, start, places, results, next track, watching and layouts passed')
 }catch(e){console.log(problems,errors);throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
