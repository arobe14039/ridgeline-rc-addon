// Sounds that stand in one place: each has its recording and lies where the
// course is, and none is loud enough to cover the motor.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {wildSounds} from '../ridgeline/app/wild.js'
import {playSounds} from '../ridgeline/app/playthings.js'
import {labSounds} from '../ridgeline/app/lab.js'
import {yardSounds} from '../ridgeline/app/yard.js'
for(const [name,list,far] of [['Red Rock Pass',wildSounds,216],['Playroom',playSounds,137],['Proving Ground',labSounds,72],['Backyard',yardSounds,100]])
 test(name+' has sounds of its own',()=>{
   assert.ok(list.length)
   for(const {x,z,sound,reach,level} of list){
     assert.ok(existsSync(new URL('../ridgeline/app/sounds/spot-'+sound+'.mp3',import.meta.url)),sound)
     assert.ok(Math.max(Math.abs(x),Math.abs(z))<far&&reach>=20&&reach<=80,sound+' where nobody hears it')
     assert.ok(level>0&&level<=.6,sound+' is too loud')
   }
 })
