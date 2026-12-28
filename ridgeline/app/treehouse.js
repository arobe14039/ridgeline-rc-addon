// The treehouse of Backyard Supercross, and the bubble machine at the start.
// `moving` takes functions (time, dt, x, z) that run every frame.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {festoon} from './evening.js'
import {whenScanned,stand} from './scans.js'
const {abs,min,max,sin,cos,PI,floor,hypot,atan2,sqrt}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const V=T.Vector3,UP=new V(0,1,0)
// Several parts, each in one color, as one shape.
function tinted(parts){
 const c=new T.Color()
 return mergeGeometries(parts.map(([g,color])=>{
   g=g.index?g.toNonIndexed():g;c.set(color)
   const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 }))
}
const bar=(a,b,r,k=10,top=r)=>{const A=new V(...a),B=new V(...b);return new T.CylinderGeometry(top,r,A.distanceTo(B),k).applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(UP,B.clone().sub(A).normalize()),new V(1,1,1)))}

// Which way the porch looks: towards whoever comes over the Mound.
const TURN=-1.05
// Deck, cabin and roof: heights over the foot of the tree, half widths, and how far
// the cabin and the porch reach. The front is +v, the trunk stands at 0,0.
const DECK=19,WALL=11.5,PEAK=7.6,W=10,BACK=-9,FRONT=10,EDGE=14,PORCH=19.5

export function treehouse({kit,scene,terrain,x,z,moving}){
 const {rand,paint,mat,put,add,box,rod,wooden,lathe,piece}=kit,y0=terrain(x,z)
 const at=(u,h,v)=>[x+u*cos(TURN)+v*sin(TURN),y0+h,z-u*sin(TURN)+v*cos(TURN)]
 const honey=[0xc08a4c,0xb07a40,0xcb9a5c].map(c=>wooden(c)),dark=wooden(0x6d4a2e),beam=wooden(0x85603a)
 // Boards from everywhere: old fence, a blue door, somebody's green shed.
 const odd=[0xc79355,0xb98146,0x4f8f8a,0xd3a468,0xa96a3c,0xe4d2aa,0xbd8a4e,0x3f7a78,0xcf9c5c,0xc4643a].map(c=>wooden(c,.8))
 const cream=mat(0xf2e4c4,{roughness:.6}),iron=mat(0x43464c,{roughness:.5,metalness:.5}),brass=mat(0xd9a040,{roughness:.35,metalness:.5}),rope=mat(0xd8bd8a,{roughness:.95}),orange=mat(0xe4692a,{roughness:.5}),teal=mat(0x2f8a86,{roughness:.5})
 const parts=piece(()=>{
   // ---- Deck: joists, knee braces to the trunk, boards
   for(const u of [-11,-3.8,3.8,11])box(beam,u,DECK-1.35,(PORCH+BACK-2)/2,.9,1.5,PORCH-BACK+1.4,.08)
   for(const v of [BACK-1.2,-6.6,6.6,PORCH-1.2])box(beam,0,DECK-2.7,v,EDGE*2-1,1.3,1,.08)
   for(const s of [-1,1]){
     rod(beam,[s*4.6,DECK-13.5,s*1.4],[s*11.6,DECK-3,6.4],.75,.7,10);rod(beam,[s*4.6,DECK-13.5,-1.4],[s*11.4,DECK-3,-6.4],.75,.7,10)
     rod(beam,[s*2.2,DECK-14.5,4.9],[s*3.4,DECK-3,PORCH-1.6],.8,.75,10)
     for(const v of [-6.6,6.6,PORCH-1.2])add(new T.CylinderGeometry(.34,.34,.3,10).rotateX(PI/2),iron,s*9.4,DECK-2.7,v+.55)
   }
   // Where the braces meet the trunk: two turns of rope.
   for(let i=0;i<4;i++)add(new T.TorusGeometry(6.25,.32,8,48).rotateX(PI/2),rope,0,DECK-14.2+i*.62,0,.02*i,i)
   for(let v=BACK-2.2,i=0;v<PORCH;v+=2.05,i++)box(honey[(i*5+(i>>1))%3],(rand()-.5)*.5,DECK-.32,v+1,EDGE*2+rand()*.8,.56,1.86,.1,0,(rand()-.5)*.012)
   // ---- Cabin of upright boards, no two alike
   const roofAt=u=>WALL+PEAK*(1-abs(u)/(W+.6))
   let n=0
   for(const [v,s] of [[FRONT,1],[BACK,-1]])for(let u=-W+.95;u<W;u+=1.9){
     const h=roofAt(u)-.1,m=odd[(n*7+3+(n>>3))%10],g=kit.saw(new RoundedBoxGeometry(1.84,h,.6,1,.08),1.84,h,.6),P=g.attributes.position
     // Sawn off along the roof.
     for(let i=0;i<P.count;i++)if(P.getY(i)>0)P.setY(i,P.getY(i)-(abs(u+P.getX(i))-abs(u))*PEAK/(W+.6))
     g.computeVertexNormals()
     add(g,m,u,DECK+h/2,v+s*(rand()-.5)*.24);n++
   }
   for(const s of [-1,1])for(let v=BACK+1;v<FRONT;v+=1.9,n++)box(odd[(n*3+n%4)%10],s*W+s*(rand()-.5)*.2,DECK+WALL/2,v,.6,WALL,1.84,.08,(rand()-.5)*.008)
   for(const u of [-W,W])for(const v of [BACK,FRONT])box(dark,u,DECK+WALL/2,v,1.2,WALL+.2,1.2,.1)
   // ---- Roof: sheets of corrugated iron, laid by hand
   const rust=[0xb5492e,0xc65a34,0xa8432c].map(c=>mat(c,{roughness:.55,metalness:.1})),patch=mat(0x3f8480,{roughness:.55,metalness:.1})
   const slope=Math.atan2(PEAK,W+.6),long=hypot(PEAK,W+.6)+2.6
   for(const s of [-1,1])for(let k=0;k<5;k++){
     const wide=5.1,K=48,pts=[];for(let i=0;i<=K;i++)pts.push([(i/K-.5)*wide,.2*cos(i/K*7*2*PI)])
     const shape=new T.Shape();pts.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));for(let i=K;i>=0;i--)shape.lineTo(pts[i][0],pts[i][1]-.16)
     // Drawn across its width, pulled along the slope.
     const L=long+(rand()-.3)*1.2,g=new T.ExtrudeGeometry(shape,{depth:L,bevelEnabled:false,curveSegments:1}).rotateY(PI/2)
     // Now x runs down the slope from the ridge and the waves along z.
     g.rotateY((rand()-.5)*.05).translate(-.15,0,0).rotateZ(-slope).scale(1,1,1)
     if(s<0)g.rotateY(PI)
     add(g,s>0&&k===1||s<0&&k===3?patch:rust[(k*2+(s>0))%3],0,DECK+WALL+PEAK+.45+(k%2)*.2,BACK-.3+k*4.75+.3)
     for(const q of [.3,.72])for(const o of [-1.4,1.4])add(new T.CylinderGeometry(.2,.2,.24,8),iron,s*cos(slope)*L*q,DECK+WALL+PEAK+.72+(k%2)*.2-sin(slope)*L*q,BACK+k*4.75+o)
   }
   add(new T.CylinderGeometry(.62,.62,FRONT-BACK+5.6,14,1,false).rotateX(PI/2),mat(0x8f3a28,{roughness:.55}),0,DECK+WALL+PEAK+.75,.5)
   // Boards along the gable, and rafters that show below.
   for(const s of [-1,1])for(const [v,o] of [[FRONT+2.1,1],[BACK-2.1,-1]])box(cream,s*(W+1.9)/2,DECK+WALL+PEAK-(PEAK*(W+1.9)/(W+.6))/2-.15,v+o*.15,hypot(W+2.2,PEAK*1.12),1.1,.4,.08,0,0,-s*slope)
   // ---- Door, windows
   const frame=(u,h,v,w,t,side=0)=>{const q=(a,b,c,d)=>side?box(cream,side*(W+.42),h+b,v+a,.5,d,c,.08):box(cream,u+a,h+b,v,c,d,.5,.08)
     q(0,t/2+.25,w+1.3,.62);q(0,-t/2-.25,w+1.7,.7);q(-w/2-.25,0,.55,t+.2);q(w/2+.25,0,.55,t+.2);q(0,0,.3,t);q(0,0,w,.3)}
   const front=FRONT+.42,back=BACK-.42
   frame(5.2,DECK+6.4,front,5.2,4.8);frame(-4.6,DECK+6.3,back,5.4,4.8);frame(4.6,DECK+6.3,back,5.4,4.8)
   for(const s of [-1,1])for(const v of [-4.4,4.4])frame(0,DECK+6.4,v,4.6,4.6,s)
   // The door is a painted one, in two leaves, its top half ajar.
   box(cream,-4,DECK+4.75,front-.08,6.4,9.5,.4,.08);for(const u of [-5.8,-4,-2.2])box(teal,u,DECK+4.4,front+.2,1.7,8.6,.4,.1)
   for(const h of [2,6.8])box(cream,-4,DECK+h,front+.46,5,.8,.24,.08)
   add(new T.SphereGeometry(.32,14,10),brass,-2.1,DECK+4.4,front+.75)
   // A round window under the ridge.
   add(new T.TorusGeometry(1.75,.34,10,32),cream,0,DECK+WALL+1.9,front+.05);box(cream,0,DECK+WALL+1.9,front+.02,.28,3.4,.4,.05);box(cream,0,DECK+WALL+1.9,front+.02,3.4,.28,.4,.05)
   // Flower box below the front window.
   box(orange,5.2,DECK+2.6,front+.85,6.4,1.5,1.5,.12)
   {const leaf=mat(0x4f8c3c,{roughness:.7}),petals=[0xf4b92e,0xf2e4c4,0xd2492a].map(c=>mat(c,{roughness:.6}))
    for(let i=0;i<14;i++){const u=2.5+i*.42,v=front+.6+.5*(i%2),h=DECK+3.7+.5*((i*7)%5)/4
      add(new T.SphereGeometry(.42,10,7).scale(1,.45,.6),leaf,u,h-.25,v,.4,i*1.3,.5)
      if(i%2)continue
      for(let k=0;k<5;k++){const a=k*2*PI/5+i;add(new T.SphereGeometry(.2,8,6).scale(1,1,.45),petals[i/2%3|0],u+cos(a)*.27,h+.45+sin(a)*.27,v+.2)}
      add(new T.SphereGeometry(.15,8,6),brass,u,h+.45,v+.3)}}
   // ---- Railing
   const posts=[[-EDGE+.6,FRONT-.4],[-EDGE+.6,15],[-EDGE+.6,PORCH-.6],[-7,PORCH-.6],[0,PORCH-.6],[7,PORCH-.6],[EDGE-.6,PORCH-.6],[EDGE-.6,15],[EDGE-.6,FRONT-.4],[EDGE-.6,3],[EDGE-.6,-4],[EDGE-.6,BACK-1],[-EDGE+.6,3],[-EDGE+.6,-4],[-EDGE+.6,BACK-1]]
   posts.forEach(([u,v])=>{box(beam,u,DECK+2.7,v,.85,5.8,.85,.1);box(dark,u,DECK+5.75,v,1.15,.34,1.15,.08)})
   const rails=(a,b)=>{const L=hypot(a[0]-b[0],a[1]-b[1]),yaw=-atan2(b[1]-a[1],b[0]-a[0]),u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;for(const [h,t,m] of [[4.9,.7,honey[0]],[2.9,.55,honey[2]],[1.2,.55,honey[1]]])box(m,u,DECK+h+(rand()-.5)*.12,v,L,t,.34,.06,0,yaw,(rand()-.5)*.012)}
   rails(posts[0],posts[2]);rails(posts[2],posts[6]);rails(posts[6],posts[8]);rails(posts[8],posts[11]);rails(posts[0],posts[14])
   // ---- Hatch, its lid thrown open, and a rope ladder to the ground
   const lu=9.4,lv=PORCH+.9
   for(const s of [-1,1]){rod(rope,[lu+s*1.7,DECK+.3,lv-.5],[lu+s*1.7,DECK-.8,lv],.2,.2,8);rod(rope,[lu+s*1.7,DECK-.8,lv],[lu+s*1.75,.2,lv+.5],.2,.2,8)}
   for(let i=0;i<8;i++){const h=DECK-2.4-i*2.25,t=(DECK-h)/DECK;rod(honey[i%3],[lu-2.3,h+(rand()-.5)*.2,lv+.5*t],[lu+2.3,h+(rand()-.5)*.2,lv+.5*t],.34,.34,10);for(const s of [-1,1])add(new T.SphereGeometry(.42,10,8),rope,lu+s*1.72,h,lv+.5*t)}
   box(dark,lu,DECK+.12,PORCH-3.2,5,.3,4.4,.06);for(let i=0;i<3;i++)box(honey[i],lu-1.5+i*1.5,DECK+2.2,PORCH-5.7,1.4,4.4,.36,.08,-.22);box(cream,lu,DECK+2.3,PORCH-5.38,4,.6,.24,.05,-.22)
   // ---- Pole of the flag, leaning out from the corner
   rod(honey[2],[-EDGE+.2,DECK-2,PORCH-.2],[-EDGE-4.6,DECK+24,PORCH+6],.42,.26,12);add(new T.SphereGeometry(.55,14,10),brass,-EDGE-4.65,DECK+24.3,PORCH+6.05)
   for(const h of [1.6,4.8])add(new T.TorusGeometry(.72,.16,8,18).rotateX(PI/2),rope,-EDGE+.2-.16*(h+2),DECK+h,PORCH-.2+.23*(h+2)*.95)
   // ---- Telescope on three legs
   {const u=.4,v=15.6,h=DECK+6.4;for(let i=0;i<3;i++){const a=i*2*PI/3+.4;rod(dark,[u+cos(a)*2,DECK,v+sin(a)*2],[u,h-.5,v],.2,.16,8)}
    add(new T.SphereGeometry(.42,12,8),iron,u,h-.3,v)
    const p=(q,r=0)=>[u-q*.42,h+q*.24+r,v+q*.86];rod(teal,p(-2),p(1.4),.62,.62,30);rod(brass,p(1.3),p(1.7),.76,.76,30);rod(cream,p(1.6),p(3.6),.8,.8,30);rod(brass,p(3.5),p(3.9),.95,.95,30);rod(mat(0x274a66,{roughness:.08}),p(3.8),p(3.93),.78,.78,30);rod(brass,p(-2.9),p(-1.9),.4,.5,14)}
   // ---- Beam for the bucket on the right, with a wheel at its end
   box(beam,EDGE+1.6,DECK+WALL-.6,6.4,10.4,1,1,.1);rod(beam,[W+.2,DECK+WALL-5.4,6.4],[EDGE+2.6,DECK+WALL-1,6.4],.36,.36,8)
   add(new T.TorusGeometry(.9,.26,10,24),iron,EDGE+5.6,DECK+WALL-2,6.4);add(new T.CylinderGeometry(.8,.8,.3,20).rotateX(PI/2),brass,EDGE+5.6,DECK+WALL-2,6.4)
   rod(rope,[EDGE+6.5,DECK+WALL-2,6.4],[EDGE+6.5,.6,6.4],.12,.12,6);rod(rope,[EDGE+4.7,DECK+WALL-2,6.4],[EDGE+.1,DECK+5,6.4],.12,.12,6)
   // ---- Post above the porch that the zip line starts from
   box(beam,-7,DECK+6.4,PORCH-.6,1.1,12.6,1.1,.1);box(beam,-7,DECK+12.4,PORCH-.3,3.4,.9,.9,.1)
 })
 const turn=new T.Matrix4().makeRotationY(TURN).setPosition(x,y0,z)
 for(const {geometry,material} of parts)put(geometry.applyMatrix4(turn),material)
 // Light behind the glass, with curtains.
 {
   const glow=mat(0x140a04,{roughness:.25,emissive:0xffffff,emissiveIntensity:1.05,emissiveMap:paint(256,256,(c,w,h)=>{
     const g=c.createRadialGradient(w/2,h*.4,10,w/2,h*.5,w*.72);g.addColorStop(0,'#ffe2a0');g.addColorStop(.6,'#ffb550');g.addColorStop(1,'#c26a2c');c.fillStyle=g;c.fillRect(0,0,w,h)
     for(const s of [0,1])for(let i=0;i<4;i++){c.fillStyle=i%2?'#c4522ecc':'#e2703acc';c.beginPath();const X=i*17,k=a=>s?w-a:a;c.moveTo(k(X),0);c.lineTo(k(X+17),0);c.quadraticCurveTo(k(X+17),h*.6,k(X*.45+7),h);c.lineTo(k(X*.45),h);c.fill()}
   })})
   const pane=(w,h,u,q,v,a)=>put(new T.PlaneGeometry(w,h).rotateY(a).translate(u,q,v).applyMatrix4(turn),glow),f=DECK+6.4
   pane(5.2,4.8,5.2,f,FRONT+.4,0);pane(5.4,4.8,-4.6,f-.1,BACK-.4,PI);pane(5.4,4.8,4.6,f-.1,BACK-.4,PI)
   for(const s of [-1,1])for(const v of [-4.4,4.4])pane(4.6,4.6,s*(W+.4),f,v,s*PI/2)
   put(new T.CircleGeometry(1.7,28).translate(0,DECK+WALL+1.9,FRONT+.4).applyMatrix4(turn),glow)
 }
 // The club's sign, hung on the railing, and its flag.
 const cards=paint(1024,1024,(c,w)=>{
   // Lower half: boards with white letters. Upper half: the flag.
   c.fillStyle='#8a5a30';c.fillRect(0,512,w,512);for(let i=0;i<3;i++){c.fillStyle=['#97643a','#8a5a30','#a06c40'][i];c.fillRect(0,512+i*171,w,167)}
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff0d0';c.font='800 250px B, sans-serif';c.fillText('CLUBHOUSE',w/2,690,w-120);c.fillStyle='#f4b92e';c.font='800 120px B, sans-serif';c.fillText('DRIVERS ONLY',w/2,900,w-300)
   c.fillStyle='#e4692a';c.fillRect(0,0,w,512);c.fillStyle='#1f5f58';c.fillRect(0,352,w,160);c.fillStyle='#fff0d0';c.fillRect(0,330,w,24)
   // A race car from the side.
   c.fillStyle='#fff0d0';c.beginPath();c.moveTo(250,250);c.lineTo(300,190);c.lineTo(420,175);c.lineTo(490,95);c.lineTo(640,95);c.lineTo(690,175);c.lineTo(790,190);c.lineTo(800,250);c.closePath();c.fill();c.fillRect(700,80,130,24);c.fillRect(760,100,16,90)
   for(const X of [360,690]){c.fillStyle='#1c1d20';c.beginPath();c.arc(X,250,66,0,7);c.fill();c.fillStyle='#f4b92e';c.beginPath();c.arc(X,250,27,0,7);c.fill()}
 }),print=mat(0xffffff,{map:cards,roughness:.8,side:T.DoubleSide})
 {const g=new T.PlaneGeometry(11.6,3.9),q=g.attributes.uv;for(let i=0;i<q.count;i++)q.setY(i,q.getY(i)*.5);put(g.rotateZ(-.025).translate(-3.4,DECK+2.95,PORCH+.36).applyMatrix4(turn),print)
  put(new RoundedBoxGeometry(12,4.3,.36,2,.1).rotateZ(-.025).translate(-3.4,DECK+2.95,PORCH+.13).applyMatrix4(turn),mat(0x6d4a2e,{roughness:.85}))}
 {
   const LONG=11,HIGH=6.6,g=new T.PlaneGeometry(1,1,16,4).translate(.5,-.5,0),q=g.attributes.uv,p=g.attributes.position;for(let i=0;i<q.count;i++)q.setY(i,.5+q.getY(i)*.5)
   const rest=p.array.slice(),flag=new T.Mesh(g,print);flag.castShadow=true;flag.position.set(...at(-EDGE-4.35,DECK+23.2,PORCH+5.7));flag.scale.set(LONG,HIGH,1);scene.add(flag)
   moving.push((t,dt,px,pz)=>{
     flag.visible=hypot(px-x,pz-z)<190;if(!flag.visible)return
     flag.rotation.y=2.5+.2*sin(t*.37)
     for(let i=0;i<p.count;i++){const u=rest[i*3],v=rest[i*3+1];p.setZ(i,u*(1.5*sin(u*6.4-t*4.4+v)+.35*sin(u*13-t*7)));p.setY(i,v-.12*u*u)}
     p.needsUpdate=true;g.computeVertexNormals()
   })
 }
 // ---- What moves ---------------------------------------------------------------------------
 const colors=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide})
 {
   // A bucket that somebody up there hauls in, looks into and lets down again.
   const bucket=new T.Mesh(tinted([[new T.LatheGeometry([[0,0],[1.25,0],[1.7,2.7],[1.84,2.7],[1.84,2.95],[1.6,2.95],[1.16,.2],[0,.2]].map(p=>new T.Vector2(...p)),28),0xd2492a],[new T.TorusGeometry(1.72,.09,8,24,PI).translate(0,2.8,0),0x43464c],[new T.CylinderGeometry(.12,.12,1.6,6).translate(0,5.2,0),0xd8bd8a],[new T.SphereGeometry(.3,10,8).translate(0,4.55,0),0xd8bd8a],
     ...[[-.5,.2,.5],[.6,-.3,.55],[0,.5,.6],[.1,-.7,.45]].map(([a,b,r])=>[new T.SphereGeometry(r,14,10).translate(a,2.5,b),0xc23b2a])]),colors)
   bucket.castShadow=true;const [bx,,bz]=at(EDGE+6.5,0,6.4),low=terrain(bx,bz)-y0+.6;scene.add(bucket)
   moving.push((t,dt,px,pz)=>{bucket.visible=hypot(px-x,pz-z)<130;if(!bucket.visible)return
     const u=(t/26)%1,k=ease(u/.36)-ease((u-.56)/.36),h=low+(DECK+1.4-low)*k;bucket.position.set(bx,y0+h,bz);bucket.rotation.set(.05*sin(t*1.7),.5*sin(t*.6),.05*sin(t*1.3))})
   kit.claim(bx,bz,3)
 }
 {
   // The zip line: down to a post in the infield, then hauled back up.
   const a=new V(...at(-7,DECK+12,PORCH+.1)),px=23,pz=45,foot=terrain(px,pz),b=new V(px,foot+15.4,pz),way=b.clone().sub(a),yaw=atan2(way.x,way.z),long=way.length()
   kit.claim(px,pz,2.6);box(beam,px,foot+7.6,pz,1.3,17,1.3,.12,0,yaw);box(dark,px,foot+16.2,pz,1.7,.4,1.7,.1,0,yaw)
   {const c=[px+sin(yaw)*7.4,pz+cos(yaw)*7.4];rod(rope,[px,foot+15.4,pz],[c[0],terrain(...c)+.3,c[1]],.14,.14,6);rod(beam,[c[0]+sin(yaw)*.4,terrain(...c)+1.6,c[1]+cos(yaw)*.4],[c[0]-sin(yaw)*.3,terrain(...c)-.6,c[1]-cos(yaw)*.3],.3,.2,8);kit.claim(...c,1)}
   // A worn tire cushions the end.
   add(new T.TorusGeometry(1.5,.75,14,32),mat(0x2a262c,{roughness:.9}),px-sin(yaw)*1.3,foot+11.4,pz-cos(yaw)*1.3,0,yaw)
   const sag=u=>-4*2.2*u*(1-u),line=u=>[a.x+way.x*u,a.y+way.y*u+sag(u),a.z+way.z*u]
   kit.tube(rope,Array.from({length:13},(_,i)=>line(i/12)),.13,40,6)
   const rider=new T.Group(),seat=new T.Mesh(tinted([
     [new T.CylinderGeometry(.5,.5,.24,18).rotateZ(PI/2).translate(0,.3,.5),0xd9a040],[new T.CylinderGeometry(.5,.5,.24,18).rotateZ(PI/2).translate(0,.3,-.5),0xd9a040],[new RoundedBoxGeometry(.5,.9,1.8,2,.1).translate(.05,-.35,0),0x2f8a86],
     ...[-1,1].flatMap(s=>[-1,1].map(k=>[bar([0,-.7,k*.3],[s*1.35,-4.1,k*1.5],.08,6),0xd8bd8a])),
     // A little crate to sit in.
     [new RoundedBoxGeometry(3,.24,3.4,1,.06).translate(0,-5.4,0),0xb07a40],...[-1,1].flatMap(s=>[0,1].flatMap(k=>[[new RoundedBoxGeometry(.2,.56,3.5,1,.06).translate(s*1.45,-5.05+k*.68,0),k?0xcb9a5c:0xc08a4c],[new RoundedBoxGeometry(3,.56,.2,1,.06).translate(0,-5.05+k*.68,s*1.68),k?0xc08a4c:0xcb9a5c]])),
     [new RoundedBoxGeometry(1.9,.7,.08,1,.03).translate(0,-4.7,1.82),0xf4b92e]
   ]),colors);seat.castShadow=true;rider.add(seat);rider.rotation.order='YXZ';scene.add(rider);whenScanned(()=>stand(rider,'duck',[{x:0,y:-3.72,z:0,s:3.3,a:PI}]))
   const LAP=17
   moving.push((t,dt,X,Z)=>{
     rider.visible=hypot(X-x,Z-z)<140;if(!rider.visible)return
     const u=(t%LAP)/LAP,down=clamp((u-.1)/.24),up=clamp((u-.42)/.5),k=u<.42?down**1.6:1-ease(up)
     const hit=u>.34&&u<.42?.5*sin((u-.34)*LAP*7)*Math.exp(-(u-.34)*LAP*2.6):0
     rider.position.set(...line(.05+.89*k));rider.rotation.set((u<.34?.22*down:0)+hit+.03*sin(t*2.1),yaw,.05*sin(t*1.6))
   })
 }
 // Bulbs along the railing and up to the ridge.
 festoon(scene,[[at(-EDGE+.6,DECK+6.4,FRONT-.4),at(-EDGE+.6,DECK+6.4,PORCH-.4),at(-7,DECK+9.6,PORCH-.2),at(3.5,DECK+6.4,PORCH-.4),at(EDGE-.6,DECK+6.4,PORCH-.4),at(EDGE-.6,DECK+6.4,FRONT-.4),at(EDGE-.6,DECK+6.4,BACK-1)],[at(-EDGE+.6,DECK+6.4,FRONT-.4),at(-EDGE+.6,DECK+6.4,BACK-1)]],{gap:3.1,bulb:.5,glow:4,sag:.12})
 {const [u,,v]=at(9.4,0,PORCH+1);kit.claim(u,v,2.4)}
}

// A toy that blows soap bubbles over the road, on a crate behind the barrier.
export function bubbles({kit,scene,layout,terrain,distance,moving}){
 const {box,add,rod,mat,wooden,paint,piece,put}=kit,s=layout.beside(distance,-(layout.beside(distance).p.left+5.4)),y0=terrain(s.x,s.z)
 kit.claim(s.x,s.z,4)
 // +v looks over the road, +u along it.
 const yaw=atan2(-s.dz,s.dx),turn=new T.Matrix4().makeRotationY(yaw+PI/2*0).setPosition(s.x,y0,s.z),toRoad=new V(-s.dz,0,s.dx),along=new V(s.dx,0,s.dz)
 const face=atan2(toRoad.x,toRoad.z);turn.makeRotationY(face).setPosition(s.x,y0,s.z)
 const at=(u,h,v)=>new V(u,h,v).applyMatrix4(turn)
 const slat=[0xc08a4c,0xb07a40,0xcb9a5c].map(c=>wooden(c)),shell=mat(0x2f8a86,{roughness:.32}),cream=mat(0xf2e4c4,{roughness:.4}),orange=mat(0xe4692a,{roughness:.38}),dark=mat(0x24282c,{roughness:.6}),yellow=mat(0xf4b92e,{roughness:.4}),soap=mat(0xdc6f9c,{roughness:.25})
 const H=4.6
 for(const {geometry,material} of piece(()=>{
   for(let i=0;i<4;i++)for(const k of [-1,1]){box(slat[(i+(k>0))%3],0,.6+i*1.15,k*2.5,5.6,.98,.32,.03);box(slat[(i*2+1)%3],k*2.7,.6+i*1.15,0,.32,.98,4.9,.03)}
   for(const a of [-1,1])for(const b of [-1,1])box(slat[1],a*2.42,H/2,b*2.24,.6,H,.6,.06)
   for(let i=0;i<4;i++)box(slat[i%3],-2.15+i*1.43,H+.1,0,1.32,.3,5.5,.03)
   // The machine: a drum with a grille, feet and a handle, and a tray for the soap.
   const Y=H+.3
   add(new RoundedBoxGeometry(4.2,3.4,2.6,5,.42),shell,0,Y+2.2,-.7);add(new RoundedBoxGeometry(4.3,.34,2.7,2,.1),cream,0,Y+1.4,-.7)
   // Slots of the fan on both sides, a clip and screws at the back.
   for(const a of [-1,1])for(let i=0;i<5;i++)add(new RoundedBoxGeometry(.12,.16,1.5,1,.05),dark,a*2.09,Y+2.05+i*.32,-.7)
   add(new RoundedBoxGeometry(1.9,1.1,.12,1,.05),orange,0,Y+2.5,-2.02);for(const a of [-1,1])for(const b of [-1,1])add(new T.CylinderGeometry(.1,.1,.1,10).rotateX(PI/2),dark,a*1.75,Y+2.35+b*1.05,-2.02)
   for(const a of [-1,1])for(const b of [-1.6,.3])add(new T.CylinderGeometry(.34,.4,.6,14),dark,a*1.5,Y+.3,b)
   add(new RoundedBoxGeometry(3.5,.9,2,4,.3),orange,0,Y+.75,1.4);add(new RoundedBoxGeometry(3,.12,1.5,1,.05),soap,0,Y+1.18,1.45)
   add(new T.TorusGeometry(1.3,.24,10,24,PI),orange,0,Y+3.8,-.7);for(const [u,m] of [[-1.3,yellow],[-.6,orange]])add(new T.CylinderGeometry(.24,.24,.2,16),m,u,Y+3.95,.1)
   // The bottle it is filled from.
   lathe(kit,soap,cream)
 }))put(geometry.applyMatrix4(turn),material)
 function lathe(kit,body,cap){kit.lathe(body,[[0,0],[.72,0],[.8,.12],[.8,1.7],[.62,2.1],[.34,2.3],[.34,2.5],[0,2.5]],-1.9,H+.25,1.9,24);kit.lathe(cap,[[0,0],[.42,0],[.42,.55],[.34,.62],[0,.62]],-1.9,H+2.75,1.9,20)}
 // A wheel of wands turns through the soap.
 const rings=[[new T.CylinderGeometry(.32,.32,.5,16).rotateX(PI/2),0xf4b92e]];for(let i=0;i<6;i++){const a=i*PI/3;rings.push([new T.TorusGeometry(.5,.1,8,20).translate(cos(a)*1.32,sin(a)*1.32,0),i%2?0xf2e4c4:0xe4692a],[bar([cos(a)*.25,sin(a)*.25,0],[cos(a)*.84,sin(a)*.84,0],.09,8),0xf4b92e])}
 const wheel=new T.Mesh(tinted(rings),new T.MeshStandardMaterial({vertexColors:true,roughness:.4}));wheel.castShadow=true;wheel.rotation.order='YXZ';wheel.position.copy(at(0,H+3,.95));scene.add(wheel)
 // Bubbles: thin skins that show at the rim, in the colors of soap.
 const N=54,q=new T.PlaneGeometry(2,2),g=new T.InstancedBufferGeometry(),seed=new T.InstancedBufferAttribute(new Float32Array(N*4),4);g.index=q.index;g.setAttribute('position',q.attributes.position);g.instanceCount=N
 for(let i=0;i<N;i++)seed.setXYZW(i,i/N,(i*.618)%1,(i*.3247+.2)%1,(i*.7549)%1)
 g.setAttribute('seed',seed)
 const time={value:0},from=at(0,H+3.4,1.4),skin=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time,from:{value:from},over:{value:toRoad},along:{value:along}},
   vertexShader:`attribute vec4 seed;uniform float time;uniform vec3 from,over,along;varying vec2 at;varying float film,here;
   void main(){
     float u=fract(time/11.+seed.x),t=u*11.,k=6.28318*seed.y;
     vec3 p=from+over*(u*(14.+16.*seed.z)+1.2*(1.-exp(-t*3.)))+along*((seed.y-.5)*26.*u+3.*u*sin(time*.21))+vec3(0.,(-5.+11.*seed.w)*u+3.4*u*u,0.);
     p+=vec3(sin(t*1.1+k),.8*sin(t*1.5+k*2.),cos(t*.9+k))*.8*min(1.,u*4.);
     float r=(.34+.62*seed.z*seed.z+.2*seed.w)*smoothstep(0.,.035,u)*(1.-step(.9+.1*seed.w,u));
     // Soft skins wobble.
     float w=.05*sin(time*5.+k);vec2 c=position.xy*vec2(1.+w,1.-w);
     at=position.xy;film=seed.y*6.+time*.35;here=1.;
     vec4 v=viewMatrix*vec4(p,1.);v.xy+=c*r;gl_Position=projectionMatrix*v;
   }`,
   fragmentShader:`varying vec2 at;varying float film,here;
   void main(){
     float r=length(at);if(r>1.)discard;
     float edge=smoothstep(.55,.97,r),cut=1.-smoothstep(.95,1.,r);
     vec3 rainbow=.62+.38*cos(6.28318*(r*1.5+.16*at.y+vec3(0.,.33,.67))+film);
     // A window of light above and its small echo below.
     float gleam=smoothstep(.2,.04,length((at-vec2(-.42,.46))*vec2(1.,1.5)))+.6*smoothstep(.13,.03,length((at-vec2(.44,-.5))*vec2(1.,1.4)));
     vec3 c=mix(rainbow*vec3(1.05,1.,1.1),vec3(1.5,1.35,1.1),clamp(gleam,0.,1.));
     gl_FragColor=vec4(c,clamp(.07+.62*edge*edge+gleam*.9,0.,.95)*cut);
     #include <colorspace_fragment>
   }`}));skin.frustumCulled=false;skin.renderOrder=3;scene.add(skin)
 moving.push((t,dt,px,pz)=>{const near=px===undefined||hypot(px-s.x,pz-s.z)<95;skin.visible=wheel.visible=near;if(!near)return;time.value=t;wheel.rotation.set(0,face,t*1.5)})
}
