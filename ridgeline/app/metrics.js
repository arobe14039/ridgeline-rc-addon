import {choice,setChoice,arrows} from './menu.js'
// Local diagnostics. No room identifiers or telemetry leave the device.
export function summary(values){
 if(!values.length)return null
 const a=Array.from(values).sort((a,b)=>a-b)
 const percentile=q=>+a[Math.ceil(q*a.length)-1].toFixed(2)
 const total=a.reduce((sum,t)=>sum+t,0)
 return {frames:a.length,fps:+(1000*a.length/total).toFixed(1),median:percentile(.5),p95:percentile(.95),
   over100:a.filter(t=>t>100).length,worst:percentile(1)}
}
// What the overlay shows: FPS over the last second, and the slow frames of the
// last ten. The 1% low waits for three seconds of driving to mean something.
export function recent(values){
 let from=values.length,total=0,second=0,count=0
 while(from>0&&total<10000){
   total+=values[--from]
   if(!count&&total>=1000){second=total;count=values.length-from}
 }
 if(!total)return null
 const a=values.slice(from).sort((x,y)=>x-y),at=q=>a[Math.ceil(q*a.length)-1]
 return {fps:Math.round(count?1000*count/second:1000*a.length/total),low:total<3000?null:Math.round(1000/at(.99)),
   median:at(.5),p95:at(.95)}
}
const KEY='ridgeline.perf'
export const routes={
 cup:['Kitchen Cup · Apex 27',1,3],ridge:['Razorback · Hay Bale',0,4],loop:['Playroom loop · Apex 27',2,3],
 flight:['Kitchen flyover · Kestrel',1,2],split:['Kitchen Cup · Split screen',1,3],split4:['Kitchen Cup · Four players',1,3]
}
// How many players a route needs on one screen.
export const crews={split:2,split4:4}
export function compare(current,previous){
 if(!previous||!current||!previous.frames)return ''
 const delta=key=>(current[key]-previous[key]).toFixed(1)
 return 'Change since last run   '+delta('fps')+' FPS   ·   '+delta('p95')+' ms P95   ·   '+delta('over100')+' stalls'
}
export function diagnostics(gl,context,glance,route,guest){
 const byId=id=>document.getElementById(id)
 const box=byId('perfHud'),dialog=byId('performancePanel'),result=byId('perfResult')
 const gpu=gl.getContext(),info=gpu.getExtension('WEBGL_debug_renderer_info')
 const hardware={browser:navigator.userAgent,cores:navigator.hardwareConcurrency,
  gpu:info?gpu.getParameter(info.UNMASKED_RENDERER_WEBGL):'unavailable'}
 const start=performance.now()
 const phases=Object.fromEntries(performance.getEntriesByType('measure').filter(e=>e.name.startsWith('rc.')).map(e=>[e.name,+e.duration.toFixed(1)]))
 let visible=!!route,scene='',since=0,last=0,previous=0,ready=null,ping=null,completed=null
 let frames=[],cpu=[],work=[],draws=[],triangles=[],network=[],sizes=[],firstMinute=[]
 const trace=[],inputs=[]
 let label=''
 try{label=localStorage.getItem('rc.device')||''}catch{}
 byId('deviceNote').value=label
 const note=()=>{
   label=byId('deviceNote').value.trim()
   try{localStorage.setItem('rc.device',label)}catch{}
   return label
 }
 function reset(){
   frames=[];cpu=[];work=[];since=0;draws=[];triangles=[];network=[];sizes=[];firstMinute=[];previous=0
 }
 function toggle(){
   show(!visible)
   try{localStorage.setItem(KEY,visible?'on':'off')}catch{}
 }
 function show(on){
   visible=on;box.hidden=!on;last=0
   byId('perfToggle').textContent=on?'Hide overlay':'Show overlay'
   const b=byId('perfSwitch')
   if(b)paint(b)
 }
 function paint(b){
   setChoice(b,visible?'On':'Off')
   b.setAttribute('aria-pressed',String(visible))
 }
 // The switch in Settings. It is rebuilt each time the menu opens.
 function menu(container){
   const b=choice('FPS overlay','',toggle,{id:'perfSwitch',detail:'Frame rate and timing while you drive'})
   b.title='Click or press F9 to change.'
   paint(b);container.append(b)
 }
 const fields=Object.fromEntries([...box.querySelectorAll('[data-perf]')].map(e=>[e.dataset.perf,e]))
 function draw(elapsed){
   const a=recent(since?frames.slice(since):frames)
   if(!a)return
   const {course,preset}=glance(),ms=v=>v.toFixed(1)+' ms',mean=a=>{const b=a.slice(-30);return b.reduce((x,y)=>x+y,0)/b.length},count=triangles.at(-1)
   const text={fps:a.fps,low:a.low??'—',frame:ms(a.median)+', slow '+ms(a.p95),
    cpu:ms(mean(work))+', physics '+ms(mean(cpu)),
    size:sizes.at(-1).size,preset,course:route?Math.floor(elapsed)+' / 90 s':course,
    calls:draws.at(-1)+' draws, '+(count<1e6?Math.round(count/1e3)+'k':(count/1e6).toFixed(1)+'M')+' triangles',
    ping:ping===null?'—':ping+' ms'}
   for(const key in text)fields[key].textContent=text[key]
   box.dataset.tone=a.fps>=50?'good':a.fps>=30?'fair':'slow'
 }
 function report(){
   const timing=summary(frames)
   const avg=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null
   return {version:1,build:window.boot.build,date:new Date().toISOString(),route,hardware,device:label,...context(),
    startupMs:ready,phases,resources:performance.getEntriesByType('resource').filter(r=>r.name.includes('/content/')).reduce((n,r)=>n+r.transferSize,0),
    timing,firstMinute:summary(firstMinute),physicsMs:avg(cpu),frameCpuMs:avg(work),drawCalls:avg(draws),triangles:avg(triangles),
    latencyMs:avg(network),buffers:sizes,geometryCount:gl.info.memory.geometries,textures:gl.info.memory.textures,
    frameMs:frames,trace,inputs,stepsPerSecond:180,
    traceFields:'tick segment gas steer brake pitch lift x y z cameraX cameraY cameraZ qx qy qz qw',
    inputFields:'gas steer brake pitch lift'}
 }
 function describe(r){
   const a=r.timing
   if(!a)return 'Drive for a few seconds to collect samples.'
   const budget=['High','Ultra'].includes(r.preset)&&!r.split&&!matchMedia('(pointer:coarse)').matches?18:35
   return a.frames+' frames  ·  '+a.fps+' FPS  ·  '+a.p95+' ms P95\n'+a.over100+' stalls over 100 ms  ·  '+budget+' ms target\n'+
     r.drawCalls+' calls  ·  '+r.triangles+' triangles per frame\n'+r.physicsMs+' ms physics  ·  '+(r.latencyMs??'—')+' ms ping'
 }
 function open(){
   if(!completed)result.textContent=describe(report())
   dialog.showModal()
 }
 arrows(dialog)
 byId('perfToggle').onclick=toggle
 byId('perfClose').onclick=()=>dialog.close()
 byId('perfReset').onclick=()=>{reset();result.textContent='Samples cleared'}
 byId('perfExport').onclick=()=>{
   const data=completed||report()
   data.device=note()
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
   link.download='ridgeline-'+(route||'drive')+'-'+Date.now()+'.json'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
 for(const [key,[name]] of Object.entries(routes)){
   const option=new Option(name,key)
   byId('perfRoute').add(option)
 }
 byId('perfRun').onclick=()=>{
   note()
   const key=byId('perfRoute').value
   const room='test-'+Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')
   location.search='?'+new URLSearchParams({room,course:routes[key][1],benchmark:key})
 }
 byId('perfExit').onclick=()=>location.href=location.pathname
 byId('perfExit').hidden=!route
 byId('perfLaunch').hidden=guest||!!route
 byId('perfReset').hidden=!!route
 byId('perfCancel').hidden=!route||guest
 byId('perfCancel').onclick=byId('perfExit').onclick
 if(route){
   byId('perfClose').hidden=true;byId('perfToggle').hidden=true
   dialog.oncancel=e=>e.preventDefault()
 }
 let saved=null
 try{saved=localStorage.getItem(KEY)}catch{}
 show(visible||saved==='on')
 // The other split-screen player, or another tab, changed it.
 addEventListener('storage',e=>{if(!route&&(e.key===KEY||e.key===null))show(e.newValue==='on')})
 addEventListener('keydown',e=>{
   if(e.key==='F9'&&!e.repeat&&!route){e.preventDefault();toggle()}
 })
 document.addEventListener('visibilitychange',()=>{previous=0})
 return {open,menu,reset,trace,inputs,report,ready(){ready??=Math.round(performance.now())},
   pong(value){ping=Math.round(value);network.push(ping);if(network.length>180)network.shift()},
   pause(){previous=0},
   sample(now,physics,started,elapsed){
     if(ready===null)ready=Math.round(performance.now())
     if(completed||document.hidden){previous=0;return}
     if(previous&&now>previous){
       const t=+(now-previous).toFixed(2)
       if(!route&&frames.length>=18000)reset()
       frames.push(t);cpu.push(physics);work.push(performance.now()-started);draws.push(gl.info.render.calls);triangles.push(gl.info.render.triangles)
       if((elapsed??(performance.now()-start)/1000)<60)firstMinute.push(t)
       const size=gl.domElement.width+'×'+gl.domElement.height
       if(sizes.at(-1)?.size!==size)sizes.push({frame:frames.length,size})
     }
     previous=now
     if(!visible||!frames.length||now-last<500)return
     last=now
     // Slow frames from before a course or graphics change say nothing about now.
     const {course,preset}=glance()
     if(scene!==course+preset){scene=course+preset;since=Math.max(0,frames.length-1)}
     draw(elapsed)
   },
   finish(){
     completed=report()
     if(guest)return
     // By seat. Those that finish later still land in here.
   if(crews[route])completed.guests=window.guestReports??={}
     const key='rc.last.'+[route,completed.preset,innerWidth,innerHeight,devicePixelRatio].join('.')
     let delta=''
     try{
       delta=compare(completed.timing,JSON.parse(localStorage.getItem(key)))
       localStorage.setItem(key,JSON.stringify(completed.timing))
     }catch{}
     completed.comparison=delta
     result.textContent=routes[route][0]+'\n'+describe(completed)+'\n'+delta
     byId('perfCancel').hidden=true
     window.benchmarkResult=completed
     open()
   }}
}
