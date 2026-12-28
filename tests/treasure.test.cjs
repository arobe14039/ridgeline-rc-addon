// Golden nuts in the real game: drive through one, see the notice, find it on
// the map and find it gone after a reload.
// GAME_URL=http://localhost:3100 CHROMIUM=/path node tests/treasure.test.cjs
const {chromium}=require('playwright'),assert=require('assert')
const url=process.env.GAME_URL??'http://localhost:3000'
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const p=await b.newPage({viewport:{width:900,height:500}}),errors=[];p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{localStorage.driverName='Finder';localStorage.setItem('ridgeline.level','low')})
 await p.route('**/game.js',async r=>{const res=await r.fetch();const body=(await res.text()).replaceAll('requestAnimationFrame(frame)','').replace('const input=run?{}:controller(dt)','const input=window.drive??controller(dt)').replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.drive={};window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return !joining&&!arrival};window.place=(x,z,a)=>{teleport({x,z,a});frame(last+20)}
window.toNut=()=>{window.drive={gas:.6};for(let i=0;i<60*12&&!treasure.count;i++)tick(1);window.drive={}};window.mostFound=()=>{localStorage.setItem('ridgeline.nuts','{"3":[0,1,2,3,4,5,6]}');treasure.load();tick(40)};window.chartOpen=()=>toggleMap()
window.nutGroup=()=>scene.getObjectByName('golden-nuts')
window.seen=()=>({shown:nutGroup().parent.visible,left:nutGroup().count,count:treasure.count,marks:treasure.marks.length,text:document.querySelector('#cableStatus').textContent,saved:localStorage.getItem('ridgeline.nuts')})`
   await r.fulfill({response:res,body})})
 const open=async()=>{await p.goto(url+'/?room=nuts-'+Date.now()+'&course=3');await p.waitForFunction(()=>window.tick&&window.tick(1))}
 await open()
 await p.evaluate(()=>{place(8,-38,0);tick(30)})
 let s=await p.evaluate(()=>seen())
 assert(s.shown,'nuts show in free roam');assert.equal(s.left,10);assert.equal(s.count,0);assert.equal(s.marks,0,'the map keeps the secret')
 // North along the Brake lane to the nut at its end.
 await p.evaluate(()=>toNut())
 s=await p.evaluate(()=>seen())
 assert.equal(s.count,1,'driven through');assert.equal(s.text,'Golden nut 1 of 10');assert.equal(s.saved,'{"3":[6]}')
 await p.evaluate(()=>tick(40));assert.equal((await p.evaluate(()=>seen())).left,9,'it is gone')
 await p.evaluate(()=>chartOpen());assert.equal(await p.textContent('#nutCount'),'1 of 10');await p.evaluate(()=>chartOpen())
 await open();await p.evaluate(()=>tick(30))
 s=await p.evaluate(()=>seen());assert.equal(s.count,1,'still found after a reload');assert.equal(s.left,9);assert.equal(s.marks,1)
 // With three left, the map helps.
 await p.evaluate(()=>mostFound())
 s=await p.evaluate(()=>seen());assert.equal(s.marks,10);assert.equal(s.left,3)
 assert.deepEqual(errors,[]);console.log('Golden nuts: found, counted, kept and shown on the map')
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
