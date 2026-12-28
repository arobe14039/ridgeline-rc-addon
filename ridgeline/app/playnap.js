// The shortcut of the Toybox Grand Prix: a soft way straight over the quilt, past a bear
// that is fast asleep and kicks. The road itself is in playprix.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {whole} from './playprops.js'
import {layout,deep} from './playprix.js'
const {sin,cos,PI,min,max,abs,hypot,atan2,round,sign}=Math
const V=T.Vector3,clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const FUR='#b9763c',PALE='#efd2a0',NOSE='#4a2a24',PINK='#d98a6a'

export function napPass({kit,scene,moving,timber,ground}){
 const {mat,paint,show,many,claim,put}=kit,[cut]=layout.cuts,list=cut.path,level=(p,o)=>layout.level(p,o,0,true)
 for(let i=cut.free[0]-6;i<=cut.free[1]+6;i+=6)claim(list[i].x,list[i].z,5.4)
 const lap=layout.path.filter(p=>p.distance>cut.from-30&&p.distance<cut.to+30)
 const beyond=(x,z)=>{let best=1e9,out=9;for(const q of lap){const d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;const off=(z-q.z)*q.dx-(x-q.x)*q.dz;out=off>0?off-q.right:-off-q.left}}return out}
 const ribbon=(a,b,across,place,uvOf)=>{
   const pos=[],uv=[],idx=[];for(let i=a;i<=b;i++)for(let k=0;k<=across;k++){const p=list[i],[o,y]=place(p,k/across);pos.push(p.x-p.dz*o,y,p.z+p.dx*o);uv.push(...uvOf(o,p.s,k/across))}
   for(let i=0;i<b-a;i++)for(let k=0;k<across;k++){const j=i*(across+1)+k;idx.push(j,j+1,j+across+1,j+1,j+across+2,j+across+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
   if(g.attributes.normal.getY(0)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals()}
   return g
 }
 // ---- A fluffy runner in cream and rose, puffed up between its seams
 const fabric=(...tones)=>mat(0xffffff,{roughness:.98,map:paint(512,512,(c,w,h)=>{
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*128,y=j*128,g=c.createRadialGradient(x+56,y+50,8,x+64,y+64,92),pink=(i+j)%2;for(const [k,at] of [0,.7,1].entries())g.addColorStop(at,tones[pink?k:k+3]);c.fillStyle=g;c.fillRect(x,y,128,128)}
   c.strokeStyle='#fff6e090';c.lineWidth=4;c.setLineDash([11,9]);for(let i=0;i<4;i++){c.beginPath();c.moveTo(i*128+7,0);c.lineTo(i*128+7,h);c.moveTo(0,i*128+7);c.lineTo(w,i*128+7);c.stroke()}
 })}),W=cut.path[60].left+cut.path[60].right
 // Its slow stretch is stuffed so full that wheels sink in: tall, and in another color.
 // Under the road of the lap where the two overlap, so that it ends at the edge there.
 const [a,b]=[max(2,cut.free[0]-8),min(list.length-3,cut.free[1]+8)],full=s=>ease((s-deep[0]+1.5)/3)*ease((deep[1]+1.5-s)/3)
 const runner=(from,to,cloth)=>show(ribbon(from,to,32,(p,t)=>{const o=-p.left+t*(p.left+p.right),out=beyond(p.x-p.dz*o,p.z+p.dx*o),puff=(.11+.33*full(p.s))*(abs(sin(t*4*PI))*abs(sin(p.s/W*4*PI)))**.6;return [o,level(p,o)+(out<-.2?-.14:out<1.3?.03:.03+puff)]},(o,s,t)=>[t,s/W]),cloth,{cut:false})
 // The fabrics meet at a seam.
 const seam=s=>{const at=round(s/(W/4))*W/4;return list.reduce((n,p,i)=>abs(p.s-at)<abs(list[n].s-at)?i:n,0)},rose=fabric('#eba58c','#d98a72','#ad5f50','#fff1d2','#efd9b0','#c4a477'),[m,n]=deep.map(seam)
 runner(a,m,rose);runner(m,n,fabric('#5fb3b4','#3f949b','#23606e','#fff6df','#f1e2c2','#b9a98a'));runner(n,b,rose)
 // ---- Arrows sewn on the lap show the way in
 {
   const felt=mat(0xffffff,{roughness:.95,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,map:paint(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.beginPath();for(const [x,y] of [[128,18],[236,140],[178,140],[178,238],[78,238],[78,140],[20,140]])c.lineTo(x,y);c.closePath();c.fillStyle='#e89a82';c.fill();c.clip();c.strokeStyle='#b8604c';c.lineWidth=12;c.stroke();c.translate(128,134);c.scale(.82,.82);c.translate(-128,-134);c.strokeStyle='#fff1d2';c.lineWidth=8;c.setLineDash([18,12]);c.stroke()})})
   for(const i of [2,14,26])show(ribbon(i,i+8,6,(p,t)=>{const o=(t*2-1)*1.9;return [o,layout.level(p,o,0,true)+.09]},(o,s,t)=>[t,(s-i/2)/4]),felt,{cut:false,order:2})
 }
 // ---- Cushions along both edges, and a round one with a button on every end
 {
   const bolster=new T.CapsuleGeometry(.62,1.5,6,14).rotateX(PI/2),at=[],shades=[],tones=['#e0a040','#f3e6cc','#d9694a'],e=new T.Object3D(),ends=[]
   for(const s of [-1,1]){
     for(const [i,j] of layout.closed(list,s,.35)){
       if(j-i<5)continue
       const n=round((j-i)*.5/2.5)||1
       for(let k=0;k<n;k++){const p=list[round(i+(k+.5)*(j-i)/n)],w=s*((s>0?p.right:p.left)+.62),q=list[min(list.length-1,p.i+2)],o=list[max(0,p.i-2)];e.position.set(p.x-p.dz*w,level(p,s*(abs(w)-.62))+.5,p.z+p.dx*w);e.rotation.set(-atan2(q.lift-o.lift,2),atan2(p.dx,p.dz),0,'YXZ');e.updateMatrix();at.push(e.matrix.clone());shades.push(new T.Color(tones[k%3]))}
       for(const k of [i,j])ends.push([list[k],s,.62])
     }
     for(const [i,j] of layout.closed(layout.path,s,.4)){if(i>0)ends.push([layout.path[i],s,.74]);if(j<layout.path.length-1)ends.push([layout.path[j],s,.74])}
   }
   many(bolster,mat(0xffffff,{roughness:.95}),at,{colors:shades,cell:80})
   const stood=[],pouf=mat(0x3f7f8a,{roughness:.95}),button=mat(0xf3e2bd,{roughness:.5})
   for(const [p,s,out] of ends){
     const wall=s*(s>0?p.right:p.left),o=wall+s*out,x=p.x-p.dz*o,z=p.z+p.dx*o,y=level(p,wall);if(stood.some(q=>hypot(q[0]-x,q[1]-z)<2))continue
     stood.push([x,z]);put(new T.SphereGeometry(1.15,26,18).scale(1,.86,1).translate(x,y+.9,z),pouf);put(new T.SphereGeometry(.3,14,10).scale(1,.5,1).translate(x,y+1.88,z),button)
     // A lightning bolt on the corner between the two roads: worth it with a boost.
     if(p.cut===undefined&&p.distance>cut.from+14&&p.distance<cut.from+50){
       const q=layout.path[(p.i-70+layout.path.length)%layout.path.length],turn=atan2(q.x-x,q.z-z),g=(m)=>m.rotateY(turn).translate(x,y,z)
       const face=mat(0xffffff,{roughness:.6,map:paint(512,320,(c,w,h)=>{c.fillStyle='#f2b233';c.fillRect(0,0,w,h);c.strokeStyle='#26222e';c.lineWidth=16;c.strokeRect(14,14,w-28,h-28);c.fillStyle='#26222e';c.beginPath();for(const [x,y] of [[150,50],[72,176],[126,176],[106,272],[196,140],[142,140]])c.lineTo(x,y);c.fill()
         c.font='800 130px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Z',268,196);c.font='800 96px B, sans-serif';c.fillText('Z',348,142);c.font='800 70px B, sans-serif';c.fillText('Z',412,98)})})
       for(const k of [-1.3,1.3]){const post=new T.CylinderGeometry(.17,.2,4.6,16),u=post.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*.22);put(g(post.translate(k,3.2,0)),timber[1])}
       put(g(new RoundedBoxGeometry(4.7,3,.26,2,.1).translate(0,5.9,0)),timber[2]);put(g(new T.PlaneGeometry(4.4,2.75).translate(0,5.9,.145)),face)
     }
   }
 }
 // ---- The bear, on its side of the road. It lies along the road with its head first.
 const hip=layout.besideCut(0,52),bear=new T.Group(),X=hip.x+5.6,Z=hip.z+10.4,y=ground(X,Z)
 bear.position.set(X,y,Z);bear.rotation.y=PI;scene.add(bear)
 // From here on x runs back along the road, z to the road.
 for(let k=-9;k<=11;k+=5)claim(bear.position.x+k,bear.position.z,4)
 const ball=(r,x,y,z,sx=1,sy=1,sz=1)=>new T.SphereGeometry(r,26,18).scale(sx,sy,sz).translate(x,y,z)
 const soft=(o,...at)=>{o.position.set(...at);bear.add(o);return o}
 const pillow=new T.SphereGeometry(1,30,20),P=pillow.attributes.position;for(let i=0;i<P.count;i++){const p=v=>sign(v)*abs(v)**.55,u=P.getX(i),w=P.getZ(i);P.setXYZ(i,p(u)*4.6,P.getY(i)*1.7*(1-.3*max(abs(u),abs(w))**4),p(w)*4.1)}pillow.computeVertexNormals()
 const case_=mat(0xffffff,{roughness:.95,map:paint(256,256,(c,w,h)=>{c.fillStyle='#f6ead0';c.fillRect(0,0,w,h);c.fillStyle='#4f93a0';for(let i=0;i<8;i+=2)c.fillRect(i*32,0,10,h)})}),rest=new T.Mesh(pillow,case_);rest.castShadow=rest.receiveShadow=true;soft(rest,-8.4,1.3,0)
 const head=soft(whole([
   [ball(2.7,0,0,0,1,.94,1),FUR],[ball(1.25,.3,-.35,2.1,1.1,.85,.85),PALE],[ball(.46,.3,.15,3.05,1.25,.85,.8),NOSE],
   ...[-1,1].flatMap(s=>[[ball(1.02,s*2-.1,2,-.2,1,1,.6),FUR],[ball(.66,s*2-.1,2,.25,1,1,.5),PALE],[new T.TorusGeometry(.44,.1,8,18,PI).rotateZ(PI).translate(s*1.05+.2,.62,2.36),NOSE],[ball(.42,s*1.75+.2,-.35,1.95,1,.7,.4),PINK]]),
   [new T.TorusGeometry(.34,.08,8,16,PI*.9).rotateZ(PI*1.05).translate(.3,-.55,3.12),NOSE]
 ],.95),-8,4,.5)
 head.rotation.set(-.5,.42,.95)
 // Its blanket: a mound with squares sewn on, and an arm on top.
 const rug=new T.SphereGeometry(1,40,24,0,2*PI,0,PI/2),R=rug.attributes.position;for(let i=0;i<R.count;i++){const u=R.getX(i),h=R.getY(i),w=R.getZ(i);R.setXYZ(i,sign(u)*abs(u)**.75*8,h*4*(1-.18*u)+.12*sin(u*9)*h,w*4.3+.18*sin(u*14)*(1-h))}rug.computeVertexNormals()
 const patch=mat(0xffffff,{roughness:.95,side:T.DoubleSide,map:paint(1024,512,(c,w,h)=>{const k=['#c94f30','#f0b85a','#2f7f86','#f3e2bd','#7a4a8c'];for(let i=0;i<16;i++)for(let j=0;j<8;j++){c.fillStyle=k[(i*2+j*3)%5];c.fillRect(i*64,j*64,64,64);c.strokeStyle='#fff4d8a0';c.lineWidth=3;c.setLineDash([8,7]);c.strokeRect(i*64+5,j*64+5,54,54)}})})
 const cover=new T.Mesh(rug,patch);cover.castShadow=cover.receiveShadow=true;soft(cover,1.4,-.1,0)
 const arm=soft(whole([[new T.CapsuleGeometry(1,3.4,8,18).rotateZ(PI/2),FUR],[ball(1.18,2.3,0,0),FUR],[ball(.7,2.95,.15,.2,.6,1,1),PALE]],.95),-3.6,3.4,2.2);arm.rotation.set(.3,-.25,-.32)
 // Three letters that drift up while it snores.
 const zed=mat(0xfff0c8,{emissive:0xffd58a,emissiveIntensity:.55,roughness:.6}),zs=[0,1,2].map(()=>{const s=new T.Shape();for(const [i,[x,y]] of [[-.7,.8],[.7,.8],[.7,.45],[-.2,-.48],[.7,-.48],[.7,-.8],[-.7,-.8],[-.7,-.45],[.2,.48],[-.7,.48]].entries())s[i?'lineTo':'moveTo'](x,y);const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.22,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2}).translate(0,0,-.11),zed);bear.add(m);return m})
 moving.push((t,dt,px,pz)=>{
   if(px!==undefined&&hypot(px-bear.position.x,pz-bear.position.z)>120)return
   const breath=.5+.5*sin(t*1.7);cover.scale.set(1,1+.07*breath,1+.02*breath);arm.position.y=3.4+.27*breath;head.position.y=4+.09*breath;head.rotation.z=.95+.03*breath
   zs.forEach((z,i)=>{const u=(t*.27+i/3)%1;z.position.set(-8+1.2*sin(u*5+i),7+u*7,1.5);z.scale.setScalar(max(.001,(.55+u*1.1)*ease(u*6)*ease((1-u)*5)));z.rotation.set(0,-.9+.3*sin(t+i),.25*sin(u*7))})
 })
 // ---- The leg that kicks. Seen from the road the foot comes from the left, over the cushions.
 ;(scene.userData.roamers??={}).kick=group=>{
   const o=new T.Group(),over=new T.Group(),leg=new T.Group();over.rotation.y=PI/2
   // Here x runs across the road, from the bear to the other side.
   leg.add(whole([[new T.CapsuleGeometry(1.12,7.2,8,20).rotateZ(PI/2).translate(-5.2,.25,0),FUR],[ball(1.62,-.35,.1,0,.86,1.12,1.02),FUR],[ball(1.02,.72,-.15,0,.45,.95,.95),PALE],...[-.78,0,.78].map(z=>[ball(.36,.82,1.12-.28*abs(z),z,.5,1,1),PALE])],.95))
   leg.position.y=1.95;over.add(leg);o.add(over);group.add(o)
   return Object.assign(o,{go(t,side,speed,at){
     // Drawn in, a restless wriggle, then out across the road and slowly back.
     const out=at.here?min(1,at.burst*7)*ease((1-at.burst)*4):0,soon=at.here?0:at.warn
     leg.position.x=-6.3*(1-out)+1.1*soon*(.5+.5*sin(t*17));leg.position.y=1.95+.5*(1-out)+.18*soon*sin(t*23);leg.rotation.x=.16*soon*sin(t*19)
   }})
 }
}
