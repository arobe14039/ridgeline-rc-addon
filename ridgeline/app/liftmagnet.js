// The lifting magnet of the Kestrel H1, after the round electromagnets of scrap yards: a ribbed cast housing, a wear plate with an inner
// and an outer pole below, three chains to a master ring, and a cable to its terminal box. The shackle where the cable ends is the
// origin and the face hangs REACH below it. The same model as in the Unreal game (scripts/vehicles/models/magnet.js there).
import * as T from 'three'
import {mat,texture,mesh,bake} from './vehicle.js'
import {pillow} from './bodyparts.js'
const {sin,cos,PI,hypot,atan2}=Math,V=T.Vector3,Y=new V(0,1,0),tau=2*PI
export const REACH=.34
let made
// One set of shapes for all; each magnet has its own lights.
export function liftMagnet(){
 const {p,ring}=made??=draw(),all=new T.Group(),lights=ring.clone();all.add(p.clone(),lights);lights.visible=false
 return {p:all,power(on){lights.visible=!!on}}
}
function draw(){
 const p=new T.Group(),m={
  cast:mat(0xe08a12,.05,.46),steel:mat(0x565c62,.85,.44),worn:mat(0xa9afb4,.95,.27),dark:mat(0x1b1d20,.35,.6),chain:mat(0x7a8187,.95,.33),
  copper:mat(0x8a4b22,.8,.42),rubber:mat(0x121214,0,.72),red:mat(0xb01616,0,.5),
  band:mat(0xffffff,.05,.5,{map:texture(2048,96,(c,w,h)=>{c.fillStyle='#e8a412';c.fillRect(0,0,w,h);c.fillStyle='#17181a';for(let i=-1;i<33;i++){c.beginPath();c.moveTo(i*64,h);c.lineTo(i*64+32,h);c.lineTo(i*64+72,0);c.lineTo(i*64+40,0);c.fill()}
   for(const x of [256,939,1621]){c.fillStyle='#f3ead6';c.fillRect(x-150,8,300,h-16);c.fillStyle='#17181a';c.font='700 50px A';c.textAlign='center';c.textBaseline='middle';c.fillText('KESTREL LIFT',x,h/2+3,280)}
   // Scuffs down to the bare steel.
   let q=7;const r=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<260;i++){c.fillStyle='rgba(74,76,78,'+(.25+.6*r())+')';const x=r()*w,l=2+r()*r()*26,y=r()<.6?r()*8:h-r()*10;c.fillRect(x,y,l,1+r()*3)}})})}
 const turned=(k,pts,n=72)=>mesh(p,new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(Math.max(r,1e-4),y)),n),k)
 // Sharp corners need their point twice, or the light runs round them.
 const hard=pts=>pts.flatMap((q,i)=>i&&i<pts.length-1?[q,q]:[q])
 const rod=(k,a,b,r,n=14)=>{const A=new V(...a),d=new V(...b).sub(A),o=mesh(p,new T.CylinderGeometry(r,r,d.length(),n),k,...A.clone().addScaledVector(d,.5).toArray());o.quaternion.setFromUnitVectors(Y,d.normalize());return o}
 const hex=(x,y,z,r,h)=>{mesh(p,new T.CylinderGeometry(r*1.45,r*1.45,h*.3,18),m.worn,x,y+h*.15,z);mesh(p,new T.CylinderGeometry(r*.94,r,h,6),m.worn,x,y+h*.65,z)}
 // Housing: outer pole with a hazard band let into it, shoulder, raised crown.
 turned(m.steel,hard([[.262,-.34],[.292,-.34],[.3,-.332],[.3,-.302],[.294,-.298]]))
 turned(m.band,[[.2945,-.298],[.2945,-.246]],96)
 turned(m.cast,hard([[.294,-.246],[.302,-.242],[.302,-.23],[.29,-.218],[.15,-.194],[.142,-.186],[.142,-.168],[.132,-.158],[0,-.158]]))
 // Cooling ribs, each a cast fin that dies out toward the rim, and the bolts between them.
 for(let i=0;i<12;i++){const a=(i+.5)*tau/12,s=new T.Shape();s.moveTo(.138,-.2);s.lineTo(.138,-.17);s.lineTo(.16,-.172);s.quadraticCurveTo(.25,-.186,.284,-.212);s.lineTo(.286,-.222);s.lineTo(.138,-.2)
  const g=new T.ExtrudeGeometry(s,{depth:.007,bevelEnabled:true,bevelThickness:.0025,bevelSize:.0025,bevelSegments:2,curveSegments:8});g.translate(0,0,-.0035);const o=mesh(p,g,m.cast);o.rotation.y=-a}
 for(let i=0;i<12;i++){const a=i*tau/12;if(i%4===0)continue;hex(cos(a)*.262,-.2145,sin(a)*.262,.0085,.0095)}
 for(let i=0;i<6;i++){const a=(i+.5)*tau/6;hex(cos(a)*.112,-.158,sin(a)*.112,.0075,.0085)}
 // Below: the coil under its bronze ring between two poles, the inner one bolted on.
 turned(m.copper,hard([[.126,-.327],[.262,-.327]]).reverse())
 for(const [r,w] of [[.15,.0035],[.2,.003],[.24,.0035]]){const o=mesh(p,new T.TorusGeometry(r,w,6,64),m.dark,0,-.327,0);o.rotation.x=PI/2}
 turned(m.worn,hard([[0,-.34],[.118,-.34],[.126,-.334],[.126,-.32]]));turned(m.steel,[[.262,-.32],[.262,-.34]])
 for(let i=0;i<6;i++){const a=i*tau/6,o=mesh(p,new T.CylinderGeometry(.011,.011,.004,16),m.dark,cos(a)*.08,-.3405,sin(a)*.08)}
 // Three lugs with a pin each, three chains, and the ring on the hook.
 const link=(c,d,roll,k=1)=>{const w=.0085*k,l=.0135*k,r=.0042*k,g=new T.TubeGeometry(new class extends T.Curve{getPoint(t,o=new V()){const u=t*4;return u<1?o.set(w,-l+2*l*u,0):u<2?o.set(w*cos((u-1)*PI),l+w*sin((u-1)*PI),0):u<3?o.set(-w,l-2*l*(u-2),0):o.set(-w*cos((u-3)*PI),-l-w*sin((u-3)*PI),0)}}(),28,r,8,true)
  const o=mesh(p,g,m.chain,...c.toArray());o.quaternion.setFromUnitVectors(Y,d).multiply(new T.Quaternion().setFromAxisAngle(Y,roll));return o}
 for(let i=0;i<3;i++){const a=i*tau/3,at=(r,y,s=0)=>[cos(a)*r-sin(a)*s,y,sin(a)*r+cos(a)*s]
  for(const s of [-.017,.017]){const h=new T.Shape();h.moveTo(-.028,0);h.lineTo(.028,0);h.lineTo(.02,.032);h.absarc(0,.034,.0185,.1,PI-.1,false);h.lineTo(-.028,0);const g=new T.ExtrudeGeometry(h,{depth:.007,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:12});g.translate(0,0,-.0035);const o=mesh(p,g,m.cast,...at(.225,-.21,s));o.rotation.y=-a}
  rod(m.worn,at(.225,-.176,-.029),at(.225,-.176,.029),.0075);for(const s of [-.029,.029])rod(m.worn,at(.225,-.176,s-.0025),at(.225,-.176,s+.0025),.0115,6)
  const A=new V(...at(.219,-.166)),B=new V(...at(.017,-.034)),d=B.clone().sub(A),n=9,u=d.clone().normalize();for(let k=0;k<n;k++)link(A.clone().addScaledVector(d,(k+.35)/n),u,k%2*PI/2+a)}
 const ring=mesh(p,new T.TorusGeometry(.031,.0085,14,40),m.worn,0,-.018,0);ring.rotation.y=.5
 // The swivel that takes the winch cable.
 rod(m.worn,[0,.006,0],[0,.034,0],.013,20);rod(m.dark,[0,.034,0],[0,.05,0],.0085,16);mesh(p,new T.SphereGeometry(.0135,20,12),m.worn,0,.006,0)
 // Terminal box on the crown, its cable coming down along the chains, held by two clips.
 mesh(p,pillow(.1,.045,.07,.008),m.dark,0,-.136,0);mesh(p,pillow(.092,.006,.062,.0025),m.steel,0,-.112,0);for(const x of [-.038,.038])for(const z of [-.023,.023])hex(x,-.11,z,.0035,.004)
 rod(m.worn,[.05,-.138,.008],[.066,-.138,.008],.0105,6)
 const wire=new T.CatmullRomCurve3([[.06,-.138,.008],[.09,-.137,.014],[.112,-.112,.035],[.09,-.075,.045],[.05,-.045,.032],[.028,-.012,.02],[.017,.02,.012],[.012,.05,.004]].map(q=>new V(...q)));mesh(p,new T.TubeGeometry(wire,64,.0062,10),m.red)
 for(const t of [.42,.86]){const q=wire.getPointAt(t),d=wire.getTangentAt(t);rod(m.rubber,q.clone().addScaledVector(d,-.006).toArray(),q.clone().addScaledVector(d,.006).toArray(),.0092,14)}
 // Lit while it is on: a thin seam under the hazard band and a lamp on the box.
 const glow=new T.Group(),green=new T.MeshBasicMaterial({color:0x16ffa8}),seam=mesh(glow,new T.TorusGeometry(.2985,.0042,8,96),green,0,-.3005,0);seam.rotation.x=PI/2
 mesh(glow,new T.SphereGeometry(.0075,16,10),green,-.036,-.106,0);return {p:bake(p),ring:bake(glow)}
}
