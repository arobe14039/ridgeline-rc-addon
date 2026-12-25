// Use a real foreground Chromium on the device being measured. No request interception.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const base=process.env.GAME_URL||'http://localhost:3000'
const output=process.argv[2]
if(!output)throw Error('Supply an output directory')
const runs=Number(process.env.PASSES||3)
const subset=process.env.ROUTE
const presets=process.env.PRESET?[process.env.PRESET]:['low','medium','high','ultra']
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
const summary={}
;(async()=>{
 const {routes}=await import('../ridgeline/app/metrics.js')
 if(subset&&!Object.hasOwn(routes,subset))throw Error('Unknown route')
 fs.mkdirSync(output,{recursive:true})
 const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME})
 try{
   for(const preset of presets)for(const [name,[,course]] of Object.entries(routes)){
     if(subset&&name!==subset)continue
     for(let pass=1;pass<=runs;pass++){
       const context=await browser.newContext({viewport:null})
       const page=await context.newPage()
       await page.addInitScript(({preset,note})=>{
         localStorage.setItem('ridgeline.graphics',preset)
         localStorage.setItem('rc.device',note)
       },{preset,note:process.env.DEVICE||''})
       page.setDefaultTimeout(600000)
       for(const cache of ['cold','warm']){
         const url=new URL(base)
         url.search=new URLSearchParams({room:'test-'+randomUUID(),course,benchmark:name})
         await page.goto(url.href)
         await page.waitForFunction(()=>!!window.benchmarkResult)
         const data=await page.evaluate(()=>window.benchmarkResult)
         const key=[name,preset,cache].join('-')
         fs.writeFileSync(path.join(output,key+'-'+pass+'.json'),JSON.stringify(data))
         const row=summary[key]??=[]
         row.push({...data.timing,startupMs:data.startupMs,physicsMs:data.physicsMs})
         console.log(key,pass,data.timing)
       }
       await context.close()
     }
   }
 }finally{await browser.close()}
 const previous=process.argv[3]?JSON.parse(fs.readFileSync(path.join(process.argv[3],'summary.json'))):{}
 const report=['| Scenario | Runs | Ready ms | FPS | P95 ms | Stalls | Δ FPS | Δ P95 ms |','|---|---:|---:|---:|---:|---:|---:|---:|']
 for(const [key,rows] of Object.entries(summary)){
   const value=(list,field)=>median(list.map(r=>r[field]))
   const change=f=>previous[key]?(value(rows,f)-value(previous[key],f)).toFixed(2):'—'
   report.push('| '+[key,rows.length,...['startupMs','fps','p95','over100'].map(f=>value(rows,f)),change('fps'),change('p95')].join(' | ')+' |')
 }
 fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(summary,null,2))
 fs.writeFileSync(path.join(output,'report.md'),report.join('\n')+'\n')
})()
