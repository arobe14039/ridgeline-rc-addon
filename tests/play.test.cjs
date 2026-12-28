// Plays a whole song on the Playroom's floor piano and jumps off a carton on the
// Proving Ground, in the real game: what unit tests of the rules cannot see.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const open=async(course,rig)=>{
   const page=await b.newPage({viewport:{width:640,height:360}}),errors=[]
   page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(rig=>{localStorage.rig=rig},rig)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.ready=()=>{tick();return !joining&&!arrival}
window.visit=(x,z,a=0,n=8)=>{teleport({x,z,a});tick(n);return $('cableStatus').textContent}`})
   })
   await page.goto(url+'/?room=play-'+course+'&course='+course)
   await page.waitForFunction(()=>window.ready?.())
   return {page,errors}
 }
 {
   const {page,errors}=await open(2,'tall-order')
   const {songs,steps,whites}=await import('../ridgeline/app/floorpiano.js'),{piano}=await import('../ridgeline/app/playthings.js')
   const {outline}=await import('../ridgeline/app/props.js'),{tallorder}=await import('../ridgeline/app/models.js')
   // Side on along the front edge, so that only the wheels of one side touch,
   // with the rear one on the key.
   const o=outline(tallorder),wide=piano.long/piano.keys
   const spots=steps(songs[0]).map(([[note]])=>[piano.x-piano.long/2+(whites.indexOf(note)+.5)*wide,piano.z+piano.deep/2-.6])
   const said=await page.evaluate(([spots,back,side])=>{
     const out=[]
     for(const [x,z] of spots){visit(x,z+14);visit(x+back,z+side,-Math.PI/2,20);out.push(document.querySelector('#cableStatus').textContent)}
     return out
   },[spots,.7*o.rear,.8*o.w])
   assert.deepEqual(errors,[]);assert.equal(said.at(-1),'You played '+songs[0].name+'!')
   await page.close()
 }
 {
   const {page,errors}=await open(3,'apex-27')
   const [far,said]=await page.evaluate(()=>{
     visit(-12,47,0,30)
     const key=type=>document.body.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'w',bubbles:true}))
     key('keydown');tick(260);key('keyup')
     return [+localStorage['ridgeline.jump'],document.querySelector('#cableStatus').textContent]
   })
   assert.deepEqual(errors,[]);assert.ok(far>12&&far<30,'jumped '+far);assert.match(said,/^Longest jump: \d+/)
   await page.close()
 }
 console.log('A song on the piano and a jump on the board work.')
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
