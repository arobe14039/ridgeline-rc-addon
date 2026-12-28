// The Proving Ground's jumps and large things: solid where they are drawn, and
// out of the way of the lanes, the runway, the rings and the winch points.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cartonJumps,giants,stations,labHeight,labRegion} from '../ridgeline/app/lab.js'
import {solids} from '../ridgeline/app/props.js'
import {anchors} from '../ridgeline/app/shared.js'
import {flights,runways,RUNWAY} from '../ridgeline/app/rings.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {fleet} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
const {abs,max,min,hypot}=Math
const posts=solids(3,labHeight),jumpGap=(j,x,z)=>max(abs(x-j.x)-j.w/2,z-j.z,j.z-j.line.at(-1)[0]-z)
const strip=runways[3][0],onStrip=(x,z,pad)=>abs(x-strip.x)<RUNWAY.length/2+pad&&abs(z-strip.z)<RUNWAY.width/2+pad

test('large things are solid and stand clear',()=>{
 for(const [kind,x,z,r,h] of giants){
   assert.ok(posts.some(p=>p.x===x&&p.z===z&&p.r===r&&p.y1>=h),kind+' is solid')
   assert.ok(max(abs(x),abs(z))+r<61,kind+' is on the mat');assert.equal(labHeight(x,z),0)
   for(const [,u] of stations.slice(0,6))assert.ok(abs(x-u)>r+6||z>30,kind+' leaves the lanes free')
   for(const [u,v] of anchors[3])assert.ok(hypot(x-u,z-v)>r+3,kind)
   for(const g of flights.filter(f=>f.course===3).flatMap(f=>f.gates))assert.ok(hypot(g.x-x,g.z-z)>r+3.5||g.y-3.5>h,kind+' leaves the rings free')
   assert.equal(labRegion(x,z)[0],'Paint shelf')
 }
 for(const [name,x,z] of stations)for(const p of posts)assert.ok(hypot(p.x-x,p.z-z)>p.r+2,name)
})
test('the cardboard jumps can be driven both ways and are clear of everything',()=>{
 for(const j of cartonJumps){
   const {x,z,line}=j,long=line.at(-1)[0]
   for(const [v,h] of line)if(h)assert.ok(abs(labHeight(x,z-v)-h)<1e-9)
   for(const p of posts)assert.ok(jumpGap(j,p.x,p.z)>p.r+1.4,'post at '+p.x+', '+p.z)
   for(let v=-5;v<=long+10;v++)for(const u of [-3,3])assert.ok(!onStrip(x+u,z-max(0,v),.5))
   for(const g of flights.filter(f=>f.course===3).flatMap(f=>f.gates))assert.ok(jumpGap(j,g.x,g.z)>3.5||g.y-3.4>max(...line.map(p=>p[1])))
   for(const model of [fleet[0],fleet.at(-1)])for(const [turn,from] of [[0,z+5],[Math.PI,z-long-5]]){
     const car=new Crawler(labHeight,tune(model,[])),end=turn?z+3:z-long-3
     car.reset(x,from,turn);let least=1
     for(let i=0;i<14*120&&(turn?car.p.z<end:car.p.z>end);i++){car.step(.7,0);least=min(least,1-2*(car.q.x**2+car.q.z**2))}
     assert.ok((turn?car.p.z>=end:car.p.z<=end)&&least>.5,model.id+' on the jump at '+x)
   }
 }
})
