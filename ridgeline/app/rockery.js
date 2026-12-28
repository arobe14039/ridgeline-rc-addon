// Between the stones of the Rockery: houseleeks in the cracks, and six numbered
// gates as in a real crawling contest. A marker that is touched costs a point.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {rockGates,rosettes} from './yard.js'
import {clock as timeText} from './trials.js'
const {sin,cos,PI,abs,hypot,min,max}=Math

// A rosette of fleshy leaves, one unit across, in the golden angle.
function rosette(){
 const parts=[],N=34,c=new T.Color(),tip=new T.Color()
 for(let i=0;i<N;i++){
   const t=i/(N-1),a=i*2.39996,long=.16+.36*t,wide=.085+.05*t,rise=1.25-1.12*t,g=new T.SphereGeometry(1,8,6),p=g.attributes.position,rgb=new Float32Array(p.count*3)
   for(let k=0;k<p.count;k++){
     let X=p.getX(k),Y=p.getY(k),Z=p.getZ(k)
     const v=(Z+1)/2,w=sin(min(1,v*.86+.1)*PI)**.6
     X*=wide*w*(1+.5*v);Y=Y*.042*(1-.4*v)+.05*v*v+.35*X*X/wide;Z=v*long
     // Pointed, and red at the point.
     p.setXYZ(k,X*(v>.9?.5:1),Y,Z)
     c.setHSL(.36-.04*t,.26,.3+.2*(1-t)+.1*v);tip.setHSL(.96,.5,.42);c.lerp(tip,max(0,v-.68)*2.4*(.35+.65*t));c.toArray(rgb,k*3)
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3));g.deleteAttribute('uv')
   parts.push(g.rotateX(-rise).rotateY(a).translate(0,.05+.07*(1-t),0))
 }
 const g=mergeGeometries(parts);g.computeVertexNormals();return g
}

export function markerModel({mat,paint,cylinder,add,steel}){
 const faces={}
 return ({tint,h})=>{
   const n=Math.floor(tint/2)+1,left=tint%2,color=left?'#2f6fc4':'#e8541c'
   const face=faces[tint]??=mat(0xffffff,{roughness:.6,map:paint(128,160,(c,w,hh)=>{
     c.fillStyle=color;c.fillRect(0,0,w,hh);c.fillStyle='#f6efe0';c.fillRect(9,9,w-18,hh-18);c.fillStyle=color;c.font='900 120px "Arial Black",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,w/2,hh/2+8)
   })})
   cylinder(steel,0,h/2,0,.045,h,8)
   add(new T.BoxGeometry(.86,1.08,.05),face,0,h-.5,.06)
 }
}

export function rockery({scene,mat,ground}){
 const plant=new T.InstancedMesh(rosette(),mat(0xffffff,{vertexColors:true,roughness:.55}),rosettes.length),o=new T.Object3D(),c=new T.Color()
 rosettes.forEach(({x,z,s,a,tone},i)=>{o.position.set(x,ground(x,z)-.03,z);o.rotation.set(.12*sin(a*3),a,.12*cos(a*5));o.scale.setScalar(s);o.updateMatrix();plant.setMatrixAt(i,o.matrix);plant.setColorAt(i,c.setHSL(.27+.12*tone,.42,.66+.2*sin(a*7)**2))})
 plant.castShadow=plant.receiveShadow=true;scene.add(plant)

 // ---- The contest --------------------------------------------------------------------
 let next=0,time=0,missed=0,touched=new Set(),before=null,list=null,best=null
 try{best=JSON.parse(localStorage.getItem('ridgeline.rockery'))}catch{/* Private windows keep no score. */}
 const stop=()=>{next=0;time=0;missed=0;touched.clear()}
 return function play(dt,loose,at,say){
   if(list?.loose!==loose.items){list=loose.items.filter(i=>i.spec.kind==='marker');list.loose=loose.items}
   const gate=rockGates[next],last=before;before={x:at.x,z:at.z}
   // Whoever flies over is not driving the gates.
   if(!last||hypot(at.x-last.x,at.z-last.z)>3||at.y-ground(at.x,at.z)>3){stop();return}
   if(next){
     time+=dt
     list.forEach((m,i)=>{if(!touched.has(i)&&hypot(m.lx??0,m.lz??0)>.14&&hypot(m.x-at.x,m.z-at.z)<3.4){touched.add(i);say('Marker touched')}})
     // Left the garden, or gave up.
     if(time>300||hypot(at.x-gate.x,at.z-gate.z)>34){stop();return}
   }
   const side=(p)=>(p.x-gate.x)*gate.dx+(p.z-gate.z)*gate.dz,across=(at.x-gate.x)*gate.dz-(at.z-gate.z)*gate.dx
   if(side(last)>0||side(at)<=0)return
   // Past a gate on its outside: it still has to be driven.
   if(abs(across)>gate.half){if(next&&missed!==next){missed=next;say('Missed gate '+(next+1)+'. Go back and drive through it')}return}
   next++
   if(next<rockGates.length){say(next===1?'Rockery gates: 1 of 6. Mind the markers':'Gate '+next+' of 6');return}
   const faults=touched.size,better=!best||faults<best[0]||faults===best[0]&&time<best[1]
   say('All six gates in '+timeText(time)+', '+(faults?faults+(faults===1?' marker':' markers')+' touched':'no marker touched')+(better?'. Your best yet':''),better)
   if(better){best=[faults,+time.toFixed(2)];try{localStorage.setItem('ridgeline.rockery',JSON.stringify(best))}catch{/* As above. */}}
   stop()
 }
}
