// Real layout checks: driving controls never overlap or leave the screen, stay
// large enough for a thumb, and touch input reaches the vehicle.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const controls=['#map','#dash','#recover','#camera','#rescue','#talkBtn','#garageBtn','#online','#menu','#joinLocal','#drift','#collective','.pedals [data-key=s]','.pedals [data-key=w]','#steeringWheel','#trial','#challenge','#soundHint','#perfHud']
// Touch screens move the tilt or altitude readout out of the dashboard.
const phone=[...controls,'#lean']
const problems=[]
const measure=list=>list.map(s=>[s,document.querySelector(s)]).filter(([,e])=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(([s,e])=>{const r=e.getBoundingClientRect();return [s,r.left,r.top,r.right,r.bottom]})
function check(boxes,width,height,touch,label){
 assert.ok(boxes.length>5,label+' shows its controls')
 for(const [s,l,t,r,b] of boxes){
   if(!(l>=0&&t>=0&&r<=width&&b<=height))problems.push(label+': '+s+' is off screen')
   if(touch&&!['#dash','#lean','#trial','#challenge','#perfHud'].includes(s)&&(r-l<44||b-t<44))problems.push(label+': '+s+' is under 44 px')
 }
 boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>
   a[3]<=b[1]+.5||b[3]<=a[1]+.5||a[4]<=b[2]+.5||b[4]<=a[2]+.5||problems.push(label+': '+a[0]+' overlaps '+b[0])))
}
;(async()=>{
 const browser=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[]
 async function open(options){
   const page=await browser.newPage(options)
   page.setDefaultTimeout(120000)
   // The performance overlay has to fit beside everything else.
   await page.addInitScript(()=>localStorage.setItem('ridgeline.perf','on'))
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+
     '\nwindow.tick=n=>{for(let i=0;i<n;i++)frame(last+20);return {z,speed,steer:sim.steer,keys:Object.keys(keys).filter(k=>keys[k]),view}};window.pick=i=>{choose(i);frame(last+20)};window.near=i=>{if(i===5){teleport({...threshold(runways[course][0]),strip:true});frame(last+20);return}teleport({x:-30,z:20,a:0});frame(last+20);teleport({x:-17,z:44,a:-Math.PI/2});frame(last+20)}'
     await r.fulfill({response,body})
   })
   // Full boards make the tallest prompt and trial display.
   await page.route('**/times.json*',r=>r.fulfill({json:{store:'0',boards:Object.fromEntries([1,'counter-rings'].map(id=>[id,['Sideways Badger','Midnight Lizard','Mmmmmmmmmmmmmmmm'].map((name,i)=>({name,vehicle:'apex-27',time:61.5+i,build:[],splits:[],ghost:null}))]))}}))
   await page.goto(url+'/?room=layout-'+Date.now()+Math.random())
   await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
   await page.evaluate(()=>tick(5))
   assert.match(await page.textContent('#perfHud'),/50FPS.*Picture.*×.*Course/s)
   return page
 }
 try{
 const page=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 for(const [width,height] of [[844,390],[667,375],[932,430],[390,844],[360,640],[430,932],[1080,810],[810,1080]]){
   await page.setViewportSize({width,height})
   for(const [vehicle,index] of [['truck',13],['drift car',3],['helicopter',2],['plane',5]]){
     await page.evaluate(i=>pick(i),index)
     const label=vehicle+' at '+width+'x'+height
     check(await page.evaluate(measure,phone),width,height,true,label)
     // A connected winch adds reel buttons, and rules out a challenge.
     await page.evaluate(()=>{document.querySelector('#challenge').hidden=true;document.querySelector('#reel').hidden=false;document.querySelector('#rescueLabel').textContent='Accept tow?'})
     check(await page.evaluate(measure,[...phone,'#reelin','#reelout']),width,height,true,label+' with a winch')
     await page.evaluate(()=>{document.querySelector('#reel').hidden=true;document.querySelector('#rescueLabel').textContent='Rescue'});await page.evaluate(()=>{const c=document.querySelector('#challenge');if(document.body.classList.contains('challenged'))c.hidden=false})
     if(index===2)continue
     await page.evaluate(i=>near(i),index)
     assert.ok(await page.isVisible('#challenge'),label+' offers the challenge')
     check(await page.evaluate(measure,phone),width,height,true,label+' with a challenge')
     await page.evaluate(()=>{document.querySelector('#challengeAccept').click();tick(1)})
     check(await page.evaluate(measure,phone),width,height,true,label+' in a trial')
     // The finish of an offroad trial, with the longest texts.
     if(index===0){
       await page.evaluate(()=>{const $=id=>document.getElementById(id);$('trialNote').textContent='2 faults · New best 1:02.345 (−12.345)';$('medalName').textContent='Platinum';$('medalGoal').textContent='Platinum is 1:02 without a fault';$('trialNextName').textContent='Prospector’s Trail';$('trialMedal').style.animation='none';$('trialMedal').hidden=$('trialNext').hidden=false})
       check(await page.evaluate(measure,[...phone,'#trialMedal']).then(l=>l.filter(b=>b[0]!=='#trial')),width,height,true,label+' at the finish')
       await page.evaluate(()=>{document.querySelector('#trialMedal').hidden=true})
     }
     // Controller players also see the D-pad direction under each button.
     await page.evaluate(()=>{document.body.classList.add('controller');document.querySelector('#trialNote').textContent='+10 s winch';document.querySelector('#trialBoard').hidden=true;document.querySelector('#cableStatus').textContent='WINCH  ·  4.2 m  ·  31 N  ·  RB to detach'})
     assert.ok(await page.isVisible('#trialExit + .dpad'),label+' shows the D-pad shortcuts')
     check(await page.evaluate(measure,[...phone,'#cableStatus']),width,height,false,label+' in a trial with a controller')
     await page.evaluate(()=>{document.body.classList.remove('controller');document.querySelector('#cableStatus').textContent=''})
     await page.evaluate(()=>{document.querySelector('#trialExit').click();tick(1)})
   }
   // Every tab fits its width, with a reachable close button.
   await page.tap('#menu')
   for(const tab of ['vehicle','course','online','settings','drive']){
     await page.tap('[data-tab='+tab+']')
     const fit=await page.evaluate(()=>{const b=document.querySelector('#mbody'),c=document.querySelector('#close').getBoundingClientRect();return [b.scrollWidth-b.clientWidth,c.right,c.top]})
     assert.ok(fit[0]<=1&&fit[1]<=width&&fit[2]>=0,tab+' tab at '+width+'x'+height)
   }
   await page.tap('#close')
 }
 // A tablet in split screen: each player has a controller and half the width.
 for(const [width,height] of [[1180,820],[1366,1024],[1112,834]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>pick(13))
   await page.evaluate(()=>document.body.classList.add('duo','controller'))
   check(await page.evaluate(measure,['#map','#dash','.tl','#lean','#garageBtn','#online','#menu','#joinLocal']),width/2,height,false,'split screen at '+width+'x'+height)
   await page.evaluate(()=>document.body.classList.remove('duo','controller'))
 }
 assert.deepEqual(problems,[])
 // Thumbs: steer from anywhere on the left, slide between pedals.
 await page.setViewportSize({width:844,height:390})
 await page.evaluate(()=>pick(3))
 const cdp=await page.context().newCDPSession(page)
 const touch=async(type,...points)=>{
   await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x:Math.round(x),y:Math.round(y)}))})
   // The browser delivers moves with its next frame.
   await page.waitForTimeout(80)
 }
 const center=async s=>{const b=await page.locator(s).boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
 const gas=await center('.pedals [data-key=w]'),brake=await center('.pedals [data-key=s]'),drift=await center('#drift')
 await touch('touchStart',[1,260,250])
 await touch('touchStart',[1,260,250],[2,...gas])
 await touch('touchMove',[1,320,250],[2,...gas])
 let state=await page.evaluate(()=>tick(30))
 assert.deepEqual(state.keys,['w'])
 assert.ok(state.steer<-.05&&state.speed>.5,'steering and throttle together')
 const wheel=await center('#steeringWheel')
 assert.ok(Math.abs(wheel[0]-260)<3,'the wheel meets the thumb')
 await touch('touchMove',[1,320,250],[2,...drift])
 assert.deepEqual((await page.evaluate(()=>tick(1))).keys.sort(),[' ','w'])
 await touch('touchMove',[1,320,250],[2,...brake])
 assert.deepEqual((await page.evaluate(()=>tick(1))).keys,['s'])
 await touch('touchEnd')
 state=await page.evaluate(()=>tick(1))
 assert.deepEqual(state.keys,[])
 await page.tap('#camera')
 assert.equal((await page.evaluate(()=>tick(1))).view,(state.view+1)%3)
 // Every land vehicle has the Drift button. In 4L a truck only brakes.
 for(const [index,shown] of [[1,true],[4,true],[8,true],[9,true],[11,true],[13,true],[14,true],[15,true],[16,true],[17,true],[18,true],[2,false],[5,false]]){
   await page.evaluate(i=>pick(i),index)
   assert.equal(await page.locator('#drift').isVisible(),shown,'Drift button for vehicle '+index)
 }
 await page.evaluate(()=>pick(13))
 await page.tap('#gear')
 assert.equal(await page.locator('#drift').isVisible(),false,'no Drift button in 4L')
 await page.tap('#gear')
 assert.ok(await page.locator('#drift').isVisible(),'the Drift button returns in 4H')
 await page.close()

 // Three players: the page itself and two frames, a quarter each.
 const quad=await open({viewport:{width:1920,height:1080}})
 for(let n=1;n<3;n++){
   await quad.evaluate(()=>localSeat.join(null))
   const frame=quad.frames().at(-1)
   await frame.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE')&&document.querySelector('#arrival').hidden)
 }
 const views=quad.frames(),over=['.tl','#rescue','#garageBtn','#menu','#joinLocal','#dash','#map','#trial','#challenge','#race','#raceItem','#itemName','#cableStatus','#perfHud']
 assert.equal(views.length,3)
 for(const view of views)await view.evaluate(()=>{tick(5);near(13)})
 const texts=()=>{const $=id=>document.getElementById(id);$('trialNote').textContent='2 faults · New best 1:02.345 (−12.345)';$('medalName').textContent='Platinum';$('medalGoal').textContent='Platinum is 1:02 without a fault';$('trialNextName').textContent='Prospector’s Trail';$('trialMedal').style.animation='none';$('trialMedal').hidden=$('trialNext').hidden=false;$('cableStatus').textContent='WINCH  ·  4.2 m  ·  31 N  ·  RB to detach'}
 const racing=()=>{const $=id=>document.getElementById(id);document.body.classList.add('race');$('trialMedal').hidden=$('trial').hidden=true;$('race').hidden=$('raceCogs').hidden=$('raceItem').hidden=$('itemName').hidden=$('raceTow').hidden=false
   $('racePlace').textContent='12';$('raceOf').textContent='of 12';$('raceLap').textContent='LAP 3 / 3';$('raceTime').textContent='1:23.456';$('cogCount').textContent='10';$('raceNote').textContent='Wrong way';$('raceNews').textContent='Midnight Lizard hit you with a red wrench';$('itemName').innerHTML='<b>Triple boost</b>Hold X to keep it behind you'}
 for(const [stage,set] of [['a challenge',()=>{}],['the finish of a trial',()=>{document.querySelector('#challengeAccept').click();tick(1)}],['a race',racing]]){
   for(const view of views){await view.evaluate(set);if(stage.includes('trial'))await view.evaluate(texts)}
   if(stage.includes('challenge'))for(const view of views)assert.ok(await view.isVisible('#challenge'),'every quarter offers the challenge')
   for(const [width,height] of [[1280,720],[1920,1080],[3440,1440]]){
     await quad.setViewportSize({width,height});await quad.waitForTimeout(400)
     for(const [n,view] of views.entries())for(const controller of [false,true]){
       await view.evaluate(on=>document.body.classList.toggle('controller',on),controller)
       check(await view.evaluate(measure,over),width/2-(n?1:0),height/2-(n>1?3:0),false,'player '+(n+1)+' of 3 in '+stage+' at '+width+'x'+height+(controller?' with a controller':''))
     }
     // The free quarter asks for the fourth player.
     assert.ok(await quad.evaluate(()=>{const r=document.querySelector('#freeSeat').getBoundingClientRect();return r.left>=innerWidth/2-1&&r.top>=innerHeight/2-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}))
   }
 }
 // Nothing player one opens reaches into the quarters of the others.
 await quad.evaluate(()=>{document.body.classList.remove('race');document.querySelector('#race').hidden=true;document.body.classList.add('controller')})
 for(const [width,height] of [[1280,720],[1920,1080],[3440,1440]]){
   await quad.setViewportSize({width,height});await quad.waitForTimeout(400)
   for(const id of ['panel','atlas','driver','performancePanel']){
     const box=await quad.evaluate(id=>{const d=document.getElementById(id);d.showModal();const r=d.getBoundingClientRect(),s=getComputedStyle(d,'::backdrop');d.close();return [r.left,r.top,r.right,r.bottom,parseFloat(s.right),parseFloat(s.bottom)]},id)
     assert.ok(box[0]>=0&&box[1]>=0&&box[2]<=width/2+1&&box[3]<=height/2+1,id+' stays in its quarter at '+width+': '+box)
     assert.ok(Math.abs(box[4]-width/2)<2&&Math.abs(box[5]-height/2)<2,id+' darkens only its quarter: '+box)
   }
 }
 assert.deepEqual(problems,[])
 await quad.close()

 // Desktop: no touch controls at any window size, and the menu works by keys.
 const desk=await open({viewport:{width:1440,height:810}})
 for(const [width,height] of [[1920,1080],[1440,810],[1024,640],[800,600]]){
   await desk.setViewportSize({width,height})
   assert.equal(await desk.isVisible('#steeringWheel'),false)
   check(await desk.evaluate(measure,[...controls,'#hints']),width,height,false,'desktop at '+width+'x'+height)
 }
 await desk.setViewportSize({width:1440,height:810})
 await desk.keyboard.press('Escape')
 assert.ok(await desk.isVisible('#panel'),'Escape opens the menu')
 await desk.keyboard.press('ArrowUp')
 for(let i=0;i<5&&await desk.getAttribute('[data-tab=vehicle]','aria-selected')!=='true';i++)await desk.keyboard.press(await desk.getAttribute('[data-tab=drive]','aria-selected')==='true'?'ArrowRight':'ArrowLeft')
 assert.equal(await desk.getAttribute('[data-tab=vehicle]','aria-selected'),'true')
 await desk.keyboard.press('ArrowDown')
 assert.ok(await desk.evaluate(()=>document.activeElement.closest('[data-pane=vehicle]')))
 await desk.keyboard.press('Escape')
 assert.equal(await desk.isVisible('#panel'),false)
 // Every vehicle card shows its own picture.
 await desk.click('#menu');await desk.click('[data-tab=vehicle]')
 const shots=await desk.evaluate(async()=>{const list=[...document.querySelectorAll('#vehicles button')].map(b=>b.querySelector('img'));await Promise.all(list.map(i=>i?.decode()));return list.map(i=>i?.naturalWidth?i.src:null)})
 assert.ok(shots.length>=5&&shots.every(Boolean)&&new Set(shots).size===shots.length,'each vehicle needs its picture: run tools/vehicle-cards.cjs')
 await desk.click('#close')
 // Speeds start in MPH. The switch changes the display, and is kept.
 const speeds=()=>desk.textContent('#speedUnit')
 assert.equal(await speeds(),'MPH')
 await desk.click('#menu');await desk.click('[data-tab=settings]')
 assert.equal(await desk.textContent('#unitSwitch'),'Speed MPH')
 await desk.click('#unitSwitch')
 assert.equal(await desk.textContent('#unitSwitch'),'Speed KM/H')
 await desk.click('#close')
 assert.equal(await speeds(),'KM/H')
 assert.equal(await desk.evaluate(()=>localStorage.getItem('ridgeline.speedUnit')),'kmh')
 // Key reminders step aside after some driving, and return for a new vehicle.
 assert.ok(await desk.isVisible('#hints'))
 await desk.evaluate(()=>{pick(3);tick(1)})
 // Ahead of the start pad is an obstacle, so drive back and forth. A car that
 // gets caught on something there is recovered.
 const settled=()=>desk.evaluate(()=>document.body.classList.contains('settled'))
 for(let turn=0;turn<12&&!await settled();turn++){
   const key=turn%2?'s':'w'
   await desk.keyboard.down(key)
   await desk.evaluate(()=>{for(let i=0;i<3;i++)tick(60)})
   await desk.keyboard.up(key)
   if(await desk.evaluate(()=>tick(1).speed)<1)await desk.keyboard.press('r')
 }
 assert.ok(await settled())
 await desk.evaluate(()=>pick(13))
 assert.equal(await desk.evaluate(()=>document.body.classList.contains('settled')),false)
 assert.deepEqual(problems,[])
 assert.deepEqual(errors,[])
 console.log('Touch and desktop layouts, thumb input and menu keys passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
