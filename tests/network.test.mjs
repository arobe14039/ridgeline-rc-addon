import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {reconcile,advancePeer,corrections} from '../ridgeline/app/network.js'

const packet=(x,epoch=1)=>({p:new V(x,0,0),v:new V(),q:new Q(),yaw:0,age:0,omega:new V(),parked:false,epoch})
test('gradual corrections preserve velocity and recovery epochs snap immediately',()=>{
 const stats=corrections()
 const first=reconcile(null,packet(0),0)
 const next=reconcile(first,packet(1),0,stats.record)
 assert.equal(next.p.x,0)
 advancePeer(next,1/60)
 assert.ok(next.p.x>0&&next.p.x<.5)
 assert.equal(next.v.length(),0)
 for(let i=0;i<30;i++)advancePeer(next,1/180)
 assert.ok(next.p.x>.98&&next.parked)
 const fresh=reconcile(next,packet(2),0)
 assert.equal(fresh.p.x,2)
 assert.equal(reconcile(fresh,packet(3,2),0).p.x,3)
 assert.equal(stats.report().p95Meters,1)
 stats.reset()
 assert.equal(stats.report().samples,0)
})
test('contact guard absorbs stale velocity then expires and takes fresh motion',()=>{
 const stats=corrections()
 const old=reconcile(null,packet(0),0)
 old.guard=.1
 const moving=()=>{const n=packet(-.4);n.v.x=6;return n}
 const peer=reconcile(old,moving(),.1,stats.record)
 assert.equal(peer.v.x,0)
 assert.equal(stats.report().contactSamples,1)
 assert.equal(stats.report().appliedP95Meters,0)
 for(let i=0;i<20;i++)advancePeer(peer,1/180)
 assert.equal(reconcile(peer,moving(),.1).v.x,6)
})
test('heading interpolates across the short arc and prediction stops on silence',()=>{
 const peer=reconcile(null,packet(0),0)
 peer.yaw=Math.PI-.05
 const next=packet(0)
 next.yaw=-Math.PI+.05
 next.v.y=3
 const b=reconcile(peer,next,.1)
 advancePeer(b,1/30)
 assert.ok(Math.abs(b.yaw-Math.PI)<.05&&b.p.y>.1)
 for(let i=0;i<90;i++)advancePeer(b,1/180)
 assert.ok(b.parked&&b.v.length()===0&&b.p.y<.8)
})
