// Three landmarks of the Toybox Grand Prix that stand outside the wide bends, one
// function each: a jack-in-the-box, a crane built of bricks and a carousel.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,min,max,exp,hypot,floor}=Math
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}

// One mesh out of many parts that move together. Each part has its own color.
export function whole(parts,roughness=.45){
 const ink=new T.Color(),list=parts.map(([g,color])=>{
   g=g.index?g.toNonIndexed():g;ink.set(color)
   const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)ink.toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 })
 const o=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({roughness,vertexColors:true}))
 o.castShadow=o.receiveShadow=true;return o
}
export const block=(w,h,d,x,y,z,r=.15)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
export const pin=(r,h,x,y,z,top=r,sides=20)=>new T.CylinderGeometry(top,r,h,sides).translate(x,y,z)
// A brick with knobs, by its middle and its number of knobs both ways.
export function brick(nx,nz,x,y,z,color,h=1.5,pitch=1.2){
 const out=[[block(nx*pitch-.06,h-.05,nz*pitch-.06,x,y,z,.1),color]]
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)out.push([pin(.36,.3,x+(i-(nx-1)/2)*pitch,y+h/2+.13,z+(j-(nz-1)/2)*pitch,.36,12),color])
 return out
}

// Winds itself up, and out jumps a bear on a spring.
export function jackBox({kit,scene,larder,x,y,z,turn,moving,tints}){
 const {mat,paint}=kit,W=9,H=8.4,root=new T.Group();root.position.set(x,y,z);root.rotation.y=turn;root.scale.setScalar(1.45);scene.add(root)
 const panel=k=>mat(0xffffff,{roughness:.5,map:paint(256,256,(c,w,h)=>{
   const a=tints[k?4:1],b='#f6e2b8';c.fillStyle=a;c.fillRect(0,0,w,h)
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2){c.fillStyle='#ffffff20';c.fillRect(i*64,j*64,64,64)}
   c.strokeStyle='#e6a52a';c.lineWidth=26;c.strokeRect(13,13,w-26,h-26)
   c.fillStyle=b;c.beginPath();for(let i=0;i<10;i++){const r=i%2?33:74,q=i*PI/5-PI/2;c.lineTo(128+r*cos(q),132+r*sin(q))}c.closePath();c.fill()
 })}),sides=[panel(0),panel(1)]
 const shell=new T.Mesh(new RoundedBoxGeometry(W,H,W,2,.4),[sides[0],sides[0],sides[1],sides[1],sides[1],sides[1]]);shell.position.y=H/2+.5;shell.castShadow=shell.receiveShadow=true;root.add(shell)
 root.add(whole([...[-1,1].flatMap(a=>[-1,1].map(b=>[new T.SphereGeometry(.95,16,12).translate(a*(W/2-.9),.6,b*(W/2-.9)),'#e6a52a'])),[block(W+.5,.7,W+.5,0,H+.35,0,.2),'#d99a3a'],[block(W-1.3,.3,W-1.3,0,H+.66,0,.05),'#2a2632']]))
 const lid=whole([[block(W+.3,.7,W+.3,0,.35,W/2,.25),'#c94f30'],[block(W-2.4,.25,W-2.4,0,.8,W/2,.1),'#2f5f9c']]);lid.position.set(0,H+.7,-W/2);root.add(lid)
 const crank=whole([[pin(.35,2.2,0,0,0).rotateZ(PI/2),'#d9a050'],[block(.5,3.2,.7,1.1,1.3,0,.2),'#d9a050'],[pin(.42,2,0,0,0).rotateZ(PI/2).translate(2.1,2.6,0),'#c94f30'],[new T.SphereGeometry(.62,14,10).translate(3.1,2.6,0),'#c94f30']]);crank.position.set(W/2+.9,H*.55,0);root.add(crank)
 class Coil extends T.Curve{getPoint(t,p=new T.Vector3()){const a=t*7*2*PI;return p.set(1.9*cos(a),t*9,1.9*sin(a))}}
 const spring=new T.Mesh(new T.TubeGeometry(new Coil(),150,.2,6),mat(0xf4b92e,{roughness:.35,side:T.DoubleSide}));spring.position.y=2;spring.castShadow=true;root.add(spring)
 const bear=new T.Group();bear.add(larder.model('bear',new T.Matrix4().makeScale(1.75,1.75,1.75)));root.add(bear)
 moving.push((t,dt,px,pz)=>{
   if(px!==undefined&&hypot(px-x,pz-z)>120)return
   const c=t%13,out=c<4?0:c<9.6?1-exp(-3.2*(c-4))*cos(9*(c-4)):1-ease((c-9.6)/1.6),open=c<4?.03*sin(t*30)*ease((c-3)/.8):c<9.6?min(1,(c-4)*7):1-ease((c-10.3)/.9)
   crank.rotation.x=c<4?c*5:c>10.6?20:20
   lid.rotation.x=-1.95*max(0,open)
   const top=3+max(0,out)*8.5;spring.scale.set(1,max(.06,(top-2)/9),1)
   bear.position.set(.5*sin(t*2.1)*out,top,.4*cos(t*1.7)*out);bear.rotation.set(.07*sin(t*3.1)*out,.25*sin(t*.9),.1*sin(t*2.3)*out);bear.visible=spring.visible=out>.02
 })
}

// Bricks as high as the bookcase. The arm swings from side to side with a load.
export function brickCrane({scene,x,y,z,turn,moving,shade}){
 const red='#c94f30',yellow='#e6a52a',blue='#2f5f9c',green='#3f8458',cream='#f3e2bd',dark='#2a2632',parts=[],UP=25
 for(let r=0;r<3;r++)for(const [i,k] of [[-1,0],[1,1]])parts.push(...(r%2?brick(4,8,i*2.4,.75+r*1.5,0,[blue,green,red][(r+k)%3]):brick(8,4,0,.75+r*1.5,i*2.4,[blue,green,red][(r+k)%3])))
 // The mast: four posts, a ring of bricks now and then, and braces.
 for(const a of [-1,1])for(const b of [-1,1])parts.push([block(1.15,UP-4.5,1.15,a*1.8,4.5+(UP-4.5)/2,b*1.8,.1),yellow])
 for(let h=8,k=0;h<UP;h+=4,k++){for(const s of [-1,1]){parts.push([block(4.8,.8,1.2,0,h,s*1.8,.1),yellow],[block(1.2,.8,4.8,s*1.8,h,0,.1),yellow]);parts.push([block(.5,5.2,.5,0,0,0,.08).rotateZ(k%2?.72:-.72).translate(0,h-2,s*1.8),cream],[block(.5,5.2,.5,0,0,0,.08).rotateX(k%2?.72:-.72).translate(s*1.8,h-2,0),cream])}}
 parts.push([pin(3,.9,0,UP+.3,0,2.7,28),dark])
 const base=whole(parts);base.position.set(x,y,z);base.rotation.y=turn;scene.add(base);shade(x,z,15,15)
 const swing=[...brick(4,4,0,1.6,0,red),[block(3.4,3.4,3.6,0,4,2.2,.3),blue],[block(2.6,1.8,.3,0,4.3,4.05,.1),'#ffd98a'],[block(.3,1.8,2,1.75,4.3,2.6,.1),'#ffd98a'],[block(.3,1.8,2,-1.75,4.3,2.6,.1),'#ffd98a']]
 for(const s of [-1,1])swing.push([block(.7,.7,26,s*1,7,7.6,.12),yellow])
 swing.push([block(.6,.6,25,0,8.9,7.4,.12),yellow]);for(let k=0;k<13;k++)swing.push([block(.3,2.4,.3,0,0,0,.05).rotateX(k%2?.7:-.7).translate(k%2?.5:-.5,8,-3.6+k*1.85),cream])
 swing.push(...brick(4,3,0,6.4,-4.6,dark),...brick(4,3,0,4.9,-4.6,blue),[pin(.3,6,0,10.4,0),yellow],[new T.SphereGeometry(.8,16,12).translate(0,13.7,0),red])
 for(const [e,l] of [[17,18.6],[-5,8]])swing.push([new T.CylinderGeometry(.09,.09,hypot(e,4.4),5).rotateX(Math.atan2(e,-4.4)).translate(0,11.1,e/2),dark])
 const arm=whole(swing);arm.position.set(x,y+UP+.4,z);scene.add(arm)
 const load=new T.Group(),bricks=whole([...brick(4,2,0,-.8,0,red),...brick(2,2,-1.2,.7,0,yellow),...brick(2,2,1.2,.7,0,green),[pin(.5,.9,0,2.4,0,.3),dark]]),rope=new T.Mesh(new T.CylinderGeometry(.09,.09,1,5).translate(0,.5,0),new T.MeshStandardMaterial({color:0x2a2632,roughness:.8}));rope.position.y=2.6;load.add(bricks,rope);arm.add(load)
 moving.push((t,dt,px,pz)=>{
   if(px!==undefined&&hypot(px-x,pz-z)>130)return
   const a=.75*sin(t*.23),way=11.5+4.5*sin(t*.17+1),low=6+5.5*(.5+.5*sin(t*.31))
   arm.rotation.y=turn+a;load.position.set(0,6.6-low-2.6,way);load.rotation.set(.05*sin(t*1.3),t*.12,-.1*cos(t*.23)+.04*sin(t*1.6));rope.scale.y=low
 })
}

// Toys going round under a striped roof with lamps along its edge.
export function carousel({kit,scene,larder,x,y,z,moving,tints,shade}){
 const {mat,paint}=kit,R=7.4,H=8.6,cream='#f3e2bd',gold='#d9a050'
 const base=whole([[pin(R+1.3,.8,0,.4,0,R+1.1,44),'#c94f30'],[pin(R+.5,2.4,0,1.9,0,R+.5,44),'#2f5f9c'],[pin(R+.9,.5,0,3.3,0,R+.9,44),cream]]);base.position.set(x,y,z);scene.add(base);shade(x,z,21,21)
 const ride=new T.Group();ride.position.set(x,y+3.5,z);scene.add(ride)
 const fixed=[[pin(1.7,H,0,H/2,0,1.5,16),'#2f8a86'],[pin(2,.6,0,.3,0,2,24),gold],[pin(1.9,.6,0,H-.6,0,1.9,24),gold]],N=6
 for(let i=0;i<N;i++){const a=i/N*2*PI;fixed.push([pin(.16,H,5.2*cos(a),H/2,5.2*sin(a),.16,8),gold])}
 fixed.push([new T.SphereGeometry(.8,16,12).translate(0,H+5.4,0),gold]);ride.add(whole(fixed,.4))
 const cloth=mat(0xffffff,{roughness:.65,side:T.DoubleSide,map:paint(768,64,(c,w,h)=>{for(let i=0;i<12;i++){c.fillStyle=i%2?'#f6e6c4':['#c94f30','#2f5f9c'][(i>>1)%2];c.fillRect(i*w/12,0,w/12+1,h)}})})
 const roof=new T.Mesh(new T.LatheGeometry([[R+.8,-1.2],[R+.9,0],[R*.6,1.7],[2,3.6],[.2,5]].map(p=>new T.Vector2(...p)),48),cloth);roof.position.y=H;roof.castShadow=true;ride.add(roof)
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.34,10,8),mat(0xffc46a,{emissive:0xffa53a,emissiveIntensity:2}),24),e=new T.Object3D();for(let i=0;i<24;i++){const a=i/24*2*PI;e.position.set((R+1)*cos(a),H,(R+1)*sin(a));e.updateMatrix();bulbs.setMatrixAt(i,e.matrix)}ride.add(bulbs)
 const riders=[['triceratops',1.7],['taxi',2.6],['bear',1.5],['police',2.6],['trex',1.1],['carred',2.6]].map(([id,k],i)=>{const o=new T.Group();o.add(larder.model(id,new T.Matrix4().makeScale(k,k,k)));const a=i/N*2*PI;o.position.set(5.2*cos(a),0,5.2*sin(a));o.rotation.y=-a;ride.add(o);return o})
 moving.push((t,dt,px,pz)=>{
   if(px!==undefined&&hypot(px-x,pz-z)>130)return
   ride.rotation.y=-t*.55;riders.forEach((o,i)=>o.position.y=1.5+1.1*sin(t*1.6+i*PI*2/3))
 })
}
