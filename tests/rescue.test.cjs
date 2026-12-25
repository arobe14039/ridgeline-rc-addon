const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const url=(process.env.GAME_URL||'http://localhost:3000')+'/?room=shared-'+Date.now()
 const errors=[]
 async function open(){
   const p=await b.newPage()
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   await p.route('**/game.js',async r=>{
     const response=await r.fetch()
     const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0')+
     `\nwindow.test={rescue,kitchen,place:(x,z)=>teleport({x,z,a:0}),tick:()=>frame(last+33),get z(){return sim.p.z},get peers(){return others.size}}`
     await r.fulfill({response,body})
   })
   await p.goto(url)
   await p.waitForFunction(()=>window.test?.rescue.live,null,{timeout:90000})
   return p
 }
 const a=await open(),c=await open()
 await a.waitForFunction(()=>test.peers===1)
 const tick=async(count)=>{
   for(let i=0;i<count;i++){
     await Promise.all([a,c].map(p=>p.evaluate(()=>test.tick())))
     await a.waitForTimeout(32)
   }
 }
 await a.evaluate(()=>test.place(6,8))
 await a.keyboard.down('w');await tick(32);await a.keyboard.up('w')
 await tick(15)
 const positions=await Promise.all([a,c].map(p=>p.evaluate(()=>test.kitchen.loose[0].position.toArray())))
 console.log('can',positions)
 assert.ok(Math.abs(positions[0][2]-3)>.25)
 assert.ok(Math.abs(positions[0][2]-positions[1][2])<.6)
 await a.evaluate(()=>test.place(0,-11));await tick(18)
 assert.ok(await c.evaluate(()=>test.kitchen.deflect(0,-11)>.1))
 await a.evaluate(()=>test.place(0,0));await c.evaluate(()=>test.place(0,8));await tick(6)
 await a.click('#rescue')
 await a.getByText('Tow driver',{exact:false}).click()
 await c.waitForFunction(()=>document.querySelector('#rescue').textContent==='Accept tow?')
 await c.click('#rescue');await c.getByText('Accept tow from',{exact:false}).click()
 await a.waitForFunction(()=>test.rescue.attached)
 await a.keyboard.down('q');await tick(35);await a.keyboard.up('q')
 console.log('towed',await c.evaluate(()=>test.z))
 assert.ok(await c.evaluate(()=>test.z<7.7))
 await c.close()
 await a.waitForFunction(()=>!test.rescue.attached)
 await a.click('#rescue');await a.locator('#tools button').first().click()
 await a.waitForFunction(()=>test.rescue.attached)
 await a.click('#menu')
 await a.click('[data-tab=course]')
 await a.click('#courses button:nth-of-type(4)')
 await a.waitForFunction(()=>document.title.includes('Proving Ground')&&!test.rescue.attached)
 assert.deepEqual(errors,[])
 console.log('Shared impact, bridge, tow acceptance, winching and disconnect passed')
 }finally{await b.close()}
})()
