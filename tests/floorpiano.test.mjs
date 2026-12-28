// The floor piano: keys where they are drawn, songs that can be played by
// following the light, and a mat that nothing stands on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {NOTES,blackBefore,createPiano,keyAt,pressed,songs,steps,whites} from '../ridgeline/app/floorpiano.js'
import {piano,pianoBoard} from '../ridgeline/app/playthings.js'
import {playHeight,floorAt,cartonJumps} from '../ridgeline/app/playroom.js'
import {solids,debris} from '../ridgeline/app/props.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
const west=piano.x-piano.long/2,north=piano.z-piano.deep/2,wide=piano.long/piano.keys
const white=i=>[west+(i+.5)*wide,piano.z+piano.deep*.4],black=b=>[west+b*wide,north+1]
const spotOf=key=>{const i=whites.indexOf(key);return i>=0?white(i):black(whites.findIndex((_,b)=>blackBefore(b)===key))}

test('every note has one key, and beside the mat there is none',()=>{
 for(let key=0;key<NOTES;key++)assert.equal(keyAt(...spotOf(key)),key,'note '+key)
 assert.equal(keyAt(...black(3)),whites[3],'no black key between E and F')
 for(const [x,z] of [[west-.1,piano.z],[west+piano.long+.1,piano.z],[piano.x,north-.1],[piano.x,north+piano.deep+.1]])assert.equal(keyAt(x,z),-1)
})

test('only wheels on the floor press keys',()=>{
 for(const car of vehicles){
   const model=tune(car,[]),on=y=>pressed([{model,yaw:.4,p:{x:piano.x,y,z:piano.z}}])
   assert.ok(on(model.radius??.3).size>=1,car.id);assert.equal(on(4).size,0,car.id+' in the air')
 }
})

test('each song can be played along the light, then plays by itself',()=>{
 const heard=[],finished=[],game=createPiano({sound:key=>heard.push(key),done:s=>finished.push(s.name)}),model=tune(vehicles[0],[])
 const wait=(seconds,movers=[])=>{for(let t=0;t<seconds;t+=1/60)game.update(1/60,movers)}
 for(const song of songs){
   assert.equal(game.song,song)
   assert.ok(steps(song).every((s,i,l)=>!i||s[0][0]!==l[i-1][0][0]),'no key twice in a row')
   for(let i=0;i<steps(song).length;i++){
     // A point under one wheel is enough: put the vehicle where that wheel meets the key.
     const goal=game.next,[x,z]=spotOf(goal),mover=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>({model,yaw:0,p:{x:x+a*.8,y:.3,z:z+b*1.4}}))).find(m=>pressed([m]).has(goal))
     assert.ok(mover,'note '+goal+' of '+song.name+' is out of reach')
     wait(.1,[mover]);wait(.1);assert.ok(game.encore||game.step===i+1)
   }
   assert.equal(finished.at(-1),song.name);assert.equal(game.next,-1)
   wait(2);heard.length=0
   for(let t=0;t<40&&game.encore;t+=.1)wait(.1)
   assert.ok(!game.encore,'the encore ends')
 }
 assert.equal(game.song,songs[0],'and the first song follows the last')
})

test('left alone, a song starts over',()=>{
 const game=createPiano({sound(){},done(){}}),[x,z]=spotOf(game.next)
 const model=tune(vehicles[0],[]);for(let a=-1.5;a<=1.5&&!game.step;a+=.1)for(let b=-2;b<=2&&!game.step;b+=.2)game.update(1/60,[{model,yaw:0,p:{x:x+a,y:.3,z:z+b}}])
 assert.equal(game.step,1);for(let t=0;t<46;t+=.1)game.update(.1,[]);assert.equal(game.step,0)
})

test('the mat is flat and free',()=>{
 for(let x=west-1;x<west+piano.long+1;x+=.5)for(let z=north-.5;z<north+piano.deep+.5;z+=.5)assert.ok(playHeight(x,z,1)<.02,x+','+z)
 const outside=(x,z)=>Math.hypot(Math.max(0,Math.abs(x-piano.x)-piano.long/2),Math.max(0,Math.abs(z-piano.z)-piano.deep/2))
 for(const p of solids(2,floorAt))if(p.y0<2)assert.ok(outside(p.x,p.z)>p.r+(p.anchor?.1:.6),'post '+p.x+','+p.z)
 for(const d of debris[2])assert.ok(outside(d.x,d.z)>1,d.kind)
 for(const j of cartonJumps)assert.ok(outside(j.x,Math.max(j.z,Math.min(piano.z,j.z+10)))>j.w/2+4,'room to brake before a jump')
 assert.ok(pianoBoard.z<north-1)
})
