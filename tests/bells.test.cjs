// Drives under all five summit bells of Red Rock Pass in the real game.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const page=await b.newPage({viewport:{width:640,height:360}}),errors=[]
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.stack))
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.ready=()=>{tick();return !joining&&!arrival}
window.visit=(x,z)=>{teleport({x,z,a:0});tick(20);return $('cableStatus').textContent}`})
 })
 await page.goto(url+'/?room=bells&course=0')
 await page.waitForFunction(()=>window.ready?.())
 const {summits}=await import('../ridgeline/app/bells.js')
 const said=await page.evaluate(summits=>{
   const out=[]
   for(const {x,z} of summits)out.push(visit(x,z))
   tick(600)
   return out
 },summits)
 assert.deepEqual(errors,[])
 assert.deepEqual(said,['Summit bell 1 of 5','Summit bell 2 of 5','Summit bell 3 of 5','Summit bell 4 of 5','All 5 summit bells!'])
 console.log('All five bells ring and count.')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
