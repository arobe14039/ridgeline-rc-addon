// The whole game without a mouse or a keyboard: only controller buttons are
// pressed here, from the first screen to typing a name, an email and a lobby.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const [A,B,X,Y,LB,RB,LT,RT,VIEW,MENU,UP,DOWN,LEFT,RIGHT]=[0,1,2,3,4,5,6,7,8,9,12,13,14,15]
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
// Walks from the selected key to another one, the way a thumb does.
window.walk=want=>{
 const {BUTTONS:_}={},goal=()=>{const e=document.querySelector('#typing [data-at="'+want+'"]').getBoundingClientRect(),a=document.activeElement.getBoundingClientRect();return [e.left+e.width/2-a.left-a.width/2,e.top+e.height/2-a.top-a.height/2]}
 for(let i=0;i<40&&document.activeElement.dataset.at!==want;i++){const [x,y]=goal();press(Math.abs(y)>8?y>0?13:12:x>0?15:14)}
 return document.activeElement.dataset.at===want
}
window.type_=text=>{for(const c of text){
 const key=[...document.querySelectorAll('#typing .trow button')].find(k=>k.textContent.toLowerCase()===c.toLowerCase())
 if(!key||!walk(key.dataset.at))return c
 press(0)
}return ''}`})
   })
   await page.goto(url+path);await page.waitForFunction(()=>window.tick)
   await page.waitForFunction(()=>(tick(),!document.body.classList.contains('loading')))
   const press=(...list)=>page.evaluate(list=>{for(const i of list)press(i)},list)
   return {page,press,bar:()=>page.evaluate(()=>[...document.querySelectorAll('#padbar span')].map(s=>[...s.querySelectorAll('.gl')].map(g=>g.dataset.gl).join('+')+' '+s.querySelector('b').textContent)),
     seen:s=>page.isVisible(s),type:text=>page.evaluate(t=>type_(t),text),value:s=>page.inputValue(s),selected:()=>page.evaluate(()=>document.querySelector('[data-aim]')?.id)}
 }
 async function home(){
   const g=await open('/')
   assert.deepEqual((await g.bar()).slice(0,2),['a Select','x Settings']);assert.ok((await g.bar()).includes('menu Quick play'))
   assert.equal(await g.selected(),'hquick')
   // No name yet, so Free roam asks for one first. The keyboard comes up on A.
   await g.press(MENU);assert.ok(await g.seen('#driver'));assert.equal(await g.selected(),'driverName')
   await g.press(A);assert.ok(await g.seen('#typing'))
   await g.press(VIEW);assert.equal(await g.page.textContent('.tcount'),'0 / 16')
   assert.equal(await g.type('mud'),'');await g.press(Y);assert.equal(await g.type('fox'),'');await g.press(X);assert.equal(await g.type('x7'),'')
   assert.equal(await g.page.textContent('.tline'),'Mud Fox7','capitals by themselves')
   await g.press(LB,LB,LB,LB,RB);await g.press(X);assert.equal(await g.page.textContent('.tline'),'Mud ox7','the cursor moves')
   await g.press(B);assert.equal(await g.seen('#typing'),false);assert.notEqual(await g.value('#driverName'),'Mud ox7','B keeps the old text')
   await g.press(A,VIEW);await g.type('rusty');await g.press(MENU)
   assert.equal(await g.value('#driverName'),'Rusty');assert.equal(await g.selected(),'driverSave')
   await g.press(X);assert.notEqual(await g.value('#driverName'),'Rusty','X draws another name')
   await g.press(B);assert.equal(await g.seen('#driver'),false)
   // Settings and back, and a lobby with a name of its own.
   await g.press(X);assert.ok(await g.seen('#panel.solo'));await g.press(B);assert.equal(await g.seen('#panel'),false)
   await g.press(DOWN);await g.press(RIGHT);await g.page.evaluate(()=>{document.querySelector('[data-view=create]').focus();tick()});await g.press(A)
   assert.ok(await g.seen('#hcreate'));assert.ok((await g.bar()).includes('menu Create & drive'))
   await g.press(X);await g.press(VIEW);await g.type('fun');await g.press(MENU);assert.equal(await g.value('#hname'),'Fun')
   await g.press(B);assert.equal(await g.seen('#hpanel'),false);assert.equal(await g.page.evaluate(()=>document.activeElement.dataset.view),'create','B comes back to where it was')
   // Searching.
   await g.press(LEFT);await g.press(A);assert.ok(await g.seen('#hlist'));await g.press(X);assert.ok(await g.seen('#typing'));await g.type('zz');await g.press(MENU);assert.equal(await g.value('#hsearch'),'zz');await g.press(B)
   await g.page.close()
 }
 async function account(){
   const g=await open('/','Tester')
   await g.page.waitForTimeout(300)
   if(await g.seen('#hsignin')){
     await g.press(Y);assert.ok(await g.seen('#account'))
     await g.press(A);assert.equal(await g.page.getAttribute('#typing','data-kind'),'email')
     assert.equal(await g.type('me'),'');await g.page.evaluate(()=>{const c=[...document.querySelectorAll('.tchips button')][0];walk(c.dataset.at);press(0)});await g.press(RT);assert.equal(await g.type('!'),'');await g.press(X,MENU)
     assert.equal(await g.value('#account [name=email]'),'me@gmail.com')
     const secret=await g.page.$('#account [name=password]')
     if(secret){
       assert.equal(await g.page.evaluate(()=>document.activeElement.name),'password','on to the next empty field')
       await g.press(A);await g.type('abc');assert.equal(await g.page.textContent('.tline'),'•••');await g.press(VIEW);assert.equal(await g.page.textContent('.tline'),'abc');await g.press(MENU)
       assert.ok(await g.page.evaluate(()=>document.activeElement.matches('.go')),'then to the button that sends it')
     }
     await g.press(B);assert.equal(await g.seen('#account'),false)
   }
   await g.page.close()
 }
 async function drive(){
   const g=await open('/?course=1&room=only-'+Date.now(),'Tester')
   await g.page.waitForFunction(()=>(tick(),document.querySelector('#players').textContent.includes('ONLINE')))
   assert.deepEqual(await g.bar(),[],'no bar while driving')
   for(const s of ['#garageBtn','#rescue','#menu'])assert.ok(await g.page.evaluate(s=>[...document.querySelector(s).querySelectorAll('.gl,.dpad')].some(e=>e.getClientRects().length),s),s+' shows its button')
   await g.press(MENU);assert.ok((await g.bar()).includes('lb+rb Switch tab'));await g.press(MENU);assert.equal(await g.seen('#panel'),false)
   await g.press(MENU,X);assert.equal(await g.seen('#panel'),false,'X recovers')
   await g.press(MENU,Y);assert.ok(await g.seen('#panel.compact'),'Y opens rescue');await g.press(B)
   await g.press(MENU,VIEW);assert.ok(await g.seen('#atlas'));await g.press(B);assert.equal(await g.seen('#atlas'),false);await g.press(B)
   await g.press(MENU,RB,X);assert.ok(await g.seen('#builder'),'X opens the garage');assert.ok((await g.bar()).includes('left+right Part'));await g.press(B);await g.page.waitForFunction(()=>(tick(),!document.querySelector('#builder').getClientRects().length))
   // LT and RT jump over the groups of a long tab.
   await g.press(MENU,LB);const first=await g.selected();await g.press(RT);assert.notEqual(await g.selected(),first);await g.press(LT);assert.equal(await g.selected(),first)
   // Credits open in the game, not in a tab without a way back.
   await g.page.evaluate(()=>{document.querySelector('#about a').focus();tick();press(0)});assert.ok(await g.seen('#reader'));await g.page.waitForFunction(()=>document.querySelector('.rtext').textContent.length>200)
   await g.press(DOWN);assert.ok(await g.page.evaluate(()=>document.querySelector('.rtext').scrollTop>0));await g.press(B);assert.equal(await g.seen('#reader'),false);assert.ok(await g.seen('#panel'))
   // The report note.
   await g.page.evaluate(()=>{document.querySelector('#perfOpen').focus();tick();press(0)});assert.ok(await g.seen('#performancePanel'))
   await g.page.evaluate(()=>{document.querySelector('#deviceNote').focus();tick();press(0)});await g.type('pc');await g.press(MENU);assert.equal(await g.value('#deviceNote'),'pc');await g.press(B)
   await g.page.close()
 }
 async function race(){
   const g=await open('/?mode=race&room=only-race-'+Date.now(),'Tester')
   await g.page.waitForFunction(()=>(tick(),document.querySelector('.rcars button')))
   assert.ok((await g.bar()).includes('lb+rb Next panel'))
   const column=()=>g.page.evaluate(()=>document.activeElement.closest('[data-col]')?.className)
   const where=()=>g.page.evaluate(()=>[document.activeElement.outerHTML.slice(0,90),[...document.querySelectorAll('#raceStage [data-col]')].map(c=>c.className+c.querySelectorAll('button:enabled').length)])
   if(process.env.SAY){console.log(await where());await g.press(RB);console.log(await g.page.evaluate(()=>[...document.querySelectorAll('.rcar button:enabled')].map(b=>[b.dataset.key||b.className,b.getClientRects().length]).join(' ')));await g.press(LB);console.log(await where())}
   const start=await column();await g.press(RB);assert.notEqual(await column(),start);await g.press(LB);assert.equal(await column(),start)
   await g.press(B);assert.equal(await g.page.evaluate(()=>document.activeElement.dataset.key),'leave','B only goes to Leave')
   await g.press(MENU);await g.press(A);await g.page.waitForFunction(()=>(tick(),document.querySelector('#builder').getClientRects().length));await g.press(A)
   await g.page.waitForFunction(()=>(tick(),document.querySelector('.rbuilt')));if(process.env.SAY)console.log(await g.bar(),await where(),await g.page.evaluate(()=>[document.querySelector('.rfoot').innerHTML,document.querySelector('.rhead').innerHTML.slice(0,1500)]));await g.page.evaluate(()=>tick());assert.ok((await g.bar()).includes('menu Start race'))
   await g.press(MENU);await g.page.waitForFunction(()=>(tick(),!document.body.classList.contains('staged')))
   await g.page.close()
 }
 try{
   const only=process.env.ONLY,run={home,account,drive,race}
   await Promise.all(Object.entries(run).filter(([k])=>!only||only===k).map(([,f])=>f()))
   assert.deepEqual(errors,[]);console.log('Controller only: names, email, lobbies, garage, race and reading passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
