const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const dir=fs.mkdtempSync(require('node:os').tmpdir()+'/ridgeline-cache-')
let server,browser
async function start(port){
 const source=fs.readFileSync(dir+'/server.cjs','utf8')
 fs.writeFileSync(dir+'/test-server.cjs',source.slice(0,source.indexOf('server.listen('))+
  "server.listen("+port+",'127.0.0.1',()=>console.log(server.address().port))")
 server=spawn(process.execPath,['test-server.cjs'],{cwd:dir,stdio:['ignore','pipe','inherit']})
 return Number((await once(server.stdout,'data'))[0])
}
async function stop(){
 server.kill()
 await once(server,'exit')
 server=null
}
;(async()=>{
 try{
  fs.cpSync(__dirname+'/../ridgeline/app',dir,{recursive:true})
  const port=await start(0)
  const origin='http://127.0.0.1:'+port
  const url=origin+'/?room=upgrade'
  const version=async()=>(await (await fetch(origin+'/build.json')).json()).build
  const first=await version()
  for(const path of ['/','/index.html','/build.json','/physics.js'])
    assert.equal((await fetch(origin+path)).headers.get('cache-control'),'no-store')
  browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:420,height:340}})
  const errors=[]
  // Avoid continuous GPU rendering without intercepting HTTP (routing disables cache).
  await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==="frame"?0:raf(fn)})
  page.on('pageerror',e=>errors.push(e.message))
  async function verify(build){
   await page.waitForFunction(()=>document.querySelector('#players').textContent.includes('ONLINE'))
   await page.evaluate(()=>document.fonts.ready)
   const paths=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(p=>/\.(js|woff2)$/.test(p)))
   assert.ok(paths.length>=14,JSON.stringify(paths))
   assert.ok(paths.every(p=>p.startsWith('/assets/'+build+'/')))
   assert.equal(page.url(),url)
  }
  await page.goto(url)
  await verify(first)
  await page.reload()
  await verify(first)
  await page.evaluate(()=>{localStorage.saved='yes';document.querySelector('#garageBtn').click()})
  await stop()
  fs.appendFileSync(dir+'/physics.js','\nglobalThis.newPhysics=true\n')
  await start(port)
  const next=await version()
  assert.notEqual(first,next)
  assert.equal((await fetch(origin+'/assets/'+first+'/physics.js')).status,404)
  assert.match((await fetch(origin+'/assets/'+next+'/physics.js')).headers.get('cache-control'),/immutable/)
  await page.evaluate(()=>window.checkBuild())
  assert.ok(await page.isVisible('#garage'))
  await Promise.all([page.waitForEvent('load'),page.evaluate(()=>document.querySelector('#gcancel').click())])
  await verify(next)
  assert.deepEqual(await page.evaluate(()=>[window.newPhysics,localStorage.saved]),[true,'yes'])
  await stop()
  fs.appendFileSync(dir+'/world.js','\nglobalThis.newWorld=true\n')
  const loaded=page.waitForEvent('load')
  await start(port)
  await loaded
  await verify(await version())
  assert.ok(await page.evaluate(()=>window.newWorld))
  assert.deepEqual(errors,[])
  console.log('Warm cache, garage deferral, reconnect, room and browser storage passed')
 }finally{
  await browser?.close()
  if(server)await stop()
  fs.rmSync(dir,{recursive:true,force:true})
 }
})()
