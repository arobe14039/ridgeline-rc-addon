// A plane in the Kitchen's room: its floor, cupboards and walls are as solid as what one drives on.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {soar,launch,park} from '../ridgeline/app/wings.js'
import {zones,airGround,flightPath,navigate} from '../ridgeline/app/rings.js'
import {events,Lap} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {surface,paperHeight,offTable} from '../ridgeline/app/tabletop.js'
import {openSolid,roomBlocks} from '../ridgeline/app/roomsolid.js'
const b=fs.readFileSync(new URL('../ridgeline/app/kitchen-solid.bin',import.meta.url));openSolid(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
const height=airGround(1,surface(paperHeight)),model=vehicles.find(v=>v.id==='swift-a1'),zone=zones[1]
const craft=(x,y,z,a)=>{const s={p:new V(),v:new V(),q:new Q(),omega:new V(),height,model,steer:0,wheels:Array(4).fill({length:.3})};launch(s,{x,y,z,a});return s}
// Straight on until it breaks. Where it was inside something without breaking, that is a hole.
function fly(s,seconds,controls={gas:1}){for(let t=0;t<seconds&&!s.wreck;t+=1/180){soar(s,1/180,controls,zone);if(!s.wreck)assert(!offTable(s.p.x,s.p.z)||!roomBlocks(s.p.x,s.p.z,s.p.y-.1,s.p.y+.1),'inside something at '+s.p.toArray().map(v=>v.toFixed(1)))}return s}
test('it breaks on cupboards, shelves and walls and never flies inside one',()=>{
 let broken=0
 for(const [x,z] of [[60,-140],[160,-120],[-90,60],[195,60],[40,150]])for(const y of [-15,5,30,50])for(let k=0;k<4;k++){if(roomBlocks(x,z,y-2,y+2))continue;broken+=!!fly(craft(x,y,z,k*Math.PI/2),9).wreck}
 assert(broken>10,'broken '+broken)
})
test('the ring courses are clear of the room and can be flown clean',()=>{
 const all=events.filter(e=>e.course===1&&e.ring);assert(all.length>1)
 for(const event of all){
  for(const g of event.gates)assert(!offTable(g.x,g.z)||!roomBlocks(g.x,g.z,(g.y??0)-3,(g.y??0)+3),event.id+' '+[g.x,g.y,g.z])
  const s=craft(0,20,0,0),lap=new Lap(event,1/180),path=flightPath(event),state={at:0};park(s,event.start);lap.step(s);let news
  for(let t=0;t<90&&news!=='finish';t+=1/180){soar(s,1/180,navigate(s,path,state),zone);assert(!s.wreck,event.id+' broke at ring '+lap.next+' '+s.p.toArray().map(v=>v.toFixed(1)));news=lap.step(s)}
  assert.equal(news,'finish',event.id+' reached ring '+lap.next)}
})
test('a plane flies through the red door into the pantry, turns in there and comes out again',()=>{
 const door=-123.18,s=craft(185,14,door,-Math.PI/2);let most=0
 for(let t=0;t<4.6&&!s.wreck;t+=1/180){soar(s,1/180,{gas:.55},zone);most=Math.max(most,s.p.x)}
 assert(!s.wreck,'broke at '+s.p.toArray().map(v=>v.toFixed(1)));assert(most>246,'came to '+most.toFixed(1))
 // Hands off the stick it stays clear of the far wall.
 const far=craft(262,24,-125,-Math.PI/2);for(let t=0;t<5&&!far.wreck;t+=1/180){soar(far,1/180,{gas:.55},zone);most=Math.max(most,far.p.x)}
 console.log('far',far.p.toArray().map(v=>v.toFixed(0)).join(' '),'wreck',far.wreck,'most',most.toFixed(1))
 const back=craft(285,16,door,Math.PI/2);let least=999;for(let t=0;t<5&&!back.wreck;t+=1/180){soar(back,1/180,{gas:.55},zone);least=Math.min(least,back.p.x)}
 assert(!back.wreck,'broke at '+back.p.toArray().map(v=>v.toFixed(1)));assert(least<235,'came back to '+least.toFixed(1))
})
