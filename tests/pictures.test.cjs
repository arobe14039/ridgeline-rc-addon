// Low and Medium draw their scenery with compressed pictures. High, and graphics
// chips without the compression, use the pictures themselves. All of them load.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const cases=[['medium',true,'compressed'],['medium',false,'plain'],['high',true,'plain']]
;(async()=>{
 const b=await chromium.launch({...process.env.CHROMIUM&&{executablePath:process.env.CHROMIUM},args:['--no-sandbox','--enable-unsafe-swiftshader']})
 // One after the other: the whole Kitchen three times at once is more than a small computer holds.
 for(const [level,able,wanted] of cases){
   const page=await (await b.newContext({viewport:{width:320,height:180}})).newPage(),errors=[],asked=[]
   page.setDefaultTimeout(120000)
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   page.on('request',r=>asked.push(new URL(r.url()).pathname))
   await page.addInitScript(([level,able])=>{
     localStorage.driverName='Tester';localStorage['ridgeline.level']=level
     if(able)return
     const P=WebGL2RenderingContext.prototype,get=P.getExtension
     P.getExtension=function(name){return /compressed/.test(name)?null:get.call(this,name)}
   },[level,able])
   await page.route('**/game.js',async r=>{const response=await r.fetch();await r.fulfill({response,body:await response.text()+`
window.ready=()=>!arrival&&!joining
window.pictures=()=>{const n={compressed:0,plain:0,empty:0};const seen=new Set();scene.traverse(o=>{for(const m of [o.material].flat())if(m)for(const key of ['map','normalMap']){const t=m[key];if(!t||seen.has(t))continue;seen.add(t)
 if(t.isCompressedTexture)t.mipmaps.length&&t.version?n.compressed++:n.empty++;else if(/scan-|oak/.test(t.image?.src??''))n.plain++}});return n}`})})
   await page.goto(url+'/?room=pictures-'+level+able+Date.now()+'&course=1')
   await page.waitForFunction(()=>window.ready?.())
   const seen=await page.evaluate(()=>pictures()),packed=asked.filter(path=>path.endsWith('.ktx2')).length
   assert.deepEqual(errors,[],level)
   assert.equal(seen.empty,0,level+': every picture arrived')
   assert.ok(seen[wanted]>=5,level+': '+JSON.stringify(seen))
   assert.equal(seen[wanted==='plain'?'compressed':'plain'],0,level+': '+JSON.stringify(seen))
   if(wanted==='plain')assert.equal(packed,0,level+' downloads no copies it cannot use')
   else assert.ok(!asked.some(path=>path.endsWith('/oak.jpg')),'no picture is downloaded twice')
   console.log(level,able?'':'without compression',JSON.stringify(seen));await page.context().close()
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
