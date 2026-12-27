// What moves by itself in the Kitchen: a wooden train, toy planes, a paper
// dart, butterflies, bees and steam. Everything follows the paths in
// clutter.js, so all players in a room see the same. Only the train is solid.
import * as T from './node_modules/three/build/three.module.js'
import {flutter,antTrail} from './insects.js'
import {carriages,airClock,workshopLife} from './clutter.js'
const {PI,sin,cos,min,max,abs,hypot,exp}=Math
const V=T.Vector3
export function bringToLife({scene,larder,add,mat,paint,rand,ground,life=workshopLife}){
 const {flights,railAt,railLength,carriageAt,trainPosts,moveTrain,steam,ants}=life
 // ---- Railway ----------------------------------------------------------------
 const beech=paint(256,1024,(c,w,h)=>{
   c.fillStyle='#e2b983';c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){c.fillStyle=rand()<.55?'#a8713c22':'#fff0cc26';c.fillRect(rand()*w,rand()*h,1+rand()*2,14+rand()*90)}
   // Pieces of track butt together, with a dark joint.
   c.fillStyle='#5a371c';c.fillRect(0,0,w,4);c.fillStyle='#0002';c.fillRect(0,4,w,5)
 })
 const track=mat(0xffffff,{map:beech,roughness:.62})
 {
   // Across the track: [sideways, height]. Two grooves for the wheels.
   const profile=[[-.68,0],[-.68,.09],[-.65,.115],[-.45,.115],[-.44,.055],[-.29,.055],[-.28,.115],[.28,.115],[.29,.055],[.44,.055],[.45,.115],[.65,.115],[.68,.09],[.68,0]]
   const pos=[],uv=[],steps=220
   const at=(i,k)=>{const {x,z,turn}=railAt(i/steps*railLength),[u,h]=profile[k];return [x+cos(turn)*u,h,z-sin(turn)*u]}
   for(let i=0;i<steps;i++)for(let k=1;k<profile.length;k++){
     const a=at(i,k-1),b=at(i,k),c=at(i+1,k),d=at(i+1,k-1),v=n=>n/steps*railLength/6.2,u=n=>profile[n][0]*.7+.5
     pos.push(...a,...d,...b,...b,...d,...c);uv.push(u(k-1),v(i),u(k-1),v(i+1),u(k),v(i),u(k),v(i),u(k-1),v(i+1),u(k),v(i+1))
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   add(g,track,0,0,0)
 }
 const facing=new T.Quaternion(),one=new V(1,1,1),up=new V(0,1,0)
 const cars=carriages.map(([id,,length,turn])=>{
   const o=larder.model(id,new T.Matrix4().compose(new V(0,.06,0),new T.Quaternion().setFromAxisAngle(up,turn),new V(1.1,1.1,1.1)))
   scene.add(o)
   return {id:'train-'+id,o,p:o.position,q:o.quaternion,shape:[['box',[.55,.72,length*.55],[0,.74,0]]]}
 })
 const posts=trainPosts()

 // ---- Planes ------------------------------------------------------------------------
 // The scans have propellers that stand still, so those come off for ones that
 // spin: [x, y, z, radius] each. All facing +z here, and turned round in `body`.
 const blur=paint(256,256,(c,w,h)=>{
   c.clearRect(0,0,w,h)
   const all=c.createRadialGradient(128,128,8,128,128,126);all.addColorStop(0,'#fff8');all.addColorStop(.75,'#fff4');all.addColorStop(.96,'#fff5');all.addColorStop(1,'#fff0')
   c.fillStyle=all;c.beginPath();c.arc(128,128,127,0,7);c.fill()
   // Two blades, smeared by their own speed.
   for(const side of [0,PI])for(let k=0;k<22;k++){c.fillStyle='rgba(255,255,255,'+.05*(1-k/22)+')';c.beginPath();c.moveTo(128,128);c.arc(128,128,122,side-k*.035,side+.12+k*.012);c.fill()}
 })
 const disc=new T.CircleGeometry(1,40),spinner=new T.LatheGeometry([[.2,0],[.2,.1],[.17,.24],[.1,.36],[0,.41]].map(p=>new T.Vector2(...p)),20).rotateX(PI/2)
 const spins=[]
 const toy=(id,path,{turn,size,middle,props,colour,keep})=>{
   const o=new T.Group(),body=new T.Group();o.add(body);scene.add(o)
   body.rotation.y=PI;body.scale.setScalar(size);body.position.set(0,-middle*size,0)
   body.add(larder.model(id,new T.Matrix4().makeRotationY(turn),keep))
   const paintwork=mat(colour,{roughness:.45}),smear=new T.MeshBasicMaterial({map:blur,color:colour,transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false})
   props.forEach(([x,y,z,r,hub],i)=>{
     const nose=new T.Mesh(spinner,paintwork);nose.position.set(x,y,z-.12*hub);nose.scale.setScalar(hub);nose.castShadow=true;body.add(nose)
     const sweep=new T.Mesh(disc,smear);sweep.position.set(x,y,z+.03);sweep.scale.setScalar(r);body.add(sweep);spins.push([sweep,i%2?-1:1])
   })
   return {o,path}
 }
 const flyers=[
   toy('redplane',flights.redplane,{turn:0,size:1,middle:.65,props:[[-.24,.82,3.6,1.18,1]],colour:0x24262b,keep:(x,y,z)=>z<3.38}),
   toy('woodplane',flights.woodplane,{turn:PI/4,size:1.5,middle:.8,props:[[-1.05,1.25,.42,.44,.5],[1.08,1.25,.42,.44,.5]],colour:0xe9e2d2,
     keep:(x,y,z)=>!(abs(abs(x)-1.065)<.55&&abs(y-1.25)<.5&&(z>.42||z>.22&&hypot(abs(x)-1.065,y-1.25)>.25))})
 ]
 {
   // A folded sheet of squared paper.
   const sheet=paint(512,512,(c,w,h)=>{
     c.fillStyle='#fbfaf4';c.fillRect(0,0,w,h);c.strokeStyle='#7fb0d855';c.lineWidth=1.4
     for(let i=0;i<=32;i++){c.beginPath();c.moveTo(i*16,0);c.lineTo(i*16,h);c.moveTo(0,i*16);c.lineTo(w,i*16);c.stroke()}
     c.strokeStyle='#d8605a88';c.lineWidth=2.4;c.beginPath();c.moveTo(80,0);c.lineTo(80,h);c.stroke()
     for(const [a,b] of [[0,.34],[.34,.66],[.66,1]]){const g=c.createLinearGradient(a*w,0,b*w,0);g.addColorStop(0,'#0000');g.addColorStop(.92,'#0000');g.addColorStop(1,'#0002');c.fillStyle=g;c.fillRect(a*w,0,(b-a)*w,h)}
   })
   const g=new T.BufferGeometry(),pos=[],uv=[]
   const tri=(...p)=>p.forEach(v=>{pos.push(...v);uv.push(v[0]*.24+.5+v[1]*.2,v[2]*.24+.5)})
   const nose=[0,.06,-2.1],tail=[0,-.62,1.5]
   for(const s of [-1,1]){
     const root=[s*.07,.05,1.5],tip=[s*1.55,.26,1.62],lip=[s*1.55,.5,1.5],mid=[s*.5,.12,-.75]
     // Keel, wing, the extra layer of the first folds and a turned-up tip.
     tri(nose,root,tail);tri(nose,tip,root);tri([0,.075,-2.08],[s*1.02,.215,.45],[s*.08,.07,.45]);tri(mid,lip,tip)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   const m=new T.Mesh(g,mat(0xffffff,{map:sheet,roughness:.9,side:T.DoubleSide}));m.castShadow=true
   const o=new T.Group();o.add(m);scene.add(o);flyers.push({o,path:flights.dart})
 }
 const side=new V(),lift=new V(),back=new V(),basis=new T.Matrix4()
 function fly({o,path},t){
   const {at,nose,top,shown}=path.pose(t)
   // Out of sight rather than hidden, so the loading screen readies it too.
   if(!shown){o.position.set(0,-300,0);return}
   lift.fromArray(top);back.fromArray(nose).negate();side.crossVectors(lift,back)
   o.position.fromArray(at);o.quaternion.setFromRotationMatrix(basis.makeBasis(side,lift,back))
 }

 // ---- Steam ---------------------------------------------------------------------------------------
 const puff=paint(128,128,(c,w,h)=>{
   c.clearRect(0,0,w,h)
   for(let i=0;i<26;i++){const x=40+rand()*48,y=40+rand()*48,r=16+rand()*24,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff16');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,w,h)}
 })
 // One draw for all of it: flat puffs that turn to the camera in the shader.
 const PUFFS=7*steam.length,cloud=new T.InstancedBufferGeometry(),flat=new T.PlaneGeometry(1,1),where=new T.InstancedBufferAttribute(new Float32Array(PUFFS*4),4),how=new T.InstancedBufferAttribute(new Float32Array(PUFFS*2),2)
 cloud.index=flat.index;cloud.setAttribute('position',flat.attributes.position);cloud.setAttribute('uv',flat.attributes.uv);cloud.setAttribute('where',where);cloud.setAttribute('how',how);cloud.instanceCount=PUFFS
 {
   const o=new T.Mesh(cloud,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{puff:{value:puff}},
     vertexShader:'attribute vec4 where;attribute vec2 how;varying vec2 u;varying float a;void main(){u=uv;a=how.y;float c=cos(how.x),s=sin(how.x);vec4 p=modelViewMatrix*vec4(where.xyz,1.);p.xy+=mat2(c,s,-s,c)*position.xy*where.w;gl_Position=projectionMatrix*p;}',
     fragmentShader:'uniform sampler2D puff;varying vec2 u;varying float a;void main(){vec4 c=texture2D(puff,u);gl_FragColor=vec4(c.rgb,c.a*a);\n#include <colorspace_fragment>\n}'}))
   o.frustumCulled=false;o.renderOrder=5;scene.add(o)
 }

 const insects=flutter({scene,mat,paint,rand,life})
 const march=ants&&antTrail({ants,ground,crowd:insects.crowd,twig:insects.twig,mat,add,rand})
 const run=t=>{
   cars.forEach(({o},i)=>{const {x,z,turn}=carriageAt(t,i);o.position.set(x,0,z);o.quaternion.copy(facing.setFromAxisAngle(up,turn))})
   moveTrain(posts,t)
 }
 // On the rails from the start: solid carriages must never wait at the origin.
 run(airClock())
 return {train:posts,movers:cars,update(dt=1/60,x=0,z=0){
   const t=airClock()
   run(t);march?.(t,dt,x,z)
   for(const flyer of flyers)fly(flyer,t)
   for(const [o,way] of spins)o.rotation.z=way*t*19%(2*PI)
   insects.update(t,dt)
   for(let i=0;i<PUFFS;i++){
     const f=(t*.16+i/7)%1,k=Math.floor(t*.16+i/7)*7+i
     const [x,y,z]=steam[Math.floor(i/7)]
     where.setXYZW(i,x+.5*sin(k*2.3)+.7*f*sin(t*.5+k),y+4.6*f,z+.5*cos(k*1.7)+.5*f*cos(t*.4+k),1.2+3.2*f)
     how.setXY(i,k+f*.8,1.5*min(1,f*5)*(1-f)**1.5)
   }
   where.needsUpdate=how.needsUpdate=true
 }}
}
