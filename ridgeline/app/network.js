// Prediction runs at the same fixed rate as contact resolution. Keep residual
// error separate from velocity so it never becomes extra collision energy.
export function reconcile(old,next,lead,record){
 const snap=!old||old.epoch!==next.epoch||old.parked!==next.parked||
   old.age>.45||old.p.distanceToSquared(next.p)>16
 next.residual=old?.residual??next.p.clone()
 next.residual.setScalar(0)
 next.guard=0
 if(next.parked)next.v.setScalar(0)
 if(snap)return next
 next.p.addScaledVector(next.v,Math.min(.15,lead))
 next.residual.subVectors(next.p,old.p)
 const error=next.residual.length()
 // A delayed pre-impact snapshot must not undo an impulse we just solved.
 if(old.guard>0&&!next.parked){
   next.guard=old.guard
   const stale=old.guard>.025&&next.v.distanceToSquared(old.v)>1
   next.v.lerp(old.v,stale?1:.55)
   next.residual.multiplyScalar(stale?0:.5)
 }
 record?.(error,old.guard>0,next.residual.length())
 next.targetQ=next.q
 next.q=old.q
 next.targetYaw=next.yaw
 next.yaw=old.yaw
 next.p.copy(old.p)
 return next
}
export function advancePeer(peer,dt){
 peer.age+=dt
 peer.guard=Math.max(0,peer.guard-dt)
 if(peer.age<.15&&!peer.parked)peer.p.addScaledVector(peer.v,dt)
 else {peer.parked=true;peer.v.setScalar(0);peer.omega.y=0}
 const alpha=1-Math.exp(-dt*25)
 if(peer.targetQ){
   peer.q.slerp(peer.targetQ,alpha)
   const turn=peer.targetYaw-peer.yaw
   peer.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*alpha
 }
 peer.p.addScaledVector(peer.residual,alpha)
 peer.residual.multiplyScalar(1-alpha)
}
export function corrections(){
 const rows=[]
 return {
   record(error,contact,applied){rows.push([+error.toFixed(4),+contact,+applied.toFixed(4)]);if(rows.length>1800)rows.shift()},
   report(){
     const sorted=rows.map(r=>r[0]).sort((a,b)=>a-b)
     const applied=rows.map(r=>r[2]).sort((a,b)=>a-b)
     return {appliedP95Meters:applied[Math.ceil(rows.length*.95)-1]??0,samples:rows.length,p95Meters:sorted[Math.ceil(rows.length*.95)-1]??0,
       maxMeters:sorted.at(-1)??0,contactSamples:rows.filter(r=>r[1]).length}
   },
   reset(){rows.length=0}
 }
}
