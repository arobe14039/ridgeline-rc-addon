// Every place a tire can be has a sound that fits it.
import assert from 'node:assert/strict'
import {groundAt} from '../ridgeline/app/ground.js'
import {hits} from '../ridgeline/app/sounds/hits.js'
import {existsSync} from 'node:fs'
import {rallyPath} from '../ridgeline/app/rally.js'
import {stages} from '../ridgeline/app/stages.js'
import {patio,scramble,pool} from '../ridgeline/app/yard.js'
import {marks,rug,bed} from '../ridgeline/app/playroom.js'
const flat=()=>0,at=(course,x,z,y=.7,h=flat)=>groundAt(course,x,z,y,h)
assert.equal(at(0,rallyPath[40].x,rallyPath[40].z),'dirt')
assert.equal(at(0,-90,-90,.7,(x,z)=>x*.9),'stone','steep sandstone is bare')
assert.equal(at(1,-40,-20),'paper');assert.equal(at(1,0,40),'wood')
assert.equal(at(2,marks.start.x,marks.start.z,marks.start.y+.6),'plastic')
assert.equal(at(2,rug.x+20,rug.z+20),'carpet');assert.equal(at(2,bed.x+10,bed.z-8,bed.h+1),'carpet')
assert.equal(at(3,0,0),'stone')
assert.equal(at(4,patio.x+20,patio.z),'stone')
assert.equal(at(4,scramble[60].x,scramble[60].z),'dirt')
const seen=new Set()
for(let course=0;course<5;course++)for(let x=-100;x<=100;x+=2.5)for(let z=-100;z<=100;z+=2.5)seen.add(at(course,x,z,20))
for(const name of [...seen,'mud','water'])assert.ok(existsSync(new URL('../ridgeline/app/sounds/roll-'+name+'.mp3',import.meta.url)),name+' has a loop')
for(const name of ['grass','dirt','wood','stone','plastic'])assert.ok(seen.has(name))
for(const [name,takes] of Object.entries(hits))assert.ok(takes.length>1&&takes.every(([start,length])=>start>=0&&length>.02&&length<=.9),name)
console.log('Ground sounds passed: '+[...seen].join(', '))
// The boards of a trial sound like boards, and the floor below them does not change.
const high=stages.find(s=>s.id==='block-party').gates[3]
const step=stages.find(s=>s.id==='block-party').pieces.find(o=>o.look==='block')
assert.equal(at(2,step.x,step.z,step.y+.6),'plastic')
assert.equal(at(2,high.x,high.z,high.y+.6),'wood')
