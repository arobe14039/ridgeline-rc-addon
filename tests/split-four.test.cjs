// Three and four players on one screen: who drives what, what each one saves,
// controllers that come and go, players who leave, and shared keyboards.
// Give parts by name to run only those: node tests/split-four.test.cjs pads keys
// Set SHOTS to a folder for a screenshot.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const [A,B,X,RT,MENU]=[0,1,2,7,9]
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})),errors=[]
 // A page with `count` controllers. Every frame is stepped by hand and nothing is drawn.
 async function open(count,name){
   const page=await b.newPage({viewport:{width:1280,height:720}})
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
   await page.addInitScript(count=>{
     const pad=index=>({index,log:[],mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),
       vibrationActuator:{effects:['dual-rumble'],playEffect(type,p){pads.find(g=>g.vibrationActuator===this)?.log.push(p);return Promise.resolve('complete')},reset:()=>Promise.resolve('complete')}})
     if(window===parent){window.pads=Array.from({length:count},(_,i)=>pad(i));window.newPad=pad}
     navigator.getGamepads=()=>parent.pads
   },count)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+20);return {x,z,pad:activePad,low,selection,aspect:cam.aspect,size:[gl.domElement.clientWidth,gl.domElement.clientHeight]}}
window.teleport=teleport;window.held=()=>keys;window.pick=i=>{choose(i);tick(5)};window.listed=()=>controlRows().map(r=>r.join(' ')).join(', ')
window.me=()=>({name:driver.name,player:driver.player,rig:localStorage.getItem(storage+'rig')})
window.trial=i=>{startTrial(events.filter(e=>e.course===course)[i]);tick(3);return !!trials.active}
window.count=()=>others.size;window.links=()=>rescue.attached;window.rescueRows=()=>{show('rescue');return [...document.querySelectorAll('#tools button')]}
window.at=()=>[x,z];window.pressMenu=text=>{const b=[...document.querySelectorAll('#panel button')].find(b=>b.getClientRects().length&&b.textContent.startsWith(text));if(!b)return false;b.focus();return true}`})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=four-'+name+'-'+Date.now()+'&course=3')
   const ready=async f=>{await f.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'));return f}
   await ready(page)
   await page.evaluate(()=>{const show=window.notice;window.notes='';window.notice=text=>{notes+=text+'\n';show(text)}})
   const g={page,ready,
     tick:(f,n=1)=>f.evaluate(n=>tick(n),n),
     hold:(pad,button,on)=>page.evaluate(([i,button,on])=>{const b=pads.find(g=>g.index===i).buttons[button];b.pressed=on;b.value=+on},[pad,button,on]),
     frame:async seat=>(await page.$('.seatView[data-seat="'+seat+'"]')).contentFrame(),
     seats:()=>page.evaluate(()=>[...document.querySelectorAll('.seatView')].map(f=>[+f.dataset.seat,f.dataset.place]).sort()),
     // X on a controller, held over several frames.
     async join(pad,seat){
       await g.hold(pad,X,true);await g.tick(page,3)
       const f=await g.frame(seat);assert.ok(f,'player '+seat+' joins')
       await ready(f);const {low}=await g.tick(f,2);assert.equal(low,false,'the X that joined shifts nothing')
       await g.hold(pad,X,false);await g.tick(page);await g.tick(f)
       return f
     },
     async press(pad,button,f){await g.hold(pad,button,true);await g.tick(f);await g.hold(pad,button,false);await g.tick(f)},
     // Holds something and says how far every view's car went.
     async moved(views,on,off,n=40){
       const at=()=>Promise.all(views.map(f=>f.evaluate(()=>at()))),was=await at()
       await on();for(const f of views)await g.tick(f,n);await off()
       return (await at()).map(([x,z],i)=>Math.hypot(x-was[i][0],z-was[i][1]))
     },
     async only(views,i,on,off,what){
       for(const f of views)await g.tick(f,150)
       const went=await g.moved(views,on,off)
       went.forEach((d,k)=>assert.ok(k===i?d>.3:d<.15,what+': '+went.map(d=>d.toFixed(2))))
     },
     only_pad:(views,i,pad)=>g.only(views,i,()=>g.hold(pad,RT,true),()=>g.hold(pad,RT,false),'controller '+pad)}
   return g
 }
 const parts={
 async pads(){
   const g=await open(5,'pads'),{page}=g,full=await g.tick(page)
   await g.only([page],0,()=>g.hold(0,RT,true),()=>g.hold(0,RT,false),'alone')
   const p2=await g.join(1,2)
   assert.match(await page.evaluate(()=>notes),/Players 3 and 4/)
   assert.deepEqual(await g.seats(),[[2,'side']])
   assert.equal((await g.tick(page)).aspect,full.aspect/2)
   // Two at the same moment both get in.
   await g.hold(2,X,true);await g.hold(3,X,true);await g.tick(page,2)
   assert.deepEqual(await g.seats(),[[2,'2'],[3,'3'],[4,'4']])
   const p3=await g.ready(await g.frame(3)),p4=await g.ready(await g.frame(4)),all=[page,p2,p3,p4]
   await g.hold(2,X,false);await g.hold(3,X,false)
   for(const [i,f] of all.entries()){
     const s=await g.tick(f,3)
     assert.equal(s.pad,i);assert.equal(s.low,false)
     assert.ok(Math.abs(s.aspect-full.aspect)<.02,'aspect '+s.aspect)
     assert.ok(Math.abs(s.size[0]-640)<5&&Math.abs(s.size[1]-360)<5,'a quarter: '+s.size)
   }
   // A fifth controller changes nothing.
   await g.hold(4,X,true);await g.tick(page,3);await g.hold(4,X,false);await g.tick(page)
   assert.equal((await g.seats()).length,3)
   // Everybody arrived on a place of their own.
   for(const f of all)await f.waitForFunction(()=>count()===3)
   const spots=await Promise.all(all.map(f=>f.evaluate(()=>at())))
   for(let i=0;i<4;i++)for(let k=0;k<i;k++)assert.ok(Math.hypot(spots[i][0]-spots[k][0],spots[i][1]-spots[k][1])>2,'apart: '+JSON.stringify(spots))
   for(let i=0;i<4;i++)await g.only_pad(all,i,i)
   // Rumble reaches only the one who drives.
   for(const f of all)await g.tick(f,150)
   await page.evaluate(()=>pads.forEach(g=>g.log.length=0))
   await g.hold(2,RT,true);for(const f of all)await g.tick(f,60);await g.hold(2,RT,false)
   const felt=await page.evaluate(()=>pads.map(g=>g.log.length))
   assert.ok(felt[2]>0&&felt.every((n,i)=>i===2||!n),'rumble '+felt)
   // Names, private ids, vehicles and trials are their own.
   const who=await Promise.all(all.map(f=>f.evaluate(()=>me())))
   assert.deepEqual(who.map(w=>w.name),['Tester','Tester P2','Tester P3','Tester P4'])
   assert.equal(new Set(who.map(w=>w.player)).size,4)
   for(const [i,car] of [13,3,7,4].entries())await all[i].evaluate(i=>pick(i),car)
   assert.deepEqual(await Promise.all(all.map(async f=>(await g.tick(f)).selection)),[13,3,7,4])
   assert.equal(new Set(await page.evaluate(()=>['','p2:','p3:','p4:'].map(p=>localStorage.getItem(p+'rig')))).size,4)
   assert.equal(await p3.evaluate(()=>trial(0)),true)
   for(const f of all)assert.equal(await f.isVisible('#trial'),f===p3)
   // A build is saved for the one who made it.
   await p4.click('#garageBtn');for(let i=0;i<2;i++)await p4.click('#builder [data-key=down0]');await p4.click('#builder .bgo');await g.tick(p4,70)
   assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/build:/.test(k))),['p4:build:furrowby'])
   // Unplugged, then back under another number. Nobody else's changes.
   await page.evaluate(()=>pads[2].connected=false);await g.tick(page);assert.equal((await g.tick(p3)).pad,null)
   assert.equal(await p3.isVisible('#needPad'),false,'the right half of the keyboard is free for them')
   await page.evaluate(()=>{pads[2].index=7;pads[2].connected=true});await g.tick(page)
   assert.deepEqual(await Promise.all(all.map(async f=>(await g.tick(f)).pad)),[0,1,7,3])
   // All of them at once, back in another order.
   await page.evaluate(()=>pads.forEach(g=>g.connected=false));for(const f of all)assert.equal((await g.tick(f)).pad,null)
   assert.deepEqual(await Promise.all([p2,p3,p4].map(f=>f.isVisible('#needPad'))),[false,true,true])
   for(const i of [3,0,2,1]){await page.evaluate(i=>pads[i].connected=true,i);await g.tick(page)}
   assert.deepEqual(await Promise.all(all.map(async f=>(await g.tick(f)).pad)),[0,1,7,3])
   assert.equal(await p4.isVisible('#needPad'),false)
   // Player two leaves with the controller alone. The others move up and drive on.
   await p3.evaluate(()=>document.querySelector('#trialExit').click())
   await g.press(1,MENU,p2);await p2.evaluate(()=>{document.querySelector('[data-tab=online]').click()})
   assert.ok(await p2.evaluate(()=>pressMenu('Leave split screen')));await g.press(1,A,p2).catch(()=>{})
   await page.waitForFunction(()=>document.querySelectorAll('.seatView').length===2)
   await g.hold(1,A,false)
   assert.deepEqual(await g.seats(),[[3,'2'],[4,'3']])
   assert.ok(await page.isVisible('#freeSeat'));assert.match(await page.textContent('#freeSeat'),/Player 2/)
   const three=[page,p3,p4];for(const f of three)await f.waitForFunction(()=>count()===2)
   for(const [i,pad] of [0,7,3].entries())await g.only_pad(three,i,pad)
   assert.ok(Math.abs((await g.tick(p3)).aspect-full.aspect)<.02)
   // Somebody new takes the empty seat, with player two's vehicle.
   const again=await g.join(1,2)
   assert.equal((await g.tick(again)).selection,3);assert.equal(await page.isVisible('#freeSeat'),false)
   assert.deepEqual(await g.seats(),[[2,'2'],[3,'3'],[4,'4']])
   // A tow from one seat to another.
   await again.evaluate(()=>pick(13));await p3.evaluate(()=>pick(13))
   await p3.evaluate(()=>{teleport({x:0,z:-30,a:0});tick(30)});await again.evaluate(()=>{teleport({x:0,z:-24,a:0});tick(30)})
   const steps=setInterval(()=>{for(const f of [p3,again])f.evaluate(()=>tick(2)).catch(()=>{})},60)
   await again.waitForFunction(()=>rescueRows().some(b=>b.textContent==='Tow Tester P3'),null,{polling:300})
   await again.evaluate(()=>rescueRows().find(b=>b.textContent==='Tow Tester P3').click())
   await p3.waitForFunction(()=>rescueRows().some(b=>b.textContent.startsWith('Accept tow from Tester P2')),null,{polling:300})
   await p3.evaluate(()=>rescueRows().find(b=>b.textContent.startsWith('Accept')).click())
   for(const f of [p3,again])await f.waitForFunction(()=>links())
   clearInterval(steps)
   // Player one ends it for everybody.
   await g.press(0,MENU,page);await page.click('[data-tab=online]')
   assert.ok(await page.evaluate(()=>pressMenu('End split screen')));await g.press(0,A,page)
   assert.equal(page.frames().length,1)
   const alone=await g.tick(page,2);assert.equal(alone.aspect,full.aspect);assert.equal(alone.pad,0)
   await page.waitForFunction(()=>count()===0)
   await page.close()
 },
 // Player one at the keyboard and three controllers, all of them there from the start.
 async keys(){
   const g=await open(3,'keys'),{page}=g
   await page.keyboard.press('w')
   const p2=await g.join(1,2),p3=await g.join(0,3),p4=await g.join(2,4),all=[page,p2,p3,p4]
   assert.deepEqual(await Promise.all(all.map(async f=>(await g.tick(f)).pad)),[null,1,0,2])
   for(const [i,pad] of [[1,1],[2,0],[3,2]])await g.only_pad(all,i,pad)
   const w=()=>page.keyboard.down('w'),up=()=>page.keyboard.up('w')
   await g.only(all,0,w,up,'W')
   // A menu that a controller opens takes the focus. Player one drives on, also with
   // a key that was down already, and the menu stays as it is.
   await w();await g.press(0,MENU,p3);assert.ok(await p3.isVisible('#panel'))
   await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>held().w),true)
   await up();assert.equal(await page.evaluate(()=>held().w),false)
   await g.press(0,B,p3);await g.press(0,MENU,p3)
   await g.only(all,0,w,up,'W while player three has a menu')
   await g.press(1,MENU,p2);await page.keyboard.press('Escape')
   assert.ok(await page.isVisible('#panel'),'Esc is player one’s');assert.ok(await p2.isVisible('#panel'));assert.ok(await p3.isVisible('#panel'))
   await page.keyboard.press('Escape');assert.equal(await page.isVisible('#panel'),false)
   await page.close()
 },
 // Two at one keyboard, and two controllers that are plugged in later.
 async shared(){
   const g=await open(0,'shared'),{page}=g
   await page.keyboard.press('x')
   const p2=await g.ready(await g.frame(2));await g.tick(p2,2)
   for(const i of [0,1]){
     await page.evaluate(i=>pads.push(newPad(i)),i);await g.tick(page,2)
     // Player one has not driven yet, so the first one could be theirs too.
     if(!i)await page.keyboard.press('w')
   }
   const p3=await g.join(0,3),p4=await g.join(1,4),all=[page,p2,p3,p4]
   assert.deepEqual(await Promise.all(all.map(async f=>(await g.tick(f)).pad)),[null,null,0,1])
   const key=(i,k)=>g.only(all,i,()=>page.keyboard.down(k),()=>page.keyboard.up(k),k)
   await key(0,'w');await key(1,'ArrowUp');await g.only_pad(all,2,0);await g.only_pad(all,3,1)
   await g.only(all,1,()=>p3.evaluate(()=>window.focus()).then(()=>page.keyboard.down('ArrowUp')),()=>page.keyboard.up('ArrowUp'),'the arrows, wherever the focus is')
   assert.match(await p2.evaluate(()=>listed()),/Arrow keys/);assert.doesNotMatch(await p3.evaluate(()=>listed()),/Arrow keys/)
   // Without a controller and with the keyboard taken, the view says what to do.
   await page.evaluate(()=>pads[1].connected=false);await g.tick(page);await g.tick(p4)
   assert.ok(await p4.isVisible('#needPad'));assert.equal(await p2.isVisible('#needPad'),false)
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/split-need-pad.png',timeout:120000})
   assert.match(await p4.evaluate(()=>listed()),/RT/);assert.doesNotMatch(await p4.evaluate(()=>listed()),/Arrow keys/)
   await page.evaluate(()=>pads[1].connected=true);await g.tick(page);await g.tick(p4)
   assert.equal(await p4.isVisible('#needPad'),false)
   // The page of a guest loads again, and one leaves while still loading.
   await p4.evaluate(()=>{setTimeout(()=>location.reload())});await page.waitForTimeout(500)
   const back=await g.ready(await g.frame(4));assert.equal((await g.tick(back)).pad,1)
   await page.evaluate(()=>localSeat.leave(3));await g.hold(0,X,true);await g.tick(page);await g.hold(0,X,false)
   assert.deepEqual(await g.seats(),[[2,'2'],[3,'3'],[4,'4']])
   await page.waitForTimeout(700);await page.evaluate(()=>localSeat.leave(3));await page.waitForTimeout(1500)
   assert.deepEqual(await g.seats(),[[2,'2'],[4,'3']])
   await page.click('#joinLocal');assert.equal(page.frames().length,1)
   await page.close()
 },
 // Seven others are in the room already, so there is one place, and then none.
 async room(){
   const g=await open(3,'room'),{page}=g
   const fill=n=>page.evaluate(n=>{window.crowd=[...window.crowd??[],...Array.from({length:n},()=>new WebSocket(location.origin.replace('http','ws')+'/play'+location.search))]},n)
   await fill(6);await page.waitForFunction(()=>document.querySelectorAll&&localSeat&&crowd.every(s=>s.readyState===1));await page.waitForTimeout(300)
   const p2=await g.join(1,2)
   await g.hold(2,X,true);await g.tick(page,2);await g.hold(2,X,false);await g.tick(page)
   assert.deepEqual(await g.seats(),[[2,'side']]);assert.match(await page.evaluate(()=>notes),/No room for another player/)
   // The last place goes while player three is loading.
   await page.evaluate(()=>crowd.pop().close());await page.waitForTimeout(300)
   await g.hold(2,X,true);await g.tick(page,2);await g.hold(2,X,false);assert.equal((await g.seats()).length,2)
   await fill(1)
   await page.waitForFunction(()=>document.querySelectorAll('.seatView').length===1)
   assert.match(await page.evaluate(()=>notes),/No room for player 3/)
   assert.deepEqual(await g.seats(),[[2,'side']])
   // In a full room player two starts right behind player one and would run into them.
   await p2.evaluate(()=>{teleport({x:8,z:0,a:0});tick(30)})
   await g.only_pad([page,p2],1,1);await g.only_pad([page,p2],0,0)
   await page.close()
 }}
 try{
   const wanted=process.argv.slice(2)
   for(const name of wanted.length?wanted:Object.keys(parts))try{await parts[name]();assert.deepEqual(errors,[]);console.log('split-four',name,'passed')}
   catch(e){console.error(name,e);process.exitCode=1;errors.length=0;for(const c of b.contexts())await c.close()}
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
