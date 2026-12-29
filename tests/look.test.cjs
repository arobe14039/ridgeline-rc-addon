// The controller's right stick raises and lowers every driving and flying
// camera. Set SHOTS to a folder to keep screenshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(90000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
navigator.getGamepads=()=>[pad]
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)
 const dy=cam.position.y-sim.p.y,flat=Math.hypot(cam.position.x-x,cam.position.z-z)
 const seen=new T.Vector3(x,sim.p.y+.4,z).project(cam)
 return {tilt,view,seen:Math.max(Math.abs(seen.x),Math.abs(seen.y)),angle:Math.atan2(dy,flat),clear:cam.position.y-terrainHeight(cam.position.x,cam.position.z),yaw:sim.yaw,ok:cam.matrixWorld.elements.every(Number.isFinite)}}
window.choose=choose
window.stick=(x,y,n)=>{pad.axes[2]=x;pad.axes[3]=y;const s=tick(n);pad.axes[2]=pad.axes[3]=0;return s}
window.press=i=>{pad.buttons[i].pressed=true;tick(1);pad.buttons[i].pressed=false;return tick(1)}
window.pick=(i,up)=>{choose(i);tick(1);if(up)teleport({x,y:terrainHeight(x,z)+14,z,a:0,fly:true});return tick(60)}
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.85)}`
   await r.fulfill({response,body})
 })
 const {writeFileSync}=require('node:fs')
 const shot=async name=>{if(process.env.SHOTS)writeFileSync(process.env.SHOTS+'/'+name+'.jpg',Buffer.from((await page.evaluate(()=>shoot())).split(',')[1],'base64'))}
 for(const course of [0,1,2,3,4]){
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=look-'+course+'-'+Date.now()+'&course='+course)
   await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
   for(const [name,i] of [['thistlejack',1],['brackenback',11],['racer',3],['crumpet',6],['whirligust',7],['quad',8],['bike',9],['heli',2],['plane',5],['biplane',10],['paperplane',12],['monster',13],['buggy',14],['sprint',15],['bouncer',16],['desert',17],['formula',18]]){
     await page.evaluate(([i,up])=>pick(i,up),[i,name.endsWith('plane')])
     for(let view=0;view<3;view++){
       const at=name+' course '+course+' view '+view
       const rest=await page.evaluate(()=>tick(1))
       assert.equal(rest.view,view)
       const high=await page.evaluate(()=>stick(0,1,60))
       if(view===0)await shot(name+'-'+course+'-high')
       assert.ok(high.ok&&high.angle>rest.angle+.1,at+' rises: '+rest.angle+' to '+high.angle)
       assert.ok(high.seen<.75,at+' keeps the vehicle in view: '+high.seen)
       assert.ok(high.angle<1.5,at+' stays off vertical')
       // Holding the stick at the end must not wind up a delay.
       await page.evaluate(()=>stick(0,1,240))
       const back=await page.evaluate(()=>stick(0,-1,12))
       assert.ok(back.angle<high.angle+.05&&back.tilt<high.tilt,at+' comes back at once')
       const low=await page.evaluate(()=>stick(0,-1,180))
       if(view===0)await shot(name+'-'+course+'-low')
       assert.ok(low.ok&&low.angle<=rest.angle+.03,at+' lowers: '+rest.angle+' to '+low.angle)
       if(course!==2)assert.ok(low.clear>.5,at+' stays above ground')
       const again=await page.evaluate(()=>stick(0,1,12))
       assert.ok(again.angle>low.angle,at+' leaves the ground at once')
       // Pressing the stick recentres. Y changes the view.
       assert.ok(Math.abs((await page.evaluate(()=>press(11))).tilt)<.01,at+' recentres')
       if(name.endsWith('plane'))await page.evaluate(i=>pick(i,true),i)
       await page.evaluate(()=>press(3))
     }
   }
 }
 // The helicopter still turns on the same stick, and the camera holds its height.
 await page.evaluate(()=>{choose(2);tick(60)})
 const from=await page.evaluate(()=>tick(1)),turned=await page.evaluate(()=>stick(1,0,60))
 assert.ok(Math.abs(turned.yaw-from.yaw)>.2&&Math.abs(turned.tilt)<.01)
 // Once driving, the camera settles back when the stick is released.
 await page.evaluate(()=>{choose(13);tick(30);stick(0,1,40);pad.buttons[7].value=1;tick(150);pad.buttons[7].value=0})
 assert.ok(Math.abs((await page.evaluate(()=>tick(1))).tilt)<.05)
 assert.deepEqual(errors,[])
 console.log('Right stick camera height passed for every vehicle, view and course')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
