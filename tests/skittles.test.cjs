// Two drivers in the Backyard: one rolls the ball down the skittle lane. The board
// counts the pins for the driver who rolled, and they stand up again for both.
// GAME_URL=http://localhost:3100 CHROMIUM=/path node tests/skittles.test.cjs
const {chromium}=require('playwright'),assert=require('assert')
const url=process.env.GAME_URL??'http://localhost:3000'
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const room='pins-'+Date.now(),pages=[]
 for(let i=0;i<2;i++){const c=await b.newContext({viewport:{width:320,height:180}}),p=await c.newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>{throw e})
  await p.addInitScript(i=>{localStorage.driverName='T'+i;localStorage.rig='thistlejack';localStorage.setItem('ridgeline.level','low')},i)
  await p.route('**/game.js',async r=>{const res=await r.fetch();const body=(await res.text()).replaceAll('requestAnimationFrame(frame)','').replace('const input=run?{}:controller(dt)','const input=window.drive??controller(dt)').replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.drive={};window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)};window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.alley=()=>{const pins=debris.items.filter(o=>o.spec.kind==='skittle'),ball=debris.items.find(o=>o.spec.kind==='croquet');return {car:sim.p.z,ball:ball.p.toArray(),down:pins.filter(o=>o.p.distanceTo(o.home.p)>.05||o.q.angleTo(o.home.q)>.05).length,score:JSON.parse(localStorage.getItem('ridgeline.skittles')),says:document.querySelector('#notice,#toast,.toast')?.textContent}}`
   await r.fulfill({response:res,body})})
  await p.goto(url+'/?room='+room+(i?'':'&create=1&course=4'));await p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'));pages.push(p)}
 const [A,B]=pages,both=async n=>{for(let k=0;k<n;k+=10){await A.evaluate(()=>tick(10));await B.evaluate(()=>tick(10));await new Promise(r=>setTimeout(r,30))}}
 const look=async()=>[await A.evaluate(()=>alley()),await B.evaluate(()=>alley())]
 const roll=async(from,gas,stop)=>{
  await A.evaluate(z=>place(-78,z,0),from);await both(60)
  await A.evaluate(g=>{window.drive={gas:g}},gas)
  for(let k=0;k<60&&(await A.evaluate(()=>alley().car))>stop;k++)await both(10)
  await A.evaluate(()=>{window.drive={brake:1}});await both(60);await A.evaluate(()=>{window.drive={}});if(process.env.LOG)console.log(from,stop,JSON.stringify(await look()))
 }
 await B.evaluate(()=>place(-60,46,0))
 await roll(42,1,22);for(let k=0;k<20&&!(await look())[0].score;k++)await both(40)
 let [mine,theirs]=await look()
 if(process.env.LOG)console.log(JSON.stringify([mine,theirs]))
 assert(mine.score?.[0]>0,'pins were counted');assert.equal(theirs.score,null,'only for who rolled')
 await both(400);[mine,theirs]=await look()
 if(process.env.LOG)console.log(JSON.stringify([mine,theirs]))
 for(const o of [mine,theirs]){assert.equal(o.down,0,'the pins stand again');assert(Math.abs(o.ball[2]-29)<.5,'the ball is back in its ring')}
 // Driving into the pins is no roll, but they still stand up afterwards.
 await A.evaluate(()=>{place(-78,8,0)});await both(40)
 await A.evaluate(()=>{window.drive={gas:1}});await both(100);await A.evaluate(()=>{window.drive={}});const [rammed]=await look()
 assert(rammed.down>0,'the truck knocks them over')
 await A.evaluate(()=>place(-78,46,0));await both(700)
 const [after]=await look();if(process.env.LOG)console.log(JSON.stringify([rammed,after]))
 assert.equal(after.down,0,'and they stand again');assert.deepEqual(after.score,mine.score,'without a score')
 console.log('Pins counted for the driver who rolled, and stand again for both')
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
