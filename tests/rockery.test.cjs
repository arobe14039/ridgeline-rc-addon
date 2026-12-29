// One driver takes the six gates of the Backyard's Rockery in order. Markers that
// were touched are counted, and turning up at a gate by rescue starts nothing.
// GAME_URL=http://localhost:3100 CHROMIUM=/path node tests/rockery.test.cjs
const {chromium}=require('playwright'),assert=require('assert')
const url=process.env.GAME_URL??'http://localhost:3000'
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const p=await (await b.newContext({viewport:{width:320,height:180}})).newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>{throw e})
 await p.addInitScript(()=>{localStorage.driverName='T';localStorage.rig='thistlejack';localStorage.setItem('ridgeline.level','low')})
 await p.route('**/game.js',async r=>{const res=await r.fetch();const body=(await res.text()).replaceAll('requestAnimationFrame(frame)','').replace('const input=run?{}:controller(dt)','const input=window.drive??controller(dt)').replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.drive={};window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)};window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.truck=()=>({x:sim.p.x,z:sim.p.z,a:sim.yaw,best:JSON.parse(localStorage.getItem('ridgeline.rockery')),knocked:debris.items.filter(o=>o.spec.kind==='marker'&&Math.hypot(o.lx??0,o.lz??0)>.14).length})`
  await r.fulfill({response:res,body})})
 await p.goto(url+'/?room=rocks-'+Date.now()+'&create=1&course=4');await p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 const gates=await p.evaluate(async()=>(await import('./yard.js')).rockGates.map(({x,z,dx,dz})=>({x,z,dx,dz})))
 const look=()=>p.evaluate(()=>truck())
 // Rescued from gate to gate: no run.
 for(const g of gates){await p.evaluate(g=>{place(g.x+g.dx,g.z+g.dz,Math.atan2(-g.dx,-g.dz));tick(20)},g)}
 assert.equal((await look()).best,null,'only driving counts')
 // Rolled through the gates in small steps, as a truck crawls.
 const first=gates[0];await p.evaluate(g=>{place(g.x-4*g.dx,g.z-4*g.dz,Math.atan2(-g.dx,-g.dz));tick(5)},first)
 const roll=async way=>{for(let i=1;i<way.length;i++){const a=way[i-1],c=way[i],n=Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/.8)
  for(let k=1;k<=n;k++)await p.evaluate(([x,z,h])=>{place(x,z,h);tick(2)},[a.x+(c.x-a.x)*k/n,a.z+(c.z-a.z)*k/n,Math.atan2(a.x-c.x,a.z-c.z)])}}
 const start={x:first.x-4*first.dx,z:first.z-4*first.dz},through=(g,off=0)=>[-1.2,1.2].map(k=>({x:g.x+k*g.dx+off*g.dz,z:g.z+k*g.dz-off*g.dx}))
 // Beside the second gate: the driver is told, and has to go back for it.
 await roll([start,...through(first),...through(gates[1],3.6)])
 assert.match(await p.evaluate(()=>document.body.textContent),/Missed gate 2/,'a missed gate is named')
 await roll([through(gates[1],3.6)[1],...through(gates[1],3.6).reverse(),...gates.slice(1).flatMap(g=>through(g))])
 const end=await look();if(process.env.LOG)console.log(JSON.stringify(end))
 assert(end.best,'six gates in order are a run');assert(end.best[1]>1,'with a time');assert(end.best[0]>=end.knocked&&end.best[0]<=12,'markers are counted')
 console.log('Six gates, '+end.best[0]+' markers touched')
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
