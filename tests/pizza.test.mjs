// The dinner table beside the Kitchen counter and the Pizza Run on it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {surface,offTable,cupLength,kitchenCovers} from '../ridgeline/app/tabletop.js'
import {table,tourPath,tourLength,tourAt,tourStarts,tourGap,tablePosts,tableHeight,cheese,grater,mill,mound,moundTop,moundWave,sheetTop,standing,ROAD} from '../ridgeline/app/pizzeria.js'
import {solids,solidField,debris} from '../ridgeline/app/props.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {vehicles,racer} from '../ridgeline/app/models.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {tune} from '../ridgeline/app/tuning.js'
const {abs,hypot,atan2,sin,max,min}=Math
const height=surface(()=>0,undefined,true),posts=solids(1,(x,z)=>offTable(x,z)?-30:height(x,z,-Infinity)),field=solidField(posts.filter(p=>!p.low))
const fleet=vehicles.filter(m=>m.wheelbase&&!['heli','plane'].includes(m.body))

test('the Pizza Run is a little longer than the Kitchen Cup and lies on the table',()=>{
 assert.ok(tourLength>cupLength*1.1&&tourLength<cupLength*1.35,String(tourLength))
 for(const {x,z} of tourPath)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])assert.ok(x+a*ROAD.half>table.x0&&!offTable(x+a*ROAD.half,z+b*ROAD.half,.5))
})
test('counter and table meet without a gap or a step',()=>{
 for(let z=table.z0+1;z<98;z+=1)for(let x=59.4;x<60.7;x+=.1){assert.ok(!offTable(x,z,.55),x+' '+z);assert.ok(abs(height(x,z))<.01||x<60,x+' '+z+' '+height(x,z))}
 assert.ok(offTable(61,table.z0-1)&&offTable(161,0)&&offTable(100,100)&&offTable(-61,0)&&offTable(60.2,-116))
})
test('nothing solid stands on the road, and the tunnel is open',()=>{
 for(const o of posts)if(o.x>table.x0&&o.y0<4){const at=tourAt(o.x,o.z);if(at)assert.ok(abs(at.off)>ROAD.half+o.r+.1,JSON.stringify(o)+at.off)}
 assert.equal(height(grater.x,grater.z,1),tableHeight(grater.x,grater.z))
 assert.ok(kitchenCovers.roof(grater.x,grater.z,1)>7)
 for(const [id,x,z] of standing)assert.ok(tourGap(x,z)>ROAD.half+1.5,id)
 for(const o of debris[1])if(!(o.y< -4)&&o.x>table.x0+2&&o.kind!=='flag')assert.ok(tourGap(o.x,o.z)>ROAD.half+.6,o.kind)
})
export function lap(model,gas,steer=2.2){
 const rig=new (driverOf(model))(height,model),[,{x,z,a}]=tourStarts[0],path=tourPath.filter((p,i)=>i%2===0)
 rig.reset(x,z,a)
 let i=2,off=0,k=0,tilt=1
 for(;k<40000&&i<path.length;k++){
   const p=path[(i+2)%path.length],e=atan2(rig.p.x-p.x,rig.p.z-p.z)-rig.yaw
   rig.step(gas,max(-1,min(1,steer*sin(e))),false,false);field.bump(rig)
   const at=tourAt(rig.p.x,rig.p.z);off=max(off,abs(at?.off??99));tilt=min(tilt,1-2*(rig.q.x**2+rig.q.z**2))
   while(i<path.length&&hypot(path[i].x-rig.p.x,path[i].z-rig.p.z)<3.4)i++
 }
 return {done:i>=path.length,time:k/180,off,tilt,at:tourPath[min(i*2,tourPath.length-1)].distance}
}

if(!process.env.TRY)for(const m of fleet)test(m.id+' drives a lap of the Pizza Run',()=>{
 const r=lap(tune(m,[]),.56)
 assert.ok(r.done&&r.off<ROAD.half-.5&&r.tilt>.4,JSON.stringify(r))
})

for(const gas of [.56,.8,1])test('the Apex flies off the cheese at '+gas+' and lands on its wheels',()=>{
 const rig=new Crawler(height,racer),[,{x,z,a}]=tourStarts[0];rig.reset(x,z,a)
 let air=0,longest=0
 for(let i=0;i<1800&&rig.p.z>4;i++){
   rig.step(gas,0);field.bump(rig);assert.ok(1-2*(rig.q.x**2+rig.q.z**2)>.5,'tilted')
   air=rig.wheels.every(w=>!w.load)?air+1:0;longest=max(longest,air)
 }
 assert.ok(rig.p.z<=4&&abs(rig.p.x-x)<1&&longest>30,JSON.stringify({p:rig.p,longest}))
})

// Straight over something at a steady throttle. Returns the greatest height, and whether it came across upright.
function across(model,x,z,a,far,gas){
 const rig=new (driverOf(model))(height,model);rig.reset(x,z,a)
 let top=0,tilt=1
 for(let i=0;i<180*14;i++){
   const v=(x-rig.p.x)*sin(a)+(z-rig.p.z)*Math.cos(a),u=(rig.p.x-x)*Math.cos(a)-(rig.p.z-z)*sin(a)
   if(v>far)return {done:true,top,tilt,v}
   rig.step(gas*(hypot(rig.v.x,rig.v.z)<4?1:.3),max(-1,min(1,2.2*sin(atan2(u,2.5)+a-rig.yaw))),false,false);field.bump(rig)
   top=max(top,rig.p.y);tilt=min(tilt,1-2*(rig.q.x**2+rig.q.z**2))
 }
 return {done:false,top,tilt,x:rig.p.x,z:rig.p.z}
}
for(const m of fleet)test(m.id+' drives over the pasta machine and the heap of flour',()=>{
 const model=tune(m,[]),long=mill.long*mill.k,from=long+2.6
 for(const s of [0,Math.PI])for(const off of [-.6,.6]){
   const a=mill.turn+s,x=mill.x+sin(a)*from+Math.cos(a)*off,z=mill.z+Math.cos(a)*from-sin(a)*off,r=across(model,x,z,a,2*long+3,.8)
   assert.ok(r.done&&r.tilt>.5&&r.top>sheetTop(0)*mill.k,'sheet '+s+' '+off+' '+JSON.stringify(r))
 }
 for(const a of [Math.PI/2,-.4+Math.PI]){
   const r=across(model,mound.x+sin(a)*8.2,mound.z+Math.cos(a)*8.2,a,15.5,.8)
   assert.ok(r.done&&r.tilt>.3&&r.top>1.2,'flour '+a+' '+JSON.stringify(r))
 }
})
test('flour is solid in the shape it is drawn in, and the sheet is open underneath',()=>{
 for(let a=0;a<6.2;a+=.3)for(const r of [2.2,3,4,5,5.8]){const w=moundWave(a,r)*r*mound.k;assert.ok(abs(height(mound.x+w*Math.cos(a),mound.z+w*sin(a))-moundTop(a,r)*mound.k)<.03,a+' '+r)}
 const x=mill.x+sin(mill.turn)*2.6*mill.k,z=mill.z+Math.cos(mill.turn)*2.6*mill.k
 assert.ok(height(x,z,.5)<.01&&height(x,z,4)>3)
 for(const o of debris[1])if(o.x>table.x0&&o.kind!=='flag'){const u=o.x-mill.x,w=o.z-mill.z;assert.ok(hypot(o.x-mound.x,o.z-mound.z)>5,o.kind);assert.ok(abs(u*Math.cos(mill.turn)-w*sin(mill.turn))>mill.half*mill.k+.5||abs(u*sin(mill.turn)+w*Math.cos(mill.turn))>mill.long*mill.k+.5,o.kind+' on the sheet')}
})
