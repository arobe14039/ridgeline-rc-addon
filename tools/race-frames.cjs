// Real races on a real screen: node race-frames.cjs <app folder> [out folder]. Needs Node 20+, playwright and Chrome.
// Runs one race on each race track with seven computer drivers, an autopilot at the wheel and
// everything drawn, and reports the time between frames and what the slow ones were busy with.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const app=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||'.'),SECS=+process.env.SECS||60
const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);return +(a[Math.floor((a.length-1)*p)]??0).toFixed(2)}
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
window.state=()=>({live:racing.live,n:others.size,call:document.querySelector('#raceCall').textContent})
window.rows=[];window.took=(now,cost)=>{if(!window.filming)return;rows.push([now,+cost.toFixed(2),gl.info.render.calls,Math.round(gl.info.render.triangles/1000),gl.info.programs?.length??0,gl.info.memory.textures,gl.info.memory.geometries,+sim.v.length().toFixed(1),[...others.values()].filter(o=>o.p.position.distanceTo(sim.p)<25).length,+(performance.memory?.usedJSHeapSize/1e6).toFixed(1)])}
window.about=()=>({screen:[innerWidth,innerHeight,devicePixelRatio],preset:quality.name,gpu:(()=>{const g=gl.getContext(),i=g.getExtension('WEBGL_debug_renderer_info');return i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):''})()})
new PerformanceObserver(l=>{for(const e of l.getEntries())(window.long??=[]).push([e.startTime,e.duration])}).observe({entryTypes:['longtask']})`
    await r.fulfill({response,body})})
   await page.goto('http://localhost:'+port+'/?mode=race&room=frames-'+Date.now())
   await page.waitForSelector('.rgo');await page.click('[data-key=level0]')
   await page.click('[data-key=car7]');await page.click('#builder .bgo');await page.waitForSelector('.rbuilt');await page.click('.rgo')
   await page.waitForFunction(()=>window.state&&/^[123]$/.test(state().call))
   await page.evaluate(()=>{window.filming=true});await page.waitForFunction(()=>state().live);await page.evaluate(()=>{window.autopilot=true})
   await page.waitForTimeout(SECS*1000)
   const d=await page.evaluate(()=>({rows,about:about(),long:window.long??[]}))
   const gaps=d.rows.slice(1).map((r,i)=>r[0]-d.rows[i][0]),beat=q(gaps,.5)
   const slow=gaps.map((g,i)=>[g,i+1]).filter(([g])=>g>beat*1.6).sort((a,b)=>b[0]-a[0])
   const line={course,...d.about,frames:gaps.length,fps:+(1000*gaps.length/gaps.reduce((a,b)=>a+b,0)).toFixed(1),gap:{p50:beat,p95:q(gaps,.95),p99:q(gaps,.99),max:q(gaps,1)},late:slow.length,over16:gaps.filter(g=>g>16.7).length,over33:gaps.filter(g=>g>33).length,
    cpu:{p50:q(d.rows.map(r=>r[1]),.5),p95:q(d.rows.map(r=>r[1]),.95),p99:q(d.rows.map(r=>r[1]),.99),max:q(d.rows.map(r=>r[1]),1)},draws:q(d.rows.map(r=>r[2]),.5),ktri:q(d.rows.map(r=>r[3]),.5),errors,
    worst:slow.slice(0,15).map(([g,i])=>{const r=d.rows[i],p=d.rows[i-1];return {at:+((r[0]-d.rows[0][0])/1000).toFixed(1),gap:+g.toFixed(1),cpuBefore:p[1],newPrograms:r[4]-p[4],newTextures:r[5]-p[5],newShapes:r[6]-p[6],heapMB:p[9]+'>'+r[9],near:r[8]}})}
   results.push(line);console.log(JSON.stringify(line,null,1));fs.writeFileSync(path.join(out,'frames'+course+'.json'),JSON.stringify(d))
  }catch(e){console.log('course',course,'failed',e.message)}
  await b.close();server.kill()
 }
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,1))
})()
