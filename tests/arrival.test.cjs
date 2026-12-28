// Changing course: the loading screen covers it until everything is ready, and
// nothing can leave a driver stuck on it. Set SHOTS to keep pictures.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const only=process.env.ONLY
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({...process.env.CHROMIUM&&{executablePath:process.env.CHROMIUM},args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[]
 async function open(room,course,{graphics='low',width=320,height=200,block,draw=false}={}){
   const page=await b.newPage({viewport:{width,height}})
   page.setDefaultTimeout(100000)
   page.on('pageerror',e=>errors.push(room+': '+e.stack))
   // Every flash of lightning is a new shape, so no storm here.
   await page.addInitScript(level=>{localStorage['ridgeline.level']=level;localStorage.weather='Sunset'},graphics)
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     let body=(await response.text()).replace('DOWNLOAD=20000','DOWNLOAD=1500')
     // Pictures are slow without a graphics card. Only `ready` needs them.
     if(!draw)body=body.replace('if(quality.post)trailCamera','if(false)trailCamera').replaceAll('gl.render(scene,cam)','void 0').replaceAll('gl.compileAsync(','Promise.resolve(')
     await r.fulfill({response,body:body+`
window.go=i=>socket.send(JSON.stringify({revision:arrival?.room.revision??revision,course:i}))
window.hang=()=>socket.close()
window.look=()=>({course,up:!document.querySelector('#arrival').hidden,loading:!!arrival,to:arrival?.room.course,online:document.querySelector('#players').textContent.includes('ONLINE'),joining,others:others.size,revision,x,z,drawn:gl.info.render.frame,
 programs:gl.info.programs.length,textures:gl.info.memory.textures,keys:gl.info.programs.map(p=>p.name+' '+p.type+' '+p.cacheKey.replace(/^[^]*?(,[^,]*,[^,]*,[^,]*,)/,'$1').slice(0,160)),geometries:gl.info.memory.geometries})
window.turn=v=>{orbit=v}
window.seen=[]
new MutationObserver(()=>seen.push(document.querySelector('#arrival [role=status]').textContent)).observe(document.querySelector('#arrival [role=status]'),{childList:true})
window.open_=1`})
   })
   if(block)await page.route(block.files,r=>block.hang?undefined:r.abort())
   await page.goto(url+'/?room='+room+'&course='+course)
   await page.waitForFunction(()=>window.open_&&!look().joining)
   return page
 }
 const arrived=(page,course)=>page.waitForFunction(c=>{const s=look();return s.course===c&&!s.loading&&!s.joining},course)
 const id=name=>'arrive-'+name+'-'+Date.now()
 const checks={
   // After the screen lifts, looking all round needs nothing new.
   async ready(graphics,course){
     const page=await open(id(graphics+course),course===3?0:3,{graphics,width:240,height:150,draw:true})
     await page.evaluate(c=>go(c),course)
     await page.waitForFunction(()=>look().up)
     const start=await page.evaluate(()=>look())
     assert.equal(start.loading,true)
     await arrived(page,course)
     const before=await page.evaluate(()=>look())
     for(const v of [1.5,3,4.5]){
       const {drawn}=await page.evaluate(v=>{turn(v);return look()},v)
       await page.waitForFunction(n=>look().drawn>n+2,drawn)
     }
     const after=await page.evaluate(()=>look())
     console.log(graphics,course,'programs',before.programs,after.programs,'textures',before.textures,after.textures,'shapes',before.geometries,after.geometries,(await page.evaluate(()=>seen)).join(' > '))
     for(const k of after.keys)if(!before.keys.includes(k))console.log('  new shader',k)
     assert.equal(after.programs,before.programs,'no shader is compiled after the screen lifts')
     assert.equal(after.textures,before.textures,'no texture is loaded after the screen lifts')
     assert.ok(after.geometries-before.geometries<3,'no scenery is loaded after the screen lifts')
     await page.waitForFunction(()=>!look().up)
     await page.close()
   },
   // Broken and stalled downloads, with a second driver who must not wait.
   async broken(){
     const room=id('broken'),host=await open(room,3),guest=await open(room,3,{block:{files:'**/scans.bin*'}})
     await host.evaluate(()=>go(4))
     // The message is only up for a few seconds, so look before the host is in.
     await arrived(guest,4)
     assert.match(await guest.textContent('#cableStatus'),/Some scenery is still downloading/)
     await arrived(host,4)
     await Promise.all([host.close(),guest.close()])
   },
   async stalled(){
     const room=id('stalled'),host=await open(room,3),guest=await open(room,3,{block:{files:'**/photo-sky*',hang:true}})
     await guest.evaluate(()=>{window.slow=boot.load;boot.load=(...a)=>slow(...a).then(async r=>{while(!window.release)await new Promise(r=>setTimeout(r,50));return r})})
     await host.evaluate(()=>go(4))
     await arrived(host,4)
     await host.waitForTimeout(400)
     assert.equal((await host.evaluate(()=>look())).others,0,'a driver who is still loading is not on the course')
     assert.equal((await guest.evaluate(()=>look())).course,3)
     await guest.evaluate(()=>{window.release=true})
     await arrived(guest,4)
     await host.waitForFunction(()=>look().others===1)
     const [p,q]=[await host.evaluate(()=>look()),await guest.evaluate(()=>look())]
     assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.5,'the late driver gets a free spot')
     await Promise.all([host.close(),guest.close()])
   },
   // The host picks again and again, and goes back.
   async changes(){
     const page=await open(id('changes'),3)
     await page.evaluate(()=>{const load=boot.load;boot.load=(...a)=>new Promise(r=>setTimeout(r,400)).then(()=>load(...a))})
     await page.evaluate(()=>go(2));await page.waitForFunction(()=>look().loading)
     await page.evaluate(()=>go(0))
     await page.waitForFunction(()=>look().to===0)
     await page.evaluate(()=>go(4))
     await arrived(page,4)
     await page.evaluate(()=>go(1))
     await page.waitForFunction(()=>look().loading)
     await page.evaluate(()=>go(4))
     await page.waitForFunction(()=>!look().loading)
     assert.equal((await page.evaluate(()=>look())).course,4)
     await page.waitForFunction(()=>!look().up)
     await page.close()
   },
   // A lost connection while loading.
   async dropped(){
     const page=await open(id('dropped'),3)
     await page.evaluate(()=>{const load=boot.load;let first=true;boot.load=(...a)=>first?(first=false,new Promise(()=>{})):load(...a)})
     await page.evaluate(()=>go(2))
     await page.waitForFunction(()=>look().loading)
     await page.keyboard.press('Escape')
     assert.equal(await page.evaluate(()=>document.querySelector('#panel').open),false,'no menu over the loading screen')
     await page.evaluate(()=>hang())
     await page.waitForFunction(()=>!look().loading)
     // The room closed with its only driver, so it starts over on course 3.
     await page.waitForFunction(()=>look().online)
     assert.equal((await page.evaluate(()=>look())).course,3)
     await page.evaluate(()=>go(2))
     await arrived(page,2)
     await page.waitForFunction(()=>!look().up)
     await page.close()
   }
 }
 try{
   const jobs=[['ready','low',4],['ready','high',4],['ready','low',0],['ready','high',1],['ready','high',2],['ready','medium',3],['broken'],['stalled'],['changes'],['dropped']]
     .filter(([name])=>!only||only.split(',').includes(name))
   await Promise.all([0,1,2].map(async()=>{while(jobs.length){
     const [name,...rest]=jobs.shift(),start=Date.now()
     try{await checks[name](...rest)}catch(e){console.error('FAILED',name,...rest,e.message);process.exitCode=1;continue}
     console.log('ok',name,...rest,((Date.now()-start)/1000).toFixed(1)+' s')
   }}))
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
