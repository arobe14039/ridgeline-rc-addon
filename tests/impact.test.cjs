const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const url=(process.env.GAME_URL||'http://localhost:3000')+'/?room=impact-'+Date.now()
 const pages=await Promise.all([b.newPage(),b.newPage()])
 const errors=[]
 for(const page of pages){
  page.on('pageerror',err=>errors.push(String(err)))
  await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replaceAll('gl.render(scene,cam)','void 0').replace('if(quality.post)trailCamera','if(false)trailCamera')+
    `\nwindow.ready=()=>!joining&&others.size===1
    window.spinPacket=()=>[...others.values()][0].body.slice(41,45)
    window.setSpin=()=>sim.wheels.forEach((w,i)=>w.spin=i+.25)
    window.place=(Z,A,run)=>{sim.height=()=>0;teleport({x:0,z:Z,a:A});keys={w:run};low=false}
    window.tick=()=>{frame(last+40);return [x,z,sim.v.z]}`
   await r.fulfill({response,body})
  })
  await page.goto(url)
 }
 const [a,peer]=pages
 await Promise.all(pages.map(p=>p.waitForFunction(()=>window.ready?.())))
 const tick=()=>Promise.all(pages.map(p=>p.evaluate(()=>tick())))
 await a.evaluate(()=>setSpin())
 await peer.waitForFunction(()=>spinPacket().join(',')==='0.25,1.25,2.25,3.25')
 const start=await tick()
 assert.ok(Math.abs(start[0][0]-start[1][0])>2)
 for(const mode of ['head-on','push','parked']){
   await a.evaluate(()=>place(4,0,true))
   await peer.evaluate(m=>place(-4,m==='head-on'?Math.PI:0,m==='head-on'),mode)
   if(mode==='parked')await peer.click('#garageBtn')
   await a.waitForTimeout(150)
   let closest=Infinity,result
   for(let i=0;i<48;i++){
     result=await tick()
     closest=Math.min(closest,result[0][1]-result[1][1])
     await a.waitForTimeout(38)
   }
   console.log(mode,closest,result)
   assert.ok(closest>2.65&&closest<3.3)
   if(mode==='push')assert.ok(result[1][1]<-4.3)
   if(mode==='parked')assert.ok(Math.abs(result[1][1]+4)<.01)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
