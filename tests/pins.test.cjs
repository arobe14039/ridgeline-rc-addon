// Challenge pins in the browser: which vehicles see what, where they sit on
// screen, and that no challenge ever shows one. Set SHOTS to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const browser=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[]
 async function open(options){
   const page=await browser.newPage(options)
   page.setDefaultTimeout(180000)
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+20);return arrival||joining?-1:course}
window.pick=i=>{choose(i);tick(25)}
// The plane always lands at its runway, so send it up instead.
window.place=(x,z,a)=>{teleport(winged()?{x,y:14,z,a,fly:true}:{x,z,a});tick(winged()?3:25)}
window.requestCourse=course=>socket.send(JSON.stringify({revision,course}))
window.jobNames=()=>chores.JOBS.map(j=>j.name);window.usable=()=>events.filter(e=>e.course===course&&eligible(e,sim.model.body)).map(e=>e.name).concat(course===1&&!winged()&&selection!==HELI?chores.JOBS.map(j=>j.name):[]).sort()
window.enter=id=>{startTrial(events.find(e=>e.id===id));tick(20)}
window.aim=id=>{const e=events.find(e=>e.id===id);return window.place(e.start.x+30*sin(e.start.a),e.start.z+30*cos(e.start.a),e.start.a)}
window.shoot=()=>{window.draw=true;frame(last+20);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}`
     await r.fulfill({response,body})
   })
   await page.goto(url+'/?room=pins-'+Date.now()+Math.random())
   await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
   await page.evaluate(()=>tick(30))
   return page
 }
 const names=page=>page.evaluate(()=>document.querySelector('#pins').hidden?[]:[...document.querySelectorAll('.pin.shown b')].map(b=>b.textContent).sort())
 // Every start the vehicle can see while turning on the spot.
 const around=async(page,x,z)=>{
   const all=new Set()
   for(let i=0;i<12;i++){await page.evaluate(([x,z,a])=>place(x,z,a),[x,z,i*Math.PI/6]);for(const n of await names(page))all.add(n)}
   return [...all].sort()
 }
 const shot=async(page,name)=>{
   if(!process.env.SHOTS)return
   const src=await page.evaluate(()=>shoot())
   await page.evaluate(src=>{const i=new Image();i.id='still';i.src=src;i.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-2';document.body.append(i);return i.decode()},src)
   await page.waitForTimeout(400)
   await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
   await page.evaluate(()=>document.getElementById('still').remove())
 }
 try{
 const page=await open({viewport:{width:1280,height:720}})
 const course=async i=>{await page.evaluate(i=>requestCourse(i),i);await page.waitForFunction(i=>tick(1)===i,i);await page.evaluate(()=>tick(30))}
 // A truck can enter offroad trials and circuits, a road car circuits and the mega
 // ramp, the plane its rings. The helicopter sees everything on the ground.
 for(const [vehicle,index] of [['truck',13],['road car',3],['plane',5]]){
   await page.evaluate(i=>pick(i),index)
   assert.deepEqual(await around(page,0,0),await page.evaluate(()=>usable()),vehicle)
 }
 await page.evaluate(()=>pick(13))
 // From the helicopter the jobs are not marked: they need the tow line.
 const ground=await page.evaluate(()=>usable().filter(n=>!jobNames().includes(n)))
 await page.evaluate(()=>pick(2))
 assert.deepEqual(await around(page,0,0),ground)
 await shot(page,'kitchen-helicopter')
 await page.evaluate(()=>{pick(13);aim('babel')})
 assert.ok((await names(page)).includes('Tower of Books'))
 await shot(page,'kitchen')
 // Gone for the whole challenge, before the clock starts too, and back after.
 await page.evaluate(()=>enter('babel'))
 assert.equal(await page.isVisible('#pins'),false)
 assert.deepEqual(await names(page),[])
 await shot(page,'in-challenge')
 await page.click('#trialExit')
 await page.evaluate(()=>aim('babel'))
 assert.equal(await page.locator('#pins').isHidden(),false)
 assert.ok((await names(page)).includes('Tower of Books'))
 await page.click('#garageBtn')
 assert.equal(await page.isVisible('#pins'),false)
 await page.click('#builder [data-key=back]')
 for(const [i,id] of [[0,'trestle'],[4,'timber-yard'],[2,'shelf-life']]){
   await course(i)
   await page.evaluate(id=>aim(id),id)
   assert.ok((await names(page)).length,'pins on course '+i)
   await shot(page,'course-'+i)
 }
 // Course 2 has a circuit high above the floor.
 await page.evaluate(()=>place(20,20,Math.PI/4));await shot(page,'playroom-far')
 await course(3)
 assert.deepEqual(await names(page),[])
 await page.close()
 const phone=await open({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 for(const [width,height] of [[844,390],[390,844],[360,640]]){
   await phone.setViewportSize({width,height})
   for(const spot of [[0,20,0],[0,-20,.6],[20,20,-.8]]){
     await phone.evaluate(s=>place(...s),spot)
     await phone.waitForTimeout(400)
     const bad=await phone.evaluate(()=>{
       // Resting boxes: ignore the bob and the ease of a pin moving up.
       document.querySelectorAll('.pin>div').forEach(e=>{e.style.animation='none';e.style.transition='none'})
       const box=(s,e)=>{const r=e.getBoundingClientRect();return [s,r.left,r.top,r.right,r.bottom]}
       const pins=[...document.querySelectorAll('.pin.shown')].map(e=>box(e.querySelector('b').textContent,e.firstChild))
       const hud=['#map','#dash','#menu','.tl','#recover','.pedals [data-key=w]','#steeringWheel'].map(s=>document.querySelector(s)).filter(e=>e.getClientRects().length).map(e=>box(e.id||e.className,e))
       const out=[]
       pins.forEach((a,i)=>[...pins.slice(i+1),...hud].forEach(b=>{if(!(a[3]<=b[1]||b[3]<=a[1]||a[4]<=b[2]||b[4]<=a[2]))out.push(a[0]+' covers '+b[0])}))
       return out
     })
     assert.deepEqual(bad,[],width+'x'+height)
   }
   await phone.evaluate(()=>aim('babel'));await shot(phone,'phone-'+width)
 }
 assert.deepEqual(errors,[])
 console.log('Pins per vehicle, hiding in challenges, courses and phone layout passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
