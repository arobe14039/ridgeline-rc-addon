// A toy train that goes round the room on a shelf above the cupboards. Nobody can
// drive up there, so nothing in it is solid. Drawn with the room's own material.
import * as T from './node_modules/three/build/three.module.js'
import {loop} from './clutter.js'
import {PLAIN,UPRIGHT,LYING,LAMP,METAL,CARD,honey,walnut,teal,cream,terracotta,copper,iron,tape,orange} from './roomkit.js'
const {PI,sin,round}=Math
const SPEED=15,GAP=1.1

// The shelf. Call while the room is being built. `tunnel`: where the cooker hood
// stands in the way, as [from, to] in x.
export function trainShelf({middle,box,put,rod},{x0,x1,z0,z1,inset,y,tunnel,over=()=>false}){
 const r=15,way=loop(x0+inset,x1-inset,z0+inset,z1-inset,r),W=5.4
 middle(facing=>{
   for(const [x,z,turn,long] of way.legs)facing(x,z,turn,()=>{
     // Along a wall: u is the way the train goes, the wall is on its left.
     box(honey,LYING,long/2,y-.45,0,long+.2,.9,W,.2);box(orange,PLAIN,long/2,y-.45,W/2,long,.42,.24)
     const n=round(long/26)
     for(let i=0;i<=n;i++){
       const u=3+(long-6)*i/n
       // On top of the cupboards it needs no brackets.
       if(over(x+u*Math.cos(turn),z-u*Math.sin(turn)))continue
       box(walnut,UPRIGHT,u,y-1.5,-inset/2+1.4,1.3,1.2,inset+1.6,.2);box(walnut,UPRIGHT,u,y-3.6,-inset+1,1.3,5,1.4,.2);box(walnut,UPRIGHT,u,y-3.2,-inset/2,1,1,inset*.98,.2,.62)}
     // A quarter turn at the end, and a post in the corner of the room.
     const s=new T.Shape();s.absarc(0,0,r+W/2,0,PI/2);s.absarc(0,0,r-W/2,PI/2,0,true)
     put(new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:false,curveSegments:14}).rotateX(-PI/2),honey,LYING,long,y-.9,r)
     put(new T.CylinderGeometry(r-W/2-.12,r-W/2-.12,.42,16,1,true,0,PI/2).scale(1,1,-1),orange,PLAIN,long,y-.45,r)
   })
   // A mouth on each side of the hood.
   for(const [x,s] of [[tunnel[0],-1],[tunnel[1],1]])facing(x,z0+inset,s*PI/2,()=>{
     box(cream,PLAIN,0,y+2.7,.1,6.6,7.2,.7,.3);box(iron,PLAIN,0,y+2.6,.2,5,6,.7,.1)
   })
 })
 return way
}

// The train itself. loose(build) returns one merged shape.
export function shelfTrain(scene,{loose,box,rod,turned,put},material,way,y){
 const wheels=(us,r=.85)=>{for(const u of us)for(const s of [-1,1]){rod(iron,METAL,u,r,s*1.55,r,.5,PI/2);rod(cream,PLAIN,u,r,s*1.84,r*.45,.1,PI/2)}}
 const chassis=(long,color=walnut)=>{box(color,PLAIN,0,1.35,0,long,.7,3,.2);rod(iron,METAL,-long/2-GAP/2,1.3,0,.2,GAP+.6,0,0,PI/2)}
 const kinds=[
   // Engine: teal boiler, terracotta cab, copper bands and a lamp in front.
   [9,()=>{
     chassis(9,terracotta);wheels([-3.1,-1],1.05);wheels([1.4,3.3])
     rod(teal,METAL,1.4,3,0,1.45,5.6,0,0,PI/2);rod(iron,METAL,4.25,3,0,1.5,.35,0,0,PI/2);for(const u of [-.4,1.4,3.2])rod(copper,METAL,u,3,0,1.54,.3,0,0,PI/2)
     rod(iron,METAL,3,4.7,0,.45,1,0,0,0,.7);rod(copper,METAL,3,5.2,0,.78,.25);turned(copper,METAL,[[.8,0],[.75,.5],[.4,.85],[0,.95]],.9,4.3,0,14)
     box(orange,PLAIN,-2.9,3.1,0,3,3,3,.2);box(iron,PLAIN,-2.9,3.7,0,1.5,1.1,3.06);box(iron,PLAIN,-1.36,3.9,0,.1,.9,2);box(teal,PLAIN,-2.9,4.85,0,3.8,.5,3.6,.2)
     put(new T.SphereGeometry(.5,10,8),0xffd9a0,LAMP,4.6,3,0);box(tape,PLAIN,4.6,1.2,0,.5,.8,3.2,.1)
   }],
   // Tender full of coffee beans.
   [5.4,()=>{chassis(5.4,terracotta);wheels([-1.5,1.5]);box(orange,PLAIN,0,2.6,0,5,2,3,.2);for(let i=0;i<14;i++)put(new T.SphereGeometry(.6,6,5).scale(1.2,.7,.8),i%3?0x4a2a18:0x6a3d22,PLAIN,-1.9+(i%5)*.95,3.6+(i%2)*.25,-.9+(i%3)*.9,0,i)}],
   // Oranges.
   [7.6,()=>{chassis(7.6);wheels([-2.4,2.4]);for(const s of [-1,1])box(honey,PLAIN,0,2.3,s*1.4,7.2,1.2,.3);for(const s of [-1,1])box(honey,PLAIN,s*3.5,2.3,0,.3,1.2,3);for(let i=0;i<4;i++)put(new T.SphereGeometry(1.15,12,9),orange,METAL,-2.4+i*1.6,2.9+(i%2)*.4,(i%2?-.25:.25))}],
   // Spare tires.
   [7.6,()=>{chassis(7.6,teal);wheels([-2.4,2.4]);for(const u of [-2.3,0,2.3]){put(new T.TorusGeometry(1.05,.5,7,16),iron,PLAIN,u,3.2,0,0,.5);rod(cream,METAL,u,3.2,0,.6,.5,PI/2,.5)}}],
   // A parcel with blue tape.
   [7.6,()=>{chassis(7.6);wheels([-2.4,2.4]);box(0xd09a58,CARD,-.6,3.1,0,4.4,2.8,2.8,.1);box(tape,PLAIN,-.6,3.12,0,.8,2.84,2.86);box(0xc99555,CARD,2.5,2.5,0,1.6,1.6,2.2,.1)}],
   // Guard's van.
   [6.8,()=>{chassis(6.8,teal);wheels([-2,2]);box(terracotta,PLAIN,0,3,0,5.2,2.7,2.9,.2);for(const u of [-1.4,1.4])box(0xffd9a0,LAMP,u,3.3,0,1,1,3);box(cream,PLAIN,0,4.5,0,6.6,.4,3.5,.15);rod(iron,METAL,1.2,5,0,.25,.8);put(new T.SphereGeometry(.35,8,6),0xff5a30,LAMP,-2.8,2.6,0)}],
 ]
 let back=0
 const cars=kinds.map(([long,build])=>{
   const g=loose(build),mesh=new T.Mesh(g,material),behind=back+long/2;back+=long+GAP
   // It is dim under the ceiling, and this should be seen from the counter.
   const c=g.attributes.color.array;for(let i=0;i<c.length;i++)c[i]*=1.7
   mesh.name='train';mesh.rotation.order='YXZ';scene.add(mesh);return [mesh,behind]
 })
 return time=>{for(const [i,[mesh,behind]] of cars.entries()){
   const p=way.at(time*SPEED-behind)
   mesh.position.set(p.x,y,p.z);mesh.rotation.y=p.turn;mesh.rotation.x=.012*sin(time*7+i*1.7)
 }}
}
