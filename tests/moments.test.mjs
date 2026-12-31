// What friends do together, tried without the game. The same cases as the Unreal version.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createPair,createMoments,moments} from '../ridgeline/app/moments.js'
const {PI,sin,cos,min,max}=Math
const car=()=>({p:{x:0,y:0,z:0},v:{x:0,y:0,z:0},up:{x:0,y:1,z:0},slip:0,wide:.7,air:false,fly:false,placed:0}),V=(x,z=0,y=0)=>({x,y,z})
function run(seconds,at){
 let all
 for(const fps of [24,60,144]){
   const step=createPair(),seen=[]
   for(let t=0;t<seconds;t+=1/fps){const a=car(),b=car();at(t,a,b);seen.push(...step(a,b,1/fps))}
   if(all)assert.deepEqual(seen,all,fps+' frames a second');all=seen
 }
 return all
}
const side=(a,b,t,speed,gap)=>{a.v=V(speed);b.v=V(speed);a.p=V(speed*t);b.p=V(speed*t,gap)}
const meet=(a,b,t,gap)=>{a.v=V(22);b.v=V(-20);a.p=V(22*(t-2));b.p=V(-20*(t-2),gap)}
const lie=(t,b,from,time)=>{const k=min(1,max(0,(t-from)/time));b.up=V(sin(PI*k),0,-cos(PI*k))}
test('driving together',()=>{
 assert.deepEqual(run(3,(t,a,b)=>{side(a,b,t,12,4);a.slip=b.slip=.5}),['slide'])
 assert.deepEqual(run(3,(t,a,b)=>{side(a,b,t,12,4);a.slip=.5}),[])
 assert.deepEqual(run(15,(t,a,b)=>{a.v=b.v=V(14);a.p=V(14*t);b.p=V(14*t+7,t>4&&t<4.6?9:1)}),['line'])
 assert.deepEqual(run(15,(t,a,b)=>side(a,b,t,14,3)),[])
})
test('in the air and on the roof',()=>{
 assert.deepEqual(run(3,(t,a,b)=>{side(a,b,t,15,6);a.air=b.air=t>1&&t<2.2}),['jump'])
 assert.deepEqual(run(3,(t,a,b)=>{side(a,b,t,15,6);a.air=b.air=t>1&&t<1.3}),[])
 assert.ok(run(1.4,(t,a,b)=>{a.v=V(15);b.v=V(-15);a.p=V(15*(t-.7),0,3);b.p=V(-15*(t-.7),1.6,3);a.air=b.air=t>.4&&t<1}).includes('five'))
 assert.deepEqual(run(4,(t,a,b)=>{b.p=V(0,.2,.9);b.air=true}),['back'])
 assert.deepEqual(run(4,(t,a,b)=>{b.p=V(0,1.5,.3)}),[])
 assert.deepEqual(run(3,(t,a,b)=>{side(a,b,t,15,5);a.fly=b.fly=a.air=b.air=true}),[],'planes')
})
test('past each other',()=>{
 for(const gap of [.1,1])assert.deepEqual(run(4,(t,a,b)=>meet(a,b,t,1.4+gap)),['close'])
 for(const gap of [4,.3])assert.deepEqual(run(4,(t,a,b)=>meet(a,b,t,gap)),[])
})
test('back onto the wheels',()=>{
 const push=(t,a)=>{a.v=V(t>1.5&&t<2.2?3:0)}
 assert.deepEqual(run(5,(t,a,b)=>{b.p=V(3);lie(t,b,2,.6);push(t,a)}),['rescue'])
 assert.deepEqual(run(5,(t,a,b)=>{b.p=V(3);lie(t,b,2,.6)}),[],'nobody helped')
 assert.deepEqual(run(5,(t,a,b)=>{b.p=V(3);lie(t,b,2,.3);b.placed=+(t>2);a.v=V(3)}),[],'set down by the button')
})
test('the first time counts, and the drive is summed up',()=>{
 const said=[],box={};globalThis.localStorage={getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v}}
 const m=createMoments({tell:t=>said.push(t),name:()=>'Badger'})
 for(let t=0;t<130;t+=.05){const a=car(),b=car();side(a,b,t,12,4);if(t<2||t>5&&t<8)a.slip=b.slip=.5;m.update(a,new Map([[2,b]]),.05)}
 m.update(car(),new Map(),.05)
 assert.deepEqual(said,['Tandem slide with Badger. That is 1 of '+moments.length+' moments','Tandem slide with Badger','2 minutes with Badger, 2 moments'])
 assert.deepEqual(JSON.parse(box.moments),['slide'])
})
