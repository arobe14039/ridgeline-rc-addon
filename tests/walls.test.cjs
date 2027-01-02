// No invisible walls: whatever stops a vehicle must be drawn where it stops it.
// Runs tools/find-walls.cjs on each course and compares it with walls.json, the
// gaps known so far. A new gap, or a known one that grew, fails.
//   GAME_URL=http://localhost:3100 CHROMIUM=/path node tests/walls.test.cjs [course ...]
// After closing gaps, run it with UPDATE=1 so that they stay closed. The list
// may only get shorter: never add a new object's gap to it.
const fs=require('fs'),os=require('os'),path=require('path'),{execFile}=require('child_process')
const file=path.join(__dirname,'walls.json'),known=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{}
const wanted=process.argv.slice(2),courses=wanted.length?wanted:['1','3'],failed=[]
// Smaller gaps, and spots of a few cells, can't be told from the coarseness of
// the measurement.
// The Kitchen's room is solid on a grid of a quarter unit (tools/kitchen-room/solids.mjs), which adds up to .71.
const COUNTS={1:.75,3:.5}
const look=course=>new Promise((done,fail)=>{
 const out=path.join(os.tmpdir(),`walls-${process.pid}-${course}.json`)
 execFile(process.execPath,[path.join(__dirname,'../tools/find-walls.cjs'),course],{env:{...process.env,OUT:out,MOST:'0'},maxBuffer:1e8},(e,said)=>{
   if(e)return fail(e)
   const {walls}=JSON.parse(fs.readFileSync(out,'utf8'));fs.unlinkSync(out)
   if(!/[1-9]\d{3,} square units/.test(said))return fail(Error(`Course ${course} was not driven: ${said}`))
   done(walls.filter(w=>w.gap>=COUNTS[course]&&w.cells>3).map(w=>[+w.x,+w.z,+w.gap,w.by]))
 })
})
;(async()=>{
 const queue=[...courses]
 await Promise.all([0].map(async()=>{
   for(let c;c=queue.shift();){
     const found=await look(c),old=known[c]??[]
     const fresh=found.filter(([x,z,gap])=>!old.some(o=>Math.hypot(o[0]-x,o[1]-z)<3&&gap<=o[2]+.35))
     console.log(`Course ${c}: ${found.length} gaps, ${old.length} known, ${fresh.length} new.`)
     for(const [x,z,gap,by] of fresh)failed.push(`Course ${c}: stopped ${gap} units before anything drawn at ${x}, ${z} (${by})`)
     if(process.env.UPDATE)known[c]=found.map(w=>w.slice(0,3))
   }
 }))
 if(process.env.UPDATE)fs.writeFileSync(file,'{\n'+Object.entries(known).map(([c,l])=>` "${c}":${JSON.stringify(l)}`).join(',\n')+'\n}\n')
 else if(failed.length){console.error(failed.join('\n'));process.exit(1)}
 console.log('No new invisible walls.')
})().catch(e=>{console.error(e);process.exit(1)})
