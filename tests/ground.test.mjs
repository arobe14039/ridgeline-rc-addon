// Every place a tire can be has a sound that fits it.
import assert from 'node:assert/strict'
import {groundAt} from '../ridgeline/app/ground.js'
import {hits} from '../ridgeline/app/sounds/hits.js'
import {existsSync} from 'node:fs'
const flat=()=>0,at=(course,x,z,y=.7,h=flat)=>groundAt(course,x,z,y,h)
assert.equal(at(1,-40,-20),'paper');assert.equal(at(1,0,40),'wood')
assert.equal(at(3,0,0),'stone')
const seen=new Set()
for(const course of [1,3])for(let x=-100;x<=100;x+=2.5)for(let z=-100;z<=100;z+=2.5)seen.add(at(course,x,z,20))
for(const name of [...seen,'mud','water'])assert.ok(existsSync(new URL('../ridgeline/app/sounds/roll-'+name+'.mp3',import.meta.url)),name+' has a loop')
for(const name of ['wood','stone'])assert.ok(seen.has(name))
for(const [name,takes] of Object.entries(hits))assert.ok(takes.length>1&&takes.every(([start,length])=>start>=0&&length>.02&&length<=.9),name)
console.log('Ground sounds passed: '+[...seen].join(', '))
