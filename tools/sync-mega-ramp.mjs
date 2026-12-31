// The Big Dipper, the Kitchen's mega ramp, has one layout for the browser game and for Unreal. It is made in
// ridgeline-unreal, scripts/kitchen-ramp/. This copies it here:
//   node tools/sync-mega-ramp.mjs <folder with scripts/kitchen-ramp> <its commit>
// Give it a fresh copy of that folder (git archive), since it writes there.
// Never edit rampcourse.js, ramplayout.js or rampmodels.js by hand. What only the browser needs is in megaramp.js
// (wheels, falls, the trial) and megarampscape.js (materials, drawing).
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const [from,commit='unknown']=process.argv.slice(2),app=new URL('../ridgeline/app/',import.meta.url)
const read=f=>readFileSync(join(from,f),'utf8')
const put=(name,text)=>{writeFileSync(new URL(name,app),`// Copied by tools/sync-mega-ramp.mjs from ridgeline-unreal, scripts/kitchen-ramp, ${commit}. Change it there.\n`+text.trimEnd()+'\n');console.log(name,text.length)}
const script=/^if\(import\.meta\.url[\s\S]*$/m
put('rampcourse.js',read('course.mjs').replace(script,''))
put('ramplayout.js',read('layout.mjs').replace(script,'').replace("'./course.mjs'","'./rampcourse.js'"))
// The drawing: track.js and scenery.js run inside build() of models.js.
const plan=read('layout.mjs')
const names=[...plan.matchAll(/^export (?:const|function) (.*)$/gm)].flatMap(m=>{
 // `export const A=1,B=2`: every name in front of an `=` that is not inside brackets.
 const line=m[1];if(/^\w+\(/.test(line))return [line.match(/^\w+/)[0]]
 const out=[];let depth=0,start=0,named=false
 for(let i=0;i<line.length;i++){const c=line[i];if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth--;else if(!depth&&c==='='&&!named&&line[i+1]!=='='){out.push(line.slice(start,i).trim());named=true}else if(!depth&&c===','&&named){start=i+1;named=false}}
 return out}).filter(n=>/^\w+$/.test(n))
const body=read('models.js').replace('//@BUILD',()=>read('track.js')+'\n'+read('scenery.js')).replace(/^function build\(/m,'export function build(')
const wanted=names.filter(n=>new RegExp('\\b'+n+'\\b').test(body))
put('rampmodels.js',`import {RoundedBoxGeometry as RBG} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries as merge} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {FLOOR} from './rampcourse.js'
import {${wanted.join(',')}} from './ramplayout.js'
const {sin,cos,tan,abs,min,max,hypot,PI,sqrt,atan2,floor,ceil,round}=Math,RAD=PI/180
`+body)
// The time trial and the places that count as map, as trial.mjs wrote them.
writeFileSync(join(from,'layout.mjs'),read('layout.mjs'));execFileSync(process.execPath,[join(from,'trial.mjs')])
const {trials:[trial],ways}=JSON.parse(readFileSync(join(from,'../../RidgelineUE/Content/Play/more-Kitchen.json'),'utf8')),short=v=>JSON.stringify(v)
put('ramptrial.js',`export const trial=${short(trial)}
// Where a vehicle beside the counter is still on the map: [x, lowest y, z, half width, 1 = a good place to come back to].
export const ways=${short(ways)}`)
