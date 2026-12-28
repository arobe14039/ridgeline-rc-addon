// Oat wheels spilled out of their boxes on the Kitchen's worktop. They scatter
// when somebody drives through and lie in their heap again some time after
// everybody has left. Too light to be felt: they change nothing about driving.
import * as T from './node_modules/three/build/three.module.js'
import {spills} from './tabletop.js'
const {sin,cos,PI,abs,min,max,hypot,exp,round}=Math
export const THICK=.07,BACK=40
const FAR=26
// `rand` lays them out, so everybody sees the same heap.
export function createCereal(height,rand=Math.random,places=spills){
 const list=[]
 for(const [x,z,r,n] of places)for(let i=0;i<n;i++){
   // Dense in the middle, where they lie on top of one another.
   const a=rand()*2*PI,d=r*rand()**.8,u=x+d*cos(a),v=z+d*sin(a),pile=max(0,1-d/r*1.7)*rand()*.3
   const home={x:u,z:v,y:height(u,v)+THICK+pile,yaw:rand()*7,tilt:pile>.06?(rand()-.5)*1.1:0}
   list.push({home,...home,vx:0,vy:0,vz:0,spin:0,size:1,awake:false,moved:false,still:0})
 }
 return {list,update(dt,rigs){
   dt=min(dt,.05)
   let hit=0
   const changed=[],movers=rigs.map(({sim,own})=>({p:sim.p,v:sim.v,own,pace:hypot(sim.v.x,sim.v.z),s:sin(sim.yaw),c:cos(sim.yaw)}))
   for(const o of list){
     for(const m of movers){
       const dx=o.x-m.p.x,dz=o.z-m.p.z
       if(m.pace<.4||dx*dx+dz*dz>6||abs(o.y-m.p.y)>1.5)continue
       // Seen from the vehicle: across, and along to the front.
       const across=dx*m.c-dz*m.s,along=-dx*m.s-dz*m.c
       if(abs(across)>1.05||abs(along)>1.75||hypot(o.vx,o.vz)>m.pace*.7)continue
       const out=(across<0?-1:1)*(.4+rand()*1.1)*min(1.4,.3+m.pace*.16),on=.35+rand()*.75
       o.vx=m.v.x*on+m.c*out;o.vz=m.v.z*on-m.s*out;o.vy=.5+rand()*min(4,.6+m.pace*.42)
       o.spin=(rand()-.5)*min(34,8+m.pace*4);o.awake=o.moved=true;o.still=0
       hit+=!!m.own
       break
     }
     if(o.awake){
       const x=o.x+o.vx*dt,z=o.z+o.vz*dt,floor=height(x,z)+THICK
       // Boxes and cans stop them.
       if(floor>o.y+.35){o.vx*=-.35;o.vz*=-.35}else{o.x=x;o.z=z}
       o.vy-=13*dt;o.y+=o.vy*dt;o.tilt+=o.spin*dt
       const low=height(o.x,o.z)+THICK
       if(o.y<=low){
         o.y=low
         if(o.vy<-1.1){o.vy*=-.34;o.spin*=.6}
         else{
           // Slides on a little and comes to lie flat.
           const k=exp(-5.5*dt),flat=round(o.tilt/PI)*PI
           o.vy=0;o.vx*=k;o.vz*=k;o.spin*=k*k;o.tilt+=(flat-o.tilt)*(1-exp(-11*dt))
           if(hypot(o.vx,o.vz)<.04&&abs(flat-o.tilt)<.02){o.awake=false;o.tilt=flat}
         }
       }
       changed.push(o)
     }else if(o.moved||o.size<1){
       const near=movers.some(m=>(m.p.x-o.home.x)**2+(m.p.z-o.home.z)**2<FAR*FAR||(m.p.x-o.x)**2+(m.p.z-o.z)**2<FAR*FAR)
       if(o.moved){
         o.still=near?0:o.still+dt
         if(o.still>BACK){Object.assign(o,o.home);o.moved=false;o.size=.01;changed.push(o)}
       }else{o.size=min(1,o.size+dt*2);changed.push(o)}
     }
   }
   return {hit,changed}
 }}
}
export function cereal({scene,mat,rand,height}){
 const life=createCereal(height,rand),ring=new T.TorusGeometry(.185,THICK,6,12),spokes=[0,1].map(i=>new T.BoxGeometry(.34,.07,.06).rotateZ(i*PI/2))
 const parts=[ring,...spokes].map(g=>g.toNonIndexed()),wheel=new T.BufferGeometry()
 for(const [name,size] of [['position',3],['normal',3],['uv',2]])wheel.setAttribute(name,new T.Float32BufferAttribute(parts.flatMap(g=>[...g.attributes[name].array]),size))
 wheel.rotateX(PI/2)
 const o=new T.InstancedMesh(wheel,mat(0xffffff,{roughness:.8}),life.list.length),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),tone=new T.Color()
 const colors=[0xe0a052,0xd08a3c,0xeab56a,0xc47a34]
 const index=new Map(life.list.map((c,i)=>[c,i])),lay=c=>o.setMatrixAt(index.get(c),m.compose(p.set(c.x,c.y,c.z),q.setFromEuler(e.set(c.tilt,c.yaw,0,'YXZ')),s.setScalar(c.size)))
 life.list.forEach((c,i)=>{lay(c);o.setColorAt(i,tone.set(colors[i%4]))})
 o.frustumCulled=false;o.castShadow=o.receiveShadow=true;scene.add(o)
 // How many the driver's own vehicle has just hit.
 return (dt,rigs)=>{
   const {hit,changed}=life.update(dt,rigs)
   for(const c of changed)lay(c)
   if(changed.length)o.instanceMatrix.needsUpdate=true
   return hit
 }
}
