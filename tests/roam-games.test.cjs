// The free roam games on the screen: every card and the board fit beside the controls on phones, tablets, desktops and TVs, the
// controller answers an invitation and starts a game from the menu, and two players are set down for a game.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const controls=['.tl','#rescue','#garageBtn','#online','#menu','#recover','#camera','#dash','#lean','#map','#hints','#steeringWheel','#drift','.pedals [data-key=s]','.pedals [data-key=w]','#joinLocal','.rgBoard','.rgCard','.rgSay','#rgCrew','.rgTask','.rgFar','#rgHop','#rgMine']
const problems=[],errors=[]
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 async function open(room,options={}){
   const page=await b.newPage({reducedMotion:'reduce',viewport:{width:960,height:540},...options});page.setDefaultTimeout(90000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(()=>{window.pad=null;navigator.getGamepads=()=>[window.pad]})
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.ready=()=>{tick();return !joining&&!arrival&&!!id}
window.jobs=chores;window.hop=hop;window.games=games;window.tow=tow;window.me=()=>id;window.at=()=>[sim.p.x,sim.p.z];window.menuOpen=()=>panel.open`})
   })
   await page.goto(url+'/?room='+room+'&course=3');await page.waitForFunction(()=>window.ready?.())
   return page
 }
 const room='games'+Date.now()
 const measure=(page,list)=>page.evaluate(list=>list.flatMap(s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')return [];const r=e.getBoundingClientRect();return [[s,r.left,r.top,r.right,r.bottom]]}),list)
 // What the server would say, for each state of the screen.
 const states={
   mine:'{game:{...game,kind:"top",holder:id}}',
   hop:'(Object.defineProperties(hop,{news:{configurable:true,get:()=>({title:"123.4 ft",line:"12.3 ft from the middle, your best stop",good:true})},board:{configurable:true,get:()=>[{head:"Race cars"},["Somebody Long","#fa0","123.4 ft","12.3 ft",false,true,true],["You","#f00","99.4 ft","none",true,false,false],{head:"Crawlers"},["Somebody Long","#fa0","23.4 ft","12.3 ft",false,true,true]]}}),{})',
   again:'(Object.defineProperties(hop,{asks:{configurable:true,get:()=>true},ask:{configurable:true,get:()=>5}}),{})',
   unhop:'(Object.defineProperties(hop,{asks:{get:()=>false},news:{get:()=>null},board:{get:()=>null}}),{invite:{what:"butter",by:9,stage:"asking",left:15,said:[[id,"waiting"],[9,"yes"]]}})',
   task:'(Object.defineProperty(jobs,"task",{configurable:true,get:()=>({job:"weigh",what:"scaleMore",title:"The Weigh-In",value:"Recipe",step:2,steps:3,have:150,want:500,line:"350 g more. Fetch what the arrow shows",button:1,spot:null})}),{})',
   dare:'{dare:{n:1,by:9,name:"Somebody Long",best:9,bestName:"Somebody Long",time:83.41,start:[0,0,0],end:[30,0,0],yaw:0},run:{event:"dare",stage:"on",left:80,rows:[[id,0],[9,0]],gates:{}}}',
   invite:'{invite:{what:"butter",by:9,stage:"asking",left:15,said:[[id,"waiting"],[9,"yes"]]}}',
   host:'{invite:{what:"party",by:id,stage:"asking",left:15,said:[[id,"yes"],[9,"waiting"],[8,"yes"]]}}',
   vote:'{party:{at:4,games:4,in:[id,9,8,7],joining:[],sum:[],pick:["hide","spill"],votes:[[id,9],[8]],chosen:null,left:8}}',
   sign:'{game:{...game,stage:"ready"},party}',raid:'{game:{...game,kind:"raid",gone:5,spots:[[270,-28,-127],[336,-28,-154]],rows:game.rows.map((r,i)=>[...r.slice(0,2),i%2,i%2])}}',order:'{game:{...game,kind:"order",want:350}}',board:'{game,party}',result:'{game:{...game,stage:"over"},party}',podium:'{party:{...party,podium:[9,id,8,7],stand:[0,0,0,0],left:12}}'}
 async function layouts(touch,sizes){
   const page=await open('layout'+touch+Date.now(),touch?{hasTouch:true,isMobile:true}:{})
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height})
     // The page sizes itself once it has heard of the new size.
     await page.evaluate(()=>new Promise(r=>setTimeout(r,120)))
     // The hook's mark, wherever it may stand, stays off the controls.
     if(touch)problems.push(...await page.evaluate(([list,w,h])=>{
       const m=document.querySelector('#towMark'),out=[];m.hidden=false;m.firstChild.textContent='Hook on';tow.free(w,h,'tap');const [x0,x1,y0,y1]=tow.room
       for(const x of [x0,(x0+x1)/2,x1])for(const y of [y0,y1]){
         m.style.transform=`translate(${x}px,${y}px)`;const a=m.getBoundingClientRect(),b=m.firstChild.getBoundingClientRect(),l=Math.min(a.left,b.left),r=Math.max(a.right,b.right)
         for(const s of list){const e=document.querySelector(s);if(!e?.getClientRects().length)continue;const c=e.getBoundingClientRect();if(c.left<r&&c.right>l&&c.top<b.bottom&&c.bottom>a.top)out.push('touch '+w+'x'+h+': the hook mark lies on '+s)}
       }
       m.hidden=true;return out},[controls,width,height]))
     for(const [name,text] of Object.entries(states)){
       await page.evaluate(text=>{
         const id=me(),rows=[[9,34,0],[8,28,1],[id,27,1],[7,20,0],[6,4,0]],game={kind:'hide',stage:'on',left:51,middle:[0,0,0],spots:[],gone:1,alone:false,wants:false,want:0,holder:0,by:0,from:0,rows}
         const party={at:2,games:4,in:[id,9,8,7],joining:[],sum:[[id,8,3],[9,5,5],[8,3,2],[7,1,1]],pick:null,votes:[[],[]],chosen:null,left:0}
         games.clear();const next=new Function('id','game','party','return ('+text+')')(id,game,party)
         if(next.game&&next.game.stage!=='ready')games.receive({round:4,game,party});if(next.game?.stage==='on')games.receive({round:4,game:{...game,gone:2},party});games.receive({round:4,...next});tick(3)
       },text)
       const boxes=await measure(page,controls),label=(touch?'touch ':'')+width+'x'+height+' '+name
       if(!boxes.some(x=>/^.rg(Board|Card|Task|Far)$/.test(x[0])))problems.push(label+': nothing is shown')
       for(const [s,l,t,r,bottom] of boxes)if(!(l>=-.5&&t>=-.5&&r<=width+.5&&bottom<=height+.5))problems.push(label+': '+s+' is off screen '+[l,t,r,bottom].map(Math.round))
       boxes.forEach((a,i)=>boxes.slice(i+1).forEach(c=>{if((/rg/.test(a[0])||/rg/.test(c[0]))&&!(a[3]<=c[1]+.5||c[3]<=a[1]+.5||a[4]<=c[2]+.5||c[4]<=a[2]+.5))problems.push(label+': '+a[0]+' overlaps '+c[0]+' '+[a,c].map(x=>x.slice(1).map(Math.round).join(' ')).join(' and '))}))
       if(touch)for(const [,l,t,r,bottom] of await page.evaluate(()=>[...document.querySelectorAll('.rgCard button,.rgBoard button,.rgTask button')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [0,r.left,r.top,r.right,r.bottom]})))if(r-l<44||bottom-t<44)problems.push(label+': a button is under 44 px')
     }
   }
   await page.close()
 }
 try{
   const only=process.argv[2]
   await Promise.all([
     only==='play'||layouts(true,[[844,390],[667,375],[390,844],[360,640],[1080,810],[810,1080]]),
     only==='play'||layouts(false,[[1280,720],[960,540],[1920,1080],[640,360]]),
     only==='layout'||(async()=>{
       const [a,c]=[await open(room),await open(room)]
       const both=(run,arg)=>Promise.all([a.evaluate(run,arg),c.evaluate(run,arg)]),go=async(page,run)=>page.waitForFunction(run,null,{polling:120})
       const press=async(page,button)=>{for(const on of [true,false]){await page.evaluate(([button,on])=>{window.pad={index:0,connected:true,id:'Xbox',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:on&&i===button,value:+(on&&i===button)}))};tick(3)},[button,on])}}
       // From the menu, with the controller only.
       await press(a,9);assert.equal(await a.evaluate(()=>menuOpen()),true)
       await press(a,15);assert.equal(await a.evaluate(()=>document.activeElement?.id),'page-party');await press(a,0)
       for(let n=0;n<9&&await a.evaluate(()=>document.activeElement?.dataset.roam!=='butter');n++)await press(a,15)
       assert.equal(await a.evaluate(()=>document.activeElement?.dataset.roam),'butter','the controller reaches Butterfingers in the menu')
       await press(a,0)
       await go(c,()=>{tick();return !!games.offers});assert.match(await c.textContent('.rgCard'),/invites you.*Butterfingers/s)
       await press(c,15)
       await Promise.all([a,c].map(p=>go(p,()=>{tick();return games.playing&&!document.querySelector('.rgBoard').hidden})))
       const [p,q]=await both(()=>at());assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])>6,'they begin apart')
       const power=await both(()=>{for(let i=0;i<80;i++)tick();return games.power});assert.equal(power.filter(x=>x<.95).length,1,'who holds the butter is a little slower')
       assert.equal(await c.evaluate(()=>[...document.querySelectorAll('.rgBoard li')].length),2)
       await a.close();await c.close()
     })()])
   assert.deepEqual([...new Set(problems)],[]);assert.deepEqual(errors,[]);console.log('roam games ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
