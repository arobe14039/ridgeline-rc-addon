// Mystery boxes in the browser: the host's switch, picking one up, the button by
// key, controller and touch, and where it sits on every screen. The rules are in
// items.test.mjs. Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',room='items-'+Date.now()
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[],problems=[]
 async function open(name,options={}){
   const page=await(await b.newContext({viewport:{width:1280,height:720},...options})).newPage()
   page.setDefaultTimeout(+process.env.WAIT||60000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
   await page.addInitScript(name=>{
     localStorage.driverName??=name;localStorage.setItem('ridgeline.level','low')
     window.pad=null;navigator.getGamepads=()=>[window.pad]
   },name)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace("import {raceTune,tracks} from './race.js'","import {raceTune,racingLine,tracks,Tracker} from './race.js'")
       .replace('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
       .replaceAll("send:packet=>{if(socket?.readyState===1)","send:packet=>{if(packet.use){window.uses=(window.uses??0)+1;window.way=packet.way}if(packet.hold)window.holds=(window.holds??0)+1;if(socket?.readyState===1)")
       .replace('if(msg.items){if(racing.road||racing.skies)','if(msg.items){window.boxNews=true;if(racing.road&&!window.staged)')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
let seen=null
function follow(){if(seen?.track!==tracks[course])seen=new Tracker(tracks[course]);return {...racingLine(tracks[course],sim,seen,.6),brake:false}}
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.state=()=>({live:racing.live,boxed:racing.boxed,holding:things.holding,power:sim.power,left:{...things.effects.left}})
window.pretend=(item,fx={},news=[],more={})=>{window.staged=true;things.clear();things.receive({cars:{[id]:{item,uses:item==='band'?3:1,wait:0,fx,...more}},news:news.map(n=>n.map(v=>v==='me'?id:v)),drops:[],movers:[]});tick(4)}
window.things=things
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
setInterval(()=>tick(1),16)`
     await r.fulfill({response,body})
   })
   await page.goto(url+'/?mode=race&room='+room)
   await page.waitForSelector('.rgo')
   return page
 }
 const shot=async(page,name)=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'});await page.evaluate(()=>document.getElementById('still').remove())
 }
 const HUD=['#raceItem','#itemNext','#itemName','#raceNews','.rplate','#raceNote','#raceTow','#raceOrder','.tl','.tr>#online','.tr>#menu','#recover','#camera','#dash','#map','#hints','.pedals [data-key=w]','.pedals [data-key=s]','#drift','#steeringWheel']
 async function layout(page,sizes,label){
   // The slipstream bar as well, which only shows behind another car, and on phones never with news.
   const bar=await page.addStyleTag({content:'body:not(.touch) #raceTow{display:flex!important}'})
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});await page.waitForTimeout(80)
     // The longest news there is, while a name is showing.
     await page.evaluate(()=>pretend('band',{},[['hit','me','cushion',0,3]],{spare:'rocket',open:0,cogs:10}))
     const found=await page.evaluate(list=>{
       const out=[],boxes=list.map(s=>[s,document.querySelector(s)]).filter(([,e])=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(([s,e])=>[s,e.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
       for(const s of ['#raceItem','#itemNext','#itemName','#raceNews',...document.body.classList.contains('touch')?[]:['#raceTow']])if(!boxes.some(([t])=>t===s))out.push(s+' is missing')
       for(const [s,r] of boxes)if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)out.push(s+' is off screen')
       boxes.forEach(([s,a],i)=>boxes.slice(i+1).forEach(([t,b])=>{if(a.right>b.left+.5&&b.right>a.left+.5&&a.bottom>b.top+.5&&b.bottom>a.top+.5)out.push(s+' overlaps '+t)}))
       return out
     },HUD)
     problems.push(...found.map(p=>label+' '+width+'x'+height+': '+p))
     if(width===sizes[0][0]||height>width)await shot(page,'layout-'+label+'-'+width+'x'+height)
   }
   await bar.evaluate(e=>e.remove())
 }
 try{
 const [ann,bo]=await Promise.all([open('Ann'),open('Bo',{viewport:{width:844,height:390},hasTouch:true,isMobile:true})])
 // ---- The host's switch
 await ann.waitForFunction(()=>document.querySelectorAll('.rlist li').length===2)
 const host=await ann.isDisabled('[data-key=items]')?bo:ann,friend=host===ann?bo:ann
 assert.equal(await friend.isDisabled('[data-key=items]'),true)
 assert.equal(await host.getAttribute('[data-key=items]','aria-pressed'),'true')
 await host.evaluate(()=>document.querySelector('[data-key=items]').click());await friend.waitForSelector('[data-key=items][aria-pressed=false]')
 assert.equal(await host.evaluate(()=>JSON.parse(localStorage.raceBots).items),false)
 await host.evaluate(()=>document.querySelector('[data-key=items]').click());await friend.waitForSelector('[data-key=items][aria-pressed=true]')
 await shot(ann,'items-lobby')
 // Two computer drivers, so that boxes are left for the players.
 for(let i=4;i--;){await host.evaluate(()=>document.querySelector('[data-key=less]').click());await host.waitForFunction(n=>document.querySelector('.rcount b').textContent===n,String(i+2))}
 for(const page of [ann,bo]){
   await page.evaluate(()=>{document.querySelector('.rcars button').click()})
   await page.evaluate(()=>document.querySelector('#builder .bgo').click());await page.waitForSelector('.rbuilt')
   await page.evaluate(()=>document.querySelector('.rgo').click())
 }
 await ann.waitForFunction(()=>state().live)
 assert.ok(await ann.isVisible('#raceItem'));assert.ok(await ann.isDisabled('#raceItem'));assert.match(await ann.textContent('#hints'),/EUse item/)
 // ---- A real box, on both screens
 // Apart, or the second would find every box on the same line gone.
 for(const [page,wait] of [[ann,0],[bo,5000]])await page.waitForTimeout(wait),await page.evaluate(()=>{window.autopilot=true;const e=document.querySelector('#raceItem');new MutationObserver(()=>{window.opened||=e.classList.contains('opening')}).observe(e,{attributes:true})})
 await ann.waitForFunction(()=>state().holding)
 assert.ok(await ann.evaluate(()=>window.opened),'the pictures shuffle first')
 await shot(ann,'items-first')
 assert.ok(await ann.evaluate(()=>document.querySelector('#itemPicture').naturalWidth>0||new Promise(r=>document.querySelector('#itemPicture').onload=()=>r(true))))
 // Nobody may be ahead for some items, so keep collecting until one works.
 await ann.keyboard.press('e');await ann.waitForFunction(()=>window.uses>=1);assert.ok(!await ann.isVisible('#builder'))
 await bo.waitForFunction(()=>state().holding);await bo.tap('#raceItem');await bo.waitForFunction(()=>window.uses>=1)
 // ---- Every way to press it
 await ann.evaluate(()=>{window.autopilot=false;window.uses=1;window.holds=0;pretend('lipo')});await ann.keyboard.press('x');assert.equal(await ann.evaluate(()=>window.uses),2)
 assert.ok(!await ann.evaluate(()=>document.body.classList.contains('duo')),'X does not start split screen')
 // The boost starts at once, before the server has answered.
 assert.ok((await ann.evaluate(()=>state())).left.lipo>0)
 // A trap stays behind the car while the button is down.
 await ann.evaluate(()=>pretend('peel'));await ann.keyboard.down('e');assert.deepEqual(await ann.evaluate(()=>[uses,holds]),[2,1])
 await ann.evaluate(()=>tick(3));await ann.keyboard.up('e');assert.deepEqual(await ann.evaluate(()=>[uses,way]),[3,0])
 await ann.evaluate(()=>pretend('peel'));await ann.keyboard.press('q');assert.deepEqual(await ann.evaluate(()=>[uses,way]),[4,1])
 await ann.evaluate(()=>{window.uses=2;const button=()=>({pressed:false,value:0});window.pad={index:0,id:'Test pad',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},button)}})
 await ann.waitForSelector('body.controller',{state:'attached'});assert.equal(await ann.textContent('#itemKey'),'X')
 await ann.evaluate(()=>{pretend('marbles');pad.buttons[7].value=1;tick(2);pad.buttons[2].pressed=true;tick(2);pad.axes[1]=-1;pad.buttons[2].pressed=false;tick(1);pad.axes[1]=0;pad.buttons[7].value=0;tick(1)})
 assert.deepEqual(await ann.evaluate(()=>[uses,way]),[3,1],'stick up throws ahead');assert.ok(!await ann.evaluate(()=>document.body.classList.contains('duo')))
 await ann.evaluate(()=>{window.pad=null})
 // Nothing in hand, nothing sent.
 await ann.evaluate(()=>pretend(null));await ann.keyboard.press('e');assert.equal(await ann.evaluate(()=>window.uses),3)
 // ---- Effects arrive, wear off and leave nothing behind
 await ann.evaluate(()=>pretend(null,{lipo:400}));assert.equal(await ann.evaluate(()=>things.effects.on('lipo')),true)
 await ann.evaluate(()=>{tick(40)});assert.equal(await ann.evaluate(()=>things.effects.on('lipo')),false)
 await ann.evaluate(()=>pretend(null,{wrap:900,monster:900,tiny:500}));await shot(ann,'items-monster');await ann.evaluate(()=>tick(240));assert.deepEqual((await ann.evaluate(()=>state())).left,{})
 // ---- Fits everywhere
 await Promise.all([layout(ann,[[1280,720],[1920,1080],[1024,640],[800,600]],'desk'),layout(bo,[[844,390],[667,375],[863,358],[740,320],[667,335],[390,844],[360,640],[810,1080],[1180,820]],'touch')])
 assert.deepEqual(problems,[]);assert.deepEqual(errors,[])
 console.log('Race items: host switch, boxes, keys, controller, touch, effects and layout OK')
 }catch(e){for(const c of b.contexts())console.log(await c.pages()[0]?.evaluate(()=>[JSON.stringify(state()),document.body.className,document.querySelector('#raceTime').textContent,document.querySelector('#raceLap').textContent,document.querySelector('#speed').textContent,document.querySelector('#itemSlot').innerHTML.slice(0,300)]).catch(()=>0));for(const p of problems)console.log(p);throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
