// The solid parts of the Kitchen's courses that move: lazy Susan, mixing bowl, seesaw, Cutlery Tray and The Big Chill's food.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {surface,paperHeight,terrainPatches} from '../ridgeline/app/tabletop.js'
import {openSolid,holdInRoom} from '../ridgeline/app/roomsolid.js'
import {partTop,partRoof,partFlow,holdParts,moveParts} from '../ridgeline/app/roomparts.js'
import {openParts,moving,placeOf,places} from '../ridgeline/app/moverparts.js'
import {place,slots} from '../ridgeline/app/movers.js'
import {outline} from '../ridgeline/app/props.js'
const file=n=>{const b=fs.readFileSync(new URL('../ridgeline/app/'+n,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const {abs,hypot,atan2,sin,cos,PI,max,min}=Math
openSolid(file('kitchen-solid.bin'))
{const b=file('kitchen-room-movers.bin'),n=new DataView(b).getUint32(0,true);openParts({buffer:b,at:4+n,models:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))).models})}
const ground=surface(paperHeight([]),terrainPatches()),CARS=['tall-order','fernowl-71'].map(id=>vehicles.find(v=>v.id===id))
const of=n=>moving.find(o=>o.n===n)
// Drives for `long` seconds. `way(q,t)`: [throttle, place to steer for].
function drive(v,x,z,yaw,long,way,y){
 const q=new Crawler(ground,roamTune(tune(v,[])));q.reset(x,z,yaw);if(y!==undefined)q.p.y=y;let hard=0,high=-1e9
 for(let t=0;t<long;t+=STEP){moveParts(STEP,[q],t);const [gas,to]=way(q,t);let e=to?atan2(q.p.x-to[0],q.p.z-to[1])-q.yaw:0;e=atan2(sin(e),cos(e))
  q.step(gas,max(-1,min(1,e*2.6)),false,false,undefined,0,0);const b=outline(q.model);hard=max(hard,holdInRoom(q,b),holdParts(q,b));high=max(high,q.p.y);assert([q.p.x,q.p.y,q.p.z,q.v.x].every(Number.isFinite),v.id)}
 return {q,hard,high}
}
test('every part has a model, and its solid shape lies where it is drawn',()=>{
 const names=new Set(slots.map(s=>s.n)),m=[]
 for(const time of [0,1.3,777.7]){moveParts(STEP,[],time)
  for(const o of moving){assert(names.has(o.n));if(!o.map)continue
   // A point of the drawn shape, taken through the picture's own matrix, is on the solid surface.
   const M=o.map;let k=-1,best=1e9;for(let i=0;i<M.w*M.d;i++)if(M.top[i]!==-32768){const x=M.x0+(i%M.w+.5)*M.step,z=M.z0+(Math.floor(i/M.w)+.5)*M.step,e=hypot(x-M.w*M.step*.2-M.x0-M.w*M.step/2,z-M.z0-M.d*M.step/2);if(e<best){best=e;k=i}}
   const x=M.x0+(k%M.w+.5)*M.step,z=M.z0+(Math.floor(k/M.w)+.5)*M.step,y=M.top[k]/100;placeOf(o,place,m)
   const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];assert(partTop(X,Z,Y+.3)>Y-.35,o.n+' '+[X,Y,Z,partTop(X,Z,Y+.3)])}}
})
test('the lazy Susan carries a parked car round',()=>{
 const o=of('susan');for(const v of CARS){const {q}=drive(v,o.at[0]+4.2,o.at[2]+2.4,0,8,()=>[0],-26),turn=atan2(-(q.p.z-o.at[2]),q.p.x-o.at[0])+atan2(2.4,4.2);assert(abs(hypot(q.p.x-o.at[0],q.p.z-o.at[2])-4.84)<1.5);assert(turn>1.5&&turn<2.9)}
})
test('the paddles in the mixing bowl push a parked car',()=>{
 const o=of('mix_out');for(const v of CARS){const {q,hard}=drive(v,o.at[0]+6,o.at[2],0,12,()=>[0],-26.5);assert(hypot(q.p.x-o.at[0]-6,q.p.z-o.at[2])>1);assert(q.p.y<-24)}
})
test('the seesaw tips under a car that drives over it',()=>{
 const o=of('seesaw');for(const v of CARS){o.angle=o.limit;o.rate=0;const side=o.a>0?-1:1;let lo=9,hi=-9;const r=drive(v,o.at[0]-16,o.at[2],-PI/2,9,(q)=>{lo=min(lo,o.angle);hi=max(hi,o.angle);return [hypot(q.v.x,q.v.z)>7?0:1,[q.p.x+6,o.at[2]]]},-27);
  assert(r.high>o.at[1]-.5&&r.q.p.x>o.at[0]+9);assert(hi-lo>o.limit)}
})
test('the sausages give way one by one under a car that climbs them',()=>{
 const row=moving.filter(o=>o.n==='sausage0'),a=row[0],z=a.at[2];for(const v of CARS){let deep=0;const {q,hard,high}=drive(v,a.at[0]+.3,z,PI/2,7,q=>{for(const o of row)deep=min(deep,o.dy);return [hypot(q.v.x,q.v.z)>5||q.p.x<206?0:1,[q.p.x-5,z]]},a.at[1]+1);assert(deep<-.3&&high>row.at(-1).at[1]);for(let i=0;i<200;i++)moveParts(STEP,[],3);assert(row.every(o=>o.dy===0))}
})
const car=id=>vehicles.find(v=>v.id===id),up=q=>1-2*(q.q.x**2+q.q.z**2)
test('smaller offroad vehicles climb the food in The Big Chill',()=>{
 const row=moving.filter(o=>o.n==='sausage0'),a=row[0],z=a.at[2]
 for(const id of ['furrowby','thistlejack','brackenback','tussock-500']){
  const pile=[3,4.5].map(pace=>drive(car(id),227.8,-178,0,9,q=>[q.p.z<-186?0:max(0,min(1,(pace+q.v.z)*1.4+.3)),[227.8,q.p.z-4]],-20).q.p.z);assert(min(...pile)<-184.5,id+' stops at the asparagus: '+pile)
  const r=drive(car(id),a.at[0]+2.6,z,PI/2,7,q=>[q.p.x<212?0:max(0,min(1,(3+q.v.x)*1.4+.3)),[q.p.x-5,z]],a.at[1]+1);assert(r.q.p.x<214,id+' stops at the sausages: '+r.q.p.x)}
})
test('a steep slope of pasta does not stop a long nose',()=>{
 for(const id of ['dust-baron','tall-order'])for(const pace of [2,4]){const {q}=drive(car(id),-84.7,-70.5,PI,8,q=>[max(-.4,min(1,(q.p.z>-58?0:pace-q.v.z)*1.2+.3)),[-84.7,q.p.z+5]],-22);assert(q.p.z>-60,id+' stops in Noodle Canyon at '+q.p.z)}
})
test('big tires do not climb a wall or a jar and turn the truck over',()=>{
 for(const id of ['tall-order','cragjack']){for(const [x,z,yaw] of [[76,105,PI/2],[60,104,-PI/2]]){const {q}=drive(car(id),x,z,yaw,3,q=>[max(0,min(1,(8-hypot(q.v.x,q.v.z))*.8))],-27);assert(up(q)>.7,id+' at '+[x,z])}
  const o=of('susan');for(const pace of [4,7]){let low=1;drive(car(id),o.at[0],o.at[2]+16,0,6,q=>{low=min(low,up(q));return [max(0,min(1,(pace-hypot(q.v.x,q.v.z))*.8+.1)),[o.at[0],o.at[2]]]},-27);assert(low>.3,id+' at the jars')}}
})
test('a table leg or a pole stops a vehicle and does not throw it into the air',()=>{
 // A leg by the foot of the way up the boxes, met a little off its middle each time.
 const dx=-.6,dz=.8;for(const id of ['tall-order','cragjack','apex-27','furrowby'])for(const off of [-.6,0,.6]){
  const r=drive(car(id),141-dx*6+dz*off,113.5-dz*6-dx*off,atan2(-dx,-dz),2.5,q=>[max(0,min(1,(8-hypot(q.v.x,q.v.z))*.8))],-27.2);assert(r.high<-26.3&&up(r.q)>.7,id+' at '+off+' rises to '+r.high.toFixed(1))}
})
test('wheels do not climb a wall that the vehicle scrapes along',()=>{
 for(const [x,z,yaw] of [[-28.8,-122.2,3.78],[195.6,-21.3,2.12],[-102.7,-28.2,1.06]]){const {q}=drive(car('tall-order'),x,z,yaw,3.2,q=>[hypot(q.v.x,q.v.z)<8?.8:0],-27.3);assert(up(q)>.7,'rolled at '+[q.p.x,q.p.z].map(Math.round))}
})
test('boats and the toy train wait for a parked car, and catch up when it has gone',{skip:!places.camp},()=>{
 const model=tune(CARS[0],[]),rig=(x,y,z)=>({p:{x,y,z},v:{x:0,y:0,z:0},q:{x:0,y:0,z:0,w:1},omega:{x:0,y:0,z:0},yaw:0,model})
 for(const n of ['boat0','toytrain']){const o=of(n),far=rig(o.at[0]+25,o.at[1],o.at[2]);let t=0;const run=(r,s)=>{for(const e=t+s;t<e;t+=STEP)moveParts(STEP,[r],t)};run(far,1)
  const a=o.A+(o.r<7?1.6:1.2),r=rig(o.at[0]+cos(a)*o.r,o.at[1]+.9,o.at[2]+sin(a)*o.r);run(r,60);assert(o.pace===0,n);const A=o.A;run(r,5);assert(o.A===A)
  assert(!holdParts(r,outline(model)),n+' stands clear of it');run(far,60);const want=o.phase*2*PI+t*o.rate;assert(abs(Math.sin((o.A-want)/2))<.03,n+' '+(o.A-want))}
})
test('asking for the ground stays cheap',()=>{
 const o=of('fish');let n=0;const t=performance.now();for(let i=0;i<2e5;i++){n+=partTop(o.at[0]+(i%14)-7,o.at[2],o.at[1]+1)>-1e9;partRoof(o.at[0],o.at[2],o.at[1]-3)}const each=(performance.now()-t)/2e5;assert(each<.02&&n)
})
