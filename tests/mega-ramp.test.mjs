// The Big Dipper with the game's own ground, fences and falls: every land vehicle makes the lap and the way up.
import './room.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,fastTune} from '../ridgeline/app/tuning.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight,terrainPatches,offKitchen,offTable} from '../ridgeline/app/tabletop.js'
import {locate,point,line,HALF,LENGTH,TOP,UP,upPoint,upLength,molds,wings} from '../ridgeline/app/ramplayout.js'
import {ROOM_FLOOR,holdOnRamp,onRamp,bigDipper,guards} from '../ridgeline/app/megaramp.js'
import {outline} from '../ridgeline/app/props.js'
const {sin,cos,atan2,hypot,max,min,asin,abs,sign}=Math,clamp=(x,a,b)=>max(a,min(b,x)),whole=surface(paperHeight,terrainPatches(),true),ground=Object.assign((x,z,y=50,head)=>whole(x,z,y,head),whole)
export const land=vehicles.filter(v=>!v.retired&&['tall-order','fernowl-71'].includes(v.id))
const nose=new V(),right=new V()
function lap(v,{side=v.id==='tussock-500'?-4.5:0,from=1.5,seconds=130}={}){
 const p0=point(from,side),q=new Crawler(ground,fastTune(tune(v,[])));q.reset(p0.x,p0.z,Math.PI/2-p0.a);let at=from
 for(let t=0;t<seconds;t+=STEP){
   const l=locate(q.p.x,q.p.z);if(l&&abs(l.s-at)<45)at=l.s
   if(at>LENGTH-1)return {done:true,t}
   const sp=hypot(q.v.x,q.v.z),c=line.at(at+4+sp*.35),gx=c.x+sin(c.a)*side,gz=c.z-cos(c.a)*side
   let e=atan2(q.p.x-gx,q.p.z-gz)-q.yaw;e=atan2(sin(e),cos(e))
   nose.set(0,0,-1).applyQuaternion(q.q);const pitch=asin(clamp(nose.y,-1,1)),rate=q.omega.dot(right.set(1,0,0).applyQuaternion(q.q)),want=atan2(q.v.y-3,sp)
   q.step(1,clamp(e*2.6,-1,1),false,false,undefined,q.airTime>.1?clamp((max(-.6,want)-pitch)*2.5-rate*.6,-1,1):0,0)
   holdOnRamp(q,outline(q.model))
   if(offKitchen(q.p.x,q.p.z,q.p.y,.55))return {why:'off',at,y:q.p.y,w:l?.w}
 }
 return {why:'slow',at}
}
test('every land vehicle makes the lap',()=>{for(const v of land){const r=lap(v);console.log(v.id,JSON.stringify(r));assert.ok(r.done,v.id+' '+JSON.stringify(r))}})
test('every land vehicle gets up to the start from the counter',()=>{
 const P=Array.from({length:601},(_,i)=>upPoint(i/600*upLength,0))
 for(const v of land){
   const q=new Crawler(ground,fastTune(tune(v,[])));q.reset(UP.x,88,Math.PI);let t=0,up=false
   for(;t<60&&!up;t+=STEP){
     let i=0,d=1e9;P.forEach((p,k)=>{const n=hypot(p.x-q.p.x,p.z-q.p.z);if(n<d){d=n;i=k}})
     const sp=hypot(q.v.x,q.v.z),g=P[min(600,i+max(1,Math.round((4+sp*.35)/upLength*600)))];let e=atan2(q.p.x-g.x,q.p.z-g.z)-q.yaw;e=atan2(sin(e),cos(e))
     q.step(sp>(q.p.x<-30?13:18)?0:1,clamp(e*2.6,-1,1),false,false,undefined,0,0);holdOnRamp(q,outline(q.model));up=q.p.x>202&&q.p.y>TOP
     assert.ok(!offKitchen(q.p.x,q.p.z,q.p.y,.55),v.id+' fell at '+[q.p.x,q.p.y,q.p.z].map(n=>n.toFixed(1)))
   }
   assert.ok(up,v.id+' did not get up')
 }
})
test('the lane passes under the way up, and both hold',()=>{
 const p=upPoint(39,0),q=locate(p.x,p.z);assert.ok(q,'they do not cross at 39')
 const low=surfaceAt(q);assert.ok(ground(p.x,p.z,low+1)<low+.1);assert.ok(abs(ground(p.x,p.z,p.y+1)-p.y)<.05);assert.ok(ground.roof(p.x,p.z,low+1)<p.y&&ground.roof(p.x,p.z,low+1)>low+2)
})
const surfaceAt=q=>point(q.s,q.w).y
test('every restart of the trial stands on the ramp',()=>{
 for(const s of bigDipper.spots){assert.ok(abs(ground(s.x,s.z,s.y+1)-s.y)<.1,JSON.stringify(s));assert.ok(!offKitchen(s.x,s.z,s.y+.5,2))}
 for(const g of bigDipper.gates)assert.ok(abs(ground(g.x,g.z,g.y+1)-g.y)<.1)
})
test('the worktop rolls down to the lane without a step',()=>{
 for(const m of molds)for(let s=m.a+2;s<m.b-2;s+=6){
   const e=m.edge(s),[x,z]=m.rim(e),L=hypot(x-e[0],z-e[2]),dx=(x-e[0])/L,dz=(z-e[2])/L
   // The way up lies over it at one place.
   if(z>94&&x<-49&&x>-60)continue
   let was=null
   for(let u=.2;u<L+1;u+=.1){const [X,Z]=[e[0]+dx*u,e[2]+dz*u],h=ground(X,Z,(was??e[1])+1);if(was!==null)assert.ok(abs(h-was)<.17,m.id+' '+[s,u,was,h].map(n=>n.toFixed(2)));was=h;assert.ok(!offKitchen(X,Z,h,.55),'on the map '+[s,u])}
 }
})
test('every land vehicle drives from the counter to the lane and back over it',()=>{
 let tried=0
 for(const m of molds)for(let s=m.a+20;s<m.b-10;s+=13)for(const down of [true,false]){
   const v=land[tried%land.length],e=m.edge(s),[x,z]=m.rim(e),L=hypot(x-e[0],z-e[2]),d=[(x-e[0])/L,(z-e[2])/L]
   if(z>94&&x<-46&&x>-60)continue
   const a=down?L+4:-4,b=down?-3:L+3,at=u=>[e[0]+d[0]*u,e[2]+d[1]*u],p=at(a),n=at(b),q=new Crawler(ground,fastTune(tune(v,[])));if(ground(...p,1)<-20)continue
   // Not where a tin or a jar stands on the counter.
   if([...Array(13)].some((_,i)=>[-2,0,2].some(k=>{const [X,Z]=at(L-1+i*.5);return abs(ground(X+d[1]*k,Z-d[0]*k,1))>.2})))continue
   q.reset(p[0],p[1],atan2(p[0]-n[0],p[1]-n[1]));let done=false
   for(let t=0;t<20&&!done;t+=STEP){const u=(q.p.x-e[0])*d[0]+(q.p.z-e[2])*d[1];done=down?u<b+1:u>b-1;const g=at(u+(b>a?5:-5));let w=atan2(q.p.x-g[0],q.p.z-g[1])-q.yaw;w=atan2(sin(w),cos(w));q.step(hypot(q.v.x,q.v.z)>11?0:1,clamp(w*2.6,-1,1),false,false,undefined,0,0);holdOnRamp(q,outline(q.model));if(!done)assert.ok(!offKitchen(q.p.x,q.p.z,q.p.y,.55),[v.id,s,down,u].join())}
   tried++;assert.ok(done,v.id+' at '+s+(down?' down':' up'))
 }
 console.log(tried,'drives');assert.ok(tried>20)
})
test('every land vehicle drives from the lane to the worktops along the walls and back',()=>{
 for(const g of wings)land.forEach((v,i)=>{for(const down of [true,false]){
   const s=g.a+2+i*7%(g.b-g.a-3),e=g.at(s,0),[x,,z]=g.at(s,1),L=hypot(x-e[0],z-e[2]),d=[(x-e[0])/L,(z-e[2])/L],at=u=>[e[0]+d[0]*u,e[2]+d[1]*u],a=down?L+4:-4,b=down?-3:L+4,p=at(a),n=at(b),q=new Crawler(ground,fastTune(tune(v,[])))
   q.reset(p[0],p[1],atan2(p[0]-n[0],p[1]-n[1]));let done=false,u
   for(let t=0;t<20&&!done;t+=STEP){u=(q.p.x-e[0])*d[0]+(q.p.z-e[2])*d[1];done=down?u<b+1:u>b-1;const m=at(u+(b>a?5:-5));let w=atan2(q.p.x-m[0],q.p.z-m[1])-q.yaw;w=atan2(sin(w),cos(w));q.step(hypot(q.v.x,q.v.z)>11?0:1,clamp(w*2.6,-1,1),false,false,undefined,0,0);holdOnRamp(q,outline(q.model));assert.ok(!offKitchen(q.p.x,q.p.z,q.p.y,.55),v.id+' off at '+u)}
   assert.ok(done,[g.id,v.id,s.toFixed(0),down?'to the lane':'to the wall',u.toFixed(1)].join())
 }})
})
test('a wide landing beside the lane is still on the course, a real fall is not',()=>{
 for(let s=5;s<LENGTH;s+=5)for(const w of [-12,12]){
   // Beside the lane at its own height and above it: time to come back.
   const c=point(s,0),e=point(s,sign(w)*HALF),k=(abs(w)-HALF)/HALF;if(c.y===null||e.y===null)continue   // over a gap
   const x=e.x+(e.x-c.x)*k,z=e.z+(e.z-c.z)*k
   assert.ok(!offKitchen(x,z,c.y+1,.55),'level '+[s,w]);assert.ok(!offKitchen(x,z,c.y+8,.55),'in the air '+[s,w])
 }
})
test('the whole room is on the map, only its walls end it',()=>{
 for(const [x,z,y] of [[-75,60,0],[100,100,0],[100,100,-28],[-130,60,-20],[225,0,63]])assert.ok(!offKitchen(x,z,y,.55),[x,z,y].join())
 for(const [x,z,y] of [[-143,0,0],[243,0,0],[0,-198,0],[0,182,0],[0,140,-31]])assert.ok(offKitchen(x,z,y),[x,z,y].join())
 assert.ok(guards.length>100)
})
