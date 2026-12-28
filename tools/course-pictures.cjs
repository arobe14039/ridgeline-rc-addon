// Takes the loading screen pictures from the game itself, on Ultra.
// Start the game server, then: node tools/course-pictures.cjs [name or course-number ...]
// Writes ridgeline/app/arrive-<course>.webp for wide screens, arrive-<course>-tall.webp
// for upright phones, showcase-<name>.jpg for the first start of the game,
// and <course>.jpg for the menus. ONLY=wide, tall, start or menu takes just those.
// Run it again when a course changes, and look at every picture: a moved road or a
// new object can end up in front of the camera.
// Only our own designs may be in them: no models of real products.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const url=process.env.GAME_URL||'http://localhost:3000'
const app=path.join(__dirname,'../ridgeline/app')
const PI=Math.PI
// Places are explained in course-stage.js. The camera is beside the first vehicle:
// `from` and `to` are how far ahead, to the right and up. The text covers the lower
// third, so the vehicles belong above the middle.
const scenes=[
 {name:'red-rock',course:0,ticks:40,cast:[
   {vehicle:'dust-baron',road:[489,0],pace:13,slip:.35},{vehicle:'cragjack',road:[482,-2.6],pace:13},
   {vehicle:'kestrel-h1',by:[-7,-.6,3.3],turn:.5,pitch:-.16,roll:.12}],
  wide:{from:[4.3,-2.4,.45],to:[-2,.75,.2],fov:58},tall:{from:[5.6,-2,.4],to:[-.8,.3,.3],fov:68}},
 {name:'workshop',course:1,ticks:38,cast:[
   {vehicle:'tall-order',road:[33,0],pace:15},{vehicle:'skitter-8',road:[27.5,-2.2],pace:15},{vehicle:'apex-27',road:[22,1.4],pace:15}],
  wide:{from:[4.7,-2.5,.1],to:[-2,.8,-.35],fov:58},tall:{from:[5.8,-2.1,0],to:[-.8,.2,-.4],fov:68}},
 // The Apex comes down the loop: 235 degrees round it.
 {name:'playroom',course:2,ticks:26,cast:[
   {vehicle:'skitter-8',road:[86,0],pace:16,slip:.12},{vehicle:'apex-27',at:[27.86,-47.6,-PI/2],high:8.56,pitch:235*PI/180,fixed:true}],
  wide:{from:[4,2.3,.35],to:[-3,-.9,.55],fov:66},tall:{from:[4.8,1.5,.3],to:[-.8,-.5,.9],fov:76}},
 {name:'proving',course:3,ticks:40,cast:[
   {vehicle:'clay-comet',at:[-25,46,PI],pace:12,slip:.6,drift:[1,0,0]},{vehicle:'tall-order',at:[-21.2,36,PI],pace:9},
   {vehicle:'swift-a1',by:[-6,-3.2,3.3],turn:.25,pitch:.08,roll:-.45}],
  wide:{from:[3.7,-2,.5],to:[-3,.7,.55],fov:60},tall:{from:[4.6,-1.6,.4],to:[-.8,.1,.7],fov:72}},
 {name:'backyard',course:4,ticks:30,cast:[
   {vehicle:'cragjack',road:[185,0],pace:12},{vehicle:'tall-order',road:[179,-2.6],pace:12},{vehicle:'dust-baron',road:[174,2.6],pace:12}],
  wide:{from:[4.2,-2.2,.55],to:[-2,.7,-.2],fov:56},tall:{from:[5.2,-1.8,.5],to:[-.8,.1,-.3],fov:66}},
 {name:'grandprix',course:5,ticks:50,cast:[
   {vehicle:'apex-27',road:[455,1],pace:15,slip:.5,drift:[4,0,0]},{vehicle:'skitter-8',road:[450.5,-2.4],pace:15,slip:.4,drift:[3,0,0]},
   {vehicle:'clay-comet',road:[444,-.2],pace:15,slip:.4,drift:[2,1,0]}],
  wide:{from:[3.9,-1.7,.45],to:[-2,.6,-.05],fov:56},tall:{from:[4.7,-1.3,.4],to:[-.8,.1,0],fov:68}},
 {name:'gardenprix',course:6,ticks:48,cast:[
   {vehicle:'skitter-8',road:[284,0],pace:19},{vehicle:'dust-baron',road:[277.5,-3],pace:19},{vehicle:'clay-comet',road:[279,3.2],pace:19}],
  wide:{from:[3.7,-2,.25],to:[-2,.5,-.45],fov:60},tall:{from:[4.6,-1.7,.3],to:[-.8,.1,-.4],fov:70}},
 {name:'canyonprix',course:7,ticks:40,cast:[
   {vehicle:'apex-27',road:[263,0],pace:19},{vehicle:'dust-baron',road:[257.5,-3.2],pace:19},{vehicle:'cragjack',road:[256.5,6],pace:19}],
  wide:{from:[3.8,-2.1,.1],to:[-2,.6,-.15],fov:62},tall:{from:[4.8,-1.7,0],to:[-.8,.1,-.1],fov:70}},
 {name:'playprix',course:8,ticks:40,cast:[
   {vehicle:'clay-comet',road:[433,0],pace:19,drift:[0,1,0]},{vehicle:'tall-order',road:[427,-5.2],pace:19},{vehicle:'skitter-8',road:[426.5,3.2],pace:19}],
  wide:{from:[3.8,2.1,0],to:[-2,-.7,-.05],fov:62},tall:{from:[4.8,1.7,0],to:[-.8,-.1,0],fov:70}},
 // The first start of the game. Its picture is wide on every screen.
 {name:'cragjack',course:0,ticks:50,cast:[
   {vehicle:'cragjack',at:[-44,-45,0],pace:2,gas:.7},{vehicle:'dust-baron',at:[-40.5,-38,0],pace:2}],
  start:{from:[4.3,-2.5,.5],to:[-2,.5,.1],fov:56}},
 {name:'apex',course:8,ticks:46,cast:[
   {vehicle:'apex-27',road:[98,0],pace:15,slip:.5,drift:[3,0,0]},{vehicle:'tall-order',road:[91,-3],pace:15},
   {vehicle:'clay-comet',road:[86,1.5],pace:15,drift:[2,0,0]}],
  start:{from:[4,-2,.5],to:[-2,.6,.15],fov:58}},
 {name:'skitter',course:6,ticks:44,cast:[
   {vehicle:'skitter-8',road:[176,0],pace:19},{vehicle:'clay-comet',road:[169,-2.8],pace:19},{vehicle:'tall-order',road:[164,2.6],pace:19}],
  start:{from:[4,-2.2,0],to:[-2,.6,.05],fov:60}},
 // The menus. Cards crop these from square to very wide, with text over the lower
 // 40%: the first vehicle belongs in the middle, a little above half way up.
 {name:'red-rock',course:0,ticks:40,cast:[
   {vehicle:'dust-baron',road:[0,0],pace:13},{vehicle:'cragjack',road:[-6,-2.4],pace:13}],
  menu:{from:[5.2,-2.3,.5],to:[-1.2,.1,-.1],fov:58}},
 {name:'workshop',course:1,ticks:38,cast:[
   {vehicle:'apex-27',road:[229,0],pace:14},{vehicle:'tall-order',road:[221,-1.6],pace:14},{vehicle:'skitter-8',road:[222,1.8],pace:14}],
  menu:{from:[4.6,-2,.5],to:[-1.2,.1,-.1],fov:58}},
 {name:'playroom',course:2,ticks:40,cast:[
   {vehicle:'apex-27',road:[680,0],pace:14},{vehicle:'skitter-8',road:[674,-1.2],pace:14}],
  menu:{from:[4.2,-1.9,.5],to:[-1.2,.1,0],fov:62}},
 {name:'training',course:3,ticks:40,cast:[
   {vehicle:'tall-order',at:[-25,43,PI],pace:10},{vehicle:'clay-comet',at:[-22,37,PI],pace:10}],
  menu:{from:[5.4,-2.4,.6],to:[-1.2,.1,0],fov:58}},
 {name:'backyard',course:4,ticks:40,cast:[
   {vehicle:'tall-order',road:[331,0],pace:12},{vehicle:'cragjack',road:[325,-2.2],pace:12}],
  menu:{from:[5.2,-2.3,.6],to:[-1.2,.1,0],fov:58}},
 {name:'grandprix',course:5,ticks:40,cast:[
   {vehicle:'apex-27',road:[437,-3],pace:15,slip:.4,drift:[4,0,0]},{vehicle:'clay-comet',road:[431.5,-5.6],pace:15,drift:[2,1,0]},{vehicle:'skitter-8',road:[430.5,1],pace:15,drift:[3,0,0]}],
  menu:{from:[4.1,-1.7,.5],to:[-1.2,.1,0],fov:62}},
 {name:'gardenprix',course:6,ticks:40,cast:[
   {vehicle:'dust-baron',road:[2,0],pace:15},{vehicle:'skitter-8',road:[-3,-3.2],pace:15},{vehicle:'cragjack',road:[-4,3],pace:15}],
  menu:{from:[5.2,-2.2,.5],to:[-1.2,.1,0],fov:60}},
 {name:'canyonprix',course:7,ticks:40,cast:[
   {vehicle:'cragjack',road:[300,0],pace:15},{vehicle:'dust-baron',road:[294,-3.2],pace:15},{vehicle:'apex-27',road:[293,3],pace:15}],
  menu:{from:[4.9,-2.1,.7],to:[-1.2,.1,0],fov:60}},
 {name:'playprix',course:8,ticks:40,cast:[
   {vehicle:'tall-order',road:[330,0],pace:15},{vehicle:'clay-comet',road:[325,-3.4],pace:15},{vehicle:'apex-27',road:[324,3],pace:15}],
  menu:{from:[5.2,-2.2,.6],to:[-1.2,.1,.1],fov:60}}
]
const formats={
 wide:{size:[1600,900],scale:1.5,file:name=>'arrive-'+name+'.webp',type:'image/webp',quality:.8},
 tall:{size:[900,1600],scale:1.5,file:name=>'arrive-'+name+'-tall.webp',type:'image/webp',quality:.78},
 start:{size:[1200,720],scale:2,file:name=>'showcase-'+name+'.jpg',type:'image/jpeg',quality:.84},
 menu:{size:[1280,720],scale:1.5,file:name=>name+'.jpg',type:'image/jpeg',quality:.82}
}
const only=process.env.ONLY
const wanted=process.argv.slice(2)
const groups=Object.values(Object.groupBy(scenes.filter(s=>(!only||s[only])&&(!wanted.length||wanted.includes(s.name)||wanted.includes(String(s.course)))),s=>s.course))
async function open(browser,course){
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 page.setDefaultTimeout(240000)
 await page.addInitScript(()=>{localStorage.driverName='Tester';localStorage.rig='apex-27';localStorage['ridgeline.level']='ultra';Date.now=()=>1800000010000})
 // Only a race opens the race tracks, so the page is told to start on one.
 if(course>4)await page.route(u=>u.pathname==='/',async r=>{
   const response=await r.fetch()
   await r.fulfill({response,body:(await response.text()).replace('const initial=1,','const initial='+course+',')})
 })
 await page.route('**/game.js',async r=>{
   const response=await r.fetch();let body=await response.text()
   // The script drives every frame, and nothing from the server changes the scene.
   for(const [from,to] of [
     ['requestAnimationFrame(frame)',''],
     ['function receive(msg){','function receive(msg){if(window.staging)return;'+(course>4?'if(msg&&msg.course===1)msg.course='+course+';':'')],
     ['within(quality.post?trailCamera.compile():gl.compileAsync(scene,cam),','within(0,'],
     ['if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera'],
     [' while(accumulator+1e-10>=STEP){',' if(window.staging){staged(dt);accumulator=0}\n while(accumulator+1e-10>=STEP){']
   ]){
     if(!body.includes(from)){console.error('game.js no longer has: '+from);process.exit(1)}
     body=body.replaceAll(from,to)
   }
   await r.fulfill({response,body:"import {roadSpot} from './race.js'\n"+body+fs.readFileSync(path.join(__dirname,'course-stage.js'),'utf8')})
 })
 await page.goto(url+'/?room=pictures-'+course+'-'+process.pid+'&course='+(course>4?1:course))
 await page.waitForFunction(()=>window.ready&&window.ready(),null,{polling:300})
 await page.waitForLoadState('networkidle')
 page.on('pageerror',e=>console.error('course '+course+': '+e.message))
 return page
}
;(async()=>{
 const browser=await chromium.launch({...process.env.CHROMIUM&&{executablePath:process.env.CHROMIUM},args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-features=LocalNetworkAccessChecks']})
 try{
   // Three courses at a time: more of them on Ultra run out of memory.
   await Promise.all([1,2,3].map(async()=>{
     for(let group;group=groups.shift();){
       const page=await open(browser,group[0].course)
       for(const {wide,tall,start,menu,name,...scene} of group)for(const [kind,view] of Object.entries({wide,tall,start,menu})){
         if(!view||only&&kind!==only)continue
         const {size,scale,file,type,quality}=formats[kind]
         const shot=await page.evaluate(([scene,view,size,scale,type,quality])=>{stage(scene,size,scale);return film(view,size,scale,type,quality)},[scene,view,size,scale,type,quality])
         const data=Buffer.from(shot.split(',')[1],'base64')
         fs.writeFileSync(path.join(app,file(name)),data)
         console.log(file(name),Math.round(data.length/1024)+' KB')
       }
       await page.close()
     }
   }))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
