// The visible drivetrains must stay connected on every build and in every pose.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const page=`<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as T from 'three'
import {buildVehicle,fitVehicle,pose} from '/vehicle.js'
import {fleet} from '/models.js'
import {tune,slots,options} from '/tuning.js'
import {rich} from '/weather.js'
window.check=()=>{
 const out=[],keys=slots.map(s=>s[0]),pin=new T.Vector3(),eye=new T.Vector3()
 for(const base of fleet){
  const scene=new T.Scene(),rig=buildVehicle(scene,tune(base,[]))
  const builds=[[]]
  for(const key of ['axle','lift','shock','size','spring','motor','skid'])for(let k=1;k<options[keys.indexOf(key)].length;k++)builds.push(keys.map(name=>name===key?k:0))
  builds.push(options.map(()=>1),options.map(()=>2))
  let finite=true,gap=Infinity,overlap=0,stretch=0,low=0,open=0,meshes=0
  for(const build of builds){
   const model=tune(base,build);fitVehicle(rig,model)
   const {plan,at,core,fine}=rig.driveline,b=model.bump,d=model.droop
   meshes=Math.max(meshes,rig.driveline.root.children.filter(o=>o.isMesh).length)
   for(const lengths of [[b,b,b,b],[d,d,d,d],[b,d,d,b],[d,b,b,d],[b,b,d,d]])for(const steer of [-model.drive.lock,0,model.drive.lock]){
    pose(rig,new T.Vector3(),new T.Quaternion(),steer,[1,2,3,4].map(n=>n*steer+.3),lengths)
    scene.updateMatrixWorld(true)
    for(const bone of Object.values(at))finite&&=bone.matrixWorld.elements.every(Number.isFinite)
    for(const s of plan.shafts){
     const length=at[s.tube].position.distanceTo(at[s.spline].position),rest=s.length
     overlap=Math.max(overlap,length/rest);gap=Math.min(gap,length/rest)
     // The pinion flange must sit exactly on its axle.
     open=Math.max(open,pin.copy(s.b).applyQuaternion(at[s.axle].quaternion).add(at[s.axle].position).distanceTo(at[s.spline].position))
    }
    for(const name of ['tie','drag'])stretch=Math.max(stretch,Math.abs(at[name].scale.z-1))
    // Each knuckle stays inside its wheel.
    for(const [name,i] of [['knuckleL',0],['knuckleR',2]])open=Math.max(open,Math.max(0,at[name].position.distanceTo(rig.wheels[i].mount.position)-model.width*.75))
   }
   const chassis=Math.min(...model.shell.map(([,y,,r])=>y-r)),p=core.geometry.attributes.position,bones=core.geometry.attributes.skinIndex
   for(let i=0;i<p.count;i++)if(bones.getX(i)===0)low=Math.max(low,chassis-(p.getY(i)+model.offset))
  }
  rich.value=0;pose(rig,new T.Vector3(),new T.Quaternion(),0,0,Array(4).fill(base.droop))
  const cheap=!rig.driveline.fine.visible
  rich.value=1
  out.push({id:base.id,finite,gap,overlap,stretch,low,open,meshes,cheap,triangles:rig.driveline.core.geometry.attributes.position.count/3})
 }
 return out
}
// Turning the wheels turns the shafts, front and rear alike, without jumps.
window.turns=()=>fleet.map(base=>{
 const rig=buildVehicle(new T.Scene(),tune(base,[])),step=(spin)=>pose(rig,new T.Vector3(),new T.Quaternion(),0,spin,Array(4).fill(base.droop))
 step(0)
 let last=rig.driveline.turn.slice(),even=true
 for(let i=1;i<=80;i++){
  step(-(i*.1)%(2*Math.PI))
  const next=rig.driveline.turn
  for(const k of [0,1])even&&=Math.abs(((next[k]-last[k])%(20*Math.PI))+.3)<1e-6
  last=next.slice()
 }
 return even
})
window.ready=true
</script>`
;(async()=>{
 const browser=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']}))
 try{
  const tab=await browser.newPage(),errors=[]
  tab.on('pageerror',e=>errors.push(String(e)))
  await tab.route('**/driveline-check',r=>r.fulfill({contentType:'text/html',body:page}))
  await tab.goto((process.env.GAME_URL||'http://localhost:3000')+'/driveline-check')
  await tab.waitForFunction(()=>window.ready)
  for(const r of await tab.evaluate(()=>check())){
   console.log(r)
   assert.ok(r.finite,r.id+' has a broken part')
   assert.ok(r.gap>.6&&r.overlap<1.24,r.id+' driveshaft bottoms out or pulls apart')
   assert.ok(r.open<1e-6,r.id+' has a part off its mount')
   assert.ok(r.stretch<.2,r.id+' steering rods stretch')
   assert.ok(r.low<.05,r.id+' hangs below its contact shell')
   assert.ok(r.meshes===2&&r.cheap&&r.triangles<45000,r.id+' costs too much')
  }
  assert.deepEqual(await tab.evaluate(()=>turns()),[true,true,true,true])
  assert.deepEqual(errors,[])
  console.log('Drivetrains stay connected on every build, at full flex and full lock')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
