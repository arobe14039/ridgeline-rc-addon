// Sheets of bubble wrap on the Kitchen's worktop. Bubbles pop under a wheel and
// fill again after a while, so the next driver finds them whole. Only drawn:
// nothing here changes how a vehicle drives.
import * as T from './node_modules/three/build/three.module.js'
import {bubbleSheets} from './tabletop.js'
const {sin,cos,abs,min,max,hypot,random}=Math
export const SIZE=.2,GAP=.46,REFILL=50
// Where the bubbles of a sheet sit, in rows that interlock.
export function bubblesOf({x,z,w,d,a}){
 const list=[],row=GAP*.87
 for(let j=0,v=-d/2+.34;v<=d/2-.34;j++,v+=row)for(let u=-w/2+.34+(j%2)*GAP/2;u<=w/2-.34;u+=GAP)list.push([x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)])
 return list
}
// The bubbles and when each was popped. press() returns the ones a wheel at
// (x, z) bursts, whose tread reaches `reach` to all sides.
export function createBubbles(sheets=bubbleSheets){
 const all=sheets.map(o=>({...o,bubbles:bubblesOf(o),far:hypot(o.w,o.d)/2+1})),spots=all.flatMap(o=>o.bubbles),left=new Float32Array(spots.length)
 let first=0
 for(const o of all){o.first=first;first+=o.bubbles.length}
 return {spots,left,press(x,z,reach){
   const burst=[]
   for(const o of all){
     if(hypot(x-o.x,z-o.z)>o.far)continue
     o.bubbles.forEach(([u,v],i)=>{if(!left[o.first+i]&&hypot(x-u,z-v)<reach){left[o.first+i]=REFILL+random()*14;burst.push(o.first+i)}})
   }
   return burst
 },age(dt){
   // Those that are filling at the moment.
   const filling=[]
   for(let i=0;i<left.length;i++)if(left[i]>0){left[i]=max(0,left[i]-dt);if(left[i]<1)filling.push(i)}
   return filling
 }}
}
export function bubbleWrap({scene,mat,shade}){
 // Clear plastic: see-through from above, bright where it curves away.
 const film=(tint,clear,edge)=>{
   const m=mat(tint,{roughness:.16,transparent:true,depthWrite:false})
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=1.-abs(dot(normalize(vViewPosition),normal));
    outgoingLight+=vec3(.75,.9,1.)*(smoothstep(.45,.95,rim)*.5+pow(max(0.,dot(normal,normalize((viewMatrix*vec4(-.45,.8,-.4,0.)).xyz))),40.)*1.2);
    diffuseColor.a=mix(${clear.toFixed(2)},${edge.toFixed(2)},smoothstep(.2,.9,rim));
    #include <opaque_fragment>`)}
   m.customProgramCacheKey=()=>'film'+clear+edge
   return m
 }
 const sheet=film(0x5f9fb4,.8,.92),bubble=film(0x9fd0dc,.72,.96)
 for(const {x,z,w,d,a} of bubbleSheets){
   const g=new T.PlaneGeometry(w,d,24,16).rotateX(-Math.PI/2),p=g.attributes.position
   // It was rolled up: the short ends still lift a little.
   for(let i=0;i<p.count;i++){const u=abs(p.getX(i))/(w/2);p.setY(i,.035+.32*max(0,(u-.9)/.1)**2+.012*sin(p.getX(i)*3+p.getZ(i)*2))}
   g.computeVertexNormals()
   const o=new T.Mesh(g,sheet);o.position.set(x,0,z);o.rotation.y=a;o.receiveShadow=true;o.renderOrder=1;scene.add(o)
 }
 const life=createBubbles(),dome=new T.SphereGeometry(SIZE,14,5,0,Math.PI*2,0,Math.PI/2).scale(1,.8,1)
 const drawn=new T.InstancedMesh(dome,bubble,life.spots.length),e=drawn.instanceMatrix.array
 // How full a bubble is: a burst one lies flat and crooked.
 const fill=(i,k)=>{const [x,z]=life.spots[i],c=.86+.14*k;e.set([c,.10*(1-k)*sin(i*7),0,0, 0,.14+.86*k,0,0, 0,.10*(1-k)*cos(i*5),c,0, x,.04,z,1],i*16)}
 life.spots.forEach((_,i)=>fill(i,1));drawn.computeBoundingSphere();drawn.renderOrder=2;drawn.userData.loose=true;scene.add(drawn)
 const hub=new T.Vector3()
 // Returns how many the driver's own vehicle burst.
 return (dt,rigs)=>{
   let own=0,changed=false
   for(const {rig,own:mine} of rigs)for(const {mount} of rig.wheels){
     mount.getWorldPosition(hub)
     if(hub.y-rig.model.radius>.16)continue
     for(const i of life.press(hub.x,hub.z,(rig.model.width??.3)*.5+SIZE*.75)){fill(i,0);changed=true;own+=!!mine}
   }
   for(const i of life.age(dt)){const k=1-life.left[i];fill(i,k*k*(3-2*k));changed=true}
   if(changed)drawn.instanceMatrix.needsUpdate=true
   return own
 }
}
