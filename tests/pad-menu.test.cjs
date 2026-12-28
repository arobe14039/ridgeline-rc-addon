// Menus with an Xbox controller: LB and RB change tabs and nothing else does,
// the D-pad and left stick reach every button, and the selection is never lost.
// Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const [A,B,LB,RB,MENU,UP,DOWN,LEFT,RIGHT]=[0,1,4,5,9,12,13,14,15]
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[]
 async function open(path,options={}){
   const page=await b.newPage({viewport:{width:1280,height:720},...options})
   page.setDefaultTimeout(60000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(()=>{
     const pads=[0,1].map(index=>({index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}))
     if(window===parent){window.pads=pads;window.live=[window.pads[0]]}
     navigator.getGamepads=()=>parent.live
   })
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.press=(i,n=0)=>{const p=parent.pads[n];p.buttons[i].pressed=true;tick();p.buttons[i].pressed=false;tick()}
window.push=(x,y,frames=1)=>{window.pads[0].axes[0]=x;window.pads[0].axes[1]=y;tick(frames);window.pads[0].axes[0]=window.pads[0].axes[1]=0;tick()}
window.at=()=>{const e=document.querySelector('[data-aim]')??document.body,r=e.getBoundingClientRect(),m=document.querySelector('#mbody').getBoundingClientRect();return {text:e.textContent.slice(0,30),inside:!!e.closest('#mbody'),aimed:e.hasAttribute('data-aim')&&document.querySelectorAll('[data-aim]').length===1,ring:getComputedStyle(e).outlineStyle==='solid'&&parseFloat(getComputedStyle(e).outlineWidth)>=3,seen:r.bottom>m.top&&r.top<m.bottom,tab:document.querySelector('[role=tab][aria-selected=true]').dataset.tab}}
window.pick=i=>{choose(i);tick(2)}
// Press each direction on each button of a screen, then follow the presses.
window.explore=(root,buttons)=>{
 const items=()=>[...document.querySelector(root).querySelectorAll('button:enabled,input:not(#hracecode),a[href],[data-focus]')].filter(e=>e.getClientRects().length)
 const list=items(),start=list.indexOf(document.activeElement),next=list.map(()=>[]),wrong=[],values=()=>list.map(e=>e.matches('.choice')?e.textContent:'').join(),before=values()
 list.forEach((e,i)=>{for(const d of [12,13,14,15]){
   e.focus();press(d)
   const to=items().indexOf(document.activeElement)
   if(to<0)wrong.push(e.textContent+' '+d+' to '+document.activeElement.textContent.slice(0,20))
   else next[i].push(to)
 }})
 if(values()!==before)wrong.push('moving changed a setting: '+before+' to '+values())
 const seen=new Set([start]);for(const i of seen)for(const j of next[i]??[])seen.add(j)
 return {count:list.length,start,wrong,missed:list.filter((e,i)=>!seen.has(i)).map(e=>e.textContent),map:list.map((e,i)=>e.textContent.slice(0,22)+' > '+next[i].map(j=>list[j]?.textContent.slice(0,14)).join(' | '))}
}`})
   })
   await page.goto(url+path)
   await page.waitForFunction(()=>window.tick)
   return page
 }
 const online=page=>page.waitForFunction(()=>{tick();return document.querySelector('#players').textContent.includes('ONLINE')})
 const press=(page,i,n=0)=>page.evaluate(([i,n])=>press(i,n),[i,n])
 const at=page=>page.evaluate(()=>at())
 const shot=(page,name)=>process.env.SHOTS&&page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
 const all=async(page,root,label)=>{
   const r=await page.evaluate(root=>explore(root),root)
   assert.deepEqual(r.wrong,[],label+' keeps the selection')
   assert.ok(r.count>0&&r.start>=0,label+' starts on a button')
   assert.deepEqual(r.missed,[],label+' reaches every button\n'+r.map.join('\n'))
   return r.count
 }
 const good=(s,tab,label)=>{assert.equal(s.tab,tab,label);assert.ok(s.inside&&s.aimed&&s.ring&&s.seen,label+' '+JSON.stringify(s))}
 async function rooms(){
   for(const course of [0,1,4]){
     const page=await open('/?room=pad-'+course+'-'+Date.now()+'&course='+course)
     await online(page)
     for(const [width,height] of [[1280,720],[900,480],[640,900]]){
       await page.setViewportSize({width,height})
       await press(page,MENU)
       for(const tab of ['drive','vehicle','course','online','settings']){
         const label=[tab,course,width].join(' ')
         good(await at(page),tab,label)
         assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.tabbar .gl')].map(e=>[e.getBoundingClientRect(),getComputedStyle(e,':before').content]).every(([r,text],i)=>r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.height>=30&&text===['"LB"','"RB"'][i])&&/Switch tab/.test(document.querySelector('#panel #padbar').textContent)),label+' hint')
         await shot(page,'menu-'+[tab,course,width].join('-'))
         await all(page,'#mbody',label)
         assert.equal((await at(page)).tab,tab,label+': only LB and RB change tabs')
         // The bottom of the tab can be read, and up comes back.
         await page.evaluate(()=>{for(let i=0;i<60;i++)press(13)})
         assert.ok(await page.evaluate(()=>{const m=document.querySelector('#mbody');return m.scrollTop+m.clientHeight>m.scrollHeight-3}),label+' scrolls to the end')
         await page.evaluate(()=>{for(let i=0;i<60;i++)press(12)})
         good(await at(page),tab,label+' back at the top')
         assert.equal(await page.evaluate(()=>document.querySelector('#mbody').scrollTop),0,label+' scrolls to the top')
         await press(page,RB)
       }
       assert.equal((await at(page)).tab,'drive','RB wraps round')
       await press(page,LB);good(await at(page),'settings','LB goes back')
       await press(page,B);assert.equal(await page.isVisible('#panel'),false)
     }
     if(course===0){
       await page.setViewportSize({width:1280,height:720})
       // The stick works both ways. A held stick repeats, a shaky one does not.
       await press(page,MENU);await press(page,RB)
       const first=await at(page)
       await page.evaluate(()=>push(.9,0));const second=await at(page)
       assert.notEqual(second.text,first.text)
       await page.evaluate(()=>push(-.9,0));assert.equal((await at(page)).text,first.text)
       await page.evaluate(()=>{window.pads[0].axes[0]=.62;tick();window.pads[0].axes[0]=.55;tick();window.pads[0].axes[0]=.62;tick();window.pads[0].axes[0]=0;tick()})
       assert.equal((await at(page)).text,second.text,'one shaky push is one step')
       const jumps=await page.evaluate(()=>{const e=document.activeElement;push(0,.9,50);return e!==document.activeElement&&document.activeElement.textContent})
       assert.ok(jumps);good(await at(page),'vehicle','held stick')
       await press(page,B)
       // Steering held while the menu opens does not move the selection.
       await page.evaluate(()=>{window.pads[0].axes[0]=1;tick(3);press(9);tick(60)})
       assert.match((await at(page)).text,/Resume/)
       await page.evaluate(()=>{window.pads[0].axes[0]=0;tick()})
       // A mouse click hides the browser's own focus ring. Ours stays.
       await page.click('[data-tab=settings]');await page.click('#sound')
       await press(page,DOWN);good(await at(page),'settings','after the mouse')
       await page.click('[data-tab=online]')
       await press(page,DOWN);good(await at(page),'online','after a click on a tab')
       // The selected button is disabled or removed: carry on from there.
       await press(page,RB);await press(page,DOWN)
       await page.evaluate(()=>{document.activeElement.disabled=true;press(15)});good(await at(page),'settings','disabled')
       await page.evaluate(()=>{document.activeElement.remove();press(0)});good(await at(page),'settings','removed')
       await press(page,B)
       // Name dialog and map opened from the menu go back to a working menu.
       await press(page,MENU);await press(page,LB);await press(page,A);assert.ok(await page.isVisible('#driver'))
       await press(page,B);await press(page,DOWN);good(await at(page),'settings','after the name dialog')
       await press(page,B)
       // A setting changes only after A opens it. A keeps the value, B undoes it.
       await press(page,MENU);await press(page,RB)
       const row=()=>page.evaluate(()=>{const b=document.querySelector('#diff0');return {value:b.querySelector('b').textContent,open:b.matches('.open'),aimed:b.hasAttribute('data-aim'),arrows:getComputedStyle(b.querySelector('i')).visibility==='visible',hint:document.querySelector('#panel #padbar').innerText.replace(/\s+/g,' ')}})
       await page.evaluate(()=>{document.querySelector('#diff0').focus();tick()});const shut=await row()
       assert.ok(shut.aimed&&!shut.open&&!shut.arrows,JSON.stringify(shut));assert.match(shut.hint,/^\s*Change.*Close menu/)
       await press(page,RIGHT);assert.deepEqual([(await row()).value,(await row()).aimed],[shut.value,false],'right moves on')
       await press(page,LEFT);assert.ok((await row()).aimed,'left comes back')
       await press(page,A);let now=await row();assert.ok(now.open&&now.arrows,'A opens it');assert.match(now.hint,/Change.*Done.*Undo/);assert.doesNotMatch(now.hint,/Close menu/)
       await shot(page,'open-row')
       await press(page,RIGHT);now=await row();assert.ok(now.open&&now.aimed);assert.notEqual(now.value,shut.value)
       await press(page,B);now=await row();assert.deepEqual([now.value,now.open],[shut.value,false],'B undoes');assert.ok(await page.isVisible('#panel'))
       await press(page,A);await press(page,LEFT);const kept=(await row()).value;assert.notEqual(kept,shut.value)
       await press(page,A);now=await row();assert.deepEqual([now.value,now.open],[kept,false],'A keeps')
       await press(page,A);await press(page,DOWN);now=await row();assert.ok(!now.open&&!now.aimed,'down leaves an open row')
       await page.evaluate(()=>{document.querySelector('#diff0').focus();tick();press(0);press(5)});assert.ok(!(await row()).open);assert.equal((await at(page)).tab,'course','RB leaves an open row')
       await press(page,LB)
       // A mouse has an arrow for each way.
       await page.hover('#diff0');await page.click('#diff0 [data-by="1"]');assert.equal((await row()).value,shut.value);await page.click('#diff0 [data-by="-1"]');assert.equal((await row()).value,kept)
       await press(page,B)
       // Rescue has no tabs.
       await press(page,UP);assert.ok(await page.isVisible('#panel.compact'));await press(page,RB)
       await all(page,'#mbody','rescue');assert.equal(await page.isVisible('#mtabs'),false);await press(page,B)
       // A guest cannot pick a course, but can still read the tab and leave it.
       await page.evaluate(()=>{for(const b of document.querySelectorAll('#courses button'))b.onclick=null;press(9);press(5);press(5);for(const b of document.querySelectorAll('.pane[data-pane=course] button'))b.disabled=true;for(const i of [13,12,15,0])press(i)})
       assert.equal((await at(page)).tab,'course');await press(page,RB);good(await at(page),'online','after an empty tab')
     }
     await page.close()
   }
 }
 async function home(){
   const page=await open('/')
   await page.waitForFunction(()=>(tick(),!document.body.classList.contains('loading')))
   await all(page,'#home','home')
   for(const view of ['find','create','race','racecode','code']){
     await page.evaluate(v=>{(v==='race'?document.querySelector('#hrace'):v==='racecode'?document.querySelector('#hracejoin'):document.querySelector('#hmenu [data-view='+v+']')).click();tick();press(13);tick()},view)
     await all(page,'#hpanel','home '+view);await shot(page,'home-'+view)
     if(view!=='race')await page.evaluate(()=>{press(1);if(!document.querySelector('#hpanel').hidden)press(1)})
   }
   await page.close()
 }
 async function race(){
   const page=await open('/?mode=race&room=pad-race-'+Date.now())
   await page.waitForFunction(()=>{tick();return document.querySelector('.rcars button')})
   for(const [width,height] of [[1280,720],[900,480]]){
     await page.setViewportSize({width,height});await page.evaluate(()=>{document.querySelector('.rcars button').focus();tick()})
     await all(page,'#raceStage','race lobby '+width)
     await shot(page,'race-'+width)
   }
   // The stick chooses a car, then moves between the reels and turns them.
   await page.evaluate(()=>{document.querySelector('.rcars button').focus();push(.9,0);press(0)})
   const choice=()=>page.textContent('.bpart'),reel=()=>page.textContent('.breel.on h3')
   assert.equal(await reel(),'Wheels');assert.equal(await choice(),'Factory')
   await page.evaluate(()=>push(0,.9));assert.notEqual(await choice(),'Factory')
   await page.evaluate(()=>push(.9,0));assert.equal(await reel(),'Rear')
   // The bumpers do nothing here, and B goes back to the cars.
   await press(page,RB);assert.equal(await reel(),'Rear')
   await press(page,B);assert.ok(await page.isVisible('.rcars'));assert.equal(await page.isVisible('#builder'),false)
   await press(page,A);await press(page,A)
   await page.waitForFunction(()=>{tick();return document.querySelector('.rbuilt')})
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.key),'go')
   await press(page,8);assert.ok(await page.isVisible('#panel'));await press(page,B)
   await page.evaluate(()=>{document.activeElement.blur();press(12)})
   assert.ok(await page.evaluate(()=>document.activeElement.matches('#panel ~ * button,button')),'selection comes back')
   await page.close()
 }
 async function split(){
   const page=await open('/?room=pad-split-'+Date.now()+'&course=1')
   await online(page)
   await page.evaluate(()=>{live=pads;tick();press(2,1)})
   await page.waitForFunction(()=>{tick();const w=document.querySelector('#copilot')?.contentWindow;w?.tick?.();return w?.document.querySelector('#players')?.textContent.includes('ONLINE')})
   const guest=page.frames()[1]
   await press(page,MENU);await guest.evaluate(()=>{tick();press(9,1);press(5,1);press(15,1)})
   await press(page,RB)
   good(await at(page),'vehicle','player one');good(await guest.evaluate(()=>at()),'vehicle','player two')
   assert.ok(await page.isVisible('.tabbar .gl')&&await guest.isVisible('.tabbar .gl'))
   await shot(page,'split')
   // Taking turns, each player keeps their own place.
   for(let i=0;i<2;i++){await press(page,RIGHT);await guest.evaluate(()=>press(13,1))}
   good(await at(page),'vehicle','player one, turns');good(await guest.evaluate(()=>at()),'vehicle','player two, turns')
   await page.close()
 }
 try{
   const only=process.env.ONLY,run={rooms,home,race,split}
   await Promise.all(Object.entries(run).filter(([k])=>!only||only===k).map(([,f])=>f()))
   assert.deepEqual(errors,[])
   console.log('Controller menus passed: every tab, home, race lobby, rescue and split screen')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
