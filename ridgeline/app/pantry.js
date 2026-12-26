// Coffee cans, oranges and tires from real 3D scans, packed by
// tools/build-kitchen-props.py, and the Kitchen's traffic cones.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
import {grain} from './surface.js'
const {PI,sin,cos}=Math
export function stock(scene,shadow){
 const scans=scanSet('pantry'),fixed=[],balls=[],patches=[],blot=new T.PlaneGeometry(3.2,3.2).rotateX(-PI/2)
 const mesh=new T.Mesh(new T.BufferGeometry(),scans.material)
 mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh)
 scans.ready.then(shapes=>{
   mesh.geometry=gather(shapes,fixed);mesh.visible=true;split(mesh,24)
   for(const [o,matrix,tint] of balls){o.geometry=gather(shapes,[{id:'orange',matrix,tint}]);o.visible=true}
 }).catch(e=>console.error('Scans unavailable',e))
 return {
   standing(id,x,y,z,turn,wide=1,tall=wide,tone=1){
     fixed.push({id,matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),turn),new T.Vector3(wide,tall,wide)),tint:tone===1?null:new T.Color(tone,tone,tone)})
   },
   // The room server rolls these. Each starts turned its own way.
   oranges(group,x,z,i){
     const o=new T.Mesh(new T.BufferGeometry(),scans.material),tone=.9+.1*((i*.618)%1)
     o.castShadow=o.receiveShadow=true;o.visible=false
     group.add(o)
     // Light barely reaches under a ball, so a soft dark patch follows it.
     const patch=new T.Mesh(blot,shadow);patch.position.set(x,.013,z);patch.renderOrder=1;scene.add(patch);patches.push([o,patch])
     balls.push([o,new T.Matrix4().compose(new T.Vector3(),new T.Quaternion().setFromEuler(new T.Euler(.25+.5*sin(i*2.1),i*2.4,.45*cos(i*1.7),'YXZ')),new T.Vector3(1.65,1.65,1.65)),new T.Color(1,tone,tone)])
   },
   settle(height){
     for(const [o,patch] of patches){
       const {x,y,z}=o.parent.position,ground=height(x,z),size=1-(y-1.65-ground)/1.1
       patch.visible=size>.05;patch.position.set(x,ground+.013,z);patch.scale.setScalar(Math.min(1,Math.max(.01,size)))
     }
   }
 }
}
// A road cone at RC size: a hollow vinyl shell with two reflective sleeves on
// a heavy rubber base. The outline matches `cone` in props.js.
export function trafficCone({add,mat,paint,rand}){
 // Left part of the picture: vinyl. Right part: reflective sleeve.
 const skin=paint(1024,512,(c,w,h)=>{
   const V=704
   c.fillStyle='#f0500f';c.fillRect(0,0,V,h)
   const fade=c.createLinearGradient(0,0,0,h)
   fade.addColorStop(0,'#ff8a4a55');fade.addColorStop(.45,'#ff7a3a18');fade.addColorStop(.8,'#5a200800');fade.addColorStop(1,'#3a1a0c90')
   c.fillStyle=fade;c.fillRect(0,0,V,h)
   for(let i=0;i<5200;i++){c.fillStyle=rand()<.55?'#7a240a12':'#ffb08414';c.fillRect(rand()*V,rand()*h,1+rand()*5,1+rand()*3)}
   // Rubbed black by tires and bumpers, mostly low down.
   for(let i=0;i<60;i++){
     const y=h*(1-rand()**1.7),x=rand()*V,r=10+rand()*46,g=c.createRadialGradient(0,0,0,0,0,r)
     g.addColorStop(0,`rgba(52,30,22,${.05+rand()*.16})`);g.addColorStop(1,'rgba(52,30,22,0)')
     c.save();c.translate(x,y);c.rotate(rand()*3);c.scale(1,.25+rand()*.5);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()
   }
   for(let i=0;i<46;i++){
     const y=h*(1-rand()**1.7),x=rand()*V,l=4+rand()*22,d=rand()*34-17
     c.strokeStyle=rand()<.7?`rgba(28,20,18,${.05+rand()*.16})`:`rgba(255,196,160,${.08+rand()*.2})`
     c.lineWidth=.6+rand()*2.2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y+d*.3,x+l,y+d);c.stroke()
   }
   // Mould seam.
   c.fillStyle='#8a2c0a90';c.fillRect(350,0,1.5,h);c.fillStyle='#ffa26c80';c.fillRect(352,0,1.5,h)
   c.fillStyle='#e4e6e4';c.fillRect(V,0,w-V,h)
   // Glass-bead sheeting has a fine honeycomb of cells.
   c.strokeStyle='#a9b0b266';c.lineWidth=1
   for(let j=0;j<44;j++)for(let i=0;i<28;i++){
     const x=V+i*12+(j%2)*6,y=j*12
     c.beginPath();c.moveTo(x,y);c.lineTo(x+6,y+4);c.lineTo(x+12,y);c.moveTo(x+6,y+4);c.lineTo(x+6,y+12);c.stroke()
   }
   for(let i=0;i<90;i++){c.fillStyle=`rgba(70,58,48,${.03+rand()*.12})`;c.beginPath();c.ellipse(V+rand()*(w-V),rand()*h,3+rand()*22,1+rand()*4,rand()*3,0,2*PI);c.fill()}
 })
 const vinyl=mat(0xffffff,{map:skin,roughness:.46}),rubber=grain(mat(0x1c1c1e,{roughness:.88}),{scale:7,tone:.35,bump:.012})
 const inside=mat(0x5c1c08,{roughness:.9,side:T.BackSide})
 // Straight wall with a flared foot and a rolled lip.
 const wall=y=>.318-(y-.13)*.198
 const turn=(points,from,to)=>{
   const g=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),36),{uv,position:p}=g.attributes
   for(let i=0;i<uv.count;i++)uv.setXY(i,from+uv.getX(i)*(to-from),p.getY(i)/1.39)
   return g
 }
 const sleeve=(a,b)=>turn([[wall(a),a],[wall(a)+.008,a+.004],[wall(b)+.008,b-.004],[wall(b),b]],.7,.98)
 return ()=>{
   add(new RoundedBoxGeometry(.86,.075,.86,3,.034),rubber,0,.045,0)
   // The base steps up to a collar around the shell.
   add(new T.LatheGeometry([[.4,.07],[.392,.094],[.35,.102],[.335,.118],[.3,.122]].map(p=>new T.Vector2(...p)),36),rubber,0,0,0)
   for(const x of [-.34,.34])for(const z of [-.34,.34])add(new T.CylinderGeometry(.05,.05,.02,10),rubber,x,.01,z)
   add(turn([[.345,.112],[.335,.128],[wall(.16),.16],[wall(.7),.7],[wall(1.3),1.3],[wall(1.33)+.012,1.335],[wall(1.36)+.016,1.36],[wall(1.38)+.008,1.385],[wall(1.38)-.008,1.387],[wall(1.38)-.02,1.375]],.004,.684),vinyl,0,0,0)
   add(new T.CylinderGeometry(wall(1.38)-.018,.2,.6,20,1,true),inside,0,1.077,0)
   add(sleeve(.98,1.16),vinyl,0,0,0);add(sleeve(.56,.84),vinyl,0,0,0)
 }
}
