// Every vehicle can be seen after a reload, as when the game updates itself,
// and after each course change. Frames run before the room answers. A vehicle
// that is no longer in the game opens as Tall Order. A vehicle counts as seen when hiding its model changes the picture.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const ids=['summit-01','cj5-1976','kestrel-h1','apex-27','scx30-k10','swift-a1','mg-midget-1972','gymkhana-sti','sportsman-570','kdx200-1987','balsa-biplane','scx30-rubicon','paper-plane','tall-order','skitter-8','clay-comet','cragjack','dust-baron','red-bull-rb22']
const chosen=process.env.VEHICLES?.split(',')??ids
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[]
 async function check(id){
   const page=await b.newPage({viewport:{width:320,height:200}})
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>errors.push(id+': '+e.message))
   await page.addInitScript(id=>{localStorage.rig=id;localStorage['ridgeline.level']='low'},id)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
const pixels=()=>{gl.render(scene,cam);const c=gl.getContext(),d=new Uint8Array(4*c.drawingBufferWidth*c.drawingBufferHeight);c.readPixels(0,0,c.drawingBufferWidth,c.drawingBufferHeight,c.RGBA,c.UNSIGNED_BYTE,d);return d}
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return {id:sim.model.id,course,joining}}
window.seen=()=>{const a=pixels(),was=car.p.visible;car.p.visible=false;const b=pixels();car.p.visible=was;let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)n++;return 4*n/a.length}
window.go=i=>socket.send(JSON.stringify({revision,course:i}))
window.early=tick(3)`
     await r.fulfill({response,body})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=seen-'+id+'-'+Date.now()+'&course=4')
   await page.waitForFunction(()=>window.early)
   assert.equal(await page.evaluate(()=>early.joining),true,'frames ran before the room answered')
   const shares=[]
   for(const course of [4,0,1,2,3]){
     if(course!==4)await page.evaluate(c=>go(c),course)
     await page.waitForFunction(c=>{const s=tick(1);return s.course===c&&!s.joining},course)
     const [state,share]=await page.evaluate(()=>[tick(30),seen()])
     assert.equal(state.id,id==='summit-01'?'tall-order':id)
     shares.push(share)
   }
   console.log(id,shares.map(s=>(100*s).toFixed(1)+'%').join(' '))
   await page.close()
   return shares.every(s=>s>.004)?null:id
 }
 try{
   const queue=[...chosen],hidden=[]
   await Promise.all([0,1,2].map(async()=>{while(queue.length){const bad=await check(queue.shift());if(bad)hidden.push(bad)}}))
   assert.deepEqual(hidden,[],'invisible vehicles')
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
