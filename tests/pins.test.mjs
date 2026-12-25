import test from 'node:test'
import assert from 'node:assert/strict'
import {arrange,ICON,TALL,placeDriver} from '../ridgeline/app/pins.js'
import {distanceText,toggleSpeedUnit} from '../ridgeline/app/units.js'
const spot=(x,y,d,open)=>({x,y,d,width:140,open})
const box=s=>{const w=s.named?s.width:ICON;return [s.x-w/2,s.y-s.lift-TALL,s.x+w/2,s.y-s.lift]}
const hits=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
test('pins with room show their names',()=>{
 const list=arrange([spot(200,300,50),spot(600,300,90)],1280,720)
 assert.ok(list.every(s=>s.shown&&s.named&&s.lift===0))
})
test('crowded pins never cover each other and the nearest keeps its name',()=>{
 const list=arrange([spot(410,300,90),spot(400,300,40),spot(420,305,120),spot(480,296,70)],1280,720)
 assert.ok(list.every(s=>s.shown))
 assert.deepEqual(list.map(s=>s.named),[false,true,false,false])
 const boxes=list.map(box)
 boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>assert.ok(!hits(a,b))))
})
test('pins keep clear of buttons and the edges of the screen',()=>{
 const button={l:300,t:200,r:500,b:320}
 const [under,beside,edge,out]=arrange([spot(400,310,10),spot(560,310,20),spot(40,300,30),spot(-5,300,40)],1280,720,[button])
 assert.ok(!under.shown||!hits(box(under),[300,200,500,320]))
 assert.deepEqual([beside.shown,beside.named],[true,false])
 assert.deepEqual([edge.shown,edge.named],[true,false])
 assert.equal(out.shown,false)
})
test('phones limit the names, and a name showing already needs less room',()=>{
 const wide=()=>[spot(100,300,1),spot(300,300,2),spot(500,300,3)]
 assert.deepEqual(arrange(wide(),800,390,[],2).map(s=>s.named),[true,true,false])
 assert.equal(arrange([spot(100,300,1),spot(248,300,2)],800,390)[1].named,false)
 assert.equal(arrange([spot(100,300,1),spot(248,300,2,true)],800,390)[1].named,true)
})
test('distances follow the speed unit and its scale',()=>{
 assert.equal(distanceText(100),'165 ft')
 toggleSpeedUnit()
 assert.equal(distanceText(100),'50 m')
 toggleSpeedUnit()
})
test('driver labels stack at the screen edge and reserve space ahead of event pins',()=>{
 const occupied=[]
 const a=placeDriver(10,180,120,400,occupied),b=placeDriver(10,180,120,400,occupied)
 assert.ok(a.l>=0&&b.b<a.t)
 const event=arrange([spot(60,180,50)],400,300,occupied)[0]
 assert.ok(!event.shown||event.y-event.lift<=b.t)
 assert.equal(placeDriver(-20,180,120,400,occupied),null)
})
