// What one to four players on one screen cost: draws, triangles, memory and the
// time of the page's one script thread. Drawing itself is left out, so that a
// computer without a graphics chip can compare releases too. The times are those
// of this computer: compare them with each other, not with a frame rate.
//   GAME_URL=http://localhost:3000 node tools/split-cost.cjs [players 1,2,3,4] [level] [course] [out.json]
// PROFILE=<folder>: also a CPU profile for each number of players.
// STAY=<n>: joins and leaves n times with the last number of players and reads the memory after each.
// CENSUS=<folder>: also a list of every draw of one frame.
// AT=<x,z,a>: where they drive, in circles beside each other. FRAMES: how many frames to measure.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const meter=require('./gpu-meter.cjs')
const [list='1,2,3,4',level='high',course=1,out]=process.argv.slice(2)
const url=process.env.GAME_URL||'http://localhost:3000',FRAMES=+process.env.FRAMES||240,at=process.env.AT?.split(',').map(Number)
const size={width:+process.env.WIDTH||1720,height:+process.env.HEIGHT||720}
// Frames run by themselves until top.hold, then one at a time from here.
const inject=`
window.costs=(()=>{
 let shadow=0
 const cast=gl.shadowMap.render
 gl.shadowMap.render=(...a)=>{const n=gl.info.render.calls;cast.apply(gl.shadowMap,a);shadow+=gl.info.render.calls-n}
 const reset=gl.info.reset.bind(gl.info)
 gl.info.reset=()=>{shadow=0;reset()}
 return ()=>({shadow,calls:gl.info.render.calls,triangles:gl.info.render.triangles,textures:gl.info.memory.textures,geometries:gl.info.memory.geometries,
   programs:gl.info.programs.length,buffer:gl.domElement.width+'x'+gl.domElement.height,preset,peers:others.size,x:+sim.p.x.toFixed(1),z:+sim.p.z.toFixed(1)})
})()
// Every draw of the next frame: which pass, whose, and its size as seen from the lens.
window.census=()=>{
 const rows=[],own=gl.renderBufferDirect,spot=new T.Vector3(),scale=new T.Vector3()
 const rigOf=o=>{for(let p=o;p;p=p.parent){if(p===car.p)return 'own car';for(const r of others.values())if(p===r.p)return 'other car'}}
 gl.renderBufferDirect=(camera,s,g,m,o,group)=>{
   if(o.geometry===g&&o.parent){
     const ball=o.boundingSphere??g.boundingSphere,k=scale.setFromMatrixScale(o.matrixWorld)
     const r=ball?ball.radius*Math.max(k.x,k.y,k.z):0,d=ball?spot.copy(ball.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position):0
     rows.push({mat:m.id,corners:g.attributes.position?.id??g.attributes.position?.data?.uuid??g.id,look:[!!o.isInstancedMesh,!!o.instanceColor,!!o.isBatchedMesh,!!o.isSkinnedMesh,g.attributes.color?.itemSize].join(),transparent:!!m.transparent,pass:s?'view':'shadow',of:rigOf(o)??'scenery',name:o.name||o.parent.name||'',type:o.type+(o.userData.bundle?' bundle':''),triangles:(g.index?.count??g.attributes.position?.count??0)/3*(o.isInstancedMesh?o.count:1),r:+r.toFixed(3),d:+d.toFixed(1),size:+(r/Math.max(.01,d-r)).toFixed(4)})
   }else rows.push({pass:'picture',of:'',triangles:1,size:1})
   own.call(gl,camera,s,g,m,o,group)
 }
 return ()=>{gl.renderBufferDirect=own;return rows}
}
window.state=()=>({arrival:!!arrival,joining,busy:crowd.busy,revision,peers:others.size,frame:gl.info.render.frame,players:document.querySelector('#players')?.textContent,focus:document.hasFocus(),open:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),home:home.active,seats:seats.count,pressed:navigator.getGamepads().map(p=>p.buttons[2].pressed).join(),active:activePad})
window.ready=()=>!arrival&&!joining&&revision>=0
// Joining the parts of the cars takes seconds here, at a few ms a frame. All at once instead.
window.prepared=()=>{for(let i=0;i<400;i++){crowd.update(others.values(),cam.position,quality.crowd,car,50);if(!crowd.busy)return true}return false}
window.put=(x,z,a)=>teleport({x,z,a})
window.step=at=>{const f=window.waiting;window.waiting=null;if(!f)return 0;last=at-1000/60;const t=performance.now();f(at);return performance.now()-t}
`
function prepare(level){
 try{localStorage.setItem('ridgeline.level',level);localStorage.driverName||='Tester'}catch{}
 if(window===parent)window.fakePads=[0,1,2,3].map(index=>({index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}))
 navigator.getGamepads=()=>parent.fakePads??[]
 window.nextFrame=f=>{if(top.hold)window.waiting=f;else requestAnimationFrame(f)}
 // Physics memory.
 const {instantiate,instantiateStreaming}=WebAssembly,memories=[]
 const note=r=>{for(const v of Object.values((r.instance??r).exports))if(v instanceof WebAssembly.Memory)memories.push(v);return r}
 WebAssembly.instantiate=(...a)=>instantiate.apply(WebAssembly,a).then(note)
 WebAssembly.instantiateStreaming=(...a)=>instantiateStreaming.apply(WebAssembly,a).then(note)
 window.wasmMB=()=>memories.reduce((n,m)=>n+m.buffer.byteLength,0)/1048576
 // No pixels, and nothing large is really kept. gpu-meter.cjs still counts it.
 const P=WebGL2RenderingContext.prototype,small=(name,fits)=>{const old=P[name];P[name]=function(...a){if(fits(...a))return old.apply(this,a)}}
 small('texStorage2D',(t,levels,f,w,h)=>w*h<=65536);small('texStorage3D',(t,levels,f,w,h,d)=>w*h*d<=65536)
 small('texImage2D',(...a)=>a.length>6&&a[3]*a[4]<=65536)
 small('texSubImage2D',(...a)=>a.length>7&&a[4]*a[5]<=65536)
 for(const name of ['compressedTexSubImage2D','generateMipmap','renderbufferStorage','renderbufferStorageMultisample'])P[name]=()=>{}
 small('bufferData',(t,d,use)=>use!==0x88E4||(typeof d==='number'?d:d?.byteLength??0)<65536)
 P.checkFramebufferStatus=()=>0x8CD5
 for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','blitFramebuffer','clear'])WebGL2RenderingContext.prototype[name]=()=>{}
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,median=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
// Processor time of the page's script thread, in ms, whatever else this computer does.
const busy=pid=>+fs.readFileSync(`/proc/${pid}/task/${pid}/schedstat`,'utf8').split(' ')[0]/1e6
// Memory of the browser's processes, by kind.
function processes(pid){
 const rows=fs.readdirSync('/proc').filter(n=>+n).flatMap(n=>{try{
   const stat=fs.readFileSync('/proc/'+n+'/stat','utf8'),line=fs.readFileSync('/proc/'+n+'/cmdline','utf8')
   return [{pid:+n,parent:+stat.slice(stat.lastIndexOf(')')+2).split(' ')[1],line,mb:+(fs.readFileSync('/proc/'+n+'/status','utf8').match(/VmRSS:\s+(\d+)/)?.[1]??0)/1024}]
 }catch{return []}})
 const mine=new Set([pid])
 for(let i=0;i<6;i++)for(const r of rows)if(mine.has(r.parent))mine.add(r.pid)
 const sum=kind=>Math.round(Math.max(0,...rows.filter(r=>mine.has(r.pid)&&r.line.includes('--type='+kind)).map(r=>r.mb)))
 const most=rows.filter(r=>mine.has(r.pid)&&r.line.includes('--type=renderer')).sort((a,b)=>b.mb-a.mb)[0]
 return {page:sum('renderer'),gpu:sum('gpu-process'),renderer:most?.pid}
}
;(async()=>{
 const server=await chromium.launchServer({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc','--autoplay-policy=no-user-gesture-required']})
 const browser=await chromium.connect(server.wsEndpoint()),pid=server.process().pid,results=[]
 try{
   const page=await browser.newPage({viewport:size})
   page.setDefaultTimeout(+process.env.TIMEOUT||240000)
   page.on('pageerror',e=>console.log('error',e.message))
   await page.addInitScript(prepare,level);await page.addInitScript(meter)
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','nextFrame(frame)')+inject})})
   if(process.env.VERBOSE)setInterval(()=>{for(const [i,f] of page.frames().entries())f.evaluate(()=>JSON.stringify(window.state?.()??document.readyState)).then(t=>console.log('seat',i+1,t),()=>{})},10000).unref()
   const cdp=await page.context().newCDPSession(page)
   await page.goto(url+'/?room=cost-'+Date.now()+'&course='+course)
   const hold=(pad,button,value)=>page.evaluate(([pad,button,value])=>{const b=fakePads[pad].buttons[button];b.pressed=value>0;b.value=value},[pad,button,value])
   const views=()=>[page.mainFrame(),...page.frames().slice(1)]
   const seated=async n=>{for(const f of views())await f.waitForFunction(n=>window.ready?.()&&costs().peers===n-1,n)}
   const join=async n=>{
     await seated(views().length)
     while(views().length<n){
       const k=views().length
       await hold(k,2,1)
       await page.waitForFunction(k=>document.querySelectorAll('.seatView').length===k,k)
       await hold(k,2,0)
       await views()[k].waitForFunction(()=>window.ready?.())
     }
     await seated(n)
     for(const f of views())if(!await f.evaluate(()=>prepared()))console.log('cars not ready')
   }
   const memory=async()=>{
     await page.evaluate(()=>{gc();gc()});await page.waitForTimeout(1500);await page.evaluate(()=>{gc();gc()})
     const heap=await page.evaluate(()=>performance.memory.usedJSHeapSize/1048576),each=[]
     for(const f of views())each.push(await f.evaluate(()=>({...gpuUse(),wasm:wasmMB()})))
     return {heap:Math.round(heap),gpu:each.map(o=>Math.round(o.total)),parts:each,wasm:each.map(o=>Math.round(o.wasm)),processes:processes(pid)}
   }
   for(const n of list.split(',').map(Number)){
     await join(n)
     await page.waitForTimeout(2000)
     await page.evaluate(()=>{top.hold=true});await page.waitForTimeout(100)
     // Two car lengths apart, all in the same circle.
     if(at)for(const [i,f] of views().entries())await f.evaluate(([x,z,a])=>put(x,z,a),[at[0]+(i%2)*2.6,at[1]+(i>>1)*4,at[2]??0])
     await page.evaluate(()=>{for(const p of fakePads){p.buttons[7].value=.45;p.buttons[7].pressed=true;p.axes[0]=-.8}})
     const run=count=>page.evaluate(async count=>{
       const seats=[window,...[...document.querySelectorAll('.seatView')].map(f=>f.contentWindow)],times=[],seen=[]
       let at=performance.now()
       for(let i=0;i<count;i++){
         at+=1000/60
         times.push(seats.map(w=>w.step(at)))
         if(i%10===0)seen.push(seats.map(w=>w.costs()))
         await new Promise(r=>setTimeout(r,Math.max(0,at-performance.now())))
       }
       return {times,seen}
     },count)
     await run(90)
     if(process.env.PROFILE){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start')}
     const thread=processes(pid).renderer,from=busy(thread)
     const {times,seen}=await run(FRAMES),cpu=(busy(thread)-from)/FRAMES
     if(process.env.PROFILE){
       const {profile}=await cdp.send('Profiler.stop')
       fs.mkdirSync(process.env.PROFILE,{recursive:true});fs.writeFileSync(path.join(process.env.PROFILE,n+'-players.cpuprofile'),JSON.stringify(profile))
     }
     if(process.env.CENSUS){
       const rows=await page.evaluate(()=>[window,...[...document.querySelectorAll('.seatView')].map(f=>f.contentWindow)].map(w=>{const done=w.census();w.step(w.performance.now());return done()}))
       fs.mkdirSync(process.env.CENSUS,{recursive:true});fs.writeFileSync(path.join(process.env.CENSUS,n+'-players.json'),JSON.stringify(rows))
     }
     await page.evaluate(()=>{for(const p of fakePads){p.buttons[7].value=0;p.buttons[7].pressed=false;p.axes[0]=0}})
     const row={players:n,level,course:+course,cpuMs:+cpu.toFixed(2),frameMs:+median(times.map(t=>t.reduce((a,b)=>a+b,0))).toFixed(2),meanMs:+mean(times.map(t=>t.reduce((a,b)=>a+b,0))).toFixed(2),
       views:seen[0].map((last,i)=>{const of=key=>Math.round(mean(seen.map(s=>s[i][key])));return {ms:+median(times.map(t=>t[i])).toFixed(2),draws:of('calls'),shadow:of('shadow'),triangles:of('triangles'),programs:last.programs,buffer:last.buffer,preset:last.preset,at:[seen.at(-1)[i].x,seen.at(-1)[i].z]}})}
     await page.evaluate(()=>{top.hold=false;for(const w of [window,...[...document.querySelectorAll('.seatView')].map(f=>f.contentWindow)]){const f=w.waiting;w.waiting=null;if(f)w.requestAnimationFrame(f)}})
     row.memory=await memory();results.push(row)
     console.log(`${n} players, ${level}: ${row.cpuMs} ms of the script thread a frame, ${row.frameMs} ms in it (median), heap ${row.memory.heap} MB, graphics ${row.memory.gpu.join(' + ')} MB, physics ${row.memory.wasm.join(' + ')} MB, processes ${JSON.stringify(row.memory.processes)}`)
     for(const v of row.views)console.log(`   ${v.ms} ms  ${v.draws} draws (${v.shadow} shadow)  ${(v.triangles/1000).toFixed()}k triangles  ${v.programs} programs  ${v.buffer}  ${v.preset}  at ${v.at}`)
   }
   if(process.env.STAY){
     const most=views().length
     for(let i=0;i<+process.env.STAY;i++){
       await page.evaluate(()=>localSeat.leave());await page.waitForTimeout(3000)
       console.log('left  ',i+1,JSON.stringify({...await memory(),parts:undefined}))
       await join(most)
       console.log('joined',i+1,JSON.stringify({...await memory(),parts:undefined}))
     }
     await page.evaluate(()=>localSeat.leave());await page.waitForTimeout(3000)
     console.log('left at the end',JSON.stringify({...await memory(),parts:undefined}))
   }
   if(out)fs.writeFileSync(out,JSON.stringify(results,null,1))
 }finally{await browser.close();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
