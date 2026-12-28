// Browser check of solid and loose course objects, including a second driver
// who joins later. Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],url=process.env.GAME_URL||'http://localhost:3000'
 async function open(room,course){
   const page=await b.newPage({viewport:{width:1280,height:720}})
   page.setDefaultTimeout(90000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text())){errors.push(m.text());console.log(m.text())}})
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return {x,z,y:sim.p.y,speed,ready:!!debris&&!joining,live:rescue.live,moving:debris?.active}}
window.pick=i=>{choose(i);tick(1)}
window.put=(x,z,a)=>{teleport({x,z,a});tick(1)}
window.spot=o=>{const s=sin(o.a),c=cos(o.a);put(o.x+s*o.back,o.z+c*o.back,o.a)}
window.items=kind=>debris.items.filter(o=>o.spec.kind===kind).map(o=>({i:o.index,x:o.p.x,y:o.p.y,z:o.p.z,moved:o.moved,off:o.home?o.p.distanceTo(o.home.p):0}))
window.go=c=>socket.send(JSON.stringify({revision,course:c}))
window.here=()=>course
window.anchorsHere=()=>fixed.list.filter(o=>o.anchor)
window.trunks=()=>fixed.list.filter(o=>o.r>.075&&!o.anchor&&course===0)
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}`
     await r.fulfill({response,body})
   })
   await page.goto(url+'/?room='+room+'&course='+course)
   await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE')&&tick(1).ready)
   return page
 }
 const shot=async(page,name)=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   require('fs').writeFileSync(process.env.SHOTS+'/'+name+'.jpg',Buffer.from(src.split(',')[1],'base64'))
 }
 try{
 const course=+(process.env.COURSE??1),room='props-'+Date.now()
 const page=await open(room,course)
 // Full throttle at a winch point: the truck stops short of it.
 const pin=(await page.evaluate(()=>anchorsHere()))[course===0?0:course===1?10:course===2?8:0]
 await page.evaluate(p=>spot({x:p.x,z:p.z,a:0,back:7}),pin)
 await page.keyboard.down('w')
 let s=await page.evaluate(()=>tick(150))
 await page.keyboard.up('w')
 assert.ok(Math.hypot(s.x-pin.x,s.z-pin.z)>.55,'clear of the post')
 console.log('winch point',pin.x,pin.z,'truck',s.x.toFixed(2),s.z.toFixed(2))
 await page.evaluate(p=>spot({x:p.x,z:p.z,a:0,back:3.2}),pin);await shot(page,'winch-'+course)
 if(course===0){
   const [trunk]=await page.evaluate(()=>trunks())
   assert.ok(trunk)
   assert.ok((await page.evaluate(()=>items('stone').length))>500)
   // Hills turn some runs aside, so try a few stones.
   const near=(await page.evaluate(()=>items('stone').filter(o=>Math.hypot(o.x,o.z)<45))).slice(0,10)
   for(const o of near){
     await page.evaluate(o=>spot({x:o.x+.8,z:o.z,a:0,back:1.6}),o);await page.keyboard.down('w')
     await page.evaluate(()=>tick(70));await page.keyboard.up('w')
   }
   const kicked=await page.evaluate(()=>items('stone').filter(o=>o.moved&&o.off>.2).length)
   console.log('stones kicked',kicked);assert.ok(kicked>0)
   await shot(page,'stones')
 }
 if([1,2,4].includes(course)){
   const kinds=course===4?['cone','tin','baseball']:course===1?['cone','placard']:['bigcone','car','block']
   for(const kind of kinds){
     const list=await page.evaluate(k=>items(k),kind)
     // In the Backyard, pick ones on level ground.
     const o=course===4?list[{cone:13,tin:0,baseball:0}[kind]]:kind==='block'?list.find(o=>o.x<-100):kind==='placard'?list[4]:list[kind==='car'?18:3]
     await page.evaluate(o=>spot({x:o.x+.15,z:o.z,a:0,back:6}),o);await shot(page,kind+'-before')
     await page.keyboard.down('w')
     await page.evaluate(()=>tick(75));await shot(page,kind+'-hit')
     s=await page.evaluate(()=>tick(30));await page.keyboard.up('w')
     const after=(await page.evaluate(k=>items(k),kind)).find(p=>p.i===o.i)
     console.log(kind,'moved',after.off.toFixed(2),s)
     assert.ok(after.off>.4,kind+' moves')
   }
   // It comes to rest, the room hears about it, and a late driver sees it there.
   await page.evaluate(()=>put(0,0,0))
   for(let i=0;i<12;i++){await page.evaluate(()=>tick(60));await page.waitForTimeout(40)}
   const mine=await page.evaluate(k=>items(k),kinds[0]),hit=mine.find(o=>o.off>.4)
   const late=await open(room,course)
   await late.waitForFunction(([k,i])=>items(k).find(o=>o.i===i).moved,[kinds[0],hit.i])
   const theirs=(await late.evaluate(k=>items(k),kinds[0])).find(o=>o.i===hit.i)
   assert.ok(Math.hypot(theirs.x-hit.x,theirs.z-hit.z)<.05,'same place for both drivers')
   await late.close()
 }
 // Every course change builds and clears its objects. The Backyard comes last
 // again: it once took the Kitchen's shapes for its own after a visit there.
 for(const next of [0,1,2,3,4].filter(c=>c!==course).concat(course,course===4?[1,4]:4)){
   await page.evaluate(c=>go(c),next)
   await page.waitForFunction(c=>tick(1).ready&&here()===c,next)
 }
 assert.deepEqual(errors,[])
 console.log('Course '+course+' props passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
