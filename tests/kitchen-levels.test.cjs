// The Kitchen runs on at every picture level: no error in the first seconds, also once High and Ultra
// fetch the finest shapes of what is close by (roompack.js). An error there stops the picture.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000',levels=process.env.LEVEL?.split(',')??['low','medium','high','ultra']
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 for(const level of levels){
   const page=await b.newPage({viewport:{width:320,height:180}}),errors=[]
   page.setDefaultTimeout(90000)
   page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(l=>{localStorage['ridgeline.level']=l},level)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+`
window.ready=()=>!joining&&!arrival;window.tick=n=>{for(let i=0;i<n;i++)frame(last+33);return quality.name}`})
   })
   await page.goto(url+'/?course=1&room=levels-'+level+Date.now())
   await page.waitForFunction(()=>window.ready?.())
   let name
   for(let i=0;i<4;i++){name=await page.evaluate(()=>tick(60));await page.waitForTimeout(i*1000)}
   assert.deepEqual(errors,[],level);console.log('ok',level,name)
   await page.close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
