const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:960,height:540}})
 p.setDefaultTimeout(90000)
 const url=process.env.GAME_URL||'http://localhost:3000'
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 // Test fixed step routes independently from GPU speed. Never use these timings as FPS data.
 await p.route('**/game.js',async r=>{
  const response=await r.fetch()
  const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replace('if(selection||course)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0').replaceAll('gl.compileAsync(','Promise.resolve(')+
   `\nwindow.tick=(n,ms=100)=>{for(let i=0;i<n;i++)frame(last+ms);return [ticks,x,z,segment]}`
  await r.fulfill({response,body})
 })
 const ready=()=>p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await p.goto(url+'/?room=perf-test')
 await ready()
 await p.evaluate(()=>tick(12))
 await p.keyboard.press('F9')
 await p.evaluate(()=>tick(8))
 assert.ok(await p.isVisible('#perfHud'))
 await p.click('#menu')
 await p.getByText('Performance · F9').click()
 await p.waitForTimeout(1700)
 const download=p.waitForEvent('download')
 await p.click('#perfExport')
 const data=JSON.parse(require('fs').readFileSync(await (await download).path()))
 assert.ok(data.timing.frames>0&&data.latencyMs!==null&&data.build.length===20)
 await p.click('#perfRun')
 await p.waitForURL('**/*benchmark=cup')
 const baseline=new Map()
 for(const preset of ['High','Laptop']){
 await p.evaluate(value=>localStorage.setItem('ridgeline.graphics',value),preset.toLowerCase())
 for(const [name,index] of [['cup',1],['ridge',0],['loop',2],['flight',1],['split',1]]){
   if(name!=='cup'||preset==='Laptop')await p.goto(url+'/?room=test-'+Date.now()+'&course='+index+'&benchmark='+name)
   await ready()
   if(name==='split'){
     await p.evaluate(()=>tick(1))
     await p.frames()[1].waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
     await p.waitForFunction(()=>document.querySelector('#players').textContent.includes('2 ONLINE'))
     await p.evaluate(()=>tick(2))
     const second=await p.frames()[1].evaluate(()=>tick(15))
     assert.ok(second[0]>0)
   }
   const run=await p.evaluate(()=>{const end=tick(905);return [end,window.benchmarkResult?.route,window.benchmarkResult?.trace.length]})
   console.log(name,run)
   assert.equal(run[0][0],16200)
   assert.equal(run[1],name)
   assert.ok(run[2]>=900)
   assert.equal(await p.evaluate(()=>window.benchmarkResult.inputs.length),16200)
   if(name==='ridge')assert.ok(run[0][3]>=2)
   assert.equal(await p.evaluate(()=>benchmarkResult.preset),preset)
   const path=await p.evaluate(()=>benchmarkResult.trace.filter((_,i)=>i%30===0).map(row=>row.slice(0,10)))
   if(preset==='High')baseline.set(name,path)
   else assert.deepEqual(path,baseline.get(name),name+' controls and positions must match across graphics modes')
 }
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
