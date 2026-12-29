// Two drivers in the Backyard: one pushes the big ball into the goal. The scorer's
// board counts it, and the ball rolls back to its spot for both of them.
// GAME_URL=http://localhost:3100 CHROMIUM=/path node tests/soccer.test.cjs
const {chromium}=require('playwright'),assert=require('assert')
const url=process.env.GAME_URL??'http://localhost:3000'
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const room='two-'+Date.now(),pages=[]
 for(let i=0;i<2;i++){const c=await b.newContext({viewport:{width:320,height:180}}),p=await c.newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>{throw e})
  await p.addInitScript(i=>{localStorage.driverName='T'+i;localStorage.rig='thistlejack';localStorage.setItem('ridgeline.level','low')},i)
  await p.route('**/game.js',async r=>{const res=await r.fetch();const body=(await res.text()).replaceAll('requestAnimationFrame(frame)','').replace('const input=run?{}:controller(dt)','const input=window.drive??controller(dt)').replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.drive={};window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)};window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.balls=()=>({at:debris?.items.filter(o=>o.spec.kind==='soccer')[1].p.toArray(),goals:JSON.parse(localStorage.getItem('ridgeline.soccer'))?.[0]??0})`
   await r.fulfill({response:res,body})})
  await p.goto(url+'/?room='+room+(i?'':'&create=1&course=4'));await p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'));pages.push(p)}
 const [A,B]=pages,both=async n=>{for(let k=0;k<n;k+=10){await A.evaluate(()=>tick(10));await B.evaluate(()=>tick(10));await new Promise(r=>setTimeout(r,30))}}
 const look=async()=>[await A.evaluate(()=>balls()),await B.evaluate(()=>balls())]
 await B.evaluate(()=>place(20,-30,0));await A.evaluate(()=>place(38.7,-46,-.096));await both(60)
 const [start]=await look()
 await A.evaluate(()=>{window.drive={gas:1}});await both(310)
 const [scorer,other]=await look()
 assert.equal(scorer.goals,1,'the goal counts once');assert.equal(other.goals,0,'only for who scored it');assert(scorer.at[2]< -80,'the ball lies in the net')
 await A.evaluate(()=>{window.drive={}});await both(300)
 for(const {at,goals} of await look())assert(Math.hypot(at[0]-start.at[0],at[2]-start.at[2])<1,'the ball is back, for both '+at+' '+goals)
 console.log('Goal counted, ball back on its spot for both drivers')
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
