// Swift A1, an RC aerobatic plane built from lofted sections. The top and the
// underside wear different patterns, so you can tell which way up it is.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {GEAR,SPAN} from './wings.js'
const {sin,cos,PI,abs,sign,min,max,sqrt}=Math
const NAVY='#12284c',ORANGE='#ff5a1c',CREAM='#fff6e4',YELLOW='#ffc531'

// Skin a list of closed outlines. uv(i,j,point) returns the texture position.
function loft(rings,uv,flip=false){
 const n=rings[0].length,pos=[],tex=[],index=[]
 rings.forEach((ring,j)=>{for(let i=0;i<=n;i++){const p=ring[i%n];pos.push(...p);tex.push(...uv(i/n,j/(rings.length-1),p))}})
 for(let j=0;j+1<rings.length;j++)for(let i=0;i<n;i++){
   const a=j*(n+1)+i,b=a+n+1
   index.push(a,b,a+1,b,b+1,a+1)
 }
 for(const j of [0,rings.length-1]){
   const ring=rings[j],c=pos.length/3
   pos.push(...[0,1,2].map(k=>ring.reduce((s,p)=>s+p[k],0)/n));tex.push(...uv(0,j?1:0,ring[0]))
   for(let i=0;i<n;i++){const a=j*(n+1)+i;index.push(...(j?[a,c,a+1]:[a,a+1,c]))}
 }
 if(flip)index.reverse()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(index);g.computeVertexNormals()
 // Close the shading seam where each outline meets itself.
 const N=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
 for(let j=0;j<rings.length;j++){
   const a=j*(n+1),b=a+n
   v.fromBufferAttribute(N,a).add(w.fromBufferAttribute(N,b)).normalize()
   N.setXYZ(a,...v);N.setXYZ(b,...v)
 }
 return g
}
// Fuselage stations: z, half width, half height, centre height, squareness.
const stations=[
 [-1.27,.15,.15,.02,2],[-1.235,.215,.21,.02,2.1],[-1.12,.262,.25,.02,2.3],[-.86,.28,.27,.02,2.5],[-.5,.285,.285,.02,2.6],
 [-.1,.27,.285,.03,2.6],[.3,.225,.245,.05,2.4],[.7,.155,.18,.08,2.2],[1.05,.09,.115,.11,2],[1.32,.035,.06,.13,2]
]
function outline([z,w,h,y,e]){
 return Array.from({length:32},(_,i)=>{
   const a=i/32*2*PI,c=cos(a),s=sin(a)
   return [w*sign(c)*abs(c)**(2/e),y+h*sign(s)*abs(s)**(2/e),z]
 })
}
// Flying surface: stations are span, leading edge z, chord, thickness, height.
function surface(list,vertical=false){
 const rings=list.map(([x,z,chord,thick,y])=>{
   const ring=[],N=14
   for(let i=0;i<2*N;i++){
     // Trailing edge, over the top to the nose, back along the bottom.
     const top=i<N,t=top?1-i/N:(i-N)/N,u=t*t*(3-2*t)*.35+t*.65
     const h=thick*(2.97*sqrt(u)-1.26*u-3.52*u*u+2.84*u**3-1.04*u**4)*.5+.004
     const side=top?h:-h*.8
     ring.push(vertical?[side,x,z+u*chord]:[x,y+side,z+u*chord])
   }
   return ring
 })
 const lo=list[0][0],hi=list.at(-1)[0]
 return loft(rings,(i,j,p)=>[(p[vertical?1:0]-lo)/(hi-lo),i<=.5?.5+min(.5,i):1-i],vertical)
}
function paint(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
// Upper half of the canvas is the top skin, lower half the underside.
const wingMap=()=>paint(2048,512,(c,w,h)=>{
 const H=h/2
 c.fillStyle=CREAM;c.fillRect(0,0,w,H)
 c.save();c.beginPath();c.rect(0,0,w,H);c.clip()
 for(const side of [-1,1])for(let i=0;i<5;i++){
   // Sunburst from the wing root.
   const a=-.5+i*.24
   c.fillStyle=i%2?YELLOW:ORANGE
   c.beginPath();c.moveTo(w/2+side*120,H*.5)
   for(const b of [a,a+.13])c.lineTo(w/2+side*(120+1000*cos(b)),H*.5+1000*sin(b)*.62)
   c.fill()
 }
 for(const side of [-1,1]){
   c.fillStyle=NAVY;c.fillRect(side<0?0:w-120,0,120,H)
   c.fillStyle=YELLOW;c.fillRect(side<0?120:w-136,0,16,H)
 }
 c.strokeStyle='#12284c55';c.lineWidth=2
 for(let i=1;i<14;i++){c.beginPath();c.moveTo(i*w/14,0);c.lineTo(i*w/14,H);c.stroke()}
 c.restore()
 c.fillStyle=NAVY;c.fillRect(0,H,w,H)
 // Checked bands underneath.
 for(let i=0;i<12;i++)for(let j=0;j<4;j++)for(const x of [150,w-150-12*32])if((i+j)%2){c.fillStyle=CREAM;c.fillRect(x+i*32,H+j*H/4,32,H/4)}
 c.fillStyle=YELLOW;for(const x of [0,w-90])c.fillRect(x,H,90,H)
})
const bodyMap=()=>paint(1024,1024,(c,w,h)=>{
 // u runs around from the right side over the top, v from nose to tail.
 c.fillStyle=CREAM;c.fillRect(0,0,w,h)
 const y=v=>h*(1-v)
 c.fillStyle=ORANGE;c.fillRect(0,y(.2),w,y(0)-y(.2))
 c.fillStyle=YELLOW;c.fillRect(0,y(.222),w,14)
 // The belly, with a cheat line sweeping up to the tail.
 c.fillStyle=NAVY
 c.beginPath();c.moveTo(w*.5,y(.2));c.lineTo(w,y(.2));c.lineTo(w,y(1));c.lineTo(w*.42,y(1));c.quadraticCurveTo(w*.5,y(.6),w*.52,y(.22));c.fill()
 c.beginPath();c.moveTo(0,y(.22));c.quadraticCurveTo(w*.0,y(.6),w*.08,y(1));c.lineTo(0,y(1));c.fill()
 c.strokeStyle='#0003';c.lineWidth=2
 for(const v of [.2,.33,.62,.8]){c.beginPath();c.moveTo(0,y(v));c.lineTo(w,y(v));c.stroke()}
})
const tailMap=upright=>paint(512,512,(c,w,h)=>{
 c.fillStyle=CREAM;c.fillRect(0,0,w,h)
 const tip=(x,wide)=>{c.fillStyle=ORANGE;c.fillRect(x,0,wide,h)}
 if(upright){tip(w*.66,w*.34);c.fillStyle=YELLOW;c.fillRect(w*.6,0,w*.06,h);return}
 tip(0,w*.2);tip(w*.8,w*.2);c.fillStyle=YELLOW;c.fillRect(w*.2,0,w*.03,h);c.fillRect(w*.77,0,w*.03,h)
 c.fillStyle=NAVY;c.fillRect(0,h/2,w,h/2)
})

const TRAIL=56
// Vapour ribbon that faces the camera.
function ribbon(parent){
 const g=new T.BufferGeometry(),pos=new Float32Array(TRAIL*6),col=new Float32Array(TRAIL*8).fill(1),index=[]
 for(let i=0;i+1<TRAIL;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',new T.BufferAttribute(col,4).setUsage(T.DynamicDrawUsage))
 g.setIndex(index)
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}))
 m.frustumCulled=false;m.renderOrder=3;parent.add(m)
 const points=[],d=new T.Vector3(),e=new T.Vector3()
 return {mesh:m,clear(){points.length=0;m.visible=false},
  push(p,strength,eye,dt){
   for(const q of points)q.age+=dt
   if(!points.length||points[0].p.distanceToSquared(p)>.09)points.unshift({p:p.clone(),s:strength,age:0})
   else{points[0].p.copy(p);points[0].s=max(points[0].s,strength)}
   if(points.length>TRAIL)points.pop()
   m.visible=points.length>2&&points.some(q=>q.s>.02&&q.age<.9)
   if(!m.visible)return
   for(let i=0;i<TRAIL;i++){
     const q=points[min(i,points.length-1)],n=points[min(i+1,points.length-1)],b=points[max(0,min(i,points.length)-1)]
     d.subVectors(b.p,n.p);e.subVectors(eye,q.p).cross(d)
     const fade=i>=points.length?0:max(0,1-q.age/.9)
     e.setLength(e.lengthSq()>1e-9?.035+.05*(1-fade):0)
     pos.set([q.p.x+e.x,q.p.y+e.y,q.p.z+e.z,q.p.x-e.x,q.p.y-e.y,q.p.z-e.z],i*6)
     col[i*8+3]=col[i*8+7]=q.s*fade*.62
   }
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
  }}
}
export function airplane(scene,model){
 const p=new T.Group()
 scene.add(p)
 const gloss=(props)=>new T.MeshPhysicalMaterial({roughness:.34,metalness:.02,clearcoat:.7,clearcoatRoughness:.18,...props})
 const wings=gloss({map:wingMap()}),shell=gloss({map:bodyMap()}),fin=gloss({map:tailMap(true)}),stab=gloss({map:tailMap(false)})
 const orange=gloss({color:0xff5a1c}),carbon=new T.MeshStandardMaterial({color:0x1b2028,roughness:.5,metalness:.35})
 const alloy=new T.MeshStandardMaterial({color:0xc4cdd4,roughness:.26,metalness:.85}),rubber=new T.MeshStandardMaterial({color:0x15171a,roughness:.9})
 const glass=new T.MeshPhysicalMaterial({color:0x10202f,roughness:.07,metalness:.35,clearcoat:1})
 // Fixed parts share one mesh per material.
 const batches=new Map()
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z))
   if(!batches.has(m))batches.set(m,[])
   batches.get(m).push(g.index?g.toNonIndexed():g)
 }
 const solid=(g,m,parent)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 add(loft(stations.map(outline),(i,j,q)=>[i,(q[2]+1.27)/2.59],true),shell)
 add(surface([[-SPAN,-.2,.4,.035,.1],[-SPAN+.05,-.27,.5,.06,.098],[-.9,-.36,.66,.09,.03],[0,-.44,.8,.115,-.1],[.9,-.36,.66,.09,.03],[SPAN-.05,-.27,.5,.06,.098],[SPAN,-.2,.4,.035,.1]]),wings)
 add(surface([[-.62,1.12,.2,.02,.16],[-.58,1.06,.28,.03,.16],[0,.95,.42,.04,.16],[.58,1.06,.28,.03,.16],[.62,1.12,.2,.02,.16]]),stab)
 add(surface([[.13,.86,.5,.045,0],[.42,1.04,.36,.04,0],[.66,1.17,.24,.03,0],[.7,1.22,.16,.018,0]],true),fin)
 const oval=(m,x,y,z,w,h,l)=>add(new T.SphereGeometry(1,32,20).scale(w,h,l),m,x,y,z)
 const rod=(m,a,b,r,end=r)=>{
   const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),g=new T.CylinderGeometry(end,r,d.length(),12)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()))
   add(g,m,...v.addScaledVector(d,.5).toArray())
 }
 oval(glass,0,.235,-.12,.17,.185,.5)
 add(new T.TorusGeometry(.172,.012,8,32,PI),orange,0,.235,-.24)
 // Cooling intakes, exhaust stubs and the cowl ring.
 add(new T.TorusGeometry(.17,.024,10,36),alloy,0,.02,-1.262)
 for(const s of [-1,1]){
   oval(carbon,s*.105,.02,-1.262,.05,.075,.02)
   rod(alloy,[s*.17,-.2,-.86],[s*.21,-.3,-.72],.032)
   rod(alloy,[s*.2,-.16,-.12],[s*.58,-GEAR+.13,-.2],.024)
   add(new T.CylinderGeometry(.13,.13,.085,28).rotateZ(PI/2),rubber,s*.6,-GEAR+.13,-.2)
   oval(orange,s*.6,-GEAR+.17,-.17,.075,.1,.24)
   // Navigation lights: red on the left, green on the right.
   const lamp=new T.MeshStandardMaterial({color:s<0?0xff2430:0x1cff8e,emissive:s<0?0xff1020:0x10ff7c,emissiveIntensity:2.2})
   oval(lamp,s*SPAN,.1,-.05,.025,.028,.07)
 }
 rod(alloy,[0,-.2,-.98],[0,-GEAR+.12,-1.02],.022)
 add(new T.CylinderGeometry(.11,.11,.07,28).rotateZ(PI/2),rubber,0,-GEAR+.11,-1.02)
 rod(carbon,[0,.3,.42],[0,.62,.62],.007,.004)
 oval(alloy,0,.24,1.33,.02,.02,.04)
 for(const [m,list] of batches)solid(mergeGeometries(list.map(g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g})),m,p)
 // Hinged surfaces: a pivot on the hinge line and a tapered plate behind it.
 function flap(m,w,chord,x,y,z,vertical=false){
   const pivot=new T.Group()
   pivot.position.set(x,y,z);p.add(pivot)
   const g=new T.BoxGeometry(w,.03,chord).translate(0,0,chord/2),q=g.attributes.position
   for(let i=0;i<q.count;i++)if(q.getZ(i)>.01)q.setY(i,q.getY(i)*.25)
   g.computeVertexNormals()
   if(vertical)g.rotateZ(PI/2)
   solid(g,m,pivot);return pivot
 }
 const ailerons=[-1,1].map(s=>{const f=flap(orange,.68,.15,s*1.12,.045,.24);f.rotation.z=s*.075;return f})
 const elevator=flap(orange,1.08,.15,0,.16,1.32),rudder=flap(orange,.5,.17,0,.43,1.39,true)
 // Propeller
 const prop=new T.Group();prop.position.set(0,.02,-1.3);p.add(prop)
 solid(new T.ConeGeometry(.105,.2,28).rotateX(-PI/2).translate(0,0,-.07),alloy,prop)
 for(const s of [-1,1]){
   const blade=solid(new RoundedBoxGeometry(.075,.5,.016,2,.007).translate(0,.28,0),carbon,prop)
   blade.rotation.set(0,.42,s<0?PI:0,'ZYX')
 }
 const disc=new T.Mesh(new T.RingGeometry(.1,.54,64),new T.MeshBasicMaterial({color:0xd8e2e8,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}))
 disc.position.set(0,.02,-1.33);p.add(disc)
 const rig={p,model,fly(position,q,blend,dt=0,rpm=.6,stick){
   p.position.lerp(position,blend);p.quaternion.slerp(q,blend)
   prop.rotation.z-=dt*(4+rpm*62)
   prop.visible=rpm<.75;disc.material.opacity=.04+.16*min(1,rpm)
   const ease=min(1,dt*18),x=stick?.stickX??0,y=stick?.stickY??0
   ailerons.forEach((f,i)=>f.rotation.x+=((i?1:-1)*x*.42-f.rotation.x)*ease)
   elevator.rotation.x+=(-y*.42-elevator.rotation.x)*ease;rudder.rotation.y+=((stick?.rudder||x*.3)*.42-rudder.rotation.y)*ease
 }}
 return rig
}
// Ground shadow and wingtip vapour. They stay in the world, not on the plane.
export function airEffects(root,rig,ground){
 const map=paint(128,128,(c,w)=>{
   c.filter='blur(5px)';c.fillStyle='#000'
   c.fillRect(8,50,112,19);c.fillRect(55,14,18,96);c.fillRect(40,96,48,12)
 })
 const blob=new T.Mesh(new T.PlaneGeometry(3.5,3.5).rotateX(-PI/2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}))
 blob.renderOrder=1;root.add(blob)
 const tips=[-1,1].map(s=>({x:s*SPAN,line:ribbon(root)})),tip=new T.Vector3(),n=new T.Vector3(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0)
 function draw(s,dt,eye){
   const {x,z}=s.p,h=ground(x,z,s.p.y-GEAR-1.5),high=s.p.y-GEAR-h,e=.5
   n.set(ground(x-e,z,h)-ground(x+e,z,h),2*e,ground(x,z-e,h)-ground(x,z+e,h)).normalize()
   blob.visible=high<40&&n.y>.6
   blob.position.set(x,h+.05,z)
   blob.quaternion.setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,s.yaw))
   blob.scale.setScalar(1+high*.025);blob.material.opacity=max(.16,.55-high*.022)
   const load=s.air&&!s.wreck?min(1,max(0,Math.hypot(s.omega.x,s.omega.y,s.omega.z)-1.1)*.8)*min(1,s.v.length()/9):0
   for(const {x,line} of tips)line.push(tip.set(x,.1,.2).applyQuaternion(s.q).add(s.p),load,eye,dt)
 }
 draw.clear=()=>{for(const {line} of tips)line.clear()}
 return draw
}
