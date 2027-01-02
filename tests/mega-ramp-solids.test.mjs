// What stands round the Big Dipper is solid as drawn, leaves the lane free, and planes and the helicopter fly
// and land there. tools/build-ramp-solids.mjs makes the discs.
import './room.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,fastTune} from '../ridgeline/app/tuning.js'
import {Vector3 as V,Quaternion as Q,Euler} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight,offTable} from '../ridgeline/app/tabletop.js'
import {point,bankRise,surface as lane,mid,line,locate,LENGTH,HALF,TOP,LOW,UP,upPoint,upLength,molds,gaps,DECK} from '../ridgeline/app/ramplayout.js'
import {rampTop,rampRoof,onRamp} from '../ridgeline/app/megaramp.js'
import {rampSolids} from '../ridgeline/app/megarampsolids.js'
import {outline,overlap,solids,solidField} from '../ridgeline/app/props.js'
import {soar,launch,crash,flight,GEAR} from '../ridgeline/app/wings.js'
import {airGround,zones,rings,flightPath} from '../ridgeline/app/rings.js'
import {fly} from '../ridgeline/app/flight.js'
const {sin,cos,atan2,hypot,max,min,abs,PI}=Math,STEP=1/180,whole=surface(paperHeight),ground=Object.assign((x,z,y=50,head)=>whole(x,z,y,head),whole),air=airGround(1,ground),field=solidField(rampSolids),zone=zones[1]
const planes=vehicles.filter(v=>v.body==='plane').map(v=>tune(v,[0,0,0])),heli=vehicles.find(v=>v.body==='heli')
const craft=model=>({p:new V(),v:new V(),q:new Q(),omega:new V(),height:air,model,yaw:0,steer:0,wheels:Array(4).fill({length:.3})})

test('the list is small and stands in the room',()=>{
 console.log(rampSolids.length,'discs')
 assert.ok(rampSolids.length>3000&&rampSolids.length<12000)
 assert.ok(readFileSync(new URL('../ridgeline/app/megarampsolids.js',import.meta.url)).length<250000)
 for(const o of rampSolids)assert.ok(o.r>0&&o.y1>o.y0&&o.x>-142&&o.x<242&&o.z>-197&&o.z<181&&o.y0>=-28.1&&o.y1<=74,JSON.stringify(o))
 assert.equal(solids(1,()=>0).filter(o=>rampSolids.includes(o)).length,rampSolids.length)
})
// Every place a vehicle can be on the ramp: [x, z, height].
const places=[]
for(let s=0;s<=LENGTH;s+=.4)for(let w=-6.8;w<=6.8;w+=.4)if(lane(s,w)!==null&&mid(s,w)!==null){const p=point(s,w);places.push([p.x,p.z,p.y,'lane '+s.toFixed(1)+' '+w.toFixed(1),p.a])}
for(let u=0;u<=upLength;u+=.4)for(let w=-3;w<=3;w+=.4){const p=upPoint(u,w);places.push([p.x,p.z,p.y,'way up '+u.toFixed(1),p.a])}
for(let x=DECK.x0;x<=DECK.x1;x+=.4)for(let z=DECK.z0;z<=DECK.z1;z+=.4)places.push([x,z,TOP,'deck',0])
for(const m of molds)for(let s=m.a+.5;s<m.b;s+=1)for(let t=.02,n=m.wide(s);t<1;t+=1/n){const [x,y,z]=m.at(s,t);places.push([x,z,y,'worktop '+s,0])}
test('no disc reaches into the first two units above the ramp',()=>{
 for(const [x,z,y,name] of places)for(const o of field.near(x,z)??[])assert.ok((o.x-x)**2+(o.z-z)**2>o.r*o.r||o.y1<=y||o.y0>=y+2,name+' '+JSON.stringify(o))
})
test('no vehicle that stands on the lane touches one, whichever way it looks',()=>{
 const cars=['whirligust-88','furrowby','tall-order','baron'].map(id=>vehicles.find(v=>v.id===id)).filter(Boolean).map(v=>fastTune(tune(v,[])))
 for(const model of cars){
   const b=outline(model),rig={model,p:new V(),q:new Q(),yaw:0},wide=HALF-.02-b.w*cos(.25)-max(b.front,b.rear)*sin(.25)
   for(let s=1;s<LENGTH-1;s+=.5)for(const w of [-wide,-wide/2,0,wide/2,wide]){
     if(mid(s,w)===null)continue
     // As low as a wheel gets with its springs pushed halfway in.
     const p=point(s,w);rig.p.set(p.x,p.y+model.radius+model.droop*.5,p.z)
     for(const turn of [-.25,0,.25]){rig.yaw=PI/2-p.a+turn;for(const o of field.near(p.x,p.z)??[])assert.equal(overlap(rig,o.x,o.z,o.r,o.y0,o.y1),null,model.id+' at '+s+', '+w.toFixed(1)+' '+JSON.stringify(o))}
   }
 }
})
test('legs, the cake, the soup, signs and the crowd are there',()=>{
 const at=(x,z,y)=>(field.near(x,z)??[]).some(o=>hypot(o.x-x,o.z-z)<o.r+.3&&y>o.y0&&y<o.y1)
 for(const [name,...p] of [['tower leg',DECK.x0+.9,DECK.z0+.8,0],['cake',149.8,132.6,5],['top tier',149.8,132.6,16],['soup',65.4,130.7,-8],['rim of the pot',65.4+5.5,130.7,-1.4],['title',213.7,133.4,41],['arch',UP.x+4.35,97.6,4]])assert.ok(at(...p),name)
 // A vehicle cannot pass below the deck without touching a leg or a brace: along a trestle from end to end.
 let open=0,all=0
 for(let s=20;s<LENGTH-30;s+=1)if(mid(s)>0){const p=line.at(s);for(let y=-20;y<mid(s)-4;y+=3){all++;const rig={model:heli,p:new V(p.x,y,p.z),q:new Q(),yaw:PI/2-p.a};if(!(field.near(p.x,p.z)??[]).some(o=>overlap(rig,o.x,o.z,o.r,o.y0,o.y1)))open++}}
 console.log('open below the lane',open,'of',all);assert.ok(open>all*.4&&open<all,'neither a wall nor nothing')
})

// ---- Flying ----------------------------------------------------------------------------
test('Countertop Rings keeps its distance from the ramp and its lamps',()=>{
 const path=flightPath(rings.find(f=>f.course===1));let least=1e9
 for(const [x,y,z] of path){
   for(const o of rampSolids)least=min(least,hypot(max(0,hypot(o.x-x,o.z-z)-o.r),max(0,o.y0-y,y-o.y1)))
   for(let a=-20;a<=20;a++)for(let b=-20;b<=20;b++)assert.ok(rampTop(x+a,z+b)<.5)
 }
 console.log('nearest disc',least);assert.ok(least>20)
})
test('a plane is turned back before it reaches what hangs on the walls',()=>{
 for(const model of planes)for(const [x,z] of [[0,0],[-94,0],[60,-148],[204,-60],[60,141],[-94,-148],[204,141]])for(let a=-PI;a<PI;a+=PI/8){
   const s=craft(model);s.height=()=>-60;launch(s,{x,y:58,z,a},16)
   let held=0
   for(let i=0;i<14/STEP;i++){soar(s,STEP,{gas:1},zone);assert.ok(s.p.x>-119&&s.p.x<224&&s.p.z>-172&&s.p.z<160&&s.p.y<=zone.ceiling);if([zone.x0-zone.pad,zone.x1+zone.pad].includes(s.p.x)||[zone.z0-zone.pad,zone.z1+zone.pad].includes(s.p.z))held+=STEP}
   // Started in the corner itself, a fast plane needs a second to turn away.
   assert.ok(held<(x===204&&z===141?1.3:.8),model.id+' held at the wall for '+held.toFixed(2)+' from '+[x,z,a.toFixed(1)])
 }
})
test('a plane can follow the whole ramp',()=>{
 for(const model of planes){
   const s=craft(model),p=point(1,0);launch(s,{x:p.x,y:TOP+5,z:p.z,a:PI/2-p.a},13);let at=1,turned=0,t=0
   for(;at<LENGTH-14&&t<200;t+=STEP){
     const l=locate(s.p.x,s.p.z);if(l&&abs(l.s-at)<40)at=max(at,l.s)
     const c=line.at(min(LENGTH,at+(model.id==='paper-plane'?7:10)));let e=atan2(-(c.x-s.p.x),-(c.z-s.p.z))-atan2(-s.v.x,-s.v.z);e=atan2(sin(e),cos(e))
     let high=-99;for(let k=0;k<26;k+=2)high=max(high,mid(min(LENGTH,at+k))??-99)
     const right=new V(1,0,0).applyQuaternion(s.q),up=new V(0,1,0).applyQuaternion(s.q),bank=atan2(right.y,up.y),rise=high+5.5+max(bankRise(at,-HALF),bankRise(at+8,-HALF))-s.p.y
     const limb=max(-.7,min(.6,rise*.12))-s.v.y/max(5,s.v.length())
     soar(s,STEP,{gas:.1,steering:max(-1,min(1,(max(-.9,min(.9,e*1.7))-bank)*1.6)),pitch:max(-1,min(1,limb*1.3+abs(sin(bank))*.35))},zone)
     if(field.bump(s)>4)crash(s)
     if(s.guided)turned+=STEP
     assert.equal(s.wreck,0,model.id+' crashes at '+at.toFixed(0)+' '+s.p.toArray().map(n=>n.toFixed(1)))
   }
   console.log(model.id,'follows the ramp in',t.toFixed(0),'s, turned back',turned.toFixed(2),'s');assert.ok(at>=LENGTH-14,model.id+' got to '+at);assert.ok(turned<1.5)
 }
})
test('planes land on the ramp, break on its side and are lost on the floor',()=>{
 for(const model of planes){
   // The straight between the second gap and the first bank is level.
   const s=craft(model),p=point(222,0);launch(s,{x:p.x,y:p.y+3,z:p.z,a:PI/2-p.a},9)
   for(let i=0;i<9/STEP&&s.air&&!s.wreck;i++)soar(s,STEP,{gas:-1},zone)
   assert.ok(!s.air&&!s.wreck&&abs(s.p.y-LOW)<4,model.id+' did not land: '+s.p.toArray()+' '+s.wreck)
   // From the side, into the lane and into what is under it.
   const into=(s0,y,wants)=>{const q=point(s0,0),r=craft(model);launch(r,{x:q.x,y,z:q.z-14,a:PI},12);let hit=false;for(let i=0;i<1.6/STEP&&!hit;i++){soar(r,STEP,{gas:.3},{...zone,z1:200});r.p.y=y;r.v.y=0;hit=r.wreck>0||field.bump(r)>4}assert.equal(hit,wants,model.id+' at '+s0+', '+y)}
   into(43,point(43,0).y-.3,true);into(43,point(43,0).y+5,false)
   const lost=craft(model);launch(lost,{x:-75,y:-4,z:60,a:0},9);lost.q.setFromEuler(new Euler(-1.2,0,0));let low=0;for(let i=0;i<8/STEP&&!lost.crashed;i++){soar(lost,STEP,{gas:-1,pitch:-1},zone);low=min(low,lost.p.y)}
   assert.ok(low>-29.5,'through the floor to '+low)
 }
})
test('a plane comes down on the cake, not through it',()=>{
 for(const model of planes){const s=craft(model);s.p.set(149.8,21,132.6);s.v.set(0,-6,0);s.air=true;s.wreck=1.5;let low=99;for(let i=0;i<1.4/STEP;i++){soar(s,STEP,{},zone);low=min(low,s.p.y)}assert.ok(low>17,model.id+' got down to '+low)}
})
test('the helicopter lands on the deck, hovers under the way up and does not drop at an edge',()=>{
 const make=(x,y,z)=>({p:new V(x,y,z),v:new V(),q:new Q(),yaw:0,height:ground,model:heli})
 let h=make(214,TOP+8,145);for(let i=0;i<900;i++)fly(h,STEP,0,0,-1,0,false);assert.ok(abs(h.p.y-TOP-.85)<.05)
 const u=upPoint(39,0);h=make(u.x,LOW+3,u.z);for(let i=0;i<900;i++)fly(h,STEP,0,0,1,0,false)
 assert.ok(h.p.y<rampRoof(u.x,u.z,LOW+3)&&h.p.y>LOW+6,'under the way up at '+h.p.y)
 // Out over the first gap, high above the deck.
 h=make(214,TOP+20,141);h.yaw=PI/2;let last=h.p.y
 for(let i=0;i<12/STEP;i++){fly(h,STEP,1,0,.2,0,false);assert.ok(last-h.p.y<.2,'dropped '+(last-h.p.y)+' at '+h.p.x);last=h.p.y}
})
test('nothing on the counter changed: the ramp only meets it at its edge',()=>{
 for(let x=-58;x<=60;x+=2)for(let z=-108;z<=96;z+=2)if(!offTable(x,z)&&z>-105&&z<90&&!(x<-50&&z>-6&&z<15))assert.equal(rampTop(x,z),-Infinity,x+' '+z)
 assert.equal(ground(100,120),-28);assert.equal(air(100,120,0),-28);assert.ok(ground(-75,60)>-6)
})
