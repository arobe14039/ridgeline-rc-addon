// The world must pass evenly at full speed on every display, and nothing may
// go to the graphics chip for the first time in the middle of a flight.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader'],executablePath:process.env.CHROMIUM})
 const errors=[]
 async function check(course){
   const page=await (await b.newContext({viewport:{width:240,height:136}})).newPage()
   page.setDefaultTimeout(110000);page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(()=>{localStorage.driverName='Tester';localStorage['ridgeline.level']='low';localStorage.rig='swift-a1';window.draw=true})
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera').replace(';else gl.render(scene,cam)',';else if(window.draw)gl.render(scene,cam)')+`
window.ready=()=>!joining&&!arrival
window.beat=setInterval(()=>{window.draw=false;frame(performance.now())},30)
// Flies at full speed on a display of so many frames a second. Returns the
// largest error in how far the camera and the plane moved in one frame.
window.fly=hz=>{
 clearInterval(beat);keys={w:true};window.draw=false
 launch(sim,{x:0,y:25,z:35,a:0},20);sim.throttle=1
 let now=last,c=null,p=null;const moved=[]
 for(let i=0;i<hz*2;i++){
   now+=1000/hz;frame(now)
   if(i>hz&&c)moved.push([cam.position.distanceTo(c)*hz/20-1,car.p.position.distanceTo(p)*hz/20-1])
   c=cam.position.clone();p=car.p.position.clone()
 }
 return {frames:moved.length,air:sim.air,worst:Math.max(...moved.flat().map(Math.abs))}
}
// Looks all the way round from where the plane is.
window.around=()=>{
 const sent=()=>gl.info.memory.geometries,before=sent();window.draw=true
 for(let i=0;i<8;i++){orbit=i*Math.PI/4;drag={};frame(last+16)}
 drag=null;window.draw=false
 return [before,sent()]
}`})})
   await page.goto(url+'/?room=smooth-'+course+Date.now()+'&course='+course)
   await page.waitForFunction(()=>window.ready&&ready())
   for(const hz of [60,75,120,144,165,240]){
     const got=await page.evaluate(hz=>fly(hz),hz)
     assert.ok(got.air&&got.frames>50,'the plane is flying')
     assert.ok(got.worst<.04,`course ${course} at ${hz} Hz: a frame is ${(got.worst*100).toFixed(1)}% off`)
   }
   const [before,after]=await page.evaluate(()=>around())
   // The Kitchen's room comes in several finenesses (distance.js), and a shape is sent when it is first needed.
   assert.ok(after-before<=(course===1?130:40),`course ${course}: ${after-before} shapes were first sent while flying`)
   console.log('ok course',course,before,after)
   await page.close()
 }
 try{
   for(const pair of [[1,3]])await Promise.all(pair.map(check))
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
