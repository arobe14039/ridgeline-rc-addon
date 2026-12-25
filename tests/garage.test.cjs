const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const url=(process.env.GAME_URL||'http://localhost:3000')+'/?room=garage-'+Date.now()
 const pages=await Promise.all([b.newPage(),b.newPage()])
 const errors=[]
 for(const page of pages){
  page.on('pageerror',err=>errors.push(String(err)))
  await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('gl.render(scene,cam)','void 0').replace('if(quality.post)trailCamera','if(false)trailCamera').replace('garage.render();return','return')+
    '\nwindow.rigsNow=()=>[car,...others.values()].map(o=>o.model.settings)'
   await r.fulfill({response,body})
  })
  await page.goto(url)
 }
 const [a,peer]=pages
 const select=async(i,k)=>a.evaluate(([i,k])=>{
   document.querySelectorAll('#glist button')[i].click()
   document.querySelectorAll('#gchoices button')[k].click()
 },[i,k])
 await a.click('#garageBtn')
 for(let i=0;i<26;i++)await select(i,2)
 await a.click('#gsave')
 await peer.waitForFunction(()=>rigsNow()[1]?.every(n=>n===2))
 await a.reload()
 await a.waitForFunction(()=>window.rigsNow)
 assert.ok(await a.evaluate(()=>rigsNow()[0].every(n=>n===2)))
 await a.click('#garageBtn');await a.click('#greset');await a.click('#gcancel')
 assert.ok(await a.evaluate(()=>rigsNow()[0].every(n=>n===2)))
 await a.click('#menu');await a.click('[data-tab=vehicle]');await a.click('#vehicles button:nth-of-type(2)')
 assert.ok(await a.evaluate(()=>rigsNow()[0].every(n=>n===0)))
 await a.click('#garageBtn');for(let i=0;i<26;i++)await select(i,1)
 await a.click('#gsave')
 await peer.waitForFunction(()=>rigsNow()[1]?.every(n=>n===1))
 await a.click('#garageBtn');await a.click('#greset');await a.click('#gsave')
 await peer.waitForFunction(()=>rigsNow()[1]?.every(n=>n===0))
 assert.deepEqual(errors,[])
 console.log('All 26 slots on both rigs, persistence, cancel, reset, and multiplayer passed')
 }finally{await b.close()}
})()
