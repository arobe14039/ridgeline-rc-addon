// Pictures of split screen with two to four pretend controllers.
// GAME_URL=http://localhost:3000 node tools/split-views.cjs <folder> [players] [width] [height] [level]
const {chromium}=require('playwright')
const [folder,players=4,width=1920,height=1080,level='low']=process.argv.slice(2)
;(async()=>{
 if(!folder)throw Error('Supply a folder for the pictures')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/opt/pw-browsers/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage({viewport:{width:+width,height:+height}})
   page.on('pageerror',e=>console.log('error',e.message))
   await page.addInitScript(level=>{
     try{localStorage.setItem('ridgeline.level',level);localStorage.driverName||='Alex'}catch{}
     if(window===parent)window.fakePads=[0,1,2,3].map(index=>({index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}))
     navigator.getGamepads=()=>parent.fakePads??[]
   },level)
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=views-'+Date.now())
   const online=f=>f.waitForFunction(()=>document.querySelector('#players')?.textContent.includes('ONLINE')&&document.querySelector('#arrival')?.hidden!==false,null,{timeout:180000})
   const hold=(pad,button,on)=>page.evaluate(([pad,button,on])=>{const b=fakePads[pad].buttons[button];b.pressed=on;b.value=+on},[pad,button,on])
   await online(page)
   for(let n=1;n<players;n++){
     await hold(n,2,true)
     await page.waitForFunction(n=>document.querySelectorAll('.seatView').length===n,n,{timeout:60000})
     await hold(n,2,false)
     await online(page.frames().at(-1))
     console.log('player',n+1,'is in')
   }
   const shot=async name=>{await page.screenshot({path:folder+'/'+name+'.png',timeout:120000});console.log(name)}
   await page.waitForTimeout(3000);await shot(players+'-driving')
   // Everybody's menu at once.
   for(let n=0;n<players;n++)await hold(n,9,true)
   await page.waitForTimeout(2500)
   for(let n=0;n<players;n++)await hold(n,9,false)
   await page.waitForTimeout(1500);await shot(players+'-menus')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
