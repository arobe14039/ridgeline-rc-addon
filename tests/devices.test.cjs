// Phones, tablets and TVs: memory stays bounded, and trouble has a way out.
// ONLY picks checks by name.
const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',only=process.env.ONLY?.split(',')
;(async()=>{
 const b=await chromium.launch({...process.env.CHROMIUM&&{executablePath:process.env.CHROMIUM},args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const errors=[]
 async function open({profile={viewport:{width:480,height:270}},init,arg,path='/?room=dev-'+Math.random()+'&course=3',route,wait=true}={}){
   const c=await b.newContext(profile),page=await c.newPage()
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(()=>{localStorage.driverName='Tester'})
   if(init)await page.addInitScript(init,arg)
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
window.go=i=>socket.send(JSON.stringify({revision:arrival?.room.revision??revision,course:i}))
window.pickLevel=setGraphics
window.vehicleCount=fleet.length;window.drive=i=>{choose(i);return selection}
window.look=()=>({course,busy:!!arrival||joining,preset,choice:picked,built:stages.map((s,i)=>+(i?!!s:!!rockHeight)).join(''),textures:gl.info.memory.textures,geometries:gl.info.memory.geometries,limit:gl.capabilities.maxTextureSize,note:document.querySelector('#cableStatus').textContent})
const loser=gl.getContext().getExtension('WEBGL_lose_context');window.context=()=>loser`})})
   if(route)await route(page)
   await page.goto(url+path)
   if(wait)await page.waitForFunction(()=>window.look&&!look().busy)
   return page
 }
 const visit=async(page,i)=>{await page.evaluate(i=>go(i),i);await page.waitForFunction(i=>look().course===i&&!look().busy,i);return page.evaluate(()=>look())}
 const checks={
   async tablet(){
     const page=await open({profile:devices['iPad Mini landscape']})
     assert.equal((await page.evaluate(()=>look())).choice,'auto')
     const first=await visit(page,2)
     assert.equal(first.built,'0010000','only this course is kept')
     await visit(page,1)
     const again=await visit(page,2)
     assert.equal(again.built,'0010000')
     console.log('tablet',JSON.stringify([first,again]))
     assert.ok(again.textures<=first.textures+6&&again.geometries<=first.geometries+30,'a second visit holds no more than the first')
     await page.context().close()
   },
   // A level from before 1.85.0 gives way to Auto. One picked since then is kept.
   async forget(){
     const page=await open({init:()=>{if(!sessionStorage.seen){sessionStorage.seen=1;localStorage['ridgeline.graphics']='ultra'}}})
     assert.equal((await page.evaluate(()=>look())).choice,'auto')
     assert.equal(await page.evaluate(()=>localStorage.getItem('ridgeline.graphics')),null)
     await page.evaluate(()=>pickLevel('medium'))
     await page.reload()
     await page.waitForFunction(()=>window.look&&!look().busy)
     assert.deepEqual(await page.evaluate(()=>[look().choice,look().preset]),['medium','medium'])
     await page.context().close()
   },
   async computer(){
     // The test machine draws in software, which counts as a small device.
     const page=await open({init:()=>{
       const P=WebGL2RenderingContext.prototype,get=P.getParameter
       P.getParameter=function(n){return n===37446?'NVIDIA GeForce RTX 4070 Ti':get.call(this,n)}
       Object.defineProperty(navigator,'deviceMemory',{get:()=>8});Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})
       localStorage['ridgeline.level']='low'}})
     await visit(page,2)
     assert.equal((await visit(page,1)).built,'0110000','the last course stays for a quick way back')
     // The desert is one scene for good. It must come back whole.
     const one=await visit(page,0);assert.equal(one.built,'1100000')
     await visit(page,3);await visit(page,2)
     const two=await visit(page,0)
     console.log('computer',JSON.stringify([one,two]))
     assert.equal(two.built,'1010000')
     await page.context().close()
   },
   // A device that takes the graphics memory for a while.
   async reset(){
     const page=await open()
     await page.evaluate(()=>context().loseContext())
     await page.waitForSelector('#arrival:not([hidden])')
     assert.match(await page.textContent('#arrival'),/Restoring graphics/)
     await page.evaluate(()=>context().restoreContext())
     await page.waitForSelector('#arrival',{state:'hidden'})
     await page.evaluate(()=>context().loseContext())
     await page.waitForSelector('#arrival button:not([hidden])')
     assert.match(await page.textContent('#arrival'),/graphics stopped working/)
     await page.context().close()
   },
   // The last page was closed by the browser and not by the player.
   async crash(){
     const init=()=>{if(!sessionStorage.seen){sessionStorage.seen=1;localStorage['ridgeline.level']='high';sessionStorage['ridgeline.open']=JSON.stringify({level:'high',at:Date.now()-5000})}}
     const page=await open({init})
     const s=await page.evaluate(()=>look())
     assert.equal(s.preset,'medium');assert.match(s.note,/closed unexpectedly/)
     await page.reload();await page.waitForFunction(()=>window.look&&!look().busy)
     assert.equal((await page.evaluate(()=>look())).preset,'high','an ordinary reload keeps the choice')
     await page.context().close()
   },
   async nographics(){
     const page=await open({wait:false,init:()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...a){return kind==='webgl2'?null:get.call(this,kind,...a)}}})
     await page.waitForFunction(()=>/3D graphics are not available/.test(document.querySelector('#startup')?.textContent))
     await page.context().close()
   },
   // Half of the first downloads fail, as on a bad connection.
   async connection(){
     const seen=new Set()
     const page=await open({path:'/?room=net-'+Date.now()+'&course=1',route:page=>page.route(/\.(webp|bin|jpg|ktx2|wasm)\?v=/,r=>{
       const name=r.request().url();if(seen.has(name))return r.continue()
       seen.add(name);return r.abort()
     })})
     assert.equal((await page.evaluate(()=>look())).course,1)
     await page.context().close()
   },
   // TVs from 2022 on run Chromium 94 or later, without these.
   async tv(){
     const profile={viewport:{width:960,height:540},userAgent:'Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36'}
     const page=await open({profile,path:'/?room=tv-'+Date.now()+'&course=4',init:()=>{
       for(const name of ['toReversed','toSorted','toSpliced','findLast','findLastIndex','with'])delete Array.prototype[name]
       delete CanvasRenderingContext2D.prototype.roundRect;delete Object.groupBy;delete Map.groupBy;delete AbortSignal.timeout;delete window.structuredClone;delete window.requestIdleCallback;delete Promise.withResolvers
       localStorage.rig='sportsman-570'}})
     const s=await page.evaluate(()=>look())
     assert.deepEqual([s.course,s.preset,s.limit],[4,'low',1024])
     // Every vehicle and course can be built with what such a browser has.
     for(let i=0;i<await page.evaluate(()=>vehicleCount);i++)assert.equal(await page.evaluate(i=>drive(i),i),i)
     for(const i of [2,0,1])await visit(page,i)
     assert.deepEqual(errors,[])
     await page.context().close()
   }
 }
 try{
   const names=Object.keys(checks).filter(n=>!only||only.includes(n))
   await Promise.all([0,1].map(async()=>{while(names.length){
     const name=names.shift(),start=Date.now()
     try{await checks[name]();console.log('ok',name,((Date.now()-start)/1000).toFixed(1)+' s')}catch(e){console.error('FAILED',name,e.stack);process.exitCode=1}
   }}))
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
