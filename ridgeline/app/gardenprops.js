// Three built landmarks of Backyard Supercross, one function each: the stump that
// splits the road, the sandcastle outside the Sandbox and the compost bin above
// the Compost Berm. `moving` takes functions that run every frame.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {puffs} from './trackkit.js'
import {pumpkin,peel} from './pumpkins.js'
const {abs,min,max,sin,cos,PI,floor,hypot,atan2,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))

// A flag of cloth on a stick, one unit of cloth to the right of it.
function flags(scene,list,moving){
 const shape=()=>new T.PlaneGeometry(1,.62,10,1).translate(.5,-.31,0)
 for(const {x,y,z,s,color,map} of list){
   const g=shape(),p=g.attributes.position,rest=p.array.slice(),o=new T.Mesh(g,new T.MeshStandardMaterial({color:color??0xffffff,map:map??null,side:T.DoubleSide,roughness:.8}))
   o.position.set(x,y,z);o.scale.setScalar(s);o.castShadow=true;scene.add(o)
   moving.push((t,dt,px,pz)=>{
     if(hypot(px-x,pz-z)>90)return
     o.rotation.y=.5+.25*sin(t*.4+x)
     for(let i=0;i<p.count;i++){const u=rest[i*3];p.setZ(i,.13*u*sin(u*7-t*6+x));p.setY(i,rest[i*3+1]-.05*u*u)}
     p.needsUpdate=true;g.computeVertexNormals()
   })
 }
}

// An old stump, longer than it is wide, sawn flat. `s` is its place and the way
// the road runs, `half` its half width at the foot.
export function stumpOf({kit,scene,s,y,long,half,moving}){
 const {paint,mat,add,rod}=kit,S=96,R=16,H=5.2,xyz=[],rgb=[],ix=[],deep=new T.Color(0x5b3a25),ridge=new T.Color(0xa87447),moss=new T.Color(0x7c9440),c=new T.Color()
 const roots=[.25,1.15,2.2,3.35,4.2,5.4],near=(a,b)=>abs(atan2(sin(a-b),cos(a-b)))
 const edge=(a,t)=>{
   // Flutes of bark, and roots that run out along the ground.
   const root=roots.reduce((k,r)=>max(k,exp(-((near(a,r)/.26)**2))),0),foot=(1-t)**3
   const flute=.5+.5*sin(a*15+1.4*sin(a*2)+t*.9),r=(.8+.2*foot+.05*flute)*(1+(root-.45)*.22*foot)
   return [cos(a)*r*half*1.02,sin(a)*r*long*.5,flute,root*foot]
 }
 for(let i=0;i<=R;i++)for(let j=0;j<=S;j++){
   const t=i/R,a=j/S*2*PI,[x,z,f,k]=edge(a,t),lip=t>.97?.985:1
   xyz.push(x*lip,t*H-.5+(t>.9?.16*sin(a*3)*(t-.9)*10:0),z*lip)
   c.copy(deep).lerp(ridge,f*f*.9).lerp(moss,clamp(k*.7+.75*(1-t)**5*(.5+.5*sin(a*5)))).toArray(rgb,rgb.length)
   if(i<R&&j<S){const q=i*(S+1)+j,w=q+S+1;ix.push(q,w,q+1,w,w+1,q+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(xyz.length),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals()
 add(g,mat(0xffffff,{vertexColors:true,roughness:.92}),s.x,y,s.z,0,s.turn)
 const rings=mat(0xffffff,{roughness:.75,map:paint(512,512,(c,w,h)=>{
   c.fillStyle='#e6bd80';c.fillRect(0,0,w,h);c.translate(w*.47,h*.52)
   for(let i=9;i>0;i--){c.fillStyle=i%2?'#dba968':'#ecc88f';c.strokeStyle='#a8703c';c.lineWidth=5;c.beginPath();for(let k=0;k<=120;k++){const a=k/120*2*PI,r=i*27*(1+.035*sin(a*2+i*.3)+.015*sin(a*5));c.lineTo(cos(a)*r,sin(a)*r)}c.closePath();c.fill();c.stroke()}
   c.strokeStyle='#8a5830';c.lineWidth=7;for(const [a,r] of [[.4,230],[2.5,170],[4.4,210]]){c.beginPath();c.moveTo(cos(a)*30,sin(a)*30);c.lineTo(cos(a+.06)*r,sin(a+.06)*r);c.stroke()}
 })})
 {const pos=[0,0,0],uv=[.5,.5],id=[];for(let j=0;j<=S;j++){const a=j/S*2*PI,[x,z]=edge(a,1);pos.push(x*.985,.16*sin(a*3),z*.985);uv.push(.5+cos(a)*.47,.5+sin(a)*.47);if(j<S)id.push(0,j+2,j+1)}
  const top=new T.BufferGeometry();top.setAttribute('position',new T.Float32BufferAttribute(pos,3));top.setAttribute('uv',new T.Float32BufferAttribute(uv,2));top.setIndex(id);top.computeVertexNormals();add(top,rings,s.x,y+H-.49,s.z,0,s.turn)}
 const put=(u,h,v)=>[s.x+u*cos(s.turn)+v*sin(s.turn),y+h,s.z-u*sin(s.turn)+v*cos(s.turn)]
 // Toadstools on the roots.
 const red=mat(0xd0432c,{roughness:.45}),cream=mat(0xf3e6cc,{roughness:.8})
 for(const [u,v,k] of [[-half*.98,long*.27,1.25],[-half*1.05,long*.17,.8],[half*1.0,-long*.05,1.1],[half*1.02,long*.07,.75],[half*.72,long*.42,1.3],[half*.95,long*.36,.8]]){
   const [x,h,z]=put(u,0,v);add(new T.CylinderGeometry(.2*k,.32*k,1.7*k,12),cream,x,h+.6*k,z)
   add(new T.SphereGeometry(.95*k,20,10,0,PI*2,0,PI/2).scale(1,.72,1),red,x,h+1.3*k,z);add(new T.CylinderGeometry(.93*k,.6*k,.12,20),cream,x,h+1.28*k,z)
   for(let i=0;i<6;i++){const a=i*2.4,e=.3+.12*(i%3)*1.6;add(new T.SphereGeometry(.13*k,8,6),cream,x+cos(a)*sin(e)*.93*k*1.2,h+1.3*k+cos(e*1.2)*.7*k,z+sin(a)*sin(e)*.93*k*1.2)}
 }
 // The axe is still in it.
 const steel=mat(0xb9c2c6,{metalness:.6,roughness:.35}),orange=mat(0xe8702a,{roughness:.5}),ash=mat(0xd9a765,{roughness:.6})
 {const a=put(-.7,H+.1,1.2),b=put(1.6,H+4.6,3.6);rod(ash,a,b,.2,.17);rod(orange,put(1.05,H+3.5,3.02),b,.23,.21)
  const blade=new T.Shape();blade.moveTo(-.5,.75);blade.lineTo(1.5,.95);blade.quadraticCurveTo(2,-.1,1.5,-1.5);blade.lineTo(-.5,-.55);blade.closePath()
  const head=new T.ExtrudeGeometry(blade,{depth:.26,bevelEnabled:false}).translate(0,0,-.13).rotateZ(-PI/2+.2).rotateY(PI/2);const q=put(-.75,H+.55,1.0);add(head,steel,...q,0,s.turn)}
 // A club flag, so that it is seen over the cars.
 const p=put(.2,H-.4,-long*.27);rod(ash,p,[p[0],p[1]+6.4,p[2]],.13,.1)
 const check=paint(256,160,(c,w,h)=>{for(let i=0;i<8;i++)for(let j=0;j<5;j++){c.fillStyle=(i+j)%2?'#1c1f22':'#f6f0e0';c.fillRect(i*32,j*32,32,32)}})
 flags(scene,[{x:p[0],y:p[1]+6.3,z:p[2],s:3.4,map:check}],moving)
}

// A castle of wet sand, with the bucket and the spade that made it.
export function castle({kit,scene,x:X0,z:Z0,y:Y0,turn,size=1.5,moving}){
 const cloth=[],parts=kit.piece(()=>build(kit,turn,cloth))
 for(const {geometry,material} of parts)kit.put(geometry.scale(size,size,size).translate(X0,Y0,Z0),material)
 flags(scene,cloth.map(f=>({...f,x:X0+f.x*size,y:Y0+f.y*size,z:Z0+f.z*size,s:f.s*size})),moving)
}
function build(kit,turn,cloth){
 const x=0,y=0,z=0,{mat,paint,add,box,lathe,rod}=kit
 const grains=paint(256,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.fillStyle=i%2?'#a86a2c14':'#fff2c81c';c.fillRect(0,i*32,w,32)}})
 const sand=mat(0xe2b06a,{roughness:.95,map:grains}),dark=mat(0x7a4d28,{roughness:1}),shell=mat(0xf4dcc4,{roughness:.5}),at=(u,v)=>[x+u*cos(turn)+v*sin(turn),z-u*sin(turn)+v*cos(turn)]
 // The heap it stands on.
 {const g=new T.CylinderGeometry(9,11.5,2.4,40,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=atan2(p.getZ(i),p.getX(i)),k=1+.07*sin(a*3)+.04*sin(a*7);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();add(g,sand,x,y+.6,z)}
 const Y=y+1.7
 const tower=(u,v,r,h,color,roof)=>{
   const [X,Z]=at(u,v);lathe(sand,[[r*1.18,0],[r*1.02,h*.5],[r*.94,h*.86],[r*1.16,h*.9],[r*1.16,h],[0,h]],X,Y,Z,28)
   const n=8;for(let i=0;i<n;i++){const a=i/n*2*PI;box(sand,X+cos(a)*r*.98,Y+h+r*.2,Z-sin(a)*r*.98,r*.36,r*.42,r*.42,.07,0,a)}
   for(const a of [0,PI/2,-PI/2]){const b=turn+a;add(new T.CircleGeometry(r*.2,16).scale(1,1.6,1),dark,X+sin(b)*r*1.04,Y+h*.66,Z+cos(b)*r*1.04,-.06,b)}
   let top=Y+h
   if(roof){add(new T.ConeGeometry(r*.9,r*2.1,28),sand,X,top+r*1.05,Z);top+=r*2}
   rod(shell,[X,top-.1,Z],[X,top+3.1,Z],.09,.07);cloth.push({x:X,y:top+3,z:Z,s:2.3,color})
 }
 tower(-6,5,1.9,5.2,0xe8702a);tower(6,5,1.9,5.2,0x2f78c4);tower(-5.4,-4.4,1.9,6.4,0xf0b52e);tower(5.4,-4.4,1.9,6.4,0xd0432c);tower(0,-1.2,3,9,0xe8702a,true)
 const wall=(a,b,h)=>{const [ax,az]=at(...a),[bx,bz]=at(...b),long=hypot(ax-bx,az-bz),t=atan2(ax-bx,az-bz),mx=(ax+bx)/2,mz=(az+bz)/2;box(sand,mx,Y+h/2,mz,1.5,h,long,.1,0,t);const n=floor(long/1.5);for(let i=0;i<n;i++){const k=(i+.5)/n;box(sand,ax+(bx-ax)*k,Y+h+.3,az+(bz-az)*k,1.5,.7,.75,.07,0,t)}}
 wall([-6,5],[6,5],3.6);wall([-6,5],[-5.4,-4.4],3.6);wall([6,5],[5.4,-4.4],3.6)
 {const [X,Z]=at(0,5.8),g=new T.Shape();g.moveTo(-1.1,0);g.lineTo(-1.1,1.5);g.absarc(0,1.5,1.1,PI,0,true);g.lineTo(1.1,0);add(new T.ShapeGeometry(g,16),dark,X,Y+.05,Z,0,turn)}
 for(let i=0;i<9;i++){const [X,Z]=at(-4+i,6.6+.4*sin(i*2));add(new T.SphereGeometry(.3,12,8).scale(1.2,.6,1),shell,X,Y+.1,Z,.3,i)}
 // The bucket and the spade.
 const red=mat(0xd0432c,{roughness:.4,side:T.DoubleSide}),yellow=mat(0xf2b632,{roughness:.4}),blue=mat(0x2f78c4,{roughness:.4})
 {const [X,Z]=at(-12.4,4.5),g=new T.LatheGeometry([[0,0],[2.2,0],[3.05,5.2],[3.3,5.2],[3.3,5.6],[2.95,5.6],[2.1,.3],[0,.3]].map(p=>new T.Vector2(...p)),36);add(g,red,X,y-.1,Z,0,0,.07);add(new T.TorusGeometry(3.2,.16,8,30,PI),yellow,X-.4,y+5.3,Z,-.7,turn,0)
  for(let i=0;i<5;i++){const a=turn+(i-2)*.55;add(new T.CircleGeometry(.5,5),yellow,X+sin(a)*2.78,y+2.6,Z+cos(a)*2.78,-.16,a)}}
 {const [X,Z]=at(11.6,5.6);rod(blue,[X,y-.6,Z],[X+1,y+8.6,Z-.8],.34,.3);add(new T.TorusGeometry(.95,.26,10,24),blue,X+1.1,y+9.4,Z-.9,0,turn);box(blue,X-.1,y+.6,Z,2.8,3.4,.3,.12,-.08,turn,-.1)}
}

// A bin of slats, full to the top with what the kitchen and the garden left.
export function compost({kit,scene,x,z,y,turn,timber,moving}){
 const {mat,add,box,rod,rand,put}=kit,W=15,D=9.5,H=9.4,at=(u,v)=>[x+u*cos(turn)+v*sin(turn),z-u*sin(turn)+v*cos(turn)]
 for(const [u,v] of [[-W/2,-D/2],[W/2,-D/2],[-W/2,D/2],[W/2,D/2]]){const [X,Z]=at(u,v);box(timber[1],X,y+H/2,Z,.9,H+1.6,.9,.08,0,turn)}
 for(let i=0;i<5;i++){const h=y+1+i*1.95;for(const v of [-1,1]){const [X,Z]=at(0,v*(D/2+.3));box(timber[(i+(v>0))%3],X,h,Z,W+1.2,1.45,.34,.06,0,turn+.004*sin(i*5),.008*sin(i*7))}for(const u of [-1,1]){const [X,Z]=at(u*(W/2+.3),0);box(timber[(i+2)%3],X,h,Z,.34,1.45,D+.8,.06,0,turn)}}
 const rot=mat(0x5d3f28,{roughness:1}),T0=y+H-.9
 {const [X,Z]=at(0,0),g=new T.SphereGeometry(1,28,12,0,PI*2,0,PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=atan2(p.getZ(i),p.getX(i));p.setY(i,p.getY(i)*(1+.1*sin(a*5)))}g.scale(W/2,3.4,D/2);g.computeVertexNormals();add(g,rot,X,T0-.4,Z,0,turn);box(rot,X,y+H/2-.6,Z,W-.4,H-1,D-.4,0,0,turn)}
 const top=(u,v)=>T0-.4+3.4*Math.sqrt(max(0,1-(u/W*2)**2-(v/D*2)**2))
 const carrot=mat(0xee7a24,{roughness:.55}),leaf=mat(0x5f9a3c,{roughness:.75,side:T.DoubleSide}),pale=mat(0xb8cf72,{roughness:.7,side:T.DoubleSide}),apple=mat(0xc8372c,{roughness:.35}),shell=mat(0xf4ead8,{roughness:.6,side:T.DoubleSide})
 const fruit=(u,v,r,tone,tilt)=>{const [X,Z]=at(u,v);for(const {geometry,material} of pumpkin(mat,r,peel[tone]))put(geometry.rotateZ(tilt).rotateY(u).translate(X,top(u,v)+r*.45,Z),material)}
 fruit(-3.4,.6,2.5,0,.3);fruit(2.9,-1,1.9,1,-.35);fruit(.4,2,1.4,3,.5)
 for(const [u,v,a,b] of [[-6.2,2.2,.5,.9],[-.8,3.4,2.2,.8],[5.4,1.4,-.6,1.1],[4.2,3,1.2,.9],[-5.6,-2,3.6,1]]){
   const [X,Z]=at(u,v),h=top(u,v)+.7,e=new T.Euler(b,a,0,'YXZ'),up=new T.Vector3(0,1,0).applyEuler(e)
   add(new T.ConeGeometry(.68,4.4,16).rotateX(PI),carrot,X,h,Z,b,a);for(let i=0;i<5;i++)add(new T.ConeGeometry(.2,2.1,5).translate(0,1,0).rotateZ((i-2)*.24),leaf,X+up.x*2.2,h+up.y*2.2,Z+up.z*2.2,b,a+i*.9)
 }
 for(const [u,v,r] of [[-1,-2.2,1.5],[6,-1.8,1.3]]){const [X,Z]=at(u,v),h=top(u,v)+r*.6;add(new T.SphereGeometry(r*.86,20,14),pale,X,h,Z);for(let i=0;i<7;i++)add(new T.SphereGeometry(r,14,8,0,1.5,.5,1.5),i%2?leaf:pale,X,h,Z,.12*sin(i),i*.95)}
 for(const [u,v] of [[1.6,.9],[5,-.1],[-6.4,-.2]]){const [X,Z]=at(u,v);add(new T.SphereGeometry(.85,18,12).scale(1,.9,1),apple,X,top(u,v)+.7,Z);rod(rot,[X,top(u,v)+1.3,Z],[X+.15,top(u,v)+1.9,Z],.06)}
 for(const [u,v,a] of [[-4.6,3.2,.4],[2.2,3.1,2],[3.8,-3,4]]){const [X,Z]=at(u,v);add(new T.SphereGeometry(.8,16,8,0,PI*2,0,PI*.55),shell,X,top(u,v)+.6,Z,PI*.9,a)}
 // The fork stands in it.
 {const steel=mat(0x8f999c,{metalness:.5,roughness:.45}),[X,Z]=at(-1.3,-.6),h=top(-1.3,-.6);rod(timber[2],[X,h+1.6,Z],[X-1.6,h+11,Z-.8],.3,.26);const [px,pz]=[cos(turn),-sin(turn)];rod(steel,[X-px*1.3,h+1.6,Z-pz*1.3],[X+px*1.3,h+1.6,Z+pz*1.3],.2);for(let i=-1.5;i<2;i++)rod(steel,[X+px*i*.84,h+1.6,Z+pz*i*.84],[X+px*i*.84+.4,h-1.4,Z+pz*i*.84+.2],.13,.08)
  rod(timber[2],[X-1.6-px*1.1,h+11,Z-.8-pz*1.1],[X-1.6+px*1.1,h+11,Z-.8+pz*1.1],.3)}
 // Two that rolled away.
 for(const [u,v,r,t] of [[W/2+3.6,D/2+.6,2,1],[W/2+5.2,D/2-3.4,1.4,0]]){const [X,Z]=at(u,v);for(const {geometry,material} of pumpkin(mat,r,peel[t]))put(geometry.rotateX(.25).rotateY(u).translate(X,y+r*.62,Z),material)}
 // Bees over the heap.
 const bees=new T.InstancedMesh(new T.SphereGeometry(.2,8,6).scale(1,.8,1.4),mat(0xf0b52e,{roughness:.6}),9),o=new T.Object3D();bees.frustumCulled=false;scene.add(bees)
 moving.push((t,dt,px,pz)=>{bees.visible=hypot(px-x,pz-z)<70;if(!bees.visible)return
   for(let i=0;i<9;i++){const k=i*2.1,q=t*(1.1+.1*i)+k;o.position.set(x+5*sin(q)+2*sin(q*2.3),y+H+4+1.6*sin(q*1.7+k),z+4*cos(q*.8)+1.5*sin(q*3.1));o.rotation.y=q*2;o.updateMatrix();bees.setMatrixAt(i,o.matrix)}
   bees.instanceMatrix.needsUpdate=true})
}

// Several parts, each in one color, as one shape.
function tinted(parts){
 const c=new T.Color()
 return mergeGeometries(parts.map(([g,color])=>{
   g=g.index?g.toNonIndexed():g;c.set(color)
   const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 }))
}
// Sunflowers in clay pots outside Flowerpot Bend. They nod in the wind and look at
// the road. `list` holds [x, y, z, which way it looks, size].
export function sunflowers({kit,scene,list,moving}){
 const {mat,lathe,add}=kit,clay=[mat(0xc8623a,{roughness:.85}),mat(0xb5522f,{roughness:.85}),mat(0x2f8a86,{roughness:.5})],earth=mat(0x4a3024,{roughness:1}),cream=mat(0xf0dfba,{roughness:.8})
 const parts=[],stem=new T.CatmullRomCurve3([[0,0,0],[.25,3.4,-.1],[-.15,7,.1],[0,9.6,.5],[0,10.3,1.3]].map(p=>new T.Vector3(...p)))
 parts.push([new T.TubeGeometry(stem,18,.26,8),'#5f8f3a'])
 for(const [y,a] of [[2.6,.4],[4.4,2.5],[6.2,4.6]])parts.push([new T.SphereGeometry(1,12,8).scale(1.7,.12,.8).translate(1.7,0,0).rotateZ(.35).rotateY(a).translate(0,y,0),'#4f8c3c'])
 const head=(g,z=0)=>g.translate(0,0,z).rotateX(.18).translate(0,10.4,1.5)
 for(const [n,r,k,color,z] of [[17,2.35,1.15,'#e9961f',-.12],[15,2,1,'#ffc638',.06]])for(let i=0;i<n;i++){const a=(i+(z>0?.5:0))/n*2*PI;parts.push([head(new T.SphereGeometry(1,10,6).scale(1.15*k,.42*k,.12).translate(r,0,0).rotateZ(a),z),color])}
 parts.push([head(new T.SphereGeometry(1.55,24,14).scale(1,1,.42),.12),'#5a3620'],[head(new T.TorusGeometry(1.18,.3,8,26),.42),'#7a4a28'])
 const flowers=new T.InstancedMesh(tinted(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.7}),list.length),o=new T.Object3D()
 flowers.castShadow=flowers.receiveShadow=true;flowers.frustumCulled=false;scene.add(flowers)
 list.forEach(([x,y,z,,k],i)=>{
   const pot=clay[i%3]
   lathe(pot,[[0,0],[2*k,0],[2.6*k,3.3*k],[3*k,3.3*k],[3.05*k,4.2*k],[2.6*k,4.2*k],[2.55*k,3.7*k]],x,y-.3,z,30)
   add(new T.CircleGeometry(2.6*k,24).rotateX(-PI/2),earth,x,y+3.5*k,z)
   if(i%3===2)add(new T.CylinderGeometry(2.44*k,2.36*k,.6*k,30,1,true),cream,x,y+1.7*k,z)
   kit.claim(x,z,3*k)
 })
 o.rotation.order='YXZ'
 const pose=(t,dt,px,pz)=>{
   if(px!==undefined&&hypot(px-list[0][0],pz-list[0][2])>130)return
   list.forEach(([x,y,z,a,k],i)=>{o.position.set(x,y+3.3*k,z);o.rotation.set(.05*sin(t*1.1+i),a+.12*sin(t*.5+i*2),.07*sin(t*.9+i*1.7));o.scale.setScalar(k*(.92+.16*((i*7)%5)/4));o.updateMatrix();flowers.setMatrixAt(i,o.matrix)});flowers.instanceMatrix.needsUpdate=true
 }
 pose(0);moving.push(pose)
}
// A kettle grill outside the Decking, with the lid hung on its side, supper on the
// grate and a little smoke.
export function grill({kit,scene,x,y,z,turn,moving}){
 const {mat,add,rod,lathe,box}=kit,red=mat(0xc23b2a,{roughness:.3}),iron=mat(0x2b2a30,{roughness:.6}),steel=mat(0xc9ccd0,{roughness:.35,metalness:.6}),wood=mat(0xb57a40,{roughness:.8}),coal=mat(0xff7a2a,{emissive:0xff5a14,emissiveIntensity:1.6,roughness:.9}),sausage=mat(0x9a4a28,{roughness:.45}),corn=mat(0xf4c23a,{roughness:.6}),husk=mat(0x6fa04a,{roughness:.8})
 const at=(u,h,v)=>[x+u*cos(turn)+v*sin(turn),y+h,z-u*sin(turn)+v*cos(turn)],R=6,H=11.5
 lathe(red,[[0,-4.2],[2.6,-3.9],[4.6,-2.6],[5.8,-.6],[R,.6],[R+.35,.7],[R+.35,1.05],[R-.2,1.05],[R-.35,.4]],...at(0,H,0),44)
 add(new T.CircleGeometry(R-.5,36).rotateX(-PI/2),coal,...at(0,H+.1,0))
 for(let u=-5;u<=5;u+=.9){const w=Math.sqrt(R*R-u*u)-.2;rod(steel,at(u,H+1,-w),at(u,H+1,w),.1,.1,6)}
 for(let i=0;i<3;i++){const a=i*2*PI/3+.5;rod(steel,at(3.4*cos(a),H-2.8,3.4*sin(a)),at(5.6*cos(a),.2,5.6*sin(a)),.3,.3,10)}
 for(const s of [-1,1])add(new T.CylinderGeometry(1.3,1.3,.7,24).rotateZ(PI/2),iron,...at(4.6+s*.1,1.2,s*3.4),0,turn)
 for(const [u,v,a] of [[-2.6,-1.6,.3],[-2.8,.2,.2],[-2.4,2,.35],[-.2,-3,.1]])add(new T.CapsuleGeometry(.5,2.4,6,14).rotateX(PI/2),sausage,...at(u,H+1.55,v),0,turn+a)
 for(const [u,v] of [[1.8,-1.6],[2.2,.6],[1.6,2.7]]){add(new T.CapsuleGeometry(.62,2.2,6,14).rotateZ(PI/2),corn,...at(u,H+1.65,v),0,turn+.25);add(new T.ConeGeometry(.75,1.6,12).rotateZ(-PI/2),husk,...at(u+2,H+1.65,v-.5),0,turn+.25)}
 // The lid hangs from its hook, and a shelf holds the tongs.
 const lid=new T.SphereGeometry(R+.2,40,14,0,2*PI,0,PI*.42).scale(1,.8,1);add(lid,red,...at(-9.4,H-2.4,0),0,turn,PI/2);add(new T.TorusGeometry(1,.24,8,18,PI),iron,...at(-14.2,H-2.4,0),0,turn,PI/2)
 box(wood,...at(9,H+.6,0),5,.5,6.4,.1,0,turn);for(const v of [-2.4,2.4])rod(steel,at(6,H-.8,v),at(10.6,H+.4,v),.16,.16,8)
 for(const s of [-1,1])rod(steel,at(7.6,H+1.1,s*.3),at(11,H+1.1,s*.9),.12,.12,8)
 const smoke=puffs({scene,paint:kit.paint})(12,{color:0xfff0e0,opacity:.55})
 kit.claim(x,z,9)
 moving.push((t,dt,px,pz)=>{
   smoke.mesh.visible=px===undefined||hypot(px-x,pz-z)<110;if(!smoke.mesh.visible)return
   smoke.each((i,put)=>{const u=(t*.13+i/12)%1;put(x+1.2*sin(i*2.4)+3.4*u*u+.5*sin(t*.8+i),y+H+1.8+14*u,z+1.2*cos(i*2.4)+1.6*u,2.4+6*u,min(1,u*6)*(1-u))})
 })
}
