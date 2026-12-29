// Sets up a scene for a picture. course-pictures.cjs adds this to the end of game.js,
// inside the page only: nothing here ships with the game.
window.staging=false
window.ready=()=>{frame(last+1000/60);return !joining}
const cast=[]
const heading=(a,k=1)=>new V(-sin(a)*k,0,-cos(a)*k)
// Where a vehicle starts, as `road`: [distance, side] or `at`: [x, z, heading].
// `track`: the name in trials.js of another track than the course's first one.
// `pace`: units per second. `slip`: how far the nose is turned out of the way it
// goes, for a drift. `drift`: what a race shows on the car, [drift level + 1, boost,
// stunt]. `by`: beside the first vehicle: ahead, to the right and up. `fixed`: hangs
// still at `high` with this `pitch` and `roll`.
const onRoad=({road:[d,side],track},on=0)=>roadSpot(track?events.find(e=>e.id===track):tracks[course],d+on,side)
function enter(spec,i){
 const index=fleet.findIndex(m=>m.id===spec.vehicle),model=tune(fleet[index])
 if(!i&&selection!==index)choose(index)
 const [x,z,a]=spec.at??[0,0,0],at=spec.road?onRoad(spec):{x,z,a}
 const flying=['plane','heli'].includes(model.body),driver=i?createTruck(model):sim
 const actor={spec,index,model,driver,flying:flying||!!spec.fixed,uid:9000+i,time:0,rig:i?makeRig(scene,model):car}
 level=at.y??Infinity
 if(flying||spec.fixed){
   driver.p.set(at.x,spec.high??0,at.z);driver.yaw=at.a;driver.rotor=1;driver.air=true;driver.throttle=1
   driver.q.setFromEuler(new T.Euler(spec.pitch??0,at.a,spec.roll??0,'YXZ'));driver.v.copy(heading(at.a,spec.pace??0))
 }else{
   driver.reset(at.x,at.z,at.a+(spec.slip??0))
   driver.v.copy(heading(at.a,spec.pace??0))
   for(const w of driver.wheels)w.speed=(spec.pace??0)/driver.model.radius
 }
 actor.dust=!flying&&i?tireEffects(scene,course||7):null
 return actor
}
function drive(a){
 const {spec,driver:s,flying}=a
 if(spec.by){escortBy(a);a.time+=STEP;return}
 if(flying){s.p.addScaledVector(s.v,STEP);a.time+=STEP;return}
 let steer=0
 const grounded=s.wheels.some(w=>w.load>0)
 if(spec.road){
   // Holds its line on the road.
   a.along=(a.along??spec.road[0])+hypot(s.v.x,s.v.z)*STEP
   const to=onRoad(spec,a.along-spec.road[0]+5),want=atan2(s.p.x-to.x,s.p.z-to.z)
   const off=atan2(sin(want-s.yaw),cos(want-s.yaw))
   steer=max(-1,min(1,off*2.6))
 }
 level=s.p.y
 s.step(spec.gas??.6,steer)
 if(grounded&&spec.pace){const v=hypot(s.v.x,s.v.z);if(v>.5){const k=1+(spec.pace/v-1)*.08;s.v.x*=k;s.v.z*=k}}
 a.time+=STEP
}
window.staged=dt=>{
 for(let n=Math.round(dt/STEP);n--;)for(const a of cast)drive(a)
 for(const a of cast.slice(1)){
   const {driver:s,rig}=a,body=Array(48).fill(0)
   body.splice(0,5,s.p.y,...s.q.toArray());body[5]=s.steer;body[11]=a.index
   s.wheels.forEach((w,i)=>{body[7+i]=w.length;body[41+i]=w.spin})
   Object.assign(rig,{X:s.p.x,Z:s.p.z,body,uid:a.uid,ready:false,proxy:{model:rig.model,p:s.p.clone(),q:s.q.clone(),yaw:s.yaw,v:s.v.clone(),omega:s.omega.clone(),epoch:0,age:0,parked:false}})
 }
}
// Drives the whole cast for `ticks` frames, the same way every time.
window.stage=(spec,[w,h],scale)=>{
 window.staging=true
 let seed=7;Math.random=()=>(seed=seed*16807%2147483647)/2147483647
 gl.setPixelRatio(scale);gl.setSize(w,h)
 for(const a of cast.splice(0))if(a.rig!==car)discard(a.rig)
 others.clear();things.clear();things.reset()
 const list=spec.cast.map(enter)
 cast.push(...list)
 for(const a of cast)if(a.rig!==car)others.set(a.uid,a.rig)
 const looks=Object.fromEntries(cast.map(a=>[a.uid,{look:a.spec.drift??[0,0,0],fx:{}}]))
 for(let i=0;i<(spec.ticks);i++){
   if(!others.size)for(const a of cast)if(a.rig!==car)others.set(a.uid,a.rig)
   frame(last+1000/60)
   things.receive({cars:structuredClone(looks)})
   for(const a of cast){a.dust?.(1/60,a.rig,a.driver,gl.domElement.height);if(!a.flying)things.dress(a.rig,a.uid,1/60)}
   effects()
 }
}
// Aircraft take their place beside the first vehicle: ahead, to the right and up.
const escortBy=a=>{
 const {by:[f,s,u],turn=0,pitch=0,roll=0}=a.spec,yaw=sim.yaw,ahead=heading(yaw)
 a.driver.p.copy(sim.p).addScaledVector(ahead,f).addScaledVector(new V(-ahead.z,0,ahead.x),s);a.driver.p.y+=u
 a.driver.v.copy(sim.v);a.driver.yaw=yaw+turn
 a.driver.q.setFromEuler(new T.Euler(pitch,yaw+turn,roll,'YXZ'))
}
// Dust, sparks and boost flames. Item boxes and cogs only belong on the race tracks.
const effects=()=>{
 things.update({dt:1/60,scene,index:course,cam,sim,car,others,on:true,boxes:course>4,show:false,near:130})
 if(course<5)for(const o of things.show.object.parent.children)o.visible=o===things.show.object
}
// `from` and `to` count from the first vehicle: ahead, to the right and up.
window.film=({from,to,fov},[w,h],scale,type,quality)=>{
 const ahead=heading(sim.yaw),side=new V(-ahead.z,0,ahead.x)
 const point=([f,s,u])=>new V(0,u,0).add(sim.p).addScaledVector(ahead,f).addScaledVector(side,s)
 gl.setPixelRatio(scale);gl.setSize(w,h)
 cam.aspect=w/h;cam.fov=fov;cam.updateProjectionMatrix()
 cam.position.copy(point(from));cam.lookAt(point(to));cam.updateMatrixWorld()
 car.p.visible=rigs.get(selection).root.visible=true
 window.draw=true;trailCamera(cam.position.distanceTo(sim.p),false);window.draw=false
 const c=document.createElement('canvas');c.width=w;c.height=h
 const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(gl.domElement,0,0,w,h)
 return c.toDataURL(type,quality)
}
