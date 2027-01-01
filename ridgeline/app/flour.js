// What driving does to the flour: puffs behind the wheels, tracks in the hills,
// powder on the truck and white prints on the worktop until the tires are clean.
// Only drawn; the hills keep their shape, so nobody's line gets worse.
import * as T from './node_modules/three/build/three.module.js'
import {flourAt} from './tabletop.js'
import {noise,density} from './weather.js'
import {coat,muck,muckAt,pickUp} from './muck.js'
const {abs,hypot,min,max,random,PI,sin,cos}=Math
export const STEP=.34,REACH=34   // length of a print, and how far clean tires are away
// Follows one tire. Returns the print to stamp, or null.
export function createTire(){
 let x=0,z=0,ready=false,load=0,far=0
 return {get load(){return load},roll(X,Z,touching){
   const l=hypot(X-x,Z-z)
   if(!touching||!ready||l>2.5){x=X;z=Z;ready=touching;return null}
   if(l<STEP)return null
   const white=flourAt(X,Z)
   load=white?min(1,load+l*.25):max(0,load-l/REACH)
   const print={x,z,X,Z,length:l,from:far,white,strength:white?1:load}
   x=X;z=Z;far=(far+l)%40
   return print.strength>.03?print:null
 }}
}
// Front is towards -z. The rear half of the wheels.
const rearOf=wheels=>{const zs=wheels.map(w=>w.mount.position.z),middle=(min(...zs)+max(...zs))/2;return new Set(zs.flatMap((z,k)=>z>=middle?[k]:[]))}
const PRINTS=1800,LAST=70,PUFFS=170
export function flour({scene}){
 const now={value:0}
 // ---- Prints ------------------------------------------------------------------------
 const n=PRINTS*4,at=new Float32Array(n*3).fill(-90),print=new Float32Array(n*4),index=[]
 for(let i=0;i<PRINTS;i++)index.push(i*4,i*4+2,i*4+1,i*4+2,i*4+3,i*4+1)
 const g=new T.BufferGeometry(),position=new T.BufferAttribute(at,3),look=new T.BufferAttribute(print,4)
 position.setUsage(T.DynamicDrawUsage);look.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position);g.setAttribute('print',look);g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3).map((_,i)=>i%3===1?1:0),3));g.setIndex(index)
 // print: across the tire, along it, when, and how strong; below 0 on the flour.
 const m=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4})
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{printNow:now,printNoise:noise})
   s.vertexShader='attribute vec4 print;varying vec4 printed;varying vec2 printSpot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nprinted=print;printSpot=position.xz;')
   s.fragmentShader='uniform float printNow;uniform sampler2D printNoise;varying vec4 printed;varying vec2 printSpot;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float side=abs(printed.x),lug=fract(printed.y*3.2+side*.7),wide=fwidth(printed.y*3.2)*1.2;
     // Lugs in a herringbone, a plain band once they are too small to see.
     float tread=mix(smoothstep(0.,.12+wide,lug)*(1.-smoothstep(.56,.68+wide,lug)),.6,smoothstep(.25,.8,wide));
     float old=1.-smoothstep(${(LAST-12).toFixed(1)},${LAST.toFixed(1)},printNow-printed.z),edge=1.-smoothstep(.86,1.,side);
     float in_=step(printed.w,0.),worn=texture2D(printNoise,printSpot*.9).r;
     diffuseColor.rgb=mix(vec3(.93,.87,.82),vec3(.40,.30,.50),in_);
     diffuseColor.a=old*edge*mix(tread*.72*smoothstep(.62,.36,worn-abs(printed.w)*.35)*min(1.,abs(printed.w)*1.6),.2+.36*tread,in_);`)
 }
 m.customProgramCacheKey=()=>'prints'
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh)
 let slot=0
 function stamp({x,z,X,Z,length,from,white,strength},half,height,y){
   const u=(X-x)/length,v=(Z-z)/length,i=slot++%PRINTS
   ;[[x,z,0],[X,Z,1]].forEach(([a,b,k])=>[-1,1].forEach((s,j)=>{
     const px=a+v*s*half,pz=b-u*s*half,q=i*4+k*2+j
     at.set([px,height(px,pz,y)+.03,pz],q*3);print.set([s,from+k*length,now.value,white?-strength:strength],q*4)
   }))
   position.addUpdateRange(i*12,12);look.addUpdateRange(i*16,16);position.needsUpdate=look.needsUpdate=true
 }
 // ---- Puffs -------------------------------------------------------------------------
 const xyz=new Float32Array(PUFFS*3).fill(-90),life=new Float32Array(PUFFS*2),speed=new Float32Array(PUFFS*3)
 const pg=new T.BufferGeometry(),where=new T.BufferAttribute(xyz,3),age=new T.BufferAttribute(life,2),scale={value:600}
 pg.setAttribute('position',where);pg.setAttribute('life',age)
 const puffs=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale,noise},
   vertexShader:`attribute vec2 life;varying vec2 puff;uniform float scale;
   void main(){puff=life;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    gl_PointSize=life.x>0.?clamp(life.y*(.35+1.1*sqrt(1.-life.x))*scale/max(-p.z,.6),1.,150.):0.;}`,
   fragmentShader:`varying vec2 puff;uniform sampler2D noise;
   void main(){
    // A cotton ball with a lumpy outline, warm on top and violet below.
    vec2 q=gl_PointCoord-.5;float lump=texture2D(noise,q*.55+puff.y*3.1).r;
    float r=length(q)*2.+(lump-.5)*.75,a=(1.-smoothstep(.62,.8,r))*smoothstep(0.,.55,puff.x)*.62;
    if(a<.01)discard;
    gl_FragColor=vec4(mix(vec3(.98,.9,.8),vec3(.68,.58,.72),smoothstep(-.18,.3,q.y+(lump-.5)*.3)),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}))
 puffs.frustumCulled=false;puffs.renderOrder=3;scene.add(puffs)
 let cursor=0,patched=0,last=null
 const puff=(x,y,z,vx,vy,vz,size)=>{const i=cursor++%PUFFS;xyz.set([x,y,z],i*3);speed.set([vx,vy,vz],i*3);life[i*2]=1;life[i*2+1]=size}
 const tires=new WeakMap(),hub=new T.Vector3()
 return (dt,rigs,size,height)=>{
   now.value+=dt;scale.value=size;pickUp('flour')
   for(const {rig,sim,own} of rigs){
     if(own&&(rig!==last||patched--<=0)){last=rig;patched=90;coat(rig)}
     if(own)muckAt.value.copy(sim.p)
     let set=tires.get(rig);if(!set)tires.set(rig,set={tires:rig.wheels.map(createTire),rear:rearOf(rig.wheels),air:0,due:0})
     const pace=hypot(sim.v.x,sim.v.z);let touching=0,down=0;const {rear}=set
     rig.wheels.forEach(({mount},k)=>{
       mount.getWorldPosition(hub)
       const low=hub.y-rig.model.radius,touches=low<height(hub.x,hub.z,hub.y)+.2,white=touches&&flourAt(hub.x,hub.z)
       // Front and rear run in one another's prints, so the rear ones will do.
       const print=set.tires[k].roll(hub.x,hub.z,touches)
       if(print&&rear.has(k))stamp(print,(rig.model.width??.3)*.42,height,hub.y)
       down+=touches
       if(!white)return
       touching++
       const slip=own?sim.wheels[k]?.slip??0:0,energy=min(1.4,max(0,pace-1.2)*.09+max(0,slip-.6)*.16)
       set.due+=energy*density.value*dt*(own?13:6)
       while(set.due>=1){
         set.due--
         const back=.12+random()*.2
         puff(hub.x+(random()-.5)*.3,low+.12,hub.z+(random()-.5)*.3,-sim.v.x*back+(random()-.5)*.9,.5+random()*(.7+energy*1.1),-sim.v.z*back+(random()-.5)*.9,.5+random()*(.35+energy*.5))
       }
     })
     // A landing throws up a ring of it.
     if(touching&&set.air>.22)for(let i=0,many=(8+min(16,set.air*22))*density.value;i<many;i++){const a=i/many*2*PI,out=1.6+random();puff(sim.p.x+cos(a)*.6,sim.p.y-.3,sim.p.z+sin(a)*.6,cos(a)*out,.5+random()*.8,sin(a)*out,.7+random()*.6)}
     set.air=rig.wheels.length&&!down?set.air+dt:0
     // The Scrub-a-Dub on the floor of the Kitchen washes it off, as in the Unreal version.
     if(own&&rig.wheels.length&&abs(sim.p.x+85)<4.1&&abs(sim.p.z-102)<14&&sim.p.y<-21)muck.value=max(0,muck.value-dt*.5)
     else if(own)muck.value=touching?min(.62,muck.value+dt*min(1.5,.1+pace*.13)*.055*touching/rig.wheels.length*2):max(0,muck.value-dt*pace*.0045)
   }
   let any=false
   for(let i=0;i<PUFFS;i++)if(life[i*2]>0){
     any=true;life[i*2]=max(0,life[i*2]-dt*1.05)
     for(let k=0;k<3;k++){xyz[i*3+k]+=speed[i*3+k]*dt;speed[i*3+k]*=1-min(1,dt*1.9)}
     speed[i*3+1]-=dt*.25
   }
   if(any)where.needsUpdate=age.needsUpdate=true
 }
}
