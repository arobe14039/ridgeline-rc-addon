// The Kitchen's toaster. Its bread goes down, glows for a while and pops up.
// It follows the clock, so everyone in a room sees the same.
import {lighter as T} from './lighter.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {toaster} from './tabletop.js'
import {leverAt,breadAt,ROUND,DOWN,UP,easing as ease} from './clutter.js'
const {sin,cos,PI,max}=Math
export function toast({scene,mat,paint,shade}){
 const {x,z,turn}=toaster,o=new T.Group();o.position.set(x,0,z);o.rotation.y=turn;scene.add(o)
 shade(x,z,7.4,10.5)
 const kinds=new Map(),add=(m,g,px=0,py=0,pz=0,rx=0,ry=0,rz=0)=>{
   g=g.index?g.toNonIndexed():g;g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(px,py,pz))
   for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
   kinds.set(m,[...kinds.get(m)??[],g])
 }
 const enamel=mat(0x2f8583,{roughness:.28}),cream=mat(0xf6ead0,{roughness:.35}),steel=mat(0xd6d2cb,{metalness:.8,roughness:.28}),dark=mat(0x2b2326,{roughness:.8}),orange=mat(0xe2632c,{roughness:.4}),glow=mat(0x3a1408,{emissive:0xff5a14,emissiveIntensity:0})
 const box=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,4,r)
 add(steel,box(3.9,.5,7.2,.2),0,.45,0)
 for(const s of [-1,1])for(const k of [-1,1])add(dark,new T.CylinderGeometry(.3,.34,.34,14),s*1.45,.17,k*3)
 add(enamel,box(3.8,4.2,7.1,.95),0,2.72,0)
 // A cream belt with a steel edge, and a steel plate round the slots.
 {
   const w=1.94,d=3.59,r=.98,belt=new T.Shape();belt.moveTo(-w+r,-d);belt.lineTo(w-r,-d);belt.quadraticCurveTo(w,-d,w,-d+r);belt.lineTo(w,d-r);belt.quadraticCurveTo(w,d,w-r,d);belt.lineTo(-w+r,d);belt.quadraticCurveTo(-w,d,-w,d-r);belt.lineTo(-w,-d+r);belt.quadraticCurveTo(-w,-d,-w+r,-d)
   add(cream,new T.ExtrudeGeometry(belt,{depth:.62,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:12}),0,2.55,0,PI/2)
 }
 add(steel,box(2.9,.12,5.9,.05),0,4.81,0)
 for(const s of [-1,1]){add(dark,box(.86,.06,5,.02),s*.72,4.87,0);for(const k of [-1,1])for(const y of [2.7,3.35,4,4.5])add(glow,box(.03,.05,4.7,.012),s*.72+k*.405,y,0)}
 // The end with the lever: a slot for it, a dial and its marks.
 add(steel,box(2.3,2.9,.14,.06),0,2.75,3.6)
 add(dark,box(.24,2.2,.1,.04),-.5,2.85,3.66)
 add(orange,new T.CylinderGeometry(.46,.5,.32,28),.55,2.05,3.8,PI/2);add(cream,box(.1,.3,.06,.02),.55,2.24,3.98)
 for(let i=0;i<7;i++){const a=(i-3)*.42;add(dark,box(.05,.16,.04,.01),.55+.68*sin(a),2.05+.68*cos(a),3.69,0,0,-a)}
 for(const [m,list] of kinds){if(m!==glow)continue;const mesh=new T.Mesh(mergeGeometries(list),m);mesh.castShadow=mesh.receiveShadow=true;o.add(mesh)}
 const lever=new T.Mesh(box(1.1,.34,.62,.15),orange);lever.castShadow=true;o.add(lever)
 // Two slices: a baked face with a crust round it.
 const face=paint(256,256,(c,w,h)=>{
   const g=c.createRadialGradient(w/2,h*.55,20,w/2,h*.55,w*.62);g.addColorStop(0,'#d9994a');g.addColorStop(.6,'#e6b266');g.addColorStop(1,'#a9632a');c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<60;i++){const a=i*2.4,r=w*.46*Math.sqrt(i/60);c.fillStyle=i%2?'#c47f3a55':'#f3cd8a66';c.beginPath();c.ellipse(w/2+r*cos(a),h/2+r*sin(a),7+i%5*2,5+i%3*2,a,0,7);c.fill()}
 })
 const crumb=mat(0xffffff,{map:face,roughness:.9}),crust=mat(0x9a5424,{roughness:.85})
 const outline=new T.Shape();outline.moveTo(-1.95,0);outline.lineTo(1.95,0);outline.lineTo(1.95,2.5);outline.bezierCurveTo(2.75,3.1,2.3,4.15,1.4,4.1);outline.lineTo(-1.4,4.1);outline.bezierCurveTo(-2.3,4.15,-2.75,3.1,-1.95,2.5);outline.closePath()
 const slice=new T.ExtrudeGeometry(outline,{depth:.36,bevelEnabled:true,bevelSize:.07,bevelThickness:.08,bevelSegments:2,curveSegments:10}).translate(0,0,-.18)
 const uv=slice.attributes.uv,at=slice.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,at.getX(i)/4.8+.5,at.getY(i)/4.4)
 slice.rotateY(PI/2)
 const slices=[-1,1].map(s=>{const m=new T.Mesh(slice,[crumb,crust]);m.position.x=s*.72;m.castShadow=m.receiveShadow=true;o.add(m);return m})
 for(const q of o.children)if(q===lever||slices.includes(q)||q.material===glow)q.userData.life=true;
 return time=>{
   const down=leverAt(time),t=time%ROUND
   lever.position.set(-.5,3.75-1.6*down,3.95)
   glow.emissiveIntensity=t>DOWN?t<UP?2.4*ease((t-DOWN)/3)+.15*sin(time*7):2.4*max(0,1-(t-UP)/2.5):0
   slices.forEach((m,i)=>{const {y,tilt}=breadAt(time,i);m.position.y=2.55+y;m.rotation.z=-tilt*.35*(i?-1:1)})
 }
}
