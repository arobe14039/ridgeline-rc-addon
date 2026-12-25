import test from 'node:test'
import assert from 'node:assert/strict'
import {speedUnit,speedText,toggleSpeedUnit,localStats} from '../ridgeline/app/units.js'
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
test('only speeds are converted in vehicle stats, along with their bar scale',()=>{
 const {top,mass}=localStats({top:[16.09344,'km/h',1,80.4672],mass:[3.4,'kg',2,5,-1]})
 assert.ok(Math.abs(top[0]-5)<1e-9&&Math.abs(top[3]-25)<1e-9)
 assert.equal(top[1],'mph')
 assert.deepEqual(mass,[3.4,'kg',2,5,-1])
})
