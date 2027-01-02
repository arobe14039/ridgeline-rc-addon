// Controller rumble in the page: every vehicle, pauses, the setting, and each
// split-screen player's own controller. Set SHOTS to a folder for a screenshot.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}})
 page.setDefaultTimeout(40000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await page.addInitScript(()=>{
   const pads=[0,1].map(index=>{
     const log=[]
     return {index,log,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),
       vibrationActuator:{effects:['dual-rumble'],playEffect:(type,p)=>{log.push(p);return Promise.resolve('complete')},reset:()=>{log.push(null);return Promise.resolve('complete')}}}
   })
   if(window===parent){window.pads=pads;window.live=[pads[0]]}
   navigator.getGamepads=()=>parent.live
 })
 await page.route('**/game.js',async r=>{
   const response=await r.fetch()
   const body=(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
     .replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+`
// Commands are paced by the wall clock, so let that run with the frames.
let ahead=0;const real=performance.now.bind(performance);performance.now=()=>real()+ahead
window.tick=n=>{for(let i=0;i<n;i++){ahead+=1000/60;frame(last+1000/60)}}
window.peak=n=>{const {log}=parent.pads[guest?1:0];log.length=0;tick(n);return Math.max(0,...log.filter(Boolean).map(p=>Math.max(p.strongMagnitude,p.weakMagnitude)))}
window.pick=i=>{choose(i);tick(30)}
window.bang=()=>{tick(30);const bump=fixed.bump;fixed.bump=()=>6;const p=peak(2);fixed.bump=bump;return p}
window.settings=()=>{part='Game and controller';show('settings');tick(1)}`
   await r.fulfill({response,body})
 })
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=rumble-'+Date.now()+'&course=1')
 const ready=p=>p.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await ready(page)
 await page.evaluate(()=>tick(60))
 // Untouched, then in use.
 assert.equal(await page.evaluate(()=>bang()),0,'an untouched controller stays still')
 for(const vehicle of [1,2,3,4,5,6,7,8,10,12,13]){
   const [run,hit]=await page.evaluate(i=>{pick(i);pads[0].buttons[7].value=1;const run=peak(90),hit=i===5||i===10||i===12?null:bang();pads[0].buttons[7].value=0;return [run,hit]},vehicle)
   console.log('vehicle',vehicle,'driving',run.toFixed(2),'crash',hit?.toFixed(2)??'(planes: see rumble.test.mjs)')
   assert.ok(run>.03,'vehicle '+vehicle+' driving '+run);assert.ok(hit===null||hit>.7,'vehicle '+vehicle+' crash '+hit)
 }
 // The menu stops it, and so does taking up the keyboard.
 await page.evaluate(()=>{pick(13);pads[0].buttons[7].value=1;tick(30)})
 assert.equal(await page.evaluate(()=>{settings();peak(3);return peak(60)}),0,'still in the menu')
 // Settings: each press changes the strength and shows it on the controller.
 assert.equal(await page.textContent('#rumble b'),'Full')
 if(process.env.SHOTS){await page.locator('#rumble').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SHOTS+'/rumble-settings.png'})}
 const press=()=>page.evaluate(()=>{document.getElementById('rumble').click();return [document.getElementById('rumble').textContent,peak(30),localStorage.getItem('rumble')]})
 const low=await press(),off=await press(),full=await press()
 assert.deepEqual([low[0],off[0],full[0]],['Rumble Low','Rumble Off','Rumble Full'])
 assert.ok(low[1]>.3&&low[1]<.45&&off[1]===0&&full[1]>.7,JSON.stringify([low,off,full]))
 assert.equal(full[2],'Full')
 await page.evaluate(()=>{document.getElementById('panel').close();pads[0].buttons[7].value=0;tick(2)})
 await page.keyboard.down('w')
 assert.equal(await page.evaluate(()=>{peak(3);return peak(60)}),0,'still while driving with the keys')
 await page.keyboard.up('w')
 // A controller that cannot rumble says so and does no harm.
 await page.evaluate(()=>{window.kept=pads[0].vibrationActuator;pads[0].vibrationActuator=null;pads[0].buttons[7].value=1;tick(10);settings()})
 assert.equal(await page.textContent('#rumble b'),'Unavailable')
 assert.ok(await page.isDisabled('#rumble'))
 await page.evaluate(()=>{pads[0].vibrationActuator=kept;pads[0].buttons[7].value=0;document.getElementById('panel').close();tick(60)})
 // Two players: each crash reaches only that driver's controller.
 await page.evaluate(()=>{live.push(pads[1]);pads[1].buttons[2].pressed=true;tick(1);pads[1].buttons[2].pressed=false})
 const guest=await (await page.waitForSelector('#copilot')).contentFrame()
 await ready(guest)
 await guest.evaluate(()=>{parent.pads[1].buttons[7].value=1;tick(40);parent.pads[1].buttons[7].value=0;tick(90)})
 await page.evaluate(()=>{pads[0].buttons[7].value=1;tick(5);pads[0].buttons[7].value=0;tick(90)})
 assert.ok(await page.evaluate(()=>{pads[1].log.length=0;return bang()})>.7)
 assert.equal(await page.evaluate(()=>pads[1].log.length),0)
 assert.ok(await guest.evaluate(()=>{parent.pads[0].log.length=0;return bang()})>.7)
 assert.equal(await page.evaluate(()=>pads[0].log.length),0)
 assert.deepEqual(errors,[])
 console.log('rumble ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
