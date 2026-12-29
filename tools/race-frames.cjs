// Real races on a real screen: node race-frames.cjs <app folder> [out folder]. Needs Node 20+, playwright and Chrome.
// Runs one race on each race track with seven computer drivers, an autopilot at the wheel and
// everything drawn, and reports the time between frames and what the slow ones were busy with.
// RELIEF=0: without the depth of floors and other surfaces.
// TRACE=1 also keeps the browser's own log: what every part of it, the graphics process too,
// did in each freeze, what changed on the page just before, and where the script's time goes.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const app=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||'.'),SECS=+process.env.SECS||60
const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);return +(a[Math.floor((a.length-1)*p)]??0).toFixed(2)}
// What the whole browser did in the worst gaps.
function explain(file,d,slow){
 const {traceEvents:E}=JSON.parse(fs.readFileSync(file,'utf8')),names={},threads={}
 for(const e of E)if(e.ph==='M'){if(e.name==='process_name')names[e.pid]=e.args.name;if(e.name==='thread_name')threads[e.pid+':'+e.tid]=e.args.name}
 const mark=E.find(e=>e.name==='film-start');if(!mark)return 'no mark in the trace'
 const t0=mark.ts-d.rows[0][0]*1000+((mark.args?.data?.startTime??d.rows[0][0])-d.rows[0][0])*-1000
 const begun={},spans=[]
 for(const e of E){
   if(e.ph==='X')spans.push([e.ts,e.dur??0,e.name,e]);
   else if(e.ph==='B')(begun[e.pid+':'+e.tid]??=[]).push(e)
   else if(e.ph==='E'){const o=begun[e.pid+':'+e.tid]?.pop();if(o)spans.push([o.ts,e.ts-o.ts,o.name,o])}
 }
 const where=e=>(names[e.pid]??e.pid)+' / '+(threads[e.pid+':'+e.tid]??e.tid)
 const freezes=slow.map(([gap,i])=>{
   const from=d.rows[i-1][0]*1000+t0,to=d.rows[i][0]*1000+t0,l=spans.filter(([ts,dur])=>dur>8000&&ts<to&&ts+dur>from+4000&&dur<5e6).sort((a,b)=>b[1]-a[1])
   const seen=new Set(),list=[]
   for(const [ts,dur,name,e] of l){const k=where(e)+name;if(seen.has(k)||list.length>=30)continue;seen.add(k);list.push(((ts-from)/1000).toFixed(0)+'ms +'+(dur/1000).toFixed(0)+'ms '+where(e)+': '+name+' '+JSON.stringify(e.args??{}).slice(0,140))}
   return {gap:+gap.toFixed(0),page:d.page.filter(p=>p[0]>d.rows[i-1][0]-400&&p[0]<d.rows[i][0]).map(p=>(p[0]-d.rows[i-1][0]).toFixed(0)+' '+p[1]).slice(-20),busy:list}
 })
 // The script's time, from the samples of the page's main thread.
 const nodes={},self={};let total=0
 for(const e of E)if(e.name==='ProfileChunk'){
   const c=e.args.data,key=n=>e.pid+':'+e.id+':'+n
   for(const n of c.cpuProfile?.nodes??[])nodes[key(n.id)]=n.callFrame.functionName+' '+(n.callFrame.url??'').split('/').pop().split('?')[0]+':'+n.callFrame.lineNumber
   ;(c.cpuProfile?.samples??[]).forEach((n,i)=>{const w=(c.timeDeltas?.[i]??0)/1000,k=nodes[key(n)]??'?';self[k]=(self[k]??0)+w;total+=w})
 }
 const script=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,40).map(([k,v])=>(v/d.rows.length).toFixed(3)+' ms a frame '+k)
 return {freezes,script}
}
;(async()=>{
 fs.mkdirSync(out,{recursive:true});const results=[]
 for(const course of (process.env.COURSES||'5,6,7,8').split(',').map(Number)){
  const port=3400+course,source=path.join(app,'race.js'),was=fs.readFileSync(source,'utf8')
  fs.writeFileSync(source,was.replace('[[5,3],[6,3],[7,3],[8,3]]',`[[${course},3],[5,3]]`))
  const server=spawn(process.execPath,['server.cjs'],{cwd:app,env:{...process.env,PORT:port,RC_ADMIN_PORT:port+100,RC_DATA:path.join(out,'data'+course)},stdio:'inherit'})
  await new Promise(r=>setTimeout(r,5000));fs.writeFileSync(source,was)
  const b=await chromium.launch({headless:!!process.env.HEADLESS,...process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{channel:'chrome'},args:[...process.env.HEADLESS?['--no-sandbox','--enable-unsafe-swiftshader']:['--start-fullscreen'],'--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  try{
   const page=await (await b.newContext({viewport:null})).newPage();page.setDefaultTimeout(180000)
   const cdp=await page.context().newCDPSession(page)
   if(!process.env.HEADLESS)try{const {windowId}=await cdp.send('Browser.getWindowForTarget');await cdp.send('Browser.setWindowBounds',{windowId,bounds:{left:0,top:0}});await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'fullscreen'}})}catch(e){console.log('not full screen:',e.message)}
   const errors=[];page.on('pageerror',e=>errors.push(e.message))
   await page.addInitScript(l=>{localStorage.driverName??='Tester';if(l)localStorage['ridgeline.level']=l},process.env.LEVEL_GFX||'')
   await page.route('**/game.js',async r=>{
    const response=await r.fetch();let body=await response.text()
    const rep=(a,c)=>{if(!body.includes(a))throw Error('no '+a);body=body.replace(a,()=>c)}
    rep("import {raceTune,tracks} from './race.js'","import {raceTune,racingLine,tracks,Tracker} from './race.js'")
    rep('const input=run?{}:controller(dt)','const input=window.autopilot?follow():controller(dt)')
    rep('function frame(now){','function frame(now){const t0=performance.now();inner(now);window.took?.(now,performance.now()-t0)}\nfunction inner(now){')
    body+=`
let seen=null
function follow(){if(seen?.track!==tracks[course])seen=new Tracker(tracks[course]);const w=racingLine(tracks[course],sim,seen,.95,0);return {...w,brake:Math.abs(w.steering)>.5}}
const watched=new MutationObserver(l=>{if(window.filming)for(const m of l)(window.page??=[]).push([performance.now(),(m.target.id||m.target.className||m.target.nodeName)+' '+(m.attributeName?m.attributeName+'='+String(m.target.getAttribute(m.attributeName)).slice(0,60):'content')])})
watched.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','src']})
window.relief=async r=>{(await import('./weather.js')).rich.value=r}
window.state=()=>({live:racing.live,n:others.size,call:document.querySelector('#raceCall').textContent})
window.rows=[];window.took=(now,cost)=>{if(!window.filming)return;rows.push([now,+cost.toFixed(2),gl.info.render.calls,Math.round(gl.info.render.triangles/1000),gl.info.programs?.length??0,gl.info.memory.textures,gl.info.memory.geometries,+sim.v.length().toFixed(1),[...others.values()].filter(o=>o.p.position.distanceTo(sim.p)<25).length,+(performance.memory?.usedJSHeapSize/1e6).toFixed(1)])}
window.about=()=>({screen:[innerWidth,innerHeight,devicePixelRatio],preset:quality.name,gpu:(()=>{const g=gl.getContext(),i=g.getExtension('WEBGL_debug_renderer_info');return i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):''})()})
new PerformanceObserver(l=>{for(const e of l.getEntries())(window.long??=[]).push([e.startTime,e.duration])}).observe({entryTypes:['longtask']})`
    await r.fulfill({response,body})})
   await page.goto('http://localhost:'+port+'/?mode=race&room=frames-'+Date.now())
   await page.waitForSelector('.rgo');await page.click('[data-key=level0]')
   await page.click('[data-key=car7]');await page.click('#builder .bgo');await page.waitForSelector('.rbuilt');await page.click('.rgo')
   await page.waitForFunction(()=>window.state&&/^[123]$/.test(state().call))
   if(process.env.RELIEF)await page.evaluate(r=>window.relief(r),+process.env.RELIEF)
   if(process.env.TRACE)await b.startTracing(page,{path:path.join(out,'trace'+course+'.json'),categories:['toplevel','gpu','gpu.angle','viz','cc','blink','v8','devtools.timeline','benchmark','disabled-by-default-gpu.service','disabled-by-default-v8.gc','disabled-by-default-v8.cpu_profiler','blink.user_timing']})
   await page.evaluate(()=>{window.filming=true;performance.mark('film-start')});await page.waitForFunction(()=>state().live);await page.evaluate(()=>{window.autopilot=true})
   await page.waitForTimeout(SECS*1000)
   const d=await page.evaluate(()=>({rows,about:about(),long:window.long??[],page:window.page??[]}))
   if(process.env.TRACE)await b.stopTracing()
   const gaps=d.rows.slice(1).map((r,i)=>r[0]-d.rows[i][0]),beat=q(gaps,.5)
   const slow=gaps.map((g,i)=>[g,i+1]).filter(([g])=>g>beat*1.6).sort((a,b)=>b[0]-a[0])
   const line={course,...d.about,frames:gaps.length,fps:+(1000*gaps.length/gaps.reduce((a,b)=>a+b,0)).toFixed(1),gap:{p50:beat,p95:q(gaps,.95),p99:q(gaps,.99),max:q(gaps,1)},late:slow.length,over16:gaps.filter(g=>g>16.7).length,over33:gaps.filter(g=>g>33).length,
    cpu:{p50:q(d.rows.map(r=>r[1]),.5),p95:q(d.rows.map(r=>r[1]),.95),p99:q(d.rows.map(r=>r[1]),.99),max:q(d.rows.map(r=>r[1]),1)},draws:q(d.rows.map(r=>r[2]),.5),ktri:q(d.rows.map(r=>r[3]),.5),errors,
    worst:slow.slice(0,15).map(([g,i])=>{const r=d.rows[i],p=d.rows[i-1];return {at:+((r[0]-d.rows[0][0])/1000).toFixed(1),gap:+g.toFixed(1),cpuBefore:p[1],newPrograms:r[4]-p[4],newTextures:r[5]-p[5],newShapes:r[6]-p[6],heapMB:p[9]+'>'+r[9],near:r[8]}})}
   if(process.env.TRACE)line.trace=explain(path.join(out,'trace'+course+'.json'),d,slow.slice(0,5))
   results.push(line);console.log(JSON.stringify(line,null,1));fs.writeFileSync(path.join(out,'frames'+course+'.json'),JSON.stringify(d))
  }catch(e){console.log('course',course,'failed',e.message)}
  await b.close();server.kill()
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,1))
})()
