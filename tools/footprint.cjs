// What the game asks of a device: download size, graphics memory, script memory,
// draws and triangles, on each course and after touring all of them. These numbers
// do not depend on the speed of the computer, so any machine can compare releases.
//   GAME_URL=http://localhost:3000 node tools/footprint.cjs [low,high] [out.json]
const {chromium,devices}=require('playwright')
const fs=require('node:fs')
const url=process.env.GAME_URL||'http://localhost:3000'
const presets=(process.argv[2]||'low,medium,high').split(','),out=process.argv[3]
const profile=process.env.DEVICE?devices[process.env.DEVICE]:{viewport:{width:1280,height:720}}
const meter=require('./gpu-meter.cjs')
const names=['Red Rock','Kitchen','Playroom','Proving','Backyard']
;(async()=>{
 const b=await chromium.launch({...process.env.CHROMIUM&&{executablePath:process.env.CHROMIUM},args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc']})
 const results={}
 for(const preset of presets){
   const c=await b.newContext(profile),page=await c.newPage(),rows=results[preset]={}
   page.setDefaultTimeout(240000)
   page.on('pageerror',e=>console.error('page',e.message))
   page.on('dialog',d=>d.dismiss())
   await page.addInitScript(meter)
   await page.addInitScript(p=>{localStorage.driverName='Tester';if(p!=='auto')localStorage['ridgeline.level']=p},preset)
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
window.go=i=>socket.send(JSON.stringify({revision:arrival?.room.revision??revision,course:i}))
window.look=()=>({course,busy:!!arrival||joining,preset,frame:gl.info.render.frame,calls:gl.info.render.calls,triangles:gl.info.render.triangles,textures:gl.info.memory.textures,geometries:gl.info.memory.geometries,programs:gl.info.programs.length,buffer:gl.domElement.width+'x'+gl.domElement.height})`})})
   const cdp=await c.newCDPSession(page)
   await cdp.send('Network.enable')
   let bytes=0,requests=0
   cdp.on('Network.loadingFinished',e=>{bytes+=e.encodedDataLength;requests++})
   const read=async label=>{
     await page.evaluate(async()=>{const f=look().frame;while(look().frame<f+3)await new Promise(r=>setTimeout(r,50));gc();gc()})
     rows[label]={...await page.evaluate(()=>({...look(),gpu:gpuUse(),heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(0)})),downloadMB:+(bytes/1048576).toFixed(2),requests}
     const r=rows[label]
     console.log(preset.padEnd(7),label.padEnd(16),r.buffer,'GPU',r.gpu.total,'MB (tex',r.gpu.textures,'buf',r.gpu.buffers,'rt',r.gpu.targets+')','heap',r.heapMB,'MB','draws',r.calls,'tris',(r.triangles/1000|0)+'k','programs',r.programs,'net',r.downloadMB,'MB',requests)
   }
   if(!process.env.TOUR_ONLY){
     await page.goto(url);await page.waitForFunction(()=>window.look&&!document.body.classList.contains('loading'));await read('home')
     await page.waitForTimeout(+process.env.WAIT||20000);await read('home, later')
   }
   await page.goto(url+'/?room=foot-'+Date.now()+'&course=3')
   await page.waitForFunction(()=>window.look&&!look().busy);await read('start Proving')
   for(const i of [1,0,2,4,3]){
     await page.evaluate(i=>go(i),i)
     await page.waitForFunction(i=>look().course===i&&!look().busy,i)
     await read('then '+names[i])
   }
   await c.close()
 }
 if(out)fs.writeFileSync(out,JSON.stringify(results,null,1))
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
