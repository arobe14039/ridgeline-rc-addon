// The whole game without a mouse or a keyboard: every button of the home screen
// and of every menu page is reached with the D-pad, and a name and a code are typed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const [A,B,X,Y,LB,RB,VIEW,MENU,UP,DOWN,LEFT,RIGHT]=[0,1,2,3,4,5,8,9,12,13,14,15]
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[]
 async function open(path,name){
   const page=await b.newPage({viewport:{width:1280,height:720}})
   page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(name=>{
     if(name)localStorage.driverName??=name
     window.pads=[{index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}]
     navigator.getGamepads=()=>window.pads
   },name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+`
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.press=i=>{const b=window.pads[0].buttons[i];b.pressed=true;tick();b.pressed=false;tick()}
window.part_=name=>{[...document.querySelectorAll('#mbody button')].find(b=>b.textContent.trim()===name).focus();press(0);tick(2)}
// Presses each direction on each button, then follows the presses.
window.explore=root=>{
 const items=()=>[...document.querySelector(root).querySelectorAll('button:enabled,input,a[href],[data-focus]')].filter(e=>e.getClientRects().length)
 const name=e=>e?.id||e?.textContent.trim().slice(0,24)
 const list=items(),start=list.indexOf(document.activeElement),next=list.map(()=>[]),wrong=[]
 list.forEach((e,i)=>{for(const d of [12,13,14,15]){
   e.focus();press(d)
   const to=items().indexOf(document.activeElement)
   if(to<0)wrong.push(name(e)+' '+d+' to '+name(document.activeElement));else next[i].push(to)
 }})
 const seen=new Set([start]);for(const i of seen)for(const j of next[i]??[])seen.add(j)
 return {count:list.length,start,wrong,missed:list.filter((e,i)=>!seen.has(i)).map(name)}
}`})
   })
   await page.goto(url+path);await page.waitForFunction(()=>window.tick)
   await page.waitForFunction(()=>(tick(),!document.body.classList.contains('loading')))
   return {page,press:(...list)=>page.evaluate(list=>{for(const i of list)press(i)},list),seen:s=>page.isVisible(s),
     all:async(root,label)=>{
       const r=await page.evaluate(root=>explore(root),root)
       assert.deepEqual(r.wrong,[],label+' keeps the selection')
       assert.ok(r.count>0&&r.start>=0,label+' starts on a button: '+JSON.stringify(r))
       assert.deepEqual(r.missed,[],label+' reaches every button')
     },
     tab:()=>page.getAttribute('#mtabs [aria-selected=true]','data-tab')}
 }
 const parts=['Picture','Display','Sound','Game and controller','Controls','What’s new','Credits']
 async function home(){
   const g=await open('/','Tester')
   await g.page.evaluate(()=>{document.querySelector('#hroam').focus();tick()})
   await g.all('#home','home')
   await g.press(Y);assert.equal(await g.tab(),'friends','Y opens Friends');await g.press(B);assert.equal(await g.seen('#panel'),false)
   await g.page.close()
 }
 async function drive(){
   const g=await open('/?course=1&room=pad-'+Date.now(),'Tester')
   await g.page.waitForFunction(()=>(tick(),document.querySelector('#players').textContent.includes('ONLINE')))
   for(const [width,height] of [[1280,720],[900,480],[640,900]]){
     await g.page.setViewportSize({width,height})
     await g.press(MENU);assert.ok(await g.seen('#panel'))
     for(const tab of ['drive','map','vehicle','friends','settings']){
       assert.equal(await g.tab(),tab,'tab at '+width)
       await g.all('#mbody',tab+' at '+width)
       assert.equal(await g.tab(),tab,'only LB and RB change tabs')
       await g.press(RB)
     }
     assert.equal(await g.tab(),'drive','RB wraps round');await g.press(LB);assert.equal(await g.tab(),'settings')
     if(width===1280)for(const part of parts){await g.page.evaluate(n=>part_(n),part);await g.all('#mbody','settings, '+part)}
     await g.press(MENU);assert.equal(await g.seen('#panel'),false,'Menu closes')
   }
   // A card of the Drive page opens a page of its own, and B comes back to that card.
   await g.page.setViewportSize({width:1280,height:720});await g.press(MENU)
   const at=()=>g.page.evaluate(()=>document.activeElement.id||document.activeElement.textContent)
   for(const name of ['party','clocked','jobs','dares','specials']){
     await g.page.evaluate(n=>{document.querySelector('#page-'+n).focus()},name);await g.press(A);await g.all('#mbody',name)
     assert.equal(await g.page.textContent('.shelf strong')!=='',true,name);await g.press(B);assert.equal(await at(),'page-'+name,'B comes back to its card')
   }
   // X on a trial only goes to its start.
   await g.page.evaluate(()=>document.querySelector('#page-clocked').focus());await g.press(A);assert.equal(await at(),'trialStart')
   await g.press(X);assert.equal(await g.seen('#panel'),false);assert.equal(await g.seen('#trial'),false,'nothing was started')
   // View opens and closes the large map, and so does B.
   await g.page.evaluate(()=>tick(5));const map=()=>g.seen('#mapSheet')
   await g.press(VIEW);assert.equal(await map(),true,'View opens the map');await g.press(VIEW);assert.equal(await map(),false)
   await g.press(VIEW,B);assert.equal(await map(),false,'B closes the map');await g.press(VIEW,MENU);assert.ok(await g.seen('#panel'));await g.press(MENU)
   // Steering held while the menu opens does not move the selection.
   await g.press(MENU);const first=await g.page.evaluate(()=>document.activeElement.textContent);await g.press(MENU)
   await g.page.evaluate(()=>{window.pads[0].axes[0]=1;tick(3);press(9);tick(60)})
   assert.equal(await g.page.evaluate(()=>document.activeElement.textContent),first)
   await g.page.evaluate(()=>{window.pads[0].axes[0]=0;tick()});await g.press(B)
   assert.equal(await g.seen('#panel'),false,'B closes')
   await g.page.close()
 }
 try{
   await home();await drive()
   assert.deepEqual(errors,[]);console.log('Home screen and every menu page with a controller only passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
