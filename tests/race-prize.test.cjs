// The end of a cup in the browser: the best three on the podium, the standings
// beside it, and everything back to normal in the lobby. The last standings are
// made up, so that no cup has to be driven. SHOTS keeps pictures.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']}),errors=[]
 try{
 for(const [cup,options] of [[0,{}],[1,{viewport:{width:844,height:390},hasTouch:true,isMobile:true}]]){
   const page=await (await b.newContext({viewport:{width:1280,height:720},...options})).newPage()
   page.setDefaultTimeout(+process.env.WAIT||120000);page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
   await page.addInitScript(()=>{localStorage.driverName='Ann'})
   await page.route('**/game.js',async r=>{
     const response=await r.fetch(),body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
const hearAll=racing.receive;let lastHeard=null
racing.receive=(m,...rest)=>{lastHeard=m;if(!window.ended)hearAll(m,...rest)}
window.end=()=>{window.ended=true;const m=structuredClone(lastHeard);m.phase='final';m.clock=50000
 m.drivers.forEach((d,i)=>Object.assign(d,{place:i+1,time:80+i,gain:9-i,points:40-i*4,places:[i+1,i+1],ready:false}));hearAll(m,id,.05,true)}
// The second race: the last of the cup so far wins it, so the rows change places.
window.between=()=>{window.ended=true;const m=structuredClone(lastHeard),n=m.drivers.length;m.phase='results';m.round=1;m.clock=50000
 m.drivers.forEach((d,i)=>Object.assign(d,{place:i+1,time:80+i,gain:20-2*i,points:20-2*i+i,places:[n-i,i+1],ready:false}));hearAll(m,id,.05,true)}
window.rows=()=>[...document.querySelectorAll('.tally li')].map(l=>({name:l.querySelector('b').firstChild.textContent,rank:l.querySelector('i').textContent,points:l.querySelector('em').textContent,move:l.querySelector('.rmove').textContent,at:l.getBoundingClientRect().top}))
window.back=()=>{const m=structuredClone(lastHeard);m.phase='lobby';m.clock=null;m.drivers=m.drivers.filter(d=>d.id===id);hearAll(m,id,.05,true)}
window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.look=()=>({on:podium.on,live:racing.live,prize:racing.prize?.best,me:id,eye:cam.position.toArray(),
 cars:[[id,car],...others].map(([uid,o])=>({uid,seen:o.p.visible,x:o.p.position.x,y:o.p.position.y+things.extent(o).low-podium.floor,z:o.p.position.z}))})
// How every part of the best three is turned, but for the antenna, which sways. And where the front wheels point.
window.parts=()=>racing.prize.best.map(uid=>uid===id?car:others.get(uid)).map(o=>{const out=[],see=p=>{for(const c of p.children)if(c!==o.whip&&!c.userData.item){out.push(...c.quaternion.toArray(),c.position.y);see(c)}};see(o.p);return out})
window.aim=()=>racing.prize.best.map(uid=>uid===id?car:others.get(uid)).flatMap(o=>(o.wheels??[]).map(w=>w.mount.rotation.y))
// Everybody keeps driving somewhere, out of sight.
window.roll=n=>{for(let i=0;i<n;i++){for(const w of sim.wheels)w.spin+=.4;sim.steer=.5;sim.v.x+=.5;for(const o of others.values()){const at=(o.body[47]??0)+33;o.body=Array.from({length:Math.max(48,o.body.length)},(_,k)=>o.body[k]??0);o.body[5]=.5;o.body[47]=at;for(let k=41;k<45;k++)o.body[k]+=.4}tick()}}
// Every vehicle there is, one after the other, as the car of somebody else on the podium.
window.lineup=()=>fleet.filter(b=>!b.retired).map((base,v)=>{
 const o=makeRig(scene,tune(base,clean([]))),body=Array(48).fill(0),turned=()=>{const out=[],see=p=>{for(const c of p.children)if(c!==o.whip){out.push(...c.quaternion.toArray(),c.position.y);see(c)}};see(o.p);return out}
 Object.assign(o,{ready:false,proxy:{parked:false,age:0,p:sim.p,q:sim.q}});let was,most=0
 for(let i=0;i<60;i++){o.body=body.slice();o.body[5]=.5;o.body[47]=i*33;for(let k=41;k<45;k++)o.body[k]=i*.4
   if(o.fly)o.fly(sim.p,sim.q,1,0,0);else{const w=easeParts(o,.033);sit(o,o.proxy,w.steer,w.spins,w.lengths,1,.033)}
   o.ready=true;const now=turned();if(i>1)most=now.reduce((m,x,k)=>Math.max(m,Math.abs(x-was[k])),most);was=now}
 o.p.removeFromParent();return [base.id,most,!!o.fly]})
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
setInterval(()=>tick(),30)`
     await r.fulfill({response,body})
   })
   await page.goto(url+'/?mode=race&room=prize-'+cup+Date.now());await page.waitForFunction(()=>window.tick)
   await page.waitForSelector('[data-key=cup1]')
   await page.evaluate(c=>document.querySelector('[data-key=cup'+c+']').click(),cup)
   await page.waitForSelector(cup?'[data-key=car10]':'[data-key=car7]');await page.evaluate(k=>document.querySelector('[data-key=car'+k+']').click(),cup?10:7)
   if(!cup)await page.evaluate(()=>document.querySelector('#builder .bgo').click())
   await page.waitForSelector('[data-key=go]');await page.evaluate(()=>document.querySelector('[data-key=go]').click())
   await page.waitForFunction(()=>look().live&&look().cars.length>3)
   // Between two races the points count up and the rows overtake each other.
   await page.evaluate(()=>between())
   const early=await page.evaluate(()=>rows()),n=early.length
   assert.equal(early[0].rank,String(n));assert.equal(early[0].points,'0 points')
   assert.ok(early[0].at>early[n-1].at,'the winner of this race starts at the bottom')
   await page.waitForFunction(()=>rows()[0].points==='20 points'&&document.querySelector('.tally li').style.transform==='')
   const late=await page.evaluate(()=>rows())
   assert.deepEqual(late.map(r=>r.rank),late.map((_,i)=>String(i+1)));assert.equal(late[0].move,'▲'+(n-1));assert.equal(late[n-1].move,'▼'+(n-1))
   assert.ok(late.every((r,i)=>!i||r.at>late[i-1].at))
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/results'+cup+'.png'})
   await page.evaluate(()=>{end();tick(240)})
   const s=await page.evaluate(()=>look())
   assert.ok(s.on);assert.equal(s.prize.length,3)
   assert.deepEqual(s.cars.filter(c=>c.seen).map(c=>c.uid).sort(),[...s.prize].sort(),'only the best three are there')
   const on=s.prize.map(uid=>s.cars.find(c=>c.uid===uid))
   // First stands higher than second, and second higher than third.
   ;[1.75,1.2,.8].forEach((h,i)=>assert.ok(Math.abs(on[i].y-h)<.06,'step '+(i+1)+' at '+on[i].y))
   for(const c of on){const d=Math.hypot(c.x-s.eye[0],c.z-s.eye[2]);assert.ok(d>5&&d<17,'seen from '+d)}
   // The cars on the podium are parked, whatever they do on the road.
   const was=await page.evaluate(()=>parts());await page.evaluate(()=>roll(40));const now=await page.evaluate(()=>parts())
   now.forEach((rig,i)=>{assert.ok(rig.length>50&&rig.length===was[i].length);rig.forEach((v,k)=>assert.ok(Math.abs(v-was[i][k])<1e-6,'something turns on the podium, place '+(i+1)))})
   const all=await page.evaluate(()=>lineup());assert.ok(all.length>=17);console.log("still:",all.map(a=>a[0]).join(", "));for(const [id,most] of all)assert.ok(most<1e-6,id+' turns on the podium: '+most)
   const aim=await page.evaluate(()=>aim());assert.equal(aim.length>0,!cup);for(const v of aim)assert.ok(Math.abs(v)<1e-6,'the wheels point straight ahead')
   assert.match(await page.textContent('.rhead h2'),/win the cup|finished/i)
   // Everybody in the race is listed. A busy server takes fewer than eight.
   assert.equal(await page.locator('.prize .rtable').count(),1);assert.equal(await page.locator('.prize .rtable li').count(),s.cars.length)
   // Nothing of the page covers the middle of the podium.
   assert.ok(await page.evaluate(()=>document.querySelector('.rtable').getBoundingClientRect().left>innerWidth*.5))
   if(process.env.SHOTS)require('node:fs').writeFileSync(process.env.SHOTS+'/prize'+cup+'.jpg',Buffer.from((await page.evaluate(()=>shoot())).split(',')[1],'base64'))
   await page.evaluate(()=>{back();tick(30)})
   const after=await page.evaluate(()=>({...look(),prize:document.querySelector('.prize')}))
   assert.ok(!after.on&&!after.prize&&after.cars[0].seen);assert.equal(await page.locator('.rcars').count()>0||await page.locator('.rbuilt').count()>0,true)
   await page.close()
 }
 assert.deepEqual(errors,[]);console.log('Prize-giving passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
