const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const url=(process.env.GAME_URL||'http://localhost:3000')+'/?room=live-'+Date.now()
 const p=await b.newPage({viewport:{width:760,height:540}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.setDefaultTimeout(120000)
 await p.addInitScript(()=>{
   // Observe audio after limiting, and sample the actual framebuffer before
   // the browser clears it. Never call the game's frame function ourselves.
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(target,...args){
     if(target===this.context.destination){
       const meter=this.context.createAnalyser()
       connect.call(this,meter)
       window.level=()=>{
         const data=new Float32Array(meter.fftSize)
         meter.getFloatTimeDomainData(data)
         return Math.max(...data)
       }
     }
     return connect.call(this,target,...args)
   }
   const raf=requestAnimationFrame
   window.readings=[]
   window.requestAnimationFrame=fn=>fn.name!=='frame'?raf(fn):raf(t=>{
     fn(t)
     const canvas=document.querySelector('body>canvas')
     const sample=document.createElement('canvas')
     sample.width=64;sample.height=48
     const c=sample.getContext('2d')
     c.drawImage(canvas,0,0,64,48)
     const data=c.getImageData(0,0,64,48).data
     let light=0,blue=0
     for(let i=0;i<data.length;i+=4){light+=data[i+1];blue+=data[i+2]-data[i]}
     if(light>10000)readings.push({light,blue})
   })
 })
 await p.goto(url)
 await p.waitForFunction(()=>readings.length>0&&document.querySelector('#players').textContent.includes('ONLINE')&&document.querySelector('#arrival').hidden)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>window.level?.()>.001&&Number(document.querySelector('#speed').textContent)>.1)
 console.log('Driving with sound passed')
 await p.keyboard.up('w')
 // Mute, then another map.
 await p.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#tab-settings').click();document.querySelector('[data-part=Sound]').click();document.querySelector('#sound').click();document.querySelector('#tab-map').click();document.querySelector('#courses button:nth-of-type(2)').click()})
 await p.waitForFunction(()=>document.title.includes('Proving Ground'))
 const count=await p.evaluate(()=>readings.length)
 await p.waitForFunction(n=>readings.length>n&&document.querySelector('#arrival').hidden,count)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>.1)
 assert.ok(await p.evaluate(()=>level()<.0001&&localStorage.getItem('sound')==='off'))
 assert.deepEqual(errors,[])
 console.log('Another map, drive and mute passed')
 }finally{await b.close()}
})()
