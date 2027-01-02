// A checkpoint counts between its flags or on touching one, and nowhere else (Alex, 2027-01-02). Ported from
// scripts/look/pass-test of the Unreal game, which has the same rule.
import test from 'node:test'
import assert from 'node:assert/strict'
import {events,flagsOf,Lap,cut,saveBest,loadBest,checkSaved,pack,scaleOf} from '../ridgeline/app/trials.js'
import {POLE,bodyAt,overLine,checkpoint,wentPast} from '../ridgeline/app/passing.js'
import {outline} from '../ridgeline/app/props.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {vehicles} from '../ridgeline/app/models.js'
import {STEP} from '../ridgeline/app/physics.js'
import {labHeight} from '../ridgeline/app/lab.js'
import fs from 'node:fs'
import os from 'node:os'
import {createRequire} from 'node:module'
import './room.mjs'
const {atan2,sin,cos,hypot,PI,abs}=Math,cars=['fernowl-71','tall-order','quick-finch'].map(id=>vehicles.find(v=>v.id===id)).filter(Boolean),driven=events.filter(e=>!e.ring),table=surface(paperHeight)
const ground=(x,z,y)=>{const h=table(x,z,y);return Number.isFinite(h)?h:0},floorOf=e=>e.course===1?ground:labHeight
const q=a=>({x:0,y:sin(a/2),z:0,w:cos(a/2)})
const count=(e,i,g,a,b)=>(i===0||i===e.gates.length-1&&(e.offroad||e.once)?overLine:checkpoint)(g,a,b)
test('every gate of every course: between the flags, at a flag, beside it, above and below',()=>{
 let done=0
 for(const e of driven)for(const [i] of e.gates.entries())for(const model of cars)for(const step of [.1,1,3.2])for(const hand of [-1,1]){
   const g=flagsOf(e,i,floorOf(e)),box=outline(model),floor=g.post[hand>0?1:0],way=atan2(-g.dx,-g.dz)
   const run=(side,up,slide=0,back=1)=>{
     let was,counts=false,said=false
     for(let s=-6.03;s<6;s+=step){
       const is=bodyAt({x:g.x+g.dx*s*back-g.dz*side*hand,y:(abs(side)<1?g.floor:floor)-box.low+up,z:g.z+g.dz*s*back+g.dx*side*hand},q(way+slide),box)
       if(was&&!counts){if(count(e,i,g,was,is)>=0)counts=true;else if(wentPast(g,was,is))said=true}
       was=is
     }
     return counts?1:said?-1:0
   }
   const edge=g.half+box.w+POLE*g.size,what=e.name+' '+i+' '+model.id+' step '+step+' ',is=(got,want,text)=>{done++;assert.equal(got,want,what+text)}
   is(run(0,0),1,'middle');is(run(g.half-.1,0),1,'just inside');is(run(edge-.05,0),1,'touches the flag')
   is(run(edge+.05,0),-1,'just beside it');is(run(edge+2,0,.3),-1,'well beside it');is(run(g.half+box.front-.1,0,PI/2),1,'sideways, touches the flag')
   is(run(g.half+20,0),0,'elsewhere');is(run(0,4),1,'a jump through the flags');is(run(0,13),0,'far above');is(run(0,-6),0,'on the floor below')
   is(run(edge-.05,4),-1,'over the top of the flag');is(run(0,0,0,-1),0,'against the way')
 }
 console.log(done,'checks')
})
// Drives a way through a lap and says what happened.
function drive(e,way,model=cars[0],side=0){
 const box=outline(model),lap=new Lap(e,STEP,{ground:floorOf(e),box:()=>box}),news=[]
 for(let i=0;i+1<way.length;i++){
   const a=way[i],b=way[i+1],l=hypot(b.x-a.x,b.z-a.z);if(l<1e-6)continue
   const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l
   for(let s=0;s<l;s+=.15){const n=lap.step({p:{x:a.x+dx*s-dz*side,y:a.y+(b.y-a.y)*s/l-box.low,z:a.z+dz*s+dx*side},q:q(atan2(-dx,-dz)),steer:0,wheels:[]});if(n)news.push(n)}
 }
 return {lap,news}
}
// The line of a course, from before the start to past the finish.
const lineOf=(e,pad=8)=>{
 const P=(e.path??e.gates).map(p=>({x:p.x,y:p.y??floorOf(e)(p.x,p.z,2),z:p.z})),a=e.gates[0],end=[1,2,3].includes(e.gates.length)?a:e.gates.at(-1)
 const before={x:a.x-a.dx*pad,y:P[0].y,z:a.z-a.dz*pad}
 return e.offroad||e.once?[before,...P,{x:end.x+end.dx*pad,y:P.at(-1).y,z:end.z+end.dz*pad}]:[before,...P,P[0],{x:a.x+a.dx*pad,y:P[0].y,z:a.z+a.dz*pad}]
}
test('on its line every course counts every checkpoint and tells of no miss',()=>{
 for(const e of driven.filter(e=>e.path))for(const model of cars){
   const {news}=drive(e,lineOf(e),model)
   assert.deepEqual(news,['start',...e.gates.slice(1,e.offroad||e.once?-1:undefined).map(()=>'split'),'finish'],e.name+' '+model.id)
 }
})
test('The High Line: nothing counts on the rails of the train, 8.2 m from the middle',()=>{
 const e=events.find(e=>e.id==='high-line')
 for(const side of [-8.2,8.2])for(const i of e.gates.keys())if(i){
   const g=e.gates[i],lap=new Lap(e,STEP,{ground});lap.begin(0,{p:{x:0,y:0,z:0},q:q(0),steer:0,wheels:[]});lap.next=i
   let news=[];for(let s=-3;s<3;s+=.15){const n=lap.step({p:{x:g.x+g.dx*s-g.dz*side,y:g.y+.5,z:g.z+g.dz*s+g.dx*side},q:q(atan2(-g.dx,-g.dz)),steer:0,wheels:[]});if(n)news.push(n)}
   assert.deepEqual(news,['missed'],'checkpoint '+i);assert.equal(lap.next,i)
 }
})
test('a best time that went beside the flags starts over, others stay',()=>{
 const store=new Map(),S={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 for(const e of driven.filter(e=>e.path)){
   const {lap}=drive(e,lineOf(e)),rows=lap.finished.rows
   // The ghost has a pose every 1.8 m here, about as at full speed.
   const box=outline(cars[0]),rowsOf=side=>rows.map((r,i)=>{const n=rows[Math.min(i+1,rows.length-1)],p=rows[Math.max(0,i-1)],l=hypot(n[0]-p[0],n[2]-p[2])||1;return [r[0]-(n[2]-p[2])/l*side,r[1],r[2]+(n[0]-p[0])/l*side,...r.slice(3,8),0,0,0,0]})
   assert.equal(cut(e,rowsOf(0),{box}),false,e.name)
   const wide=Math.max(...e.gates.map(g=>g.half))+3
   assert.equal(cut(e,rowsOf(wide),{box}),true,e.name+' beside the flags')
   if(e.id==='pizza-run')for(const [side,stays] of [[0,1],[wide,0]]){
     // The shared board: an old time that went beside the flags leaves it, but stays in the file.
     const dir=fs.mkdtempSync(os.tmpdir()+'/times-'),board=()=>createRequire(import.meta.url)('../ridgeline/app/times.cjs').createTimes(dir)
     fs.writeFileSync(dir+'/0123456789abcdef.ghost',pack(rowsOf(side),scaleOf(e)))
     fs.writeFileSync(dir+'/times.json',JSON.stringify({store:'a',entries:[{event:e.id,version:e.version,player:'a'.repeat(32),name:'Waffle',vehicle:'fernowl-71',time:50,splits:[1],build:[],at:1,ghost:'0123456789abcdef'}]}))
     const times=board();assert.equal(times.list(e.course).boards[e.id].length,stays)
     times.submit({event:e.id,version:e.version,player:'b'.repeat(32),name:'Toast',vehicle:'fernowl-71',time:60,splits:e.gates.slice(1).map((_,i)=>i+1),build:[]})
     assert.equal(JSON.parse(fs.readFileSync(dir+'/times.json')).entries.length,2)
     assert.ok(fs.existsSync(dir+'/0123456789abcdef.ghost'));assert.equal(board().list(e.course).boards[e.id].length,stays+1)
     fs.rmSync(dir,{recursive:true})
   }
   const run={time:50,faults:0,splits:e.gates.slice(e.offroad||e.once?2:1).map((_,i)=>i+1),build:[]}
   for(const [side,stays] of [[0,true],[wide,false]]){
     saveBest(S,'',e.id,'fernowl-71',{...run,rows:rowsOf(side)})
     const k=[...store.keys()].at(-1),old=JSON.parse(store.get(k));delete old.fair;store.set(k,JSON.stringify(old))
     checkSaved(S,'',e.id,'fernowl-71',{box});assert.equal(!!loadBest(S,'',e.id,'fernowl-71'),stays,e.name)
   }
 }
})
