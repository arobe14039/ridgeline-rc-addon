// Both seats of a split screen share one audio output, a tap on either half
// can start it, and a context whose clock froze is replaced.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
   const p=await browser.newPage({hasTouch:true}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:'export {}'}))
   await p.goto(process.env.GAME_URL||'http://localhost:3000')
   await p.evaluate(async()=>{
     const map=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports
     const from=name=>import(map[Object.keys(map).find(k=>k.endsWith('/'+name))])
     const [{createSound},{summit}]=await Promise.all([from('audio.js'),from('models.js')])
     const {tune}=await from('tuning.js'),T=await import('three')
     document.body.replaceChildren();document.body.className=''
     window.made=[]
     window.AudioContext=class extends AudioContext{
       constructor(){super();made.push(this);this.meter=this.createAnalyser()}
       get currentTime(){return this.stuck??super.currentTime}
     }
     const connect=AudioNode.prototype.connect
     AudioNode.prototype.connect=function(to,...args){if(to===this.context.destination)connect.call(this,this.context.meter);return connect.call(this,to,...args)}
     const sim=()=>({model:tune(summit),p:new T.Vector3(0,1,20),v:new T.Vector3(0,0,-6),omega:new T.Vector3(),yaw:0,height:()=>0,drive:6,throttle:.8,steer:0,depth:0,mud:0,
       wheels:[0,1,2,3].map(()=>({load:2.45,slip:.1,length:.2}))})
     window.sound=createSound()
     const frame=document.createElement('iframe')
     frame.srcdoc='<body style="margin:0"><button id=half>Player 2</button>'
     document.body.append(frame);await new Promise(r=>frame.onload=r)
     window.second=sound.join(frame.contentWindow)
     const one=sim(),two=sim(),state={low:false,course:1,dt:.02,impact:0,hit:0}
     window.pause=[false,false]
     setInterval(()=>{sound.update(one,state,pause[0]);second.update(two,state,pause[1])},20)
     window.level=()=>{const d=new Float32Array(2048);made.at(-1).meter.getFloatTimeDomainData(d);return Math.hypot(...d)/45}
   })
   const loud=()=>p.waitForFunction(()=>made.length&&level()>.01),silent=()=>p.waitForFunction(()=>level()<.0005)
   await p.frameLocator('iframe').locator('#half').tap()
   await loud()
   assert.equal(await p.evaluate(()=>made.length),1)
   await p.evaluate(()=>pause=[true,false]);await p.waitForTimeout(400);await loud()
   await p.evaluate(()=>pause=[true,true]);await silent()
   await p.evaluate(()=>pause=[false,true]);await loud()
   await p.evaluate(()=>{pause=[false,false];made[0].stuck=made[0].currentTime})
   await p.waitForFunction(()=>made.length===2);await loud()
   assert.equal(await p.evaluate(()=>made[0].state),'closed')
   await p.evaluate(()=>{pause=[true,false];second.leave();document.querySelector('iframe').remove()});await silent()
   await p.evaluate(()=>pause=[false,true]);await loud()
   assert.equal(await p.evaluate(()=>made.length),2)
   assert.deepEqual(errors,[])
   console.log('Shared split sound, second-seat tap, frozen clock and leaving passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
