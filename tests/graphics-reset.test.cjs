// iPads can drop the graphics context when split screen opens a second view.
// The picture must come back as bright as before, shadows included. three.js
// uploads everything again except baked reflections. Set SHOTS to keep pictures.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {writeFileSync}=require('node:fs')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const check=async course=>{
   const page=await b.newPage({viewport:{width:590,height:820}})
   page.setDefaultTimeout(90000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   // Hold the clock early in the sunny part of the weather cycle.
   await page.addInitScript(()=>{Date.now=()=>1800000010000})
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.shoot=()=>{window.draw=true;frame(last+1000/60);window.draw=false;return gl.domElement.toDataURL('image/jpeg',.9)}
window.reset=()=>new Promise(done=>{const e=gl.getContext().getExtension('WEBGL_lose_context')
 gl.domElement.addEventListener('webglcontextlost',()=>setTimeout(()=>e.restoreContext()),{once:true})
 gl.domElement.addEventListener('webglcontextrestored',()=>setTimeout(done,50),{once:true});e.loseContext()})
window.shade=async()=>{const url=shoot(),i=new Image();i.src=url;await i.decode()
 const c=document.createElement('canvas');c.width=118;c.height=164;const x=c.getContext('2d');x.drawImage(i,0,0,118,164)
 const d=x.getImageData(0,0,118,164).data,l=[];for(let k=0;k<d.length;k+=4)l.push(.2*d[k]+.7*d[k+1]+.1*d[k+2])
 l.sort((a,b)=>a-b);return {url,dark:l[l.length>>2],mean:l.reduce((a,b)=>a+b)/l.length}}`})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=reset-'+course+'-'+Date.now()+'&course='+course)
   await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
   await page.evaluate(()=>tick(60))
   const before=await page.evaluate(()=>shade())
   await page.evaluate(()=>reset())
   const after=await page.evaluate(()=>shade())
   if(process.env.SHOTS)for(const [name,s] of Object.entries({before,after}))writeFileSync(process.env.SHOTS+'/reset-'+course+'-'+name+'.jpg',Buffer.from(s.url.split(',')[1],'base64'))
   console.log('course',course,'dark quarter',before.dark.toFixed(),'to',after.dark.toFixed(),'mean',before.mean.toFixed(),'to',after.mean.toFixed())
   assert.ok(Math.abs(after.dark-before.dark)<5,'course '+course+' keeps its shadows as bright')
   assert.ok(Math.abs(after.mean-before.mean)<4,'course '+course+' keeps its light')
   assert.deepEqual(errors,[])
   await page.close()
 }
 try{
   await Promise.all([0,1].map(check));await Promise.all([2,3,4].map(check))
   console.log('Lighting survives a graphics reset on every course')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
