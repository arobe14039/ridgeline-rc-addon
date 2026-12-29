import test from 'node:test'
import assert from 'node:assert/strict'
import {buildYard,wade,wet,liquidAt,offYard,yardAnchors,yardPlaces,scramble,bog,pool,poolRamps,puddles} from '../ridgeline/app/yard.js'
import {solids,solidField,debris} from '../ridgeline/app/props.js'
import {circuits,Lap} from '../ridgeline/app/trials.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {fleet,racer,crumpet} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
const height=buildYard(),posts=solidField(solids(4,height)),circuit=circuits[4]
const truck=(x,z,a,model=fleet[0])=>{const car=new Crawler(height,tune(model,[]));car.reset(x,z,a);return car}
function step(car,gas,steer=0,low=false){car.step(gas,steer,false,low);wade(car,STEP);posts.bump(car)}
// Follow the lane a little ahead of the car.
function around(model,gas,seconds){
 const car=truck(circuit.start.x,circuit.start.z,circuit.start.a,model),lap=new Lap(circuit,STEP),n=scramble.length
 let at=0
 for(let t=0;t<seconds;t+=STEP){
   const off=i=>Math.hypot(scramble[(i+n)%n].x-car.p.x,scramble[(i+n)%n].z-car.p.z)
   if(!t)for(let i=1;i<n;i++)if(off(i)<off(at))at=i
   while(off(at+1)<off(at))at++
   let ahead=at;while(off(ahead)<4.5)ahead++
   const p=scramble[ahead%n],yaw=Math.atan2(car.p.x-p.x,car.p.z-p.z)
   step(car,gas,Math.max(-1,Math.min(1,2.5*Math.sin(yaw-car.yaw))))
   if(lap.step(car)==='finish')return t
 }
 return Infinity
}
for(const [model,gas] of [[fleet[0],1],[fleet[1],1],[fleet[2],.6],[racer,.55],[crumpet,.55]])
 test(model.id+' laps the Backyard Scramble',()=>assert.ok(around(model,gas,110)<110))

test('mud drags a truck down but never holds it',()=>{
 const wetRun=truck(bog.x,bog.z+bog.l-4,0),dry=new Crawler(()=>0,tune(fleet[0],[]))
 dry.reset(0,0,0)
 for(let t=0;t<4;t+=STEP){step(wetRun,1);dry.step(1,0)}
 const crossed=bog.z+bog.l-4-wetRun.p.z
 assert.ok(crossed>6,'crossed '+crossed)
 assert.ok(crossed< -dry.p.z*.75,'mud slows it')
})

test('liquids lie where they are drawn',()=>{
 assert.ok(liquidAt(bog.x,bog.z)>-9);assert.equal(wet.mud,1)
 assert.ok(liquidAt(pool.x,pool.z)>-9);assert.equal(wet.mud,0)
 assert.ok(liquidAt(0,0)<-9)
 for(const [x,z] of puddles)assert.ok(liquidAt(x,z)>-9)
 assert.ok(poolRamps.length===2)
})

test('starts, winch points and loose things are inside the fence on finite ground',()=>{
 for(const [name,x,z] of yardPlaces){assert.ok(!offYard(x,z,1),name);assert.ok(Number.isFinite(height(x,z,3)))}
 for(const [x,z] of [...yardAnchors,...debris[4].map(d=>[d.x,d.z])])assert.ok(!offYard(x,z,0),x+','+z)
 for(let i=0;i<yardAnchors.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(yardAnchors[i][0]-yardAnchors[j][0],yardAnchors[i][1]-yardAnchors[j][1])>3)
})
