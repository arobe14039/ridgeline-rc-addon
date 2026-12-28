// Takes the loading screen picture of each course from the game itself.
// Start the game server, then: node tools/course-pictures.cjs [course-number ...]
// Writes ridgeline/app/arrive-<course>.webp. Run it again when a course changes.
const {chromium}=require('playwright')
const fs=require('node:fs')
const url=process.env.GAME_URL||'http://localhost:3000'
const names=['red-rock','workshop','playroom','proving','backyard','grandprix','gardenprix','canyonprix','playprix']
// Vehicle, where it stands and turns to, then the camera beside it: how far
// ahead, to the side and up, what it looks at, and the lens.
const views=[
 {vehicle:'gymkhana-sti',at:'rally',camera:[4.6,-2.6,1.0],look:[0,.6,.1],fov:46},
 {vehicle:'apex-27',at:'cup',camera:[3.4,-2.1,.85],look:[0,.5,.1],fov:50},
 {vehicle:'apex-27',at:'loop',camera:[-3.4,-2.4,.95],look:[2,.6,1.1],fov:60},
 {vehicle:'mg-midget-1972',at:'lab',camera:[3.6,2.3,1.0],look:[0,-.6,.05],fov:50},
 {vehicle:'scx30-k10',at:'start',camera:[4.2,-2.6,1.0],look:[0,.7,.25],fov:50},
 {vehicle:'apex-27',at:'grid',camera:[4.4,-2.7,1.0],look:[-1.5,.9,.9],fov:62},
 {vehicle:'clay-comet',at:'garden',camera:[4.6,-2.2,1.0],look:[-1.5,.9,1.1],fov:62},
 {vehicle:'gymkhana-sti',at:'canyon',camera:[4.6,-2.4,1.0],look:[-1.5,.9,1.1],fov:62},
 {vehicle:'skitter-8',at:'toybox',camera:[4.6,2.4,1.0],look:[-1.5,-.9,1.1],fov:62}
]
const wanted=process.argv.slice(2).map(Number)
const extra=`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return !joining}
window.shoot=({at,camera:[f,s,u],look:[F,S,U],fov})=>{
 const spot={rally:rallyStart,cup:cupStart,drop:dropStart,start:{x:0,z:0,a:0},loop:{x:18,z:-50,a:-PI/2},grid:{x:-20,z:67,a:-PI/2},garden:{x:-22,z:-82,a:PI/2},lab:{x:-3,z:14,a:2.75},canyon:{x:-62,z:92,a:-PI/2},toybox:{x:9,z:5,a:PI}}[at]
 if(at!=='start')teleport(spot)
 tick(90)
 const ahead=new V(-sin(sim.yaw),0,-cos(sim.yaw)),side=new V(-ahead.z,0,ahead.x)
 const from=(f,s,u)=>new V(0,u,0).add(sim.p).addScaledVector(ahead,f).addScaledVector(side,s)
 cam.position.copy(from(f,s,u));cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+.35)
 cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(from(F,S,U));cam.updateMatrixWorld()
 window.draw=true;trailCamera(cam.position.distanceTo(sim.p),false)
 const c=document.createElement('canvas');c.width=1600;c.height=900;c.getContext('2d').drawImage(gl.domElement,0,0,1600,900)
 return c.toDataURL('image/webp',.8)
}`
;(async()=>{
 const browser=await chromium.launch({...process.env.CHROMIUM&&{executablePath:process.env.CHROMIUM},args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-features=LocalNetworkAccessChecks']})
 try{
   await Promise.all(names.map(async(name,course)=>{
     if(wanted.length&&!wanted.includes(course))return
     const page=await browser.newPage({viewport:{width:1600,height:900}})
     page.setDefaultTimeout(240000)
     await page.addInitScript(id=>{localStorage.driverName='Tester';localStorage.rig=id;localStorage['ridgeline.level']='high';Date.now=()=>1800000010000},views[course].vehicle)
     // Only a race opens these tracks, so the page is told to start on it.
     if(course>4)await page.route(u=>u.pathname==='/',async r=>{
       const response=await r.fetch()
       await r.fulfill({response,body:(await response.text()).replace('const initial=1,','const initial='+course+',')})
     })
     await page.route('**/game.js',async r=>{
       const response=await r.fetch()
       await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replace('function receive(msg){',course>4?'function receive(msg){if(msg&&msg.course===1)msg.course='+course+';':'function receive(msg){').replace('await (quality.post?trailCamera.compile():gl.compileAsync(scene,cam))','')
         .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+extra})
     })
     await page.goto(url+'/?room=pictures-'+course+'-'+process.pid+'&course='+(course>4?1:course))
     await page.waitForFunction(()=>window.tick&&window.tick(1))
     await page.waitForLoadState('networkidle')
     const shot=await page.evaluate(v=>shoot(v),views[course])
     fs.writeFileSync(__dirname+'/../ridgeline/app/arrive-'+name+'.webp',Buffer.from(shot.split(',')[1],'base64'))
     console.log(name)
   }))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
