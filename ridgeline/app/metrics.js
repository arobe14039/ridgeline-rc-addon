// Local diagnostics. No room identifiers or telemetry leave the device.
export function summary(values){
 if(!values.length)return null
 const a=Array.from(values).sort((a,b)=>a-b)
 const percentile=q=>+a[Math.ceil(q*a.length)-1].toFixed(2)
 const total=a.reduce((sum,t)=>sum+t,0)
 return {frames:a.length,fps:+(1000*a.length/total).toFixed(1),median:percentile(.5),p95:percentile(.95),
   over100:a.filter(t=>t>100).length,worst:percentile(1)}
}
export const routes={
 cup:['Kitchen Cup · Apex 27',1,3],ridge:['Razorback · K10',0,4],loop:['Playroom loop · Apex 27',2,3],
 flight:['Kitchen flyover · Kestrel',1,2],split:['Kitchen Cup · Split screen',1,3]
}
export function compare(current,previous){
 if(!previous||!current||!previous.frames)return ''
 const delta=key=>(current[key]-previous[key]).toFixed(1)
 return 'Change since last run   '+delta('fps')+' FPS   ·   '+delta('p95')+' ms P95   ·   '+delta('over100')+' stalls'
}
export function diagnostics(gl,context,route,guest){
 const byId=id=>document.getElementById(id)
 const box=byId('perfHud'),dialog=byId('performancePanel'),result=byId('perfResult')
 const gpu=gl.getContext(),info=gpu.getExtension('WEBGL_debug_renderer_info')
 const hardware={browser:navigator.userAgent,cores:navigator.hardwareConcurrency,
  gpu:info?gpu.getParameter(info.UNMASKED_RENDERER_WEBGL):'unavailable'}
 const start=performance.now()
 const phases=Object.fromEntries(performance.getEntriesByType('measure').filter(e=>e.name.startsWith('rc.')).map(e=>[e.name,+e.duration.toFixed(1)]))
 let visible=!!route,last=0,previous=0,ready=null,ping=null,completed=null
 let frames=[],cpu=[],draws=[],triangles=[],network=[],sizes=[],firstMinute=[]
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
   frames=[];cpu=[];draws=[];triangles=[];network=[];sizes=[];firstMinute=[];previous=0
 }
 function toggle(){
   visible=!visible;box.hidden=!visible
   byId('perfToggle').textContent=visible?'Hide overlay':'Show overlay'
 }
 function report(){
   const timing=summary(frames)
   const avg=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2):null
   return {version:1,build:window.boot.build,date:new Date().toISOString(),route,hardware,device:label,...context(),
    startupMs:ready,phases,resources:performance.getEntriesByType('resource').filter(r=>r.name.includes('/content/')).reduce((n,r)=>n+r.transferSize,0),
    timing,firstMinute:summary(firstMinute),physicsMs:avg(cpu),drawCalls:avg(draws),triangles:avg(triangles),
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
   box.hidden=false;byId('perfClose').hidden=true;byId('perfToggle').hidden=true
   dialog.oncancel=e=>e.preventDefault()
 }
 addEventListener('keydown',e=>{
   if(e.key==='F9'&&!e.repeat&&!route){e.preventDefault();toggle()}
 })
 document.addEventListener('visibilitychange',()=>{previous=0})
 return {open,reset,trace,inputs,report,ready(){ready??=Math.round(performance.now())},
   pong(value){ping=Math.round(value);network.push(ping);if(network.length>180)network.shift()},
   pause(){previous=0},
   sample(now,physics,elapsed){
     if(ready===null)ready=Math.round(performance.now())
     if(completed||document.hidden){previous=0;return}
     if(previous&&now>previous){
       const t=+(now-previous).toFixed(2)
       if(!route&&frames.length>=18000)reset()
       frames.push(t);cpu.push(physics);draws.push(gl.info.render.calls);triangles.push(gl.info.render.triangles)
       if((elapsed??(performance.now()-start)/1000)<60)firstMinute.push(t)
       const size=gl.domElement.width+'×'+gl.domElement.height
       if(sizes.at(-1)?.size!==size)sizes.push({frame:frames.length,size})
     }
     previous=now
     if(!visible||now-last<500)return
     last=now
     const a=summary(frames.slice(-180))
     if(!a)return
     box.textContent=(route?Math.floor(elapsed)+' / 90 s   ·   ':'')+a.fps+' FPS   '+sizes.at(-1).size+
       '\nMedian '+a.median+'   P95 '+a.p95+' ms   >100 '+a.over100+
       '\n'+draws.at(-1)+' calls   '+triangles.at(-1).toLocaleString()+' triangles'+
       '\nPhysics '+physics.toFixed(2)+' ms   RTT '+(ping??'—')+' ms\nReady '+ready+' ms'
   },
   finish(){
     completed=report()
     if(guest)return
     if(route==='split'&&window.secondaryReport)completed.secondPlayer=window.secondaryReport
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
