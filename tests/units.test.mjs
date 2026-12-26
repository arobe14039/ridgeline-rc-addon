import test from 'node:test'
import assert from 'node:assert/strict'
import {speedUnit,speedText,toggleSpeedUnit} from '../ridgeline/app/units.js'
test('speeds default to MPH and switch to KM/H and back',()=>{
 assert.equal(speedUnit(),'MPH')
 assert.equal(speedText(10),'11')
 assert.equal(speedText(-1),'1.1')
 toggleSpeedUnit()
 assert.equal(speedUnit(),'KM/H')
 assert.equal(speedText(10),'18')
 toggleSpeedUnit()
 assert.equal(speedUnit(),'MPH')
})
