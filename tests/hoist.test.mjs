import test from 'node:test'
import assert from 'node:assert/strict'
import {createHoist,swing,carry} from '../ridgeline/app/hoist.js'
const {hypot,PI,abs,max,min}=Math
const angle=s=>Math.atan2(hypot(s.r[0],s.r[2]),-s.r[1])*180/PI
const run=(s,v,length,seconds,floor=()=>-Infinity,dt=1/60,each)=>{
 for(let i=0;i<Math.round(seconds/dt);i++){swing(s,v,length,floor,dt);each?.(s,i*dt)}
 return s
}
test('the magnet swings like a pendulum, then settles without freezing',()=>{
 const s=createHoist()
 run(s,[0,0,0],2.5,1)
 run(s,[0,0,-6],2.5,.7)
 const crossings=[]
 let peak=0,previous=s.r[2]
 run(s,[0,0,0],2.5,8,undefined,1/60,(s,t)=>{
   peak=max(peak,angle(s))
   if(previous<0!==s.r[2]<0)crossings.push(t)
   previous=s.r[2]
   assert.ok(hypot(...s.r)<=2.5+1e-9)
 })
 assert.ok(peak>18&&peak<70,'peak '+peak)
 // Period of a 2.5 unit pendulum is 2π√(L/g), about 3.2 seconds.
 const period=2*(crossings[3]-crossings[1])/2
 assert.ok(abs(period-3.17)<.45,'period '+period)
 run(s,[0,0,0],2.5,14)
 assert.ok(angle(s)<7&&hypot(...s.u)>.001)
})
test('hard flying never loops the load, at any line length or frame rate',()=>{
 for(const length of [.75,2.5,12])for(const dt of [1/144,1/60,1/30]){
   const s=createHoist()
   let t=0
   for(let i=0;i<20/dt;i++){
     t+=dt
     const d=Math.floor(t/1.1)%2?1:-1
     swing(s,[d*10,Math.floor(t/1.7)%2?5:-5,-d*10],length,()=>-Infinity,dt)
     assert.ok(s.r.every(Number.isFinite)&&angle(s)<90,length+' '+dt+' '+angle(s))
   }
 }
})
test('forward flight trails the load and the ground stops it',()=>{
 const s=createHoist()
 run(s,[0,0,-10],2.5,15)
 assert.ok(s.r[2]>.2&&angle(s)<25)
 run(s,[0,0,0],2.5,4,()=>-1.5)
 assert.equal(s.r[1],-1.5);assert.ok(s.grounded&&hypot(...s.u)<.05)
})
test('a released load keeps the motion it was carried with',()=>{
 const s=createHoist()
 for(let i=0;i<60;i++)carry(s,[0,0,0],[.4,-2.4,0],[2,0,0],1/60)
 assert.ok(abs(s.r[0]-.4)<.01)
 swing(s,[0,0,0],2.5,()=>-Infinity,1/60)
 assert.ok(s.u[0]>1.5)
})
test('the magnet bumps into walls and slides out from under a landed aircraft',()=>{
 const s=createHoist(),wall=x=>x>.8?-.5:-4
 for(let i=0;i<120;i++){swing(s,[0,0,0],2.5,wall,1/60);if(!i)s.u[0]=5;assert.ok(s.r[0]<.95)}
 const landed=run(createHoist(),[0,0,0],.75,2,()=>-.09)
 assert.ok(hypot(landed.r[0],landed.r[2])>.6&&abs(landed.r[1]+.09)<.01)
})
