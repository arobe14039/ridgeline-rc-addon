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
     const garage=document.querySelector('#garage')
     if(!readings.length&&garage.hidden)document.querySelector('#garageBtn').click()
     fn(t)
     const canvas=document.querySelector('#gstage canvas,body>canvas')
     const sample=document.createElement('canvas')
     sample.width=64;sample.height=48
     const c=sample.getContext('2d')
     c.drawImage(canvas,0,0,64,48)
     const data=c.getImageData(0,0,64,48).data
     let light=0,blue=0
     for(let i=0;i<data.length;i+=4){light+=data[i+1];blue+=data[i+2]-data[i]}
     if(light>10000)readings.push({garage:!garage.hidden,light,blue})
   })
 })
 await p.goto(url)
 await p.waitForFunction(()=>readings.length>0)
 const original=await p.evaluate(()=>readings[0])
 await p.evaluate(()=>document.querySelectorAll('#gchoices button')[7].click())
 await p.waitForFunction(b=>readings.some(r=>r.garage&&r.blue>b+5000),original.blue)
 console.log('Live blue paint passed')
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>readings.some(r=>!r.garage))
 await p.keyboard.down('w')
 await p.waitForFunction(()=>window.level?.()>.001&&Number(document.querySelector('#speed').textContent)>.1)
 console.log('Driving after save with sound passed')
 await p.keyboard.up('w')
 await p.evaluate(()=>{document.querySelector('#menu').click();document.querySelector('#sound').click();document.querySelector('#courses button:first-of-type').click()})
 await p.waitForFunction(()=>document.title.includes('Red Rock Pass'))
 await p.evaluate(()=>document.querySelector('#garageBtn').click())
 await p.waitForFunction(()=>readings.at(-1).garage)
 await p.evaluate(()=>{document.querySelectorAll('#glist button')[16].click();document.querySelectorAll('#gchoices button')[2].click()})
 const count=await p.evaluate(()=>readings.length)
 await p.evaluate(()=>document.querySelector('#gsave').click())
 await p.waitForFunction(n=>readings.length>n&&!readings.at(-1).garage,count)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>.1)
 assert.ok(await p.evaluate(()=>level()<.0001&&localStorage.getItem('sound')==='off'))
 assert.deepEqual(errors,[])
 console.log('Desert save, drive and mute passed')
 }finally{await b.close()}
})()
