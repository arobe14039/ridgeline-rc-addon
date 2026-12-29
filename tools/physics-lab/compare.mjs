// Holds a rebuild against the browser game.
//   node tools/physics-lab/compare.mjs <vehicle> <series.json[.gz]> [--report out.md] [--group "Turning"]
// The series file: {"vehicle":id,"layout":3,"tests":{"launch":{"heading":0,"floor":0,"columns":[...],"rows":[[...]],"other":{...}}}}
// with the columns named in signals.mjs (`base`), in any order.
import fs from 'node:fs'
import path from 'node:path'
import {gunzipSync} from 'node:zlib'
import {measure} from './signals.mjs'
const [id,file]=process.argv.slice(2),flag=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]}
const here=import.meta.dirname,{tests}=JSON.parse(fs.readFileSync(path.join(here,'tests.json')))
const web=JSON.parse(fs.readFileSync(path.join(here,'../../docs/physics-lab',id+'.json')))
let raw=fs.readFileSync(file);if(file.endsWith('.gz'))raw=gunzipSync(raw)
const other=JSON.parse(raw),lines=[],groups=new Map(),broken=[]
if(other.layout!==undefined&&other.layout!==web.layout)console.log('Careful: layout '+other.layout+' there, '+web.layout+' here')
for(const t of tests){
 const mine=web.tests[t.id],theirs=other.tests[t.id]
 if(!mine||flag('group')&&t.group!==flag('group'))continue
 const g=groups.get(t.group)??{same:0,close:0,off:0,missing:0};groups.set(t.group,g)
 if(!theirs){g.missing+=t.measures.length;continue}
 let v
 try{v=measure(theirs,t.measures)}catch(e){broken.push(t.id+': '+e.message);continue}
 for(const m of t.measures){
   const a=mine.values[m.id],b=v[m.id],goal=mine.goal[m.id]
   if(a===null&&b===null)continue
   // How many times the goal it is off. Something that happens in one game only counts as far off.
   const far=a===null||b===null?9.99:Math.abs(a-b)/goal
   g[far<=1?'same':far<=2?'close':'off']++
   lines.push({test:t.id,group:t.group,title:t.title,measure:m.id,unit:m.unit,web:a,theirs:b,goal,far})
 }
}
lines.sort((a,b)=>b.far-a.far)
const total={same:0,close:0,off:0,missing:0};for(const g of groups.values())for(const k in total)total[k]+=g[k]
const n=total.same+total.close+total.off,pc=x=>n?Math.round(100*x/n)+'%':'-',show=x=>x===null?'never':String(+x.toFixed(3))
const out=[`# ${id}: rebuild against the browser game`,'',`${n} numbers compared: ${pc(total.same)} within the goal, ${pc(total.close)} within twice the goal, ${pc(total.off)} further off. ${total.missing} not measured yet.`,'',
 '| Part | Within goal | Up to twice | Further off | Not measured |','| --- | ---: | ---: | ---: | ---: |',...[...groups].map(([k,g])=>`| ${k} | ${g.same} | ${g.close} | ${g.off} | ${g.missing} |`),'',
 '## Furthest off first','','| Test | Number | Browser | Rebuild | Goal ± | Times the goal |','| --- | --- | ---: | ---: | ---: | ---: |',...lines.filter(l=>l.far>1).map(l=>`| ${l.test} | ${l.measure}${l.unit&&l.unit!=='share'?', '+l.unit:''} | ${show(l.web)} | ${show(l.theirs)} | ${show(l.goal)} | ${l.far.toFixed(1)} |`),...broken.length?['','Could not be read: '+broken.join('; ')]:[]]
if(flag('report'))fs.writeFileSync(flag('report'),out.join('\n')+'\n')
console.log(out.slice(0,out.indexOf('## Furthest off first')+34).join('\n'))
