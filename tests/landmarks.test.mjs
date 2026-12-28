// The arch, the spring and the camper on Red Rock Pass.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arch,archAt,archPosts,spring,springGap,camper,camperAt,camperPosts} from '../ridgeline/app/landmarks.js'
import {buildWorld,openLane} from '../ridgeline/app/world.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {plan} from '../ridgeline/app/wild.js'
import {flights} from '../ridgeline/app/rings.js'
import {events} from '../ridgeline/app/trials.js'
import {anchors} from '../ridgeline/app/shared.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {fleet} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
const {hypot,abs,sin,cos,max,PI}=Math
const {height}=buildWorld(),ground=height.ground,posts=solids(0,ground,plan(ground).solid)

test('there is room to drive under the arch, and its stone is solid',()=>{
 const wide=archPosts.filter(([x,z,r,y0])=>y0-ground(x,z)>5.5)
 assert.ok(wide.length>7);assert.ok(max(...wide.flatMap(a=>wide.map(b=>hypot(a[0]-b[0],a[1]-b[1]))))>8,'wide enough')
 for(let t=.02;t<1;t+=.02){const p=archAt(t);assert.ok(archPosts.some(([x,z,r,y0,y1])=>hypot(x-p.x,z-p.z)<r&&y0<p.y&&p.y<y1),'solid at '+t)}
 for(const [x,z,r,y0,y1] of archPosts){
   assert.ok(posts.some(p=>p.x===x&&p.z===z&&p.y1===y1))
   for(const f of flights)if(f.course===0)for(const [X,Y,Z] of f.path)assert.ok(hypot(X-x,Z-z)>r+2.4||Y>y1+2.4||Y<y0-2.4,f.id)
   for(const e of events)if(e.course===0&&!e.ring&&e.path)for(const p of e.path)assert.ok(hypot(p.x-x,p.z-z)>(p.half??3)+r,e.id)
   for(const [u,v] of anchors[0])assert.ok(hypot(u-x,v-z)>r+3)
 }
})
test('every truck drives through the arch and through the spring',()=>{
 const field=solidField(posts)
 for(const model of [fleet[0],fleet[2]])for(const [from,to] of [[[13,5.4],[36,2.6]],[[15.5,42],[33,42]]]){
   const car=new Crawler(height,tune(model,[]));car.reset(...from,-PI/2)
   const wash=x=>6*sin(x*.094)-2*sin(x*.24)
   for(let i=0;i<30*180&&car.p.x<to[0];i++){
     const z=to[1]===42?42:wash(car.p.x+3),yaw=Math.atan2(-3,-(z-car.p.z)),steer=max(-1,Math.min(1,sin(yaw-car.yaw)*2.5))
     car.step(1,steer,false,true);field.bump(car)
   }
   assert.ok(car.p.x>=to[0],model.id+' stopped at '+car.p.x.toFixed(1)+', '+car.p.z.toFixed(1))
 }
})
test('water lies in its hollow and the camper on level ground',()=>{
 for(let a=0;a<2*PI;a+=.1)for(const [out,above] of [[-3,-1],[1.2,1]]){
   let d=0;while(springGap(spring.x+cos(a)*d,spring.z+sin(a)*d)<out)d+=.05
   const y=ground(spring.x+cos(a)*d,spring.z+sin(a)*d);assert.ok(above<0?y<spring.level-.3:y>spring.level,'shore at '+a.toFixed(1))
 }
 for(let u=-6;u<=6;u++)for(const v of [-2.5,0,2.5])assert.ok(abs(ground(...camperAt(u,v))-camper.y)<.06)
 for(let u=-6;u<=6;u+=.5)assert.ok(camperPosts.some(([x,z,r])=>hypot(camperAt(u,0)[0]-x,camperAt(u,0)[1]-z)<r))
 assert.ok(openLane(camper.x,camper.z)>6)
})
