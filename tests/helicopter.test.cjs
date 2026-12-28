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
     `\nwindow.test={rescue,kitchen,place:(x,z)=>teleport({x,z,a:0}),tick:()=>frame(last+33),get y(){return sim.p.y},get z(){return sim.p.z},get peers(){return others.size}}`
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
 await a.click('#menu')
 await a.click('[data-tab=vehicle]')
 await a.getByText('Kestrel H1',{exact:false}).click()
 await c.evaluate(()=>test.place(0,0))
 await tick(8)
 await a.waitForFunction(()=>document.querySelector('#rescue').textContent==='Magnet OFF')
 await a.click('#rescue')
 await tick(6)
 assert.ok(await c.evaluate(()=>test.rescue.towed))
 await a.keyboard.down('Space');await tick(34);await a.keyboard.up('Space')
 await tick(10)
 const height=await c.evaluate(()=>test.y)
 console.log('Lift height',height)
 assert.ok(height>3)
 await a.keyboard.down('q');await tick(9);await a.keyboard.up('q')
 assert.ok(await a.evaluate(()=>test.rescue.length<2.4))
 await a.keyboard.down('w');await tick(18);await a.keyboard.up('w')
 await tick(10)
 console.log(await Promise.all([a,c].map(p=>p.evaluate(()=>[test.z,test.y,test.rescue.attached,document.querySelector("#cableStatus").textContent]))))
 assert.ok(await c.evaluate(()=>test.z< -1))
 const carried=await c.evaluate(()=>test.y)
 await a.keyboard.press('t');await tick(50)
 const drop=await c.evaluate(()=>({towed:test.rescue.towed,y:test.y,z:test.z}))
 console.log('Drop',drop)
 assert.equal(drop.towed,false)
 assert.ok(drop.y<carried-1)
 await a.click('#menu')
 await a.click('[data-tab=vehicle]')
 await a.getByText('Tall Order',{exact:true}).first().click()
 await tick(6)
 assert.deepEqual(errors,[])
 console.log('Helicopter selection, automatic pickup, flight, winching, carry, release and truck return passed')
 }finally{await b.close()}
})()
