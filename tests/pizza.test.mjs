// The dinner table beside the Kitchen counter and the Pizza Run on it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {surface,offTable,cupLength,kitchenCovers} from '../ridgeline/app/tabletop.js'
import {table,tourPath,tourLength,tourAt,tourStarts,tourGap,tablePosts,tableHeight,cheese,grater,standing,ROAD} from '../ridgeline/app/pizzeria.js'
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
 for(const o of debris[1])if(o.x>table.x0+2&&o.kind!=='flag')assert.ok(tourGap(o.x,o.z)>ROAD.half+.6,o.kind)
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
