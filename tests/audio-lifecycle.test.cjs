// Exercise the real Web Audio graph with touch input and a stand-in for
// Safari's optional Audio Session API. Physical speaker routing needs an iPad.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
   const p=await browser.newPage({hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:'export {}'}))
   await p.goto(process.env.GAME_URL||'http://localhost:3000')
   await p.evaluate(async()=>{
     const map=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports
     const {createSound}=await import(map[Object.keys(map).find(k=>k.endsWith('/audio.js'))])
     document.body.replaceChildren()
     document.body.className=''
     Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}})
     window.starts=0
     window.AudioContext=class extends AudioContext{
       constructor(){
         super()
         window.starts++
         window.context=this
         window.routeAtStart=navigator.audioSession.type
         window.meter=this.createAnalyser()
       }
     }
     const connect=AudioNode.prototype.connect
     AudioNode.prototype.connect=function(target,...args){
       if(target===context.destination)connect.call(this,meter)
       return connect.call(this,target,...args)
     }
     const {choice,toggle}=await import(map[Object.keys(map).find(k=>k.endsWith('/menu.js'))]??'/menu.js')
     const sound=createSound()
     sound.menu(document.body,{choice,toggle,friends:{get:()=>true,set(){}}})
     window.sound=sound
   })
   assert.equal(await p.evaluate(()=>starts),0)
   await p.tap('#volume')
   await p.waitForFunction(()=>{
     sound.honk('horn-beep',1,.8,0)
     const data=new Float32Array(meter.fftSize)
     meter.getFloatTimeDomainData(data)
     return Math.max(...data)>.001
   })
   assert.equal(await p.evaluate(()=>routeAtStart),'playback')
   await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
   await p.waitForFunction(()=>context.state==='suspended')
   await p.evaluate(()=>{navigator.audioSession.type='auto';window.dispatchEvent(new Event('pageshow'))})
   await p.waitForFunction(()=>context.state==='running')
   assert.equal(await p.evaluate(()=>navigator.audioSession.type),'playback')
   await p.tap('#sound')
   assert.ok(await p.isDisabled('#volume'))
   await p.evaluate(()=>window.dispatchEvent(new Event('touchend')))
   assert.equal(await p.evaluate(()=>navigator.audioSession.type),'auto')
   await p.tap('#sound')
   assert.equal(await p.evaluate(()=>starts),1)
   assert.equal(await p.evaluate(()=>navigator.audioSession.type),'playback')
   assert.deepEqual(errors,[])
   console.log('Touch startup, audio output, foreground recovery and mute passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
