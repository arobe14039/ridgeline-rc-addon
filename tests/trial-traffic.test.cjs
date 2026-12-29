// Two browsers in one room: whoever is in a time trial or an offroad challenge is left
// alone by the other driver, who drives through the car and moves no seesaw or cone of theirs.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],room='traffic-'+Date.now()
 async function open(name){
   const page=await (await b.newContext({viewport:{width:320,height:200}})).newPage()
   page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(name+': '+e.stack))
   await page.addInitScript(()=>{localStorage.driverName='Tester';localStorage['ridgeline.level']='low';localStorage.rig='thistlejack'})
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
gl.render=()=>{};window.ready=()=>!joining&&!arrival&&!!debris
window.beat=setInterval(()=>frame(performance.now()),33)
window.put=(x,z,a,y)=>{teleport({x,z,a,y})}
window.fix=(x,y,z)=>{clearInterval(window.pinned);window.pinned=setInterval(()=>{sim.p.set(x,y,z);sim.v.setScalar(0);sim.omega.setScalar(0)},5)}
window.free=()=>clearInterval(window.pinned)
window.enter=name=>startTrial(events.find(e=>e.name===name));window.quit=endTrial
window.me=()=>sim.p.toArray();window.shove=(x,z)=>{sim.p.x+=x;sim.p.z+=z}
window.peer=()=>{const o=[...others.values()][0];return o&&{at:o.proxy.p.toArray(),through:!!o.through}}
window.tip=()=>{const o=byCourse[course].pieces.find(o=>o.type==='tip'&&o.trial==='toy-box');return {x:o.x,y:o.y,z:o.z,d:o.d,s:o.s,c:o.c,angle:o.angle,idle:o.idle}}
window.cone=()=>{const i=debris.items.findIndex(o=>o.home&&o.spec.kind==='cone');return [i,...debris.items[i].p.toArray()]}
window.toy=()=>{const o=stages[course].loose[0].position;return o.toArray()}
window.tell=row=>socket.send(JSON.stringify({revision,props:[row]}))
window.count=()=>others.size`})})
   await page.goto(url+'/?room='+room+'&course=2')
   await page.waitForFunction(()=>window.ready?.());return page
 }
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),far=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
 try{
   const a=await open('a'),c=await open('b')
   await a.waitForFunction(()=>count()===1);await c.waitForFunction(()=>count()===1)
   for(const name of ['Playroom Speedway','Toy Box Trail']){
     // Solid in free roam.
     await a.evaluate(()=>quit());const [x,y,z]=await a.evaluate(n=>{enter(n);return me()},name)
     await a.waitForFunction(()=>peer().through);await c.waitForFunction(()=>peer().through)
     await wait(700);const before=await a.evaluate(()=>me())
     await c.evaluate(([x,y,z])=>fix(x+.5,y+.1,z),before);await wait(1500)
     const during=await a.evaluate(()=>me()),other=await a.evaluate(()=>peer().at)
     assert.ok(far(other,before)<1.2,'the other car stands in this one');assert.ok(far(before,during)<.05,name+': pushed '+far(before,during))
     // The run ends: nobody is thrown out, and once apart both are solid.
     await a.evaluate(()=>quit());await wait(800)
     assert.ok(far(before,await a.evaluate(()=>me()))<.1);assert.ok((await a.evaluate(()=>peer())).through)
     await c.evaluate(([x,y,z])=>fix(x+9,y+3,z),before);await a.waitForFunction(()=>!peer().through);await c.waitForFunction(()=>!peer().through)
     await c.evaluate(([x,y,z])=>fix(x,y,z+1.5),before);await wait(1500)
     const after=far(before,await a.evaluate(()=>me()));assert.ok(after>.3,name+': solid in free roam, moved '+after)
     await c.evaluate(([x,y,z])=>fix(x+9,y+3,z),before)
   }
   // The other driver on the seesaw.
   await a.evaluate(()=>enter('Toy Box Trail'));const t=await a.evaluate(()=>tip()),end=t.d/2-1
   for(const s of [-1,1]){
     await c.evaluate(([x,y,z])=>fix(x,y,z),[t.x+s*end*t.s,t.y+.75,t.z+s*end*t.c]);await wait(1200)
     assert.ok(Math.abs((await a.evaluate(()=>tip())).angle-t.angle)<.01,'the seesaw stays')
     assert.ok((await a.evaluate(()=>tip())).idle>5,'nobody is on it')
   }
   assert.ok((await c.evaluate(()=>tip())).idle<.1,'the other driver does move their own')
   // What the other knocks over comes after the run.
   const [i,...home]=await a.evaluate(()=>cone()),toy=await a.evaluate(()=>toy())
   await c.evaluate(row=>tell(row),[i,home[0]+3,home[1],home[2],0,0,0,1]);await wait(500)
   assert.deepEqual((await a.evaluate(()=>cone())).slice(1),home);assert.deepEqual(await a.evaluate(()=>toy()),toy)
   await a.evaluate(()=>quit());await wait(300)
   assert.ok(Math.abs((await a.evaluate(()=>cone()))[1]-home[0]-3)<.01)
   assert.deepEqual(errors,[]);console.log('Nobody disturbs a trial.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
