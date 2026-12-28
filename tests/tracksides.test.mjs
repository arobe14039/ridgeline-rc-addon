// The toy car track in the Playroom: its rails stop a low car from both sides,
// and the gates let every vehicle on and off.
import test from 'node:test'
import assert from 'node:assert/strict'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {solids} from '../ridgeline/app/props.js'
import {ways,segments,lane,rail,deck,playHeight,guard,deckAt,hit,floorAt,offRoom} from '../ridgeline/app/playroom.js'
const {hypot,PI,atan2,abs,sin,cos,round}=Math
const build=(height,model)=>new (driverOf(model))(height,model)
const K=lane/2+rail,land=vehicles.filter(m=>!m.retired&&!['heli','plane','biplane','paperplane','paper','balsa'].includes(m.body)),low=land.filter(m=>m.road)
const up=car=>1-2*(car.q.x**2+car.q.z**2)
const posts=solids(2,(x,z)=>playHeight(x,z,-1))
const free=(x,z,r=2)=>!offRoom(x,z,r)&&[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([u,v])=>floorAt(x+u,z+v,.5)<.02)&&!posts.some(p=>p.y0<1.5&&p.y1>.1&&hypot(p.x-x,p.z-z)<p.r+r)
const onTrack=car=>{deckAt(car.p.x,car.p.z,car.p.y,0);return !!hit.seg&&abs(car.p.y-hit.h)<1.2}
// Flat stretches with open floor beside them, spread over the whole track.
const spots=[]
for(const s of segments)for(const side of [-1,1]){
 if(s.y>deck+.01||abs(s.bank)>.8||s.half>lane/2+.01||s.way)continue
 const at=u=>[s.x-s.dz*side*u,s.z+s.dx*side*u]
 if(spots.every(o=>hypot(o.s.x-s.x,o.s.z-s.z)>14||o.side!==side)&&[4.5,6,7.5].every(u=>free(...at(u))&&deckAt(...at(u),1)===-Infinity)&&[2,4,6,8,10,12].every(u=>free(at(5)[0]+s.dx*u,at(5)[1]+s.dz*u,1.2))&&ways.every(g=>hypot(g.x-s.x,g.z-s.z)>14))spots.push({s,side,at})
}

test('from outside, the rails keep every low car off the track',()=>{
 assert.ok(low.length>4&&spots.length>12,low.length+' cars, '+spots.length+' places')
 for(const model of low)for(const [i,{s,side,at}] of spots.entries()){
   const car=build(playHeight,tune(model,[])),[x,z]=at(6.5),aim=[PI/2,.9,.35][i%3],[ix,iz]=[s.dz*side,-s.dx*side]
   const dx=ix*sin(aim)+s.dx*cos(aim),dz=iz*sin(aim)+s.dz*cos(aim)
   car.reset(x,z,atan2(-dx,-dz));car.v.set(dx*8,0,dz*8);car.drive=8
   let touched=false
   for(let k=0;k<1/STEP;k++){
     car.step(1,0);guard(car,STEP)
     if(!offRoom(car.p.x,car.p.z,3))assert.ok(!onTrack(car),`${model.id} got in at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, aim ${aim}`)
     touched||=abs((car.p.x-s.x)*-s.dz+(car.p.z-s.z)*s.dx)<K+2
     if(hypot(car.p.x-s.x,car.p.z-s.z)>9)break
   }
   assert.ok(touched||aim<PI/2,model.id+' reaches the rail at '+s.x+', '+s.z)
   assert.ok(up(car)>.5,`${model.id} stays on its wheels at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, side ${side}, aim ${aim}: ${up(car).toFixed(2)}`)
 }
})
test('every vehicle crosses the track at every gate, both ways',()=>{
 for(const model of land)for(const g of ways)for(const side of [-1,1]){
   const car=build(playHeight,tune(model,[])),dx=g.dz*side,dz=-g.dx*side
   car.reset(g.x-dx*7,g.z-dz*7,atan2(-dx,-dz))
   let far=-7,on=false
   for(let k=0;k<4/STEP&&far<6;k++){car.step(.6,0);guard(car,STEP);far=(car.p.x-g.x)*dx+(car.p.z-g.z)*dz;on||=onTrack(car)}
   assert.ok(on&&far>=6,`${model.id} at gate ${g.x}, ${g.z}: ${far.toFixed(1)}`)
 }
})
test('a car on the track leaves it at a gate',()=>{
 for(const model of low)for(const g of ways)for(const side of [-1,1]){
   const car=build(playHeight,tune(model,[]))
   car.reset(g.x-g.dx*7,g.z-g.dz*7,atan2(-g.dx,-g.dz))
   let lat=0
   for(let k=0;k<8/STEP&&abs(lat)<K+1.2;k++){
     const along=(car.p.x-g.x)*g.dx+(car.p.z-g.z)*g.dz;lat=(car.p.z-g.z)*g.dx-(car.p.x-g.x)*g.dz
     // Slow, then turn for the gap.
     const [tx,tz]=along<-2.5?[g.x,g.z]:[g.x-g.dz*side*8+g.dx*1.2,g.z+g.dx*side*8+g.dz*1.2]
     let turn=atan2(car.p.x-tx,car.p.z-tz)-car.yaw;turn=atan2(sin(turn),cos(turn))
     car.step(car.v.length()>3?0:.5,Math.max(-1,Math.min(1,turn*2.5)));guard(car,STEP)
   }
   assert.ok(lat*side>=K+1.2,`${model.id} at gate ${g.x}, ${g.z}, side ${side}: ${lat.toFixed(1)}`)
 }
})
test('no part of the floor is closed off for a low car',()=>{
 const N=1,open=new Map(),key=(i,j)=>i*1000+j
 for(let i=-137;i<=137;i++)for(let j=-125;j<=125;j++){
   if(offRoom(i,j,1)||floorAt(i,j,.5)>.6)continue
   // The rails of a deck too low to pass under.
   let shut=false
   for(const lat of [0]){deckAt(i,j,1,rail+.5);const s=hit.seg;if(s&&!s.way&&hit.h<1.6&&abs(hit.lat)>s.half-.6)shut=true}
   if(!shut)open.set(key(i,j),[i,j])
 }
 const parts=[]
 while(open.size){
   const [first]=open.values(),list=[first];open.delete(key(...first))
   for(const [i,j] of list)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=key(i+a,j+b);if(open.has(k)){list.push(open.get(k));open.delete(k)}}
   parts.push(list)
 }
 parts.sort((a,b)=>b.length-a.length)
 const shut=parts.slice(1).filter(l=>l.length>60)
 assert.equal(shut.length,0,shut.map(l=>l.length+' around '+l[l.length>>1]).join('; '))
})
