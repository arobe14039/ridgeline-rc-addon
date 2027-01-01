// The rules of The Grater Escape: a plate lifts its gate for somebody else, nobody gets through alone without the sugar.
import assert from 'node:assert/strict'
import {createLane,gates,onPlate,behind,plateAt,gateAt,inLane,spotAt,LANE} from '../ridgeline/app/roamgrater.js'
const no=[false,false,false],low=[0,0,0],at=i=>no.map((_,k)=>k===i),run=(l,held,out,s,inside=true,most=low)=>{for(let t=0;t<s;t+=1/60)l.step(held,out,most,inside,1/60)}
{const p=inLane(...spotAt(1,5,2));assert.ok(Math.abs(p.side-1)<1e-9&&Math.abs(p.way-5)<1e-9&&p.up===2)}
{const l=createLane()
 run(l,at(0),no,.3);assert.equal(l.high[0],0,'driving over it is not enough')
 run(l,at(0),no,2);assert.ok(l.high[0]>3.4&&l.high[1]===0)
 // The friend on the second plate lets both through.
 run(l,at(1),no,2);assert.ok(l.high[0]>3.4&&l.high[1]>3.4)
 run(l,no,no,1);assert.deepEqual(l.high,[0,0,0])}
{// Alone: off the plate, 8.8 m to the gate, and it is down.
 const l=createLane();run(l,at(0),no,2);run(l,no,no,.55);assert.ok(l.high[0]<.1)
 // Never onto a vehicle, and out again from behind.
 run(l,at(0),no,2);run(l,no,no,1,true,[1.6,0,0]);assert.ok(l.high[0]>=1.6)
 assert.ok(behind(0,0,1)&&!behind(0,0,6)&&!behind(0,0,plateAt(1)))}
{const l=createLane();assert.ok(l.take()&&!l.take());run(l,no,no,10);assert.ok(l.high.every(h=>h>3.4))
 run(l,no,no,20,false);assert.ok(!l.taken);run(l,no,no,1);assert.deepEqual(l.high,[0,0,0])}
{const step=(way,o={})=>gates(0,way,o.high??low,o.held??no,o.alone??false,o.lies??-1,!!o.mine).join()
 assert.equal(step(-14),'gateStand,0');assert.equal(step(plateAt(0)),'gateHold,0');assert.equal(step(-14,{high:[3,0,0]}),'gateGo,0')
 assert.equal(step(plateAt(0),{held:[true,true,false]}),'gateGo,0');assert.equal(step(26),'gateCheese,3')
 assert.equal(step(-14,{alone:true}),'gateSugar,0');assert.equal(step(-5,{alone:true,mine:true}),'gateBring,0')
 assert.equal(step(-5,{alone:true,mine:true,lies:0}),'gateFree,0');assert.equal(step(-5,{alone:true,lies:0}),'gateGo,0');assert.equal(step(3,{alone:true,lies:0}),'gateAgain,1')}
assert.ok(onPlate(2,0,gateAt(2)-8.8)&&LANE.gates===3)
console.log('roam grater: all fine')
