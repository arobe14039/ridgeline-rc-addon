// The end of a cup: the best three on a homemade podium at the start line, with a
// trophy, a banner and confetti, seen from a camera that swings slowly from side
// to side. racing.js says who won, game.js puts the cars here.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {plywood,CLOTH} from './homemade.js'
import {texture} from './vehicle.js'
const {sin,cos,min,max,PI}=Math
const ease=k=>k*k*(3-2*k),clamp=(x,l,h)=>max(l,min(h,x))
// To the right of the camera's view, height and paint of the steps for the first three.
export const STEPS=[[0,1.75,'#f3b52c'],[-3.9,1.2,'#cfd6dc'],[3.9,.8,'#d98a4e']]
const WIDE=3.7,DEEP=4,LOW=1.2
// `steps`: places like STEPS, and `blocks(root)` puts own ones there instead of the plywood (roamgames.js).
export function createPodium({steps=STEPS,blocks}={}){
 const root=new T.Group(),burst={at:0,n:0},from=new T.Vector3()
 let spot=null,clock=0,banner=null,shown='',floorAt=null
 root.name='podium';root.visible=false
 function build(){
   const wood=new T.MeshStandardMaterial({map:texture(256,256,plywood),color:0xe2b77e,roughness:.8})
   const mesh=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
   if(blocks)blocks(root);else steps.forEach(([x,h,paint],i)=>{
     mesh(new RoundedBoxGeometry(WIDE,h+LOW,DEEP,2,.07),wood,x,(h-LOW)/2,0)
     // A painted front with its number, and a strip of tape along the top edge.
     const front=texture(512,Math.round(512*h/WIDE*1.02),(c,w,H)=>{
       c.fillStyle=paint;c.fillRect(0,0,w,H);c.fillStyle='rgba(255,255,255,.16)';for(let y=0;y<H;y+=14)c.fillRect(0,y,w,5)
       c.font='900 '+H*.86+'px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2a2018';c.fillText(i+1,w/2-H*.03,H*.56)
     })
     mesh(new T.PlaneGeometry(WIDE-.24,h-.14),new T.MeshStandardMaterial({map:front,roughness:.7}),x,h/2,DEEP/2+.012)
     mesh(new RoundedBoxGeometry(WIDE+.02,.1,.42,1,.03),new T.MeshStandardMaterial({color:0x2b6fd6,roughness:.6}),x,h-.03,DEEP/2-.2)
   })
   // The trophy: a gold cup on a stack of thread spools.
   const gold=new T.MeshStandardMaterial({color:0xffc021,metalness:.85,roughness:.24,emissive:0xff9a00,emissiveIntensity:.12,side:T.DoubleSide}),cup=new T.Group()
   const turn=(points,m,y=0)=>{const o=new T.Mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),36),m);o.position.y=y;o.castShadow=true;cup.add(o);return o}
   turn([[0,0],[.42,0],[.44,.07],[.2,.16],[.1,.3],[.12,.42],[.36,.62],[.52,.9],[.56,1.25],[.6,1.28],[.55,1.3],[.48,.92],[.3,.66],[0,.58]],gold,.55)
   for(const s of [-1,1]){const o=new T.Mesh(new T.TorusGeometry(.24,.05,10,24,PI*1.15),gold);o.position.set(s*.56,1.5,0);o.rotation.z=s>0?-PI*.55:PI*.4;o.castShadow=true;cup.add(o)}
   turn([[0,0],[.5,0],[.5,.1],[.36,.12],[.36,.42],[.5,.44],[.5,.55],[0,.55]],new T.MeshStandardMaterial({color:0xc43d2e,roughness:.7}))
   cup.position.set(2.05,0,DEEP/2+.75);cup.scale.setScalar(.8);root.add(cup);root.cup=cup
   // The banner between two dowels.
   const pole=new T.MeshStandardMaterial({color:0xc98a45,roughness:.8})
   for(const s of [-1,1]){mesh(new T.CylinderGeometry(.09,.09,7.4,12),pole,s*6.3,3.1,-DEEP/2-.5);mesh(new T.SphereGeometry(.2,16,12),new T.MeshStandardMaterial({color:0xc43d2e,roughness:.5}),s*6.3,6.9,-DEEP/2-.5)}
   banner=mesh(new T.PlaneGeometry(12.6,2.3,24,1),new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide}),0,5.55,-DEEP/2-.5)
   const at=banner.geometry.attributes.position
   // It sags a little between the poles.
   for(let i=0;i<at.count;i++){const u=at.getX(i)/6.3;at.setY(i,at.getY(i)-.35*(1-u*u));at.setZ(i,.12*sin(u*9))}
   banner.geometry.computeVertexNormals()
 }
 function name(text){
   if(shown===text)return
   shown=text;banner.material.map?.dispose()
   banner.material.map=texture(1536,280,(c,w,h)=>{
     const [cloth,trim,ink]=CLOTH[0];c.fillStyle=cloth;c.fillRect(0,0,w,h)
     const s=h/9;for(let x=0;x<w/s;x++)for(const y of [0,1])for(const top of [0,h-2*s]){c.fillStyle=(x+y)%2?'#1c1f24':'#ffffff';c.fillRect(x*s,top+y*s,s,s)}
     c.fillStyle=trim;c.font='900 '+h*.5+'px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text.toUpperCase(),w/2,h*.52,w*.86)
   });banner.material.needsUpdate=true
 }
 return {
   get on(){return !!spot},
   // Stands at `next`, {x, z, y, a}, and looks along a. `title` is on the banner.
   show(scene,next,title,ground){
     if(!root.children.length)build()
     name(title);spot=next;clock=0;burst.at=.4;burst.n=0
     // On the highest ground below it.
     const y=max(...[-5.5,0,5.5].flatMap(u=>[-2,2].map(w=>ground(next.x+u*cos(next.a)-w*sin(next.a),next.z-u*sin(next.a)-w*cos(next.a)))).filter(Number.isFinite))
     floorAt=y;root.position.set(next.x,y+.02,next.z);root.rotation.y=next.a+PI
     root.visible=true;scene.add(root);root.updateMatrixWorld(true)
   },
   hide(){if(!spot)return;spot=null;root.visible=false;root.removeFromParent()},
   // Puts a car on its step. `low` is the height of its tires above its middle, below zero.
   place(rig,k,low){
     // Whoever is not among the first three stands beside it, by turns left and right.
     const [x,h]=steps[k]??[(k%2?-1:1)*(7.4+3*(k-3>>1)),0]
     rig.p.position.copy(from.set(x,h-low,k<3?.1:1.4).applyMatrix4(root.matrixWorld))
     // Its nose towards the camera, turned to show a side.
     rig.p.quaternion.setFromAxisAngle(from.set(0,1,0),root.rotation.y+PI+[.55,.5,-.5][k]??(k%2?.4:-.4))
     rig.p.scale.setScalar(1);rig.p.visible=true
   },
   // `side` is the share of the picture that the standings cover, on the right
   // when it is wide and below when it is tall.
   film(cam,look,dt,side=.35){
     clock+=dt
     const k=ease(clamp(clock/3.2,0,1)),wide=cam.aspect>1,far=(wide?10.5:9.5+3.2/cam.aspect)*(1-.42*(1-k))
     const swing=(.32*sin(clock*.23)-.5*(1-k)),up=2.6+.8*sin(clock*.17)+1.2*(1-k)
     const local=from.set(far*sin(swing),up,far*cos(swing)+1.5).applyMatrix4(root.matrixWorld)
     cam.position.copy(local)
     // Aimed past the cars, so that they stand clear of the standings.
     const shift=wide?side*far*.62*k*Math.tan(cam.fov*PI/360)*cam.aspect*1.5:0
     look.set(shift*cos(swing),wide?1.9:.2,-shift*sin(swing)).applyMatrix4(root.matrixWorld)
     root.cup.rotation.y=clock*.8
   },
   // Where to throw the next handful of confetti, or null.
   party(){
     if(!spot||clock<burst.at)return null
     burst.at=clock+(clock<9?.7:2.6);const s=burst.n++%2?-1:1
     return from.set(s*5.4,4.2,-.5).applyMatrix4(root.matrixWorld)
   },
   get floor(){return floorAt}}
}
