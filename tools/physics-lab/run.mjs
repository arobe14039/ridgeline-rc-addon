// Drives vehicles of the browser game through the tests and writes what was measured.
//   node tools/physics-lab/run.mjs [vehicle,vehicle|all] [--tests a,b] [--quick] [--series dir] [--out dir]
// `--quick` leaves out the runs from a slightly moved start, which the tolerances need.
// docs/physics-lab.md explains the files.
import fs from 'node:fs'
import path from 'node:path'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
const here=import.meta.dirname,root=path.join(here,'../..')
const args=process.argv.slice(2),flag=k=>{const i=args.indexOf('--'+k);return i<0?null:args[i+1]}
const testFile=flag('file')??path.join(here,'tests.json')
if(isMainThread){
 const {fleet,modelOf,fits}=await import('./drive.mjs')
 const {tests}=JSON.parse(fs.readFileSync(testFile)),only=flag('tests')?.split(',')
 const ids=!args[0]||args[0]==='all'||args[0].startsWith('--')?fleet:args[0].split(','),out=flag('out')??path.join(root,'docs/physics-lab')
 fs.mkdirSync(out,{recursive:true})
 const jobs=ids.flatMap(id=>tests.map((t,i)=>[id,i]).filter(([,i])=>fits(tests[i],modelOf(id))&&(!only||only.some(k=>k===tests[i].id||k.endsWith('*')&&tests[i].id.startsWith(k.slice(0,-1))))))
 const done=new Map(ids.map(id=>[id,{}])),series=new Map(ids.map(id=>[id,{}]))
 let next=0,meta;const total=jobs.length,began=Date.now()
 await Promise.all(Array.from({length:Math.min(availableParallelism(),jobs.length)},()=>new Promise((resolve,reject)=>{
   const w=new Worker(new URL(import.meta.url),{workerData:{testFile,quick:args.includes('--quick')},argv:process.argv.slice(2)})
   const give=()=>next<total?w.postMessage(jobs[next++]):w.terminate().then(resolve)
   w.on('error',reject)
   w.on('message',m=>{
     if(m.meta){meta=m.meta;return give()}
     done.get(m.id)[m.test]=m.result;if(m.series)series.get(m.id)[m.test]=m.series
     give()
   })
 })))
 const version=fs.readFileSync(path.join(root,'ridgeline/config.yaml'),'utf8').match(/version:\s*"?([\d.]+)/)[1]
 for(const id of ids){
   const m=modelOf(id),{drive,inertia,mass,massDrop,droop,bump,spring,radius,width,wheelbase,track,rearTrack,corners,shell,handling,slide,tail,air,rearSteer,downforce,wheelie,road,rally,quick,roof,halfLength,halfWidth}=m
   const ordered=Object.fromEntries(tests.filter(t=>done.get(id)[t.id]).map(t=>[t.id,done.get(id)[t.id]]))
   const file=path.join(out,id+'.json'),old=only&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).tests:{}
   const all={...old,...ordered}
   const head={vehicle:id,...meta,game:version,tuning:'free roam, stock parts',model:{drive,inertia,mass,massDrop,droop,bump,spring,radius,width,wheelbase,track,rearTrack,corners,shell,handling,slide,tail,air,rearSteer,downforce,wheelie,road,rally,quick,roof,halfLength,halfWidth}}
   fs.writeFileSync(file,'{\n'+Object.entries(head).filter(([,v])=>v!==undefined).map(([k,v])=>` ${JSON.stringify(k)}:${JSON.stringify(v)},\n`).join('')+' "tests":{\n'+tests.filter(t=>all[t.id]).map(t=>`  ${JSON.stringify(t.id)}:${JSON.stringify(all[t.id])}`).join(',\n')+'\n }\n}\n')
   const dir=flag('series')
   if(dir){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,id+'.series.json.gz'),gzipSync(JSON.stringify({...head,tests:series.get(id)})))}
 }
 console.log(total+' tests on '+ids.length+' vehicles in '+((Date.now()-began)/1000).toFixed(0)+' s')
}else{
 const {run}=await import('./drive.mjs'),{measure}=await import('./signals.mjs'),{goal}=await import('./goals.mjs'),{fieldOf,version}=await import('./field.mjs')
 const {tests}=JSON.parse(fs.readFileSync(workerData.testFile)),keep=args.includes('--series')
 // The same test again from a start that is a little off, as no two engines and no two drivers start alike.
 const shifts=[{left:.05},{left:-.05},{turn:.01},{turn:-.01},{gas:.98},{lift:.03},{speed:1.02}]
 parentPort.on('message',async([id,i])=>{
   const test=tests[i]
   try{
     const first=await run(test,id,fieldOf(test.station)),values=measure(first,test.measures),spread={}
     if(!workerData.quick)for(const s of shifts){
       if(s.lift&&!test.start?.lift||s.speed&&!test.start?.speed)continue
       const again=measure(await run(test,id,fieldOf(test.station),s),test.measures)
       for(const k in values)if(values[k]!==null&&spread[k]!==null)spread[k]=again[k]===null?null:Math.max(spread[k]??0,Math.abs(again[k]-values[k]))
     }
     for(const k in spread)if(spread[k]!==null)spread[k]=+spread[k].toFixed(4)
     const goals={};if(!workerData.quick)for(const m of test.measures)goals[m.id]=goal(test,m,values[m.id],spread[m.id])
     parentPort.postMessage({id,test:test.id,result:{...!first.reached&&{reached:false},values,...!workerData.quick&&{spread,goal:goals}},...keep&&{series:first}})
   }catch(e){e.message=id+' '+test.id+': '+e.message;throw e}
 })
 parentPort.postMessage({meta:{layout:version,step:'1/180 s',rate:60}})
}
