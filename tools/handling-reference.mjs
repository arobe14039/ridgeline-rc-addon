// Writes how a car drives here, second by second, so that a rebuild in another engine
// can be held against it. Same inputs there must give about the same numbers.
//   node tools/handling-reference.mjs [vehicle-id] [out.json]
// Units: 1 unit = 1 metre, y up, nose toward -z at yaw 0, steering left is positive.
import fs from 'node:fs'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
import {surface,paperHeight,cupPath,cupLength} from '../ridgeline/app/tabletop.js'
import {circuits,Lap} from '../ridgeline/app/trials.js'
const id=process.argv[2]??'whirligust-88',out=process.argv[3]??'handling-'+id+'.json'
const model=roamTune(tune(vehicles.find(m=>m.id===id),[])),{sin,cos,atan2,asin,hypot,max,min}=Math
const r=n=>+(+n).toFixed(4),clamp=(x,l,h)=>max(l,min(h,x)),flat=()=>0
const slip=c=>{const v=hypot(c.v.x,c.v.z);return v<1?0:asin(clamp((c.v.x*cos(c.yaw)-c.v.z*sin(c.yaw))/v,-1,1))}
const row=(t,c,i)=>[r(t),...i.map(r),...c.p.toArray().map(r),...[c.q.x,c.q.y,c.q.z,c.q.w].map(r),r(hypot(c.v.x,c.v.z)),r(c.v.y),r(slip(c)),r(c.omega.y),r(c.steer),r(c.driftMix),r(c.airTime),...c.wheels.map(w=>r(w.length)),...c.wheels.map(w=>r(w.load))]
const columns=['t','gas','steer','brake','pitch','roll','x','y','z','qx','qy','qz','qw','speed','vy','slip','yawRate','wheelAngle','driftMix','airTime',...['lf','lr','rf','rr'].map(k=>'length_'+k),...['lf','lr','rf','rr'].map(k=>'load_'+k)]
// Each test: seconds, input at time t, and what happens before the clock starts.
const run=(seconds,input,prepare)=>{
 const c=new Crawler(flat,model);prepare?.(c);const rows=[]
 for(let i=0;i<seconds/STEP;i++){const [g=0,s=0,b=0,p=0,a=0]=input(i*STEP);c.step(g,s,!!b,false,undefined,p,a);if(i%3===2)rows.push(row((i+1)*STEP,c,[g,s,b,p,a]))}
 return rows
}
const fast=c=>{for(let i=0;i<8/STEP;i++)c.step(1,0)},up=(h,v)=>c=>{c.p.y+=h;if(v)c.v.z=-v}
const tests={
 launch:run(6,()=>[1]),
 coast:run(6,()=>[0],fast),
 brake:run(4,()=>[0,0,1],fast),
 reverse:run(4,()=>[-1]),
 turn_full:run(5,()=>[1,1],fast),
 turn_half:run(5,()=>[1,.5],fast),
 turn_slow:run(5,()=>[.35,1]),
 slalom:run(6,t=>[1,sin(t*4)>0?1:-1],fast),
 drift_tap:run(5,t=>[1,1,t<.28],fast),
 drift_hold:run(2.5,()=>[1,1,1],fast),
 lift_in_turn:run(4,t=>[t<1?1:0,1],fast),
 drop:run(3,()=>[0],up(1.5)),
 long_landing:run(4,()=>[1],up(4,14)),
 air_pitch_up:run(1.2,()=>[1,0,0,1],up(8,14)),
 air_pitch_down:run(1.2,()=>[1,0,0,-1],up(8,14)),
 air_roll_left:run(1.2,()=>[1,0,0,0,1],up(8,14))
}
// Kitchen Cup, by a simple driver: look ahead on the middle line, slow for bends.
const height=surface(paperHeight),cup=circuits.find(c=>c.name==='Kitchen Cup'),n=cupPath.length
function lapWith(bend){
 const c=new Crawler(height,model),lap=new Lap(cup,STEP),rows=[],times=[],gap=i=>hypot(cupPath[i].x-c.p.x,cupPath[i].z-c.p.z)
 c.reset(cup.start.x,cup.start.z,cup.start.a)
 let at=cupPath.reduce((b,_,i)=>gap(i)<gap(b)?i:b,0),off=0,low=1
 for(let i=0;i<120/STEP&&times.length<2;i++){
  for(let j=0;j<30&&gap((at+1)%n)<=gap(at);j++)at=(at+1)%n
  const v=hypot(c.v.x,c.v.z),q=cupPath[(at+Math.round((2.2+v*.3)/.4))%n]
  const ahead=k=>cupPath[(at+Math.round(k/.4))%n],turning=max(...[2,5,8,11].map(k=>{const a=ahead(k),b=ahead(k+2);return Math.abs(atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz))/2}))
  const want=turning>.02?bend/Math.sqrt(turning/.07):99
  const steer=clamp(2.4*sin(atan2(c.p.x-q.x,c.p.z-q.z)-c.yaw),-1,1),gas=v>want+1.5?-.3:v>want?.2:1
  c.step(gas,steer);off=max(off,gap(at));low=min(low,1-2*(c.q.x**2+c.q.z**2))
  if(i%3===2)rows.push(row((i+1)*STEP,c,[gas,steer,0,0,0]))
  if(lap.step(c)==='finish')times.push(r(lap.finished.time))
 }
 return {bend,times,off:r(off),upright:r(low),rows}
}
const laps=[9,10.5,12,13.5,15,99].map(lapWith)
const best=laps.filter(l=>l.times.length===2&&l.off<2.6&&l.upright>.4).sort((a,b)=>a.times[1]-b.times[1])[0]??laps[0]
const {drive,corners,inertia,mass,massDrop,droop,bump,spring,radius,width,wheelbase,track,shell,handling,slide,rally,road,air,offset}=model
const top=rows=>max(...rows.map(x=>x[13])),at90=rows=>rows.find(x=>x[13]>=.9*top(rows))[0]
const end=(rows,k)=>rows.at(-1)[k],circle=rows=>r(rows.at(-1)[13]/Math.abs(rows.at(-1)[16]))
const summary={topSpeed:top(tests.launch),to90:at90(tests.launch),brakeDistance:r(hypot(end(tests.brake,6)-tests.brake[0][6],end(tests.brake,8)-tests.brake[0][8])),
 radiusFull:circle(tests.turn_full),speedInTurn:end(tests.turn_full,13),radiusDrift:circle(tests.drift_tap),driftSlip:end(tests.drift_tap,15),driftSpeed:end(tests.drift_tap,13),
 laps:laps.map(({rows,...l})=>l)}
fs.writeFileSync(out,JSON.stringify({id,step:STEP,columns,model:{drive,corners,inertia,mass,massDrop,droop,bump,spring,radius,width,wheelbase,track,shell,handling,slide,rally,road,air,offset,response:model.pick.response},
 path:cupPath.map(p=>[p.x,p.z,p.dx,p.dz].map(r)),length:cupLength,start:cup.start,summary,tests,lap:best}))
console.log(out,(fs.statSync(out).size/1e6).toFixed(1)+' MB');console.log(JSON.stringify(summary,null,1))
