// The vegetable garden behind the Backyard's fence, drawn: soil, beds, fence and
// everything that stands and lives there. Places come from allotment.js, models
// from glasshouse.js, henhouse.js, gardenlife.js and crops.js.
import * as T from './node_modules/three/build/three.module.js'
import {glasshouse,waterwheel,footbridge,barrow,butt,coldframe,trays,labels} from './glasshouse.js'
import {coop as henhouse,flock,feeder,drinker,run as wire} from './henhouse.js'
import {scarecrow,crows,tractor,wagon,mole,bales as straw,cloches,rake,fork} from './gardenlife.js'
import {crops} from './crops.js'
import {beanstalk} from './beanstalk.js'
import {shaped} from './standing.js'
import {gardenShapes} from './gardensolids.js'
import {tiles,coarseShadow} from './world.js'
import {plot,gap,gaps,mesh,run,runHalf,lapOf,plotSoil,standing,bales,plants,beds,rill,rillAt,house,coop,tractorRound,potatoes,heap,scarecrow as guard,laneAt,seedlings,arch} from './allotment.js'
const {sin,cos,PI,abs,max,min,hypot,atan2,exp}=Math
const BOARD=3.55,TOP=42

// The ground as a geometry whose heights yardSteps() still has to fill in.
export const plotGrid=()=>{
 const {cols,rows,cell,x0,z0}=mesh
 return new T.PlaneGeometry(cols*cell,rows*cell,cols,rows).rotateX(-PI/2).translate(x0+cols*cell/2,0,z0+rows*cell/2)
}
export function* layPlot({scene,ground,material,colors}){
 const {cols,rows}=mesh,P=ground.attributes.position,rgb=new Float32Array(P.count*3),c=new T.Color(),soil=new T.Color(),{turf,turf2,dirt,dry,damp}=colors
 let seed=5113
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<P.count;i++){
   if(i%(cols*16)===0)yield
   const x=P.getX(i),y=P.getY(i),z=P.getZ(i),patch=.5+.5*sin(x*.13+2*sin(z*.09))*cos(z*.17)
   c.copy(turf).lerp(turf2,patch).multiplyScalar(.95)
   soil.copy(dirt).lerp(dry,min(1,max(0,.32+.5*sin(x*.21-z*.13)))).multiplyScalar(1+.15*sin(x*.33+1.7*sin(z*.21))*sin(z*.29+1.3*sin(x*.17)))
   const {off}=lapOf(x,z),d=abs(off)
   // Tires pack the lane pale; what was dug for planting is dark and rich.
   if(d<runHalf+.8)soil.lerp(dry,.45).multiplyScalar(1-.22*exp(-(((d-.86)/.45)**2)))
   else if(beds.some(o=>abs(x-o.x)<o.w/2+.8&&abs(z-o.z)<o.d/2+.8))soil.lerp(damp,.5)
   const wet=rillAt(x,z);if(wet>-9)soil.lerp(damp,min(1,max(0,(wet+.7-y)*1.4)))
   c.lerp(soil,plotSoil(x,z)).multiplyScalar(.95+.1*rand()).toArray(rgb,i*3)
 }
 ground.setAttribute('color',new T.BufferAttribute(rgb,3));ground.computeVertexNormals()
 yield
 for(const tile of tiles(ground,cols,true)){const part=new T.Mesh(tile,material);coarseShadow(part);part.receiveShadow=part.castShadow=true;scene.add(part)}
}

// Normals and colors in half the memory. No eye can tell.
function slim(root){
 const done=new Map()
 root.traverse(({geometry:g})=>{
   if(g)for(const name of ['normal','color']){
     const a=g.attributes[name];if(!(a?.array instanceof Float32Array)||a.itemSize!==3||a.isInterleavedBufferAttribute)continue
     if(!done.has(a)){
       const top=name==='color'?65535:32767,from=a.array,to=new (name==='color'?Uint16Array:Int16Array)(a.count*4)
       // The fourth number of a color is how solid it is. A shader of ours that
       // reads `color` must say color.rgb, or it fails to compile and nothing is drawn.
       let fits=true;if(name==='color')for(let j=3;j<to.length;j+=4)to[j]=top
       for(let i=0,j=0;i<from.length;i++,j++){if(i&&i%3===0)j++;const v=from[i];if(v>1.0001||v<(name==='color'?0:-1.0001))fits=false;to[j]=Math.round(min(1,v)*top)}
       done.set(a,fits?new T.BufferAttribute(to,4,true):a)
     }
     g.setAttribute(name,done.get(a))
   }
 })
}
export function* allotment(kit){
 const {scene,mat,paint,wooden,relief,water,saw}=kit,before=new Set(scene.children)
 let seed=9241
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const own={...kit,rand},dummy=new T.Object3D(),moving=[]
 const place=(o,{x,z,y,a=0,sink=0,rx=0,rz=0})=>{o.position.set(x,(y??relief(x,z))-sink,z);o.rotation.set(rx,a,rz,'YXZ');scene.add(o);return o}

 // ---- Fence -----------------------------------------------------------------------
 const cedar=wooden(0xffffff,.92),shape=new T.Shape()
 ;[[-1.7,-21.5],[1.7,-21.5],[1.7,20.6],[.9,21.5],[-.9,21.5],[-1.7,20.6]].forEach(([u,v],i)=>i?shape.lineTo(u,v):shape.moveTo(u,v));shape.closePath()
 const board=k=>{const g=new T.ExtrudeGeometry(shape,{depth:.62,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1}).translate(0,0,-.31);saw(g,3.5,43,.8,k,24.01);return g},cuts=[0,1,2,3].map(k=>board(k*2+1))
 const sides=[[plot.x0+1.2,plot.x1+2,x=>[x,-plot.z-1.6],0],[plot.x0+1.2,plot.x1+2,x=>[x,plot.z+1.6],0],[-plot.z-1,0,z=>[plot.x1+1.6,z],PI/2],[0,plot.z+1,z=>[plot.x1+1.6,z],PI/2]],nail=new T.CircleGeometry(.13,8)
 const rail=wooden(0x9a5f34),dark=mat(0x3a3029),stick=(m,x,y,z,w,h,d)=>{const g=new T.BoxGeometry(w,h,d);if(m.userData.wood)saw(g,w,h,d,3,24.01);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o}
 for(const [from,to,at,turn] of sides){
   const n=Math.ceil((to-from)/BOARD),lists=cuts.map(()=>[]),dots=[]
   for(let i=0;i<n;i++){
     const [x,z]=at(from+(i+.5)*(to-from)/n)
     dummy.position.set(x,20.6+rand()*.5,z);dummy.rotation.set(0,turn,(rand()-.5)*.012);dummy.scale.setScalar(1);dummy.updateMatrix()
     lists[(i*3+(i>>2))%4].push([dummy.matrix.clone(),new T.Color().setHSL(.062+rand()*.022,.52+rand()*.12,.33+rand()*.1)])
     for(const v of [-13.6,13.4])for(const u of [-.9,.9]){const m=new T.Matrix4().makeTranslation(u,v,turn?-.4:z<0?.4:-.4);if(turn||z>0)m.multiply(new T.Matrix4().makeRotationY(PI));dots.push(m.premultiply(dummy.matrix))}
   }
   lists.forEach((list,k)=>{const wall=new T.InstancedMesh(cuts[k],cedar,list.length);list.forEach(([m,c],i)=>{wall.setMatrixAt(i,m);wall.setColorAt(i,c)});wall.castShadow=wall.receiveShadow=true;scene.add(wall)})
   const heads=new T.InstancedMesh(nail,dark,dots.length);dots.forEach((m,i)=>heads.setMatrixAt(i,m));scene.add(heads)
   const [ax,az]=at(from),[bx,bz]=at(to);for(const y of [7,34])stick(rail,(ax+bx)/2-(turn?.6:0),y,(az+bz)/2+(turn?0:az<0?.6:-.6),turn?1:to-from,3,turn?to-from:1)
 }
 // What is left of the yard's own rails beside the gap, sawn off by hand.
 for(const y of [7,34])stick(rail,101,y,(gap.to+gaps[2].from)/2,1,3,gaps[2].from-gap.to)
 yield

 // ---- Beds ------------------------------------------------------------------------
 crops({scene,mat,paint,plants,ground:relief})
 yield
 // ---- Buildings and gear -----------------------------------------------------------
 const make={beanstalk,coop:henhouse,waterwheel,footbridge,scarecrow,glasshouse,barrow,butt,coldframe,feeder,drinker,rake,fork},holes=[]
 for(const o of standing){
   if(o.model==='hill'){
     const g=place(mole(own),o),first=holes[0]?.g;holes.push({g,...o})
     // The same mole three times: one set of shapes.
     if(first){const same=[];first.traverse(m=>same.push(m));let i=0;g.traverse(m=>{const own=same[i++];if(m.isMesh){m.geometry=own.geometry;m.material=own.material}})}
     continue
   }
   const g=place(make[o.model](own),o),update=g.update??g.userData.update
   if(update)moving.push({update,x:o.x,z:o.z,far:o.model==='coop'||o.model==='scarecrow'||o.model==='beanstalk'?170:90})
   yield
 }
 scene.add(straw({...own,list:bales.map(o=>({...o,y:relief(o.x,o.z)+o.y}))}))
 scene.add(trays({...own,list:seedlings.map(o=>({...o,y:relief(o.x,o.z)}))}))
 scene.add(labels({...own,list:[['cabbage',155.4,-7.4,.2],['lettuce',130.6,-36.4,-.8],['sweetcorn',146,58.7,3.2],['tomatoes',109.2,21.4,1],['carrots',109,-31,1.3],['pumpkins',119,34.6,2.9],['beans',170.6,45.2,3.2]].map(([name,x,z,a])=>({name,x,z,a,y:relief(x,z)-.4}))}))
 scene.add(cloches({mat,list:[[181,38.4],[184.6,30.4],[125.8,-23.4]].filter(([x,z])=>abs(lapOf(x,z).off)>runHalf+4).map(([x,z],i)=>({x,z,y:relief(x,z),a:i}))}))
 yield

 // ---- Water -------------------------------------------------------------------------
 {
   const long=rill.to-rill.from+5,g=new T.PlaneGeometry(rill.half*2+5,long,10,60).rotateX(-PI/2),stream=new T.Mesh(g,water)
   stream.position.set(rill.x,rill.level,(rill.from+rill.to)/2);scene.add(stream)
 }

 // ---- Start arch -----------------------------------------------------------------------
 // Bean poles with a painted board between them, over the line.
 {
   const p=arch,a=atan2(-p.dx,-p.dz),g=new T.Group(),pole=wooden(0xc39a5a),wide=runHalf+2
   for(const s of [-1,1])for(const k of [-1,1]){const m=new T.Mesh(new T.CylinderGeometry(.24,.32,12.4,10),pole);m.position.set(s*wide+k*.55*s,5.7,k*.3);m.rotation.set(k*.05,0,-k*s*.1);m.castShadow=true;g.add(m)}
   const face=paint(1024,192,(c,w,h)=>{
     c.fillStyle='#e9c88e';c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=`rgba(120,76,36,${.05+.1*rand()})`;c.fillRect(0,rand()*h,w,1+rand()*3)}
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#d9501f';c.font='800 150px B, sans-serif';c.fillText('HARVEST RUN',w/2,h/2+8,820)
     // A carrot at each end.
     for(const s of [-1,1]){c.save();c.translate(w/2+s*455,h/2+6);c.rotate(s*.5);c.fillStyle='#f0801e';c.beginPath();c.moveTo(-17,-34);c.quadraticCurveTo(0,-46,17,-34);c.quadraticCurveTo(12,20,0,58);c.quadraticCurveTo(-12,20,-17,-34);c.fill();c.strokeStyle='#a8480e';c.lineWidth=3;for(const y of [-14,4,22]){c.beginPath();c.moveTo(-9,y);c.lineTo(2,y+2);c.stroke()}c.strokeStyle='#4f8a2c';c.lineWidth=7;c.lineCap='round';for(const k of [-1,0,1]){c.beginPath();c.moveTo(k*4,-38);c.quadraticCurveTo(k*10,-54,k*20,-68);c.stroke()}c.restore()}
   }),print=mat(0xffffff,{map:face,roughness:.8}),plank=new T.Mesh(new kit.RoundedBoxGeometry(wide*2+1.4,2.7,.3,2,.08),pole);plank.position.y=10;plank.castShadow=true;g.add(plank)
   for(const s of [0,PI]){const m=new T.Mesh(new T.PlaneGeometry(wide*2-3,2.1),print);m.position.set(0,10,s?-.17:.17);m.rotation.y=s;g.add(m)}
   place(g,{x:p.x,z:p.z,a})
 }
 yield

 // ---- Life --------------------------------------------------------------------------------
 const birds=[[169,-73.6,1.2,0,3.4],[126,-82.6,-.6,1,3],[139,-82.6,2.4,2,3],[170.4,-91,0,3,2.4],[152.4,-82.6,1.9,0,2]].map(([x,z,a,kind,roam])=>({x,z,a,kind,roam}))
 const seat={x:0,z:0},hens=flock({scene,mat,birds,ground:relief,near:(x,z)=>hypot(x-seat.x,z-seat.z)<110}),posts=hens.spots.map(()=>({x:0,z:0,r:0,y0:0,y1:9,mass:1.4}))
 // The crows sit on the arms that should frighten them.
 const doll=scene.children.at(-1)&&moving.find(o=>o.x===guard.x)&&scene.children.find(o=>o.position.x===guard.x&&o.position.z===guard.z&&o.isGroup),ray=new T.Raycaster();doll.updateMatrixWorld(true)
 const perches=[-15.5,13.6].map(u=>{const x=guard.x+cos(guard.a)*u,z=guard.z-sin(guard.a)*u;ray.set(new T.Vector3(x,80,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(doll,true)[0];return hit&&{x,y:hit.point.y-.1,z,a:guard.a+.5*u/15}}).filter(Boolean)
 perches.push({x:127.6,y:TOP+.2,z:-101.6,a:.3})
 const flight=place(crows({mat,list:perches,center:{x:guard.x,z:guard.z}}),{x:0,z:0,y:0})
 // A toy tractor goes round its bed all day.
 const pull=tractor(own),cart=wagon(own),R=tractorRound.r,convoy=[pull,cart];scene.add(pull,cart)
 const parts=convoy.map((g,i)=>gardenShapes[i?'wagon':'tractor'].map(d=>({d,x:0,z:0,r:d[2],y0:0,y1:0})))
 const drive=t=>convoy.forEach((g,i)=>{
   const a=-t*.21+i*(16.8/R),x=tractorRound.x+cos(a)*R,z=tractorRound.z+sin(a)*R,turn=atan2(sin(a),-cos(a)),c=cos(turn),s=sin(turn),y=relief(x,z)
   g.position.set(x,y,z);g.rotation.y=turn
   const roll=t*.21*R;for(const [name,r] of [['wheelRL',i?2:3.5],['wheelRR',i?2:3.5],['wheelFL',2],['wheelFR',2]]){const w=g.getObjectByName(name);if(w)w.rotation.x=roll/r}
   const steer=g.getObjectByName('steer');if(steer)steer.rotation.y=.42*(i?1:1)
   for(const p of parts[i]){p.x=x+p.d[0]*c+p.d[1]*s;p.z=z-p.d[0]*s+p.d[1]*c;p.y0=y+p.d[3];p.y1=y+p.d[4]}
 })
 drive(0)

 yield
 for(const o of scene.children)if(!before.has(o))slim(o)

 // ---- What the fence hides --------------------------------------------------------------
 // It is as good as opaque, so what lies behind it is only drawn when it can be seen
 // over the top or through the gaps. Worked out for every camera, just before it draws.
 let items=[],known=-1,hidden=[]
 const box=new T.Box3(),bit=new T.Box3(),FX=101.2
 const list=()=>{
   known=scene.children.length;items=[]
   scene.updateMatrixWorld()
   for(const o of scene.children){
     if(o.isLight||o.frustumCulled===false||o.isPoints)continue
     let odd=false;box.makeEmpty()
     o.traverse(m=>{
       if(!m.isMesh)return
       if(m.frustumCulled===false)odd=true
       if(m.isInstancedMesh){if(!m.boundingBox)m.computeBoundingBox();bit.copy(m.boundingBox)}else{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();bit.copy(m.geometry.boundingBox)}
       box.union(bit.applyMatrix4(m.matrixWorld))
     })
     // Whatever crosses the fence, towers over it or roams is always drawn.
     if(odd||box.isEmpty()||box.min.x<FX+.5&&box.max.x>FX-2.2||box.min.x<FX&&(o.type==='Group'||box.max.y>TOP+10)||convoy.includes(o))continue
     items.push([o,box.min.x,box.max.x,box.min.y,box.max.y,box.min.z,box.max.z])
   }
   items.push(...convoy.map(o=>[o,tractorRound.x-R-9,tractorRound.x+R+9,0,11,tractorRound.z-R-9,tractorRound.z+R+9]))
 }
 const seen=(e,[,x0,x1,,y1,z0,z1])=>{
   const [,,,,,,,,,,,,ex,ey,ez]=e
   if((x0+x1)/2>FX===ex>FX)return true
   const near=abs(ex-FX);if(near<1.5||ey>TOP-1)return true
   let low=1e9,high=-1e9
   for(const x of [x0,x1]){
     const t=near/abs(x-ex);if(ey+(y1-ey)*t>TOP-.6)return true
     for(const z of [z0,z1]){const q=ez+(z-ez)*t;low=min(low,q);high=max(high,q)}
   }
   return gaps.some(o=>high>o.from-1&&low<o.to+1)
 }
 scene.onBeforeRender=(gl,s,camera)=>{
   if(scene.children.length!==known)list()
   const e=camera.matrixWorld.elements
   for(const o of items)if(o[0].visible&&!seen(e,o)){o[0].visible=false;hidden.push(o[0])}
 }
 scene.onAfterRender=()=>{for(const o of hidden)o.visible=true;hidden.length=0}

 const cars=[seat]
 return {solid:[...posts,...parts.flat()],drive,update(dt,time,now,x,y,z){
   seat.x=x;seat.z=z;seat.y=y
   if(x<20&&y<40)return
   for(const o of moving)if(hypot(o.x-x,o.z-z)<o.far)o.update(now)
   drive(now)
   hens.update(time,dt,cars);flight.update(time,dt,cars)
   hens.spots.forEach((o,i)=>{const p=posts[i];p.x=o.x;p.z=o.z;p.r=o.r;p.y0=o.y-.3;p.y1=o.y+9})
   for(const o of holes){const d=hypot(o.x-x,o.z-z);if(d<80)(o.g.update??o.g.userData.update)(time,d<12)}
 }}
}
