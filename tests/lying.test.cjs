// Drives a truck onto a fallen tree and beside the campfire in the real game.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const page=await b.newPage({viewport:{width:640,height:360}}),errors=[]
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.stack))
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.ready=()=>{tick();return !joining&&!arrival}
window.visit=(x,z,a)=>{teleport({x,z,a});tick(60);return at()}
window.at=()=>({x:sim.p.x,z:sim.p.z,up:sim.p.y-rockFloor(sim.p.x,sim.p.z)})`})
 })
 await page.goto(url+'/?room=lying&course=0')
 await page.waitForFunction(()=>window.ready?.())
 const {buildWorld}=await import('../ridgeline/app/world.js')
 const {height,wild}=buildWorld(),{camp}=await import('../ridgeline/app/wild.js')
 const floor=await page.evaluate(()=>visit(0,0,0))
 // Straight at the thick half of a tree that lies on level sand.
 const log=wild.things.filter(o=>o.scan==='log'&&o.s<8).sort((a,b)=>Math.abs(a.rz)-Math.abs(b.rz)).find(o=>Math.abs(o.x)<80&&Math.abs(o.z)<80)
 const c=Math.cos(log.a),k=Math.sin(log.a),x=log.x+c*log.s*.2,z=log.z-k*log.s*.2
 await page.evaluate(([x,z,a])=>visit(x,z,a),[x+k*3.4,z+c*3.4,log.a])
 await page.keyboard.down('KeyW')
 let top=0
 for(let i=0;i<40;i++)top=Math.max(top,(await page.evaluate(()=>{tick(6);return at()})).up)
 await page.keyboard.up('KeyW')
 assert.ok(top>floor.up+.2,'the truck climbs the tree: '+top.toFixed(2)+' against '+floor.up.toFixed(2))
 // The sand round the fire carries the ring of stones.
 for(let i=0;i<8;i++)assert.ok(Math.abs(height.ground(camp.x+2*Math.cos(i),camp.z+2*Math.sin(i))-camp.y)<.03)
 assert.deepEqual(errors,[])
 console.log('A truck climbs a fallen tree, '+(top-floor.up).toFixed(2)+' up.')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
