// Play tests in the running game: every vehicle on every time trial, offroad trial and ring course, driven by a simple driver
// through the game's own controls, clock, checkpoints and resets. Nothing is drawn. How to run it: docs/play-tests.md.
//   node tools/play-test.cjs <kind> [vehicles] [trials]     kind: laps | offroad | rings | tasks | all
// Needs a running server (GAME_URL). LINES: ridgeline-unreal/scripts/playtest/plan.json, the middle of each way.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright')
const url=process.env.GAME_URL||'http://localhost:3000',OUT=process.env.OUT||'/tmp/play-test',LINES=process.env.LINES||path.join(__dirname,'play-test/lines.json')
const [kind='laps',cars='all',which='all']=process.argv.slice(2),JOBS=+process.env.JOBS||3
const inside=fs.readFileSync(path.join(__dirname,'play-test/driver.js'),'utf8')
async function open(browser,name){
 const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(240000)
 page.errors=[];page.on('pageerror',e=>page.errors.push(e.stack))
 await page.addInitScript(()=>{localStorage.driverName='Tester';localStorage['ridgeline.level']='low';navigator.getGamepads=()=>[]})
 await page.route('**/game.js',async r=>{
   const response=await r.fetch(),text=await response.text(),hook='const input=run?{}:controller(dt)'
   if(!text.includes(hook))throw Error('game.js has changed: the controls are read elsewhere')
   await r.fulfill({response,body:text.replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(').replace(hook,'const input=window.drive?window.drive(dt):controller(dt)')+'\n'+inside})
 })
 // The clock and the checkpoints of the run.
 await page.route(/\/ghost\.js/,async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace(/return \{(?=[^}]*begin)/,'return {get testing(){return lap},')})})
 await page.route(/\/roamgames\.js/,async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('const api={','const api={dareSet:dares,get testing(){return now},aimAt(){const g=now.game,r=row(g,me());return g&&r?goal(g,r):null},')})})
 await page.goto(url+'/?room='+name+'&course='+(process.env.COURSE??1))
 await page.waitForFunction(()=>window.PT?.ready())
 return page
}
async function main(){
 fs.mkdirSync(OUT,{recursive:true})
 const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--js-flags=--max-old-space-size=3000']})
 const plan=JSON.parse(fs.readFileSync(LINES)).runs,lines=Object.fromEntries(plan.filter(r=>r.kind==='lap').map(r=>[r.id,r.line]))
 const first=await open(browser,'pt'+Date.now()),tasks=Object.fromEntries(plan.filter(r=>r.kind==='task').map(r=>[r.id,r])),list=kind==='tasks'?(await first.evaluate(()=>PT.cars())).flatMap(car=>Object.keys(tasks).map(trial=>({trial,car}))):await first.evaluate(k=>PT.list(k),kind)
 const queue=list.filter(r=>(cars==='all'||cars.split(',').includes(r.car))&&(which==='all'||which.split(',').includes(r.trial)))
 console.log(queue.length+' runs')
 let made=0
 const work=async page=>{
   for(let r;r=queue.shift();){
     const at=Date.now();let out
     try{out=tasks[r.trial]?await page.evaluate(([r,t])=>PT.task(r,t),[r,tasks[r.trial]]):await page.evaluate(([r,line])=>PT.run(r,line),[r,lines[r.trial]])}catch(e){out={...r,result:'error',note:String(e).slice(0,300)}}
     // A page that ran out of memory: a new one, and the run once more.
     if(/crashed|closed/.test(out.note??'')){await page.close().catch(()=>{});page=await open(browser,'ptn'+Date.now()+made++);if(!r.again){queue.unshift({...r,again:true});continue}}
     out.wall=(Date.now()-at)/1000;out.errors=page.errors.splice(0)
     fs.writeFileSync(path.join(OUT,`${r.trial}--${r.car}.json`),JSON.stringify(out))
     console.log([r.trial,r.car,out.result,out.time?.toFixed(1)??'',(out.faults?.length??0)+' faults',out.wall.toFixed(0)+' s',(out.faults??[]).slice(0,6).map(f=>f.gate+':'+f.why+'@'+f.at.join('/')+' '+f.speed+'m/s').join('; '),out.errors[0]?.slice(0,200)??'',out.note??'',(out.notes??[]).join(', ')].join(' | '))
   }
   await page.close()
 }
 const pages=[first];for(let i=1;i<Math.min(JOBS,queue.length);i++)pages.push(await open(browser,'pt'+Date.now()+i))
 await Promise.all(pages.map(work));await browser.close()
}
main().catch(e=>{console.error(e);process.exit(1)})
