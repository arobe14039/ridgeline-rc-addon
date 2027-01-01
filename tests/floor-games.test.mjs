// The games on the Kitchen's floor: every bubble pops, the xylophone plays up and down, toadstools are driven flat, the
// clockwork mouse runs its round on the floor and can be caught, and rows are counted and set up again.
import test from 'node:test'
import assert from 'node:assert/strict'
import './room.mjs'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {vehicles} from '../ridgeline/app/models.js'
import {floorGames,beats,rows} from '../ridgeline/app/floorgames.js'
import {chimes,pops,patch,mouse} from '../ridgeline/app/floordata.js'
import {debris} from '../ridgeline/app/props.js'
import fs from 'node:fs'
import {openParts} from '../ridgeline/app/moverparts.js'
const {abs,hypot,PI}=Math,kitchen=surface(paperHeight),ground=(x,z,y)=>kitchen(x,z,y,1),truck=vehicles.find(v=>v.id==='tall-order')
const car=(x,y,z,yaw=0)=>({id:'self',own:true,model:truck,p:new T.Vector3(x,y,z),q:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),v:new T.Vector3()})
const file=n=>{const b=fs.readFileSync(new URL('../ridgeline/app/'+n,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
{const b=file('kitchen-room-movers.bin'),n=new DataView(b).getUint32(0,true);openParts({buffer:b,at:4+n,models:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))).models})}
const talk=()=>{const said=[],heard=[];return {said,heard,say:t=>said.push(t),play:n=>heard.push(n)}}
const rest=truck.radius+truck.droop-9.81/(4*truck.spring)
test('every bubble pops under wheels, and they fill again',()=>{
 const {pop}=floorGames(ground),t=talk(),c=car(-47,pops.y+rest,161,-PI/2)
 for(let z=160.6;z<173.6;z+=.35){c.p.set(-48,pops.y+rest,z);for(let i=0;i<70;i++){c.p.x+=.5;c.v.set(15,0,0);pop.step(1/30,[c],t)}c.p.set(-48,c.p.y+9,z);pop.step(1/30,[c],t)}
  assert.match(t.said[0],/^All 656 bubbles/);assert.ok(t.heard.length>100)
 c.p.set(0,0,0);for(let i=0;i<1200;i++)pop.step(1/30,[c],t);assert.equal(pop.left,656)
})
test('the xylophone lies on a floor for wheels and plays two octaves',()=>{
 const [x,y,z]=chimes.at;for(const d of [-13,-5,0,5,13])assert.ok(abs(ground(x,z+d,y+.5)-y)<.12,d+': '+ground(x,z+d,y+.5))
 const {bars}=floorGames(ground),t=talk(),c=car(x,y+rest,z+17);c.v.set(0,0,-10)
 for(let i=0;i<220;i++){c.p.z-=10/60;bars.step(1/60,[c],t)}
 assert.deepEqual(t.heard.filter((n,i)=>t.heard.indexOf(n)===i),Array.from({length:15},(_,i)=>'chime'+(14-i)));assert.match(t.said[0],/^Two octaves in/)
})
test('toadstools stand up three at a time, are flattened and counted',()=>{
 const {caps}=floorGames(ground),t=talk(),whole=patch.round+patch.rest,c=car(0,0,0);let most=0
 for(let s=0;s<whole-.1;s+=1/30){
  const up=beats(5,s).map((e,i)=>e&&s-e.start>.4&&s-e.start<1.1&&s<patch.round?i:-1).filter(i=>i>=0);most=Math.max(most,up.length)
  const i=up[0]??0;c.p.set(patch.spots[i][0],patch.y+rest,patch.spots[i][1]);caps.step(1/30,[c],t,5*whole+s)}
 assert.ok(most>=2);assert.ok(t.said.some(s=>/before the bell/.test(s)));assert.match(t.said.at(-1),/^Ding! \d+ points/);assert.ok(+/\d+/.exec(t.said.at(-1))[0]>20,t.said.at(-1))
})
test('the clockwork mouse keeps to the floor all the way round and can be caught once a leap',()=>{
 const {rat}=floorGames(ground),t=talk(),long=mouse.step*(mouse.way.length-1),whole=long+mouse.rest,bad=[]
 for(let s=mouse.rest;s<whole;s+=.1){rat.step(.1,[],t,7*whole+s);const [x,y,z]=rat.place;if(y>mouse.y+.72)bad.push([x,y,z].map(v=>v.toFixed(1)).join(' '))}
 assert.deepEqual(bad,[])
 const [x,z]=rat.at(40),c=car(x,mouse.y+rest,z);for(let s=39;s<40.6;s+=1/60)rat.step(1/60,[c],t,8*whole+mouse.rest+s)
 assert.deepEqual(t.said,['You caught the clockwork mouse!'])
})
test('a row that fell is counted and set up again',()=>{
 const play=rows(),said=[],items=debris[1].map(spec=>({spec,moved:false,p:new T.Vector3(spec.x,spec.y??0,spec.z),q:new T.Quaternion(),home:{p:new T.Vector3(spec.x,spec.y??0,spec.z)}})),loose={items,send(o){o.moved=false;o.p.copy(o.home.p)}},c=car(84,-26.7,120)
 for(const o of items.filter(o=>o.spec.kind==='skittle').slice(0,7)){o.moved=true;o.p.x+=2}
 for(let i=0;i<150;i++)play(1/30,loose,[c],s=>said.push(s))
 assert.deepEqual(said,['7 of 10 skittles']);assert.ok(items.every(o=>!o.moved))
})
