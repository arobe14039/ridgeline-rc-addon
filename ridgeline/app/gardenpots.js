// Flowerpot Bend of Backyard Supercross: a tipsy tower of clay pots where the bend
// begins, a watering can on a frame that waters the tulips where it ends, and bees
// that fly between the flowers. All of it stands behind the barrier.
// `moving` takes functions (time, dt, x, z) that run every frame.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {abs,min,max,sin,cos,PI,floor,hypot,atan2,sqrt,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const V=T.Vector3,UP=new V(0,1,0)
// Several parts, each in one color or toned point by point, as one shape.
function tinted(parts){
 const c=new T.Color(),v=new V()
 return mergeGeometries(parts.map(([g,color])=>{
   g=g.index?g.toNonIndexed():g
   const p=g.attributes.position,rgb=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++)c.set(typeof color==='function'?color(v.fromBufferAttribute(p,i)):color).toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 }))
}
// A tube along a curve whose radius changes: r(t) for t from 0 to 1.
function sweep(points,r,rows=20,sides=16){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p))),g=new T.TubeGeometry(path,rows,1,sides),P=g.attributes.position,c=new V()
 for(let i=0;i<=rows;i++){path.getPointAt(i/rows,c);const k=r(i/rows);for(let j=0;j<=sides;j++){const n=i*(sides+1)+j;P.setXYZ(n,c.x+(P.getX(n)-c.x)*k,c.y+(P.getY(n)-c.y)*k,c.z+(P.getZ(n)-c.z)*k)}}
 g.computeVertexNormals();return g
}
// The section of a clay pot 1 high and 1 wide at the rim: the hole in the floor, the
// outside, the thick rim and the inside.
const POT=[[.12,.075],[.12,.012],[.14,0],[.6,0],[.625,.008],[.64,.03],[.84,.72],[.846,.74],[.96,.745],[.985,.755],[1,.785],[1,.95],[.985,.985],[.95,1],[.9,.998],[.872,.98],[.862,.95],[.8,.72],[.58,.1],[.55,.075],[.12,.075]]
const SAUCER=[[0,0],[.78,0],[.82,.05],[1,.86],[1,.95],[.97,1],[.93,.97],[.79,.26],[.75,.2],[0,.2]]

export function flowerpots({kit,scene,layout,terrain,time,moving}){
 const {rand,paint,mat,put,add,box,rod,wooden,claim}=kit,{beside,level,near}=layout
 const o=new T.Object3D(),spot=new V(),spin=new T.Quaternion()
 // Glazed ware and clay share one picture: clay below, the painted pot above.
 const clay=mat(0xffffff,{roughness:.76,vertexColors:true,side:T.DoubleSide,map:paint(1024,1024,(c,w,h)=>{
   const H=h/2
   for(const top of [0,H]){
     c.save();c.beginPath();c.rect(0,top,w,H);c.clip();c.translate(0,top);c.fillStyle=top?'#f2e6dc':'#2f8f88';c.fillRect(0,0,w,H)
     // Rings of the wheel and a bloom of lime creeping up from the foot.
     for(let i=0;i<16;i++){c.fillStyle=i%2?'#ffffff26':'#7a3a2a1c';c.fillRect(0,(i+rand()*.5)*H/16,w,4+rand()*9)}
     for(let i=0;i<34;i++){const x=rand()*w,y=H*(1-.3*rand()**1.5),r=40+rand()*90;for(const X of [x-w,x,x+w]){const g=c.createRadialGradient(X,y,r*.2,X,y,r);g.addColorStop(0,'#fff8ea3c');g.addColorStop(1,'#fff8ea00');c.fillStyle=g;c.fillRect(X-r,y-r,2*r,2*r)}}
     for(let i=0;i<12;i++){const x=rand()*w,long=60+rand()*150;c.fillStyle='#8a3f2c1e';c.beginPath();c.ellipse(x,H*.3,8+rand()*16,long,0,0,7);c.fill()}
     c.restore()
   }
   // The painted one: cream zigzag and dots between two lines.
   c.save();c.beginPath();c.rect(0,0,w,H);c.clip()
   c.fillStyle='#f7efda';c.strokeStyle='#f7efda';c.lineJoin='miter';c.lineWidth=26
   c.beginPath();for(let i=-1;i<=25;i++)c.lineTo(i*w/24,H*(i%2?.52:.7));c.stroke()
   for(let i=0;i<12;i++){c.beginPath();c.arc((i*2+1)*w/24,H*.72,13,0,7);c.fill();c.beginPath();c.arc((i*2)*w/24,H*.5,13,0,7);c.fill()}
   c.fillRect(0,H*.4,w,16);c.fillRect(0,H*.8,w,16);c.restore()
 })})
 const COLORS=['#c4633d','#b4532f','#d07a4e','#ffffff'],earth=mat(0x452c20,{roughness:1})
 const greens=['#4f8a38','#3d7434','#6fa345'].map(c=>mat(c,{roughness:.74,side:T.DoubleSide})),blooms={rose:mat(0xd8436a,{roughness:.74,side:T.DoubleSide}),gold:mat(0xf6b52a,{roughness:.74,side:T.DoubleSide}),white:mat(0xf7ecd8,{roughness:.74,side:T.DoubleSide}),violet:mat(0x8a5cc0,{roughness:.74,side:T.DoubleSide}),coral:mat(0xf0743c,{roughness:.74,side:T.DoubleSide})}
 const frameOf=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)
 // Turned on the wheel: `r` wide at the rim and `h` high.
 function turned(profile,r,h,m,kind,sides=36){
   const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),sides),uv=g.attributes.uv,P=g.attributes.position,color=new T.Color(COLORS[kind]),dark=color.clone().multiplyScalar(.6),rgb=new Float32Array(uv.count*3),one=new T.Color()
   const outer=profile===POT?14:6
   for(let i=0;i<uv.count;i++){
     const inside=i%profile.length>=outer
     uv.setXY(i,uv.getX(i)*(r>4?1:.5),(kind===3?.5:0)+.01+.48*clamp(P.getY(i)/h))
     // The painted pot is bare clay inside.
     if(inside)one.set(COLORS[0]).multiplyScalar(.75);else one.copy(color).lerp(dark,.3*exp(-P.getY(i)/h*9))
     one.toArray(rgb,i*3)
     if(inside&&kind===3)uv.setY(i,.02)
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3));put(g.applyMatrix4(m),clay)
 }
 // ---- Leaves and flowers ------------------------------------------------------------------
 // Thin shapes, shaded as if they were gently domed so that no fold shows as an edge.
 const thin=(pos,centre)=>{const g=new T.BufferGeometry(),n=[];for(let i=0;i<pos.length;i+=3){spot.set((pos[i]-centre[0])*.75,1,(pos[i+2]-centre[1])*.45).normalize();n.push(spot.x,spot.y,spot.z)}
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));return g}
 // A leaf with a raised rim, its foot at 0 and its tip at +z.
 const leaf=(()=>{const edge=[[0,0],[.37,.16],[.44,.48],[.25,.82],[0,1.08]].map(([x,z])=>[x,.28*x-.13*z*z,z]),pos=[]
   for(const s of [-1,1])for(let i=0;i<4;i++){const [a,b]=[edge[i],edge[i+1]],mid=z=>[0,-.13*z*z,z];pos.push(...mid(a[2]),s*a[0],a[1],a[2],s*b[0],b[1],b[2]);if(i<3)pos.push(...mid(a[2]),s*b[0],b[1],b[2],...mid(b[2]))}
   return thin(pos,[0,.5])})()
 // Five round petals and a heart.
 const bloom=(()=>{const pos=[],P=(r,b)=>[cos(b)*r,.1+.42*r*r,sin(b)*r],edge=[[.1,-.3],[.62,-.5],[.93,-.33],[1.02,0],[.93,.33],[.62,.5],[.1,.3]]
   for(let i=0;i<5;i++){const a=i*2*PI/5;for(let j=0;j<6;j++)pos.push(...[.55*cos(a),.16,.55*sin(a)],...P(edge[j][0],a+edge[j][1]*1.2),...P(edge[j+1][0],a+edge[j+1][1]*1.2))}
   return thin(pos,[0,0])})(),heart=new T.SphereGeometry(.24,6,2,0,2*PI,0,PI/2).scale(1,.8,1).translate(0,.1,0),pollen=mat(0xffd95a,{roughness:.74,side:T.DoubleSide})
 // Turned so that +y looks along n, then spun by a.
 const lay=(g,m,at,n,a,k)=>{spin.setFromUnitVectors(UP,n);put(g.clone().applyMatrix4(new T.Matrix4().compose(at,spin.clone().multiply(new T.Quaternion().setFromAxisAngle(UP,a)),new V(k,k,k))),m);if(g===bloom)lay(heart,m===blooms.gold?earth:pollen,at,n,a,k)}
 // What grows in a pot: a mound, flowers on it and shoots that hang over the rim.
 // `m` places the pot, whose soil lies s wide at height h. `clear` keeps the middle bare.
 function grow(m,s,h,color,{clear=0,trail=7,full=1,k=1}={}){
   const W=(x,y,z)=>new V(x,y,z).applyMatrix4(m)
   put(new T.CircleGeometry(s,28).rotateX(-PI/2).translate(0,h,0).applyMatrix4(m),earth)
   const count=floor(29*full*(s/3))
   for(let i=0;i<count;i++){
     const a=i*2.4,r=s*(clear+(1-clear)*sqrt((i+.5)/count))*.98,up=.14*h*(r/s)+.35+.9*(1-(r/s)**2)*(clear?.4:1)+rand()*.45
     spot.set(cos(a)*r,h+up*k,sin(a)*r);const n=new V(cos(a)*(.35+.6*r/s),.9,sin(a)*(.35+.6*r/s)).normalize().transformDirection(m)
     lay(leaf,greens[i%3],spot.clone().applyMatrix4(m),n,rand()*7,(1.35+rand()*.6)*k)
     if(i%3===0)lay(bloom,color,W(cos(a+.3)*r,h+(up+.55)*k,sin(a+.3)*r),n,rand()*7,(.72+rand()*.25)*k)
   }
   // Shoots over the rim, which hang straight down whatever way the pot leans.
   for(let i=0;i<trail;i++){
     const a=(i+.3*rand())/trail*2*PI,long=(1.6+rand()*2.8)*k,rim=s*1.16,A=W(cos(a)*s*.8,h+.3,sin(a)*s*.8),B=W(cos(a)*rim,h+s*.26+.35,sin(a)*rim),out=W(cos(a)*(rim+.75*k),h+s*.1,sin(a)*(rim+.75*k)),end=out.clone().add(new V(.3*sin(i*3),-long,.3*cos(i*5)))
     const path=new T.CatmullRomCurve3([A,B,out,end]);put(new T.TubeGeometry(path,10,.075*k,5),greens[1])
     const leaves=floor(4+long*1.4/k)
     for(let j=1;j<=leaves;j++){const t=j/leaves,q=path.getPoint(.25+.75*t),n=new V(cos(a)*.8+(j%2?.5:-.5)*sin(a),.55,sin(a)*.8-(j%2?.5:-.5)*cos(a)).normalize();lay(leaf,greens[(i+j)%3],q,n,rand()*.8+(j%2?1.2:-1.2)-a+PI/2,(1.35-.5*t)*k);if(j%4===2)lay(bloom,color,q.clone().addScaledVector(n,.35*k),n,rand()*7,.62*k)}
   }
 }
 // ---- The tower: pots on a rod, each tipped the other way -------------------------------------
 const tower={x:-125,z:-3.5},foot=max(...[0,1,2,3,4,5,6,7].map(i=>terrain(tower.x+5*cos(i*PI/4),tower.z+5*sin(i*PI/4))))
 claim(tower.x,tower.z,8)
 {
   // [wide at the rim, high, kind, lean, which way, flowers]
   const stack=[[5.8,8.6,0,.04,0,'rose'],[4.9,7.2,3,.3,1.75,'gold'],[4.1,6,2,-.32,1.35,'white'],[3.4,5,0,.33,1.9,'coral'],[2.8,4.2,1,-.24,1.5,'violet']]
   turned(SAUCER,6.2,1.3,frameOf(tower.x,foot-.12,tower.z),1)
   const at=new V(tower.x,foot+.12,tower.z),tops=[]
   stack.forEach(([r,h,kind,lean,way,color],i)=>{
     const m=new T.Matrix4().makeRotationAxis(new V(sin(way),0,cos(way)),lean).multiply(new T.Matrix4().makeRotationY(i*1.3)).setPosition(at),last=i===stack.length-1
     turned(POT,r,h,m,kind,32)
     grow(m,r*.835,h*.86,blooms[color],{clear:last?0:.62,trail:5,full:last?1.5:1,k:1.2-.06*i})
     tops.push(at.clone());at.set(0,h*.8,0).applyMatrix4(m)
     // The next one stands a little to the side its foot points to.
     if(!last){const [,,,l,w]=stack[i+1];at.x+=cos(w)*l*2;at.z-=sin(w)*l*2}
   })
 }
 // ---- Around it: a pot on its side with its soil, a nest of small ones, saucers and an aloe ----
 const ground=(x,z)=>terrain(x,z)
 {
   // On its side a pot touches the ground with its rim and its foot.
   const lying=(x,z,turn,r,h,kind,sides)=>{const tip=atan2(r-.64*r,h),m=new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationX(PI/2-tip)).setPosition(0,0,0),low=new V(0,h*.95,r).applyMatrix4(m).y,y=ground(x,z)-low-.12;m.setPosition(x,y,z);turned(POT,r,h,m,kind,sides);return m}
   {
     const x=-117,z=-12.5,turn=1.15,m=lying(x,z,turn,4.4,7.4,2,34);claim(x,z,5)
     const mouth=new V(0,7.2,0).applyMatrix4(m),dir=new V(0,1,0).transformDirection(m);dir.y=0;dir.normalize()
     // Soil has run out of it, and what grew in it goes on growing.
     const heap=new T.SphereGeometry(1,28,10,0,2*PI,0,PI/2),P=heap.attributes.position;for(let i=0;i<P.count;i++){const k=1+.1*sin(P.getX(i)*4)*cos(P.getZ(i)*3);P.setXYZ(i,P.getX(i)*3.3*k,P.getY(i)*2*k-.3,P.getZ(i)*4.6*k)}heap.computeVertexNormals()
     const a=atan2(dir.x,dir.z),cx=mouth.x+dir.x*.4,cz=mouth.z+dir.z*.4,cy=ground(cx,cz);put(heap.applyMatrix4(frameOf(cx,cy,cz,0,a)),earth)
     for(let i=0;i<26;i++){const u=rand()*2-1,v=rand()*.95,px=cx+cos(a)*u*2.4+sin(a)*v*3.4,pz=cz-sin(a)*u*2.4+cos(a)*v*3.4,e=max(0,1-u*u*.53-v*v*.55),py=max(cy-.3+2*sqrt(e),ground(px,pz))+.15,n=new V(dir.x*.5+rand()*.5-.25,1,dir.z*.5+rand()*.5-.25).normalize();spot.set(px,py+.2,pz);lay(leaf,greens[i%3],spot.clone(),n,rand()*7,1.5+rand()*.5);if(i%3===0)lay(bloom,blooms.rose,spot.clone().addScaledVector(n,.5),n,rand()*7,.8)}
   }
   {
     // Five small ones, one inside the other, laid down.
     const turn=-1.0,x=-128,z=-14.5,r=2.1,h=3.5,first=lying(x,z,turn,r,h,1,20),dir=new V(0,1,0).transformDirection(first);claim(x,z,3);claim(x+dir.x*3,z+dir.z*3,3)
     for(let i=1;i<5;i++){const m=first.clone(),p=new V().setFromMatrixPosition(first).addScaledVector(dir,i*1.02);m.setPosition(p);turned(POT,r,h,m,[0,2,1,0][i-1],20)}
   }
   {
     // Two saucers against the tower and one flat on the ground.
     const lean=(x,z,r,turn,kind)=>{const t=1.12,y=ground(x,z);turned(SAUCER,r,r*.2,new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationX(t)).setPosition(x,y+r*sin(t)-.12,z),kind,30)}
     lean(-116.4,-1.6,3.3,1.75,2);lean(-115.1,-3.6,2.5,1.6,0);claim(-115.8,-2.5,2.6)
   }
   {
     // An aloe in a pot of its own.
     const x=-133,z=-8,r=3.6,h=5.8,y=ground(x,z)-.1,m=frameOf(x,y,z,0,.4);claim(x,z,4);turned(POT,r,h,m,0,32);put(new T.CircleGeometry(r*.84,26).rotateX(-PI/2).translate(x,y+h*.86,z),earth)
     for(let i=0;i<19;i++){const a=i*2.4,k=i/19,long=6.4-2*k,out=.35+(1-k)*.95,pts=[];for(let j=0;j<=4;j++){const t=j/4;pts.push([sin(out*t**.7)*long*t*.9,h*.84+cos(out*t)*long*t,0])}
       const g=sweep(pts,t=>max(.03,.62*(1-t**1.7)*(1-.25*k)),7,6);g.scale(1,1,1);put(g.rotateY(a).translate(x,y,z),greens[i%3===1?2:0])}
   }
 }
 // ---- The watering can ---------------------------------------------------------------------------
 const can={x:-91.5,z:91.4},bed={x:-106,z:91.4},base=ground(can.x,can.z),AXLE=base+13.6,REACH=4.9
 claim(can.x,can.z,5);claim(bed.x,bed.z,6)
 {
   // Two legs on each side, tied together, with an axle between them.
   const beam=[wooden(0xb07a42),wooden(0x9c6a38)],iron=mat(0x3a3a42,{roughness:.5,metalness:.5})
   for(const s of [-1,1]){
     const z=can.z+s*REACH
     for(const k of [-1,1]){const x=can.x+k*4.4;rod(beam[0],[x,ground(x,z)-.5,z],[can.x-k*.35,AXLE+1.3,z+k*.26],.46,.42,12)}
     box(beam[1],can.x,base+3.6,z+s*.5,7.6,.8,.34,.06)
     add(new T.CylinderGeometry(.85,.85,1.5,22).rotateX(PI/2),iron,can.x,AXLE,z)
   }
   for(const k of [-1,1])box(beam[1],can.x+k*3.6,base+2.2,can.z,.34,.8,REACH*2+.8,.06)
 }
 const pan=new T.Group();pan.position.set(can.x,AXLE,can.z);scene.add(pan)
 // The can in its own measure: the spout points along -x, the axle runs through 0.
 const ROSE=new V(-9.3,3.9,0),OUT=new V(-.86,.5,0).normalize()
 {
   const zinc='#93a3a9',pale='#bcc9cc',deep='#6c7b83',brass='#d9a544',parts=[],tone=p=>{const k=sin(p.x*1.7+3*sin(p.y*.9))*cos(p.z*1.5+p.y);return k>.35?'#a2b1b6':k<-.45?'#83939a':zinc}
   const F=-4.6,wall=[[0,F+.25],[3.45,F+.25],[3.5,F],[3.72,F],[3.78,F+.2],[3.72,F+.5],[3.66,F+.75],[3.6,F+2.1],[3.72,F+2.2],[3.72,F+2.4],[3.58,F+2.5],[3.46,F+5.6],[3.58,F+5.7],[3.58,F+5.9],[3.44,F+6],[3.38,F+7.5],[3.52,F+7.62],[3.52,F+7.86],[3.38,F+7.95],[3.2,F+7.85],[3.24,F+7.4],[3.4,F+2],[0,F+.6]]
   parts.push([new T.LatheGeometry(wall.map(p=>new T.Vector2(...p)),34),tone])
   // A hood over the front half, so that nothing slops out.
   parts.push([new T.SphereGeometry(3.42,26,12,PI*1.5,PI,0,PI/2).scale(1,.42,1).rotateY(0).translate(0,F+7.7,0),tone])
   parts.push([new T.TorusGeometry(3.42,.13,8,26,PI).scale(1,.42,1).rotateY(PI/2).translate(0,F+7.7,0),pale])
   parts.push([new T.CylinderGeometry(3.26,3.26,.04,36).translate(0,F+6.2,0),'#4f8ea2'])
   // Spout, its collar on the body, the stay, and the rose.
   parts.push([sweep([[-2.9,F+1.6,0],[-4.6,F+2.7,0],[-6.6,F+5.3,0],[-8.4,F+7.6,0]],t=>1.02-.5*t,24,20),tone],[sweep([[-3.0,F+1.65,0],[-3.9,F+2.15,0]],t=>1.32-.16*t,3,20),deep])
   parts.push([sweep([[-3.2,F+7.2,0],[-5.4,F+7.05,0],[-7.3,F+6.35,0]],()=>.17,8,8),deep])
   const rose=g=>g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP,OUT)).setPosition(-8.35,F+7.58,0))
   parts.push([rose(new T.LatheGeometry([[.5,-.3],[.66,-.25],[.66,.2],[.6,.3],[1.55,1.45],[1.66,1.5],[1.66,1.68],[1.55,1.74]].map(p=>new T.Vector2(...p)),30)),brass],[rose(new T.SphereGeometry(1.58,28,6,0,2*PI,0,PI/2).scale(1,.24,1).translate(0,1.7,0)),'#e6bb62'])
   for(let i=0;i<30;i++){const a=i*2.4,r=1.35*sqrt((i+.4)/30);parts.push([rose(new T.CylinderGeometry(.075,.075,.05,7).translate(cos(a)*r,1.7+.38*sqrt(max(0,1-(r/1.58)**2)),sin(a)*r)),'#4a3a2a'])}
   // A handle to carry it by and one to pour with, with wooden grips.
   parts.push([sweep([[-1.6,F+8.95,0],[-1.5,F+10.6,0],[.4,F+11.5,0],[2.5,F+10.4,0],[3.3,F+7.6,0]],()=>.2,26,10),deep],[sweep([[-.75,F+11.32,0],[.4,F+11.5,0],[1.5,F+11.2,0]],()=>.42,10,14),'#b9743a'])
   parts.push([sweep([[3.5,F+6.6,0],[5.4,F+6.5,0],[6.1,F+4.6,0],[5.2,F+2.6,0],[3.6,F+2.1,0]],()=>.2,24,10),deep])
   for(const [x,y] of [[3.45,F+6.6],[3.58,F+2.1]])parts.push([new T.CylinderGeometry(.55,.55,.16,16).rotateZ(PI/2).translate(x+.08,y,0),pale])
   // Axle and plates with rivets.
   parts.push([new T.CylinderGeometry(.34,.34,REACH*2+1.9,16).rotateX(PI/2),'#3f3d44'])
   for(const s of [-1,1]){parts.push([new T.CylinderGeometry(1.15,1.15,.3,24).rotateX(PI/2).translate(0,0,s*3.52),pale],[new T.CylinderGeometry(.62,.62,.24,6).rotateX(PI/2).translate(0,0,s*(REACH+.9)),brass]);for(let i=0;i<5;i++){const a=i*2*PI/5;parts.push([new T.SphereGeometry(.13,8,6).translate(cos(a)*.86,sin(a)*.86,s*3.68),deep])}}
   for(const [g] of parts)for(const n of Object.keys(g.attributes))if(!['position','normal'].includes(n))g.deleteAttribute(n)
   const body=new T.Mesh(tinted(parts),mat(0xffffff,{vertexColors:true,roughness:.42,metalness:.35,side:T.DoubleSide}));body.castShadow=body.receiveShadow=true;pan.add(body)
 }
 // A raised bed of tulips below the rose.
 {
   const plank=[wooden(0xa8713c),wooden(0x94622f)],y=ground(bed.x,bed.z),W=10.4,D=8
   for(const s of [-1,1])for(let i=0;i<2;i++){box(plank[(i+(s>0))%2],bed.x,y+.55+i*1.35,bed.z+s*D/2,W+.6,1.3,.42,.07);box(plank[(i+(s<0))%2],bed.x+s*W/2,y+.55+i*1.35,bed.z,.42,1.3,D-.4,.07)}
   for(const a of [-1,1])for(const b of [-1,1])box(plank[0],bed.x+a*(W/2-.5),y+1.1,bed.z+b*(D/2-.5),.7,3.9,.7,.08)
   const soil=new T.PlaneGeometry(W-.2,D-.2,14,11).rotateX(-PI/2),P=soil.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,.3*sin(P.getX(i)*2.1)*cos(P.getZ(i)*1.9)+.2*(1-(P.getX(i)/W*2)**2));soil.computeVertexNormals();add(soil,earth,bed.x,y+2.35,bed.z)
   const petal=new T.SphereGeometry(1,6,5).scale(.5,1.02,.2),cup=mergeGeometries([0,1,2,3,4,5].map(i=>petal.clone().rotateX(i%2?.1:.17).translate(0,.95,i%2?.34:.48).rotateY(i*PI/3))),blade=sweep([[0,0,0],[.35,1.6,0],[.9,3,0],[1.75,3.7,0]],t=>max(.02,.4*sin(PI*min(1,.18+.86*t))),6,5).scale(1,1,1)
   for(let j=0;j<4;j++)for(let i=0;i<6;i++){
     const x=bed.x+(i-2.5)*1.62+(j%2?.4:-.4)+(rand()-.5)*.5,z=bed.z+(j-1.5)*1.75+(rand()-.5)*.5,h=3.6+rand()*1.7,a=rand()*7,lx=(rand()-.5)*.7,lz=(rand()-.5)*.7,Y=y+2.3
     rod(greens[2],[x,Y,z],[x+lx,Y+h,z+lz],.13,.11,7);put(cup.clone().applyMatrix4(frameOf(x+lx,Y+h-.1,z+lz,lz*.2,a,-lx*.2).scale(new V(.82,.86,.82))),[blooms.coral,blooms.gold,blooms.rose,blooms.white][(j+i*3)%4])
     for(let k=0;k<2;k++)put(blade.clone().applyMatrix4(frameOf(x,Y-.1,z,0,a+k*2.7).scale(new V(.9,.8+.2*rand(),.5))),greens[k])
   }
 }
 // Every 9 seconds it tips, pours and swings back. The same for everybody.
 const EVERY=9.2,tilt=t=>{const u=((t%EVERY)+EVERY)%EVERY,down=ease((u-3)/1.3),back=ease((u-6.9)/1.1);return .86*(down-back)+(u>8?.035*exp(-(u-8)*3)*sin((u-8)*9):0)+(u<3?.03*exp(-(u+1.2)*2)*sin((u+1.2)*9):0)}
 const flow=t=>clamp((tilt(t)-.55)/.2)
 {
   const N=160,FALL=30,drops=new T.InstancedMesh(new T.SphereGeometry(1,5,4),mat(0xcdeef6,{roughness:.12,transparent:true,opacity:.78,depthWrite:false,envMapIntensity:1.4}),N),from=new V(),go=new V(),speed=new V(),low=ground(bed.x,bed.z)+3.4
   drops.frustumCulled=false;drops.renderOrder=2;scene.add(drops)
   const axis=new V(0,0,1)
   moving.push((t,dt,px,pz)=>{
     if(px!==undefined&&hypot(px-can.x,pz-can.z)>90){drops.visible=false;return}
     pan.rotation.z=tilt(t)
     const any=flow(t)>0||flow(t-1)>0;drops.visible=any;if(!any)return
     for(let i=0;i<N;i++){
       // Drop i leaves the rose again every .9 s.
       const s=((t/.9+(i*.618034)%1)%1)*.9,born=t-s,k=flow(born),a=i*2.4,r=sqrt((i%30+.5)/30)
       o.scale.setScalar(0)
       if(k>(i*.37)%1*.9){
         const lean=tilt(born);from.copy(ROSE);from.y+=cos(a)*r*1.25;from.x+=cos(a)*r*.7;from.z+=sin(a)*r*1.3;from.applyAxisAngle(axis,lean)
         go.copy(OUT).applyAxisAngle(axis,lean).multiplyScalar(9.5);go.z+=sin(a)*r*2.6;go.y+=cos(a)*r*1.8
         o.position.set(can.x+from.x+go.x*s,AXLE+from.y+go.y*s-FALL/2*s*s,can.z+from.z+go.z*s)
         if(o.position.y>low){speed.set(go.x,go.y-FALL*s,go.z);const v=speed.length();o.quaternion.setFromUnitVectors(UP,speed.multiplyScalar(1/v));o.scale.set(.1,.22+.036*v,.1)}
       }
       o.updateMatrix();drops.setMatrixAt(i,o.matrix)
     }
     drops.instanceMatrix.needsUpdate=true
   })
   o.scale.setScalar(1)
 }
 // ---- Bees --------------------------------------------------------------------------------------------
 {
   const fuzz=(g,k)=>{const P=g.attributes.position,v=new V();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const b=1+k*sin(v.x*31+v.y*17)*cos(v.z*29+v.y*13);P.setXYZ(i,v.x*b,v.y*b,v.z*b)}g.computeVertexNormals();return g}
   // It flies along +z.
   const parts=[
     [fuzz(new T.SphereGeometry(.5,11,8),.05).scale(1,.95,1.05).translate(0,.02,.2),p=>p.y<-.22?'#8a5a24':p.z>.5||p.z<-.12?'#d98d22':'#e9a52e'],
     [fuzz(new T.SphereGeometry(.56,10,13).rotateX(PI/2),.018).scale(1,.94,1.5).rotateX(.22).translate(0,-.12,-.86),p=>{const z=-(p.z+.86)/.84;return z>.72?'#2a1d1a':((z+1)*2.35%1)<.5?'#f0b033':'#34231d'}],
     [new T.SphereGeometry(.34,10,7).scale(1.08,.95,.8).translate(0,-.04,.84),'#34231d'],
     ...[-1,1].flatMap(s=>[
       [new T.SphereGeometry(.17,7,5).scale(.7,1.25,.9).translate(s*.29,.03,.93),'#120d10'],
       [sweep([[s*.1,.2,1.03],[s*.2,.46,1.22],[s*.3,.44,1.46]],()=>.035,4,3),'#2a1d1a'],
       ...[-.12,.16,.42].map((z,i)=>[sweep([[s*.28,-.32,z],[s*.56,-.46,z+(i-1)*.12],[s*.5,-.84,z+(i-1)*.3-.1]],t=>.065-.03*t,3,3),'#2a1d1a'])])]
   const kind=parts.map(([g,c])=>{for(const n of Object.keys(g.attributes))if(!['position','normal'].includes(n))g.deleteAttribute(n);return [g,c]})
   const N=12,bodies=new T.InstancedMesh(tinted(kind),mat(0xffffff,{vertexColors:true,roughness:.72}),N)
   // Wings beat too fast to see: a pale fan with a brighter edge on each side.
   const pane=paint(128,128,(c,w,h)=>{c.clearRect(0,0,w,h);const g=c.createRadialGradient(64,64,8,64,64,62);g.addColorStop(0,'#fff6e23a');g.addColorStop(.72,'#fff6e268');g.addColorStop(.9,'#ffffffb8');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,w,h)})
   const wing=(s,a,long,wide,z)=>new T.PlaneGeometry(long,wide).rotateX(-PI/2).translate(long/2,0,0).rotateZ(a).rotateY(s>0?.32:-.32).scale(s,1,1).translate(s*.16,.42,z)
   const wings=new T.InstancedMesh(mergeGeometries([-1,1].flatMap(s=>[wing(s,.5,1.5,.82,.2),wing(s,.12,1.42,.8,.2),wing(s,.3,1.05,.62,-.16)])),new T.MeshBasicMaterial({map:pane,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.8}),N)
   for(const m of [bodies,wings]){m.frustumCulled=false;scene.add(m)}
   bodies.castShadow=true;wings.renderOrder=3
   // Heads of the sunflowers, the tower and the tulips are where they stop.
   const stops=[[340,8.4,1.15],[349,12.5,1.35],[356,7.6,1],[365,12,1.4],[372,7.8,1.1],[381,11.5,1.3],[389,7.6,1.05]].map(([d,out,k])=>{const {p}=beside(d),q=beside(d,p.right+out);return [q.x-(q.x+100)*.07,terrain(q.x,q.z)+14.2*k,q.z-(q.z-43)*.07]})
   stops.unshift([tower.x+5,foot+17,tower.z+6]);stops.push([bed.x,ground(bed.x,bed.z)+9.5,bed.z-2.5])
   const SAMPLES=160,flights=[]
   for(let i=0;i<N;i++){
     const a=(i*5)%stops.length,b=(a+1+i%3)%stops.length,pts=[],over=332+((i*37)%60),turn=i%2?1:-1
     const A=stops[a],B=stops[b],q=beside(over,-3+(i*3)%8),r=beside(over+turn*9,2+(i*5)%6),high=9+(i*7)%5
     pts.push([A[0],A[1]+.6,A[2]],[(A[0]+q.x)/2+3*sin(i),A[1]+2.5+i%3,(A[2]+q.z)/2],[q.x,level(q.p,0)+high,q.z],[r.x,level(r.p,0)+high+1.5,r.z],[(B[0]+r.x)/2,B[1]+3,(B[2]+r.z)/2+3*cos(i)],[B[0],B[1]+.5,B[2]],[(A[0]+B[0])/2,max(A[1],B[1])+3,(A[2]+B[2])/2])
     const path=new T.CatmullRomCurve3(pts.map(p=>new V(...p)),true,'centripetal'),table=[]
     for(let k=0;k<SAMPLES;k++){const v=path.getPointAt(k/SAMPLES),s=near(v.x,v.z);if(s){const w=s.off>0?s.p.right:s.p.left;if(abs(s.off)<w+3)v.y=max(v.y,level(s.p,clamp(s.off,-s.p.left,s.p.right))+8)}table.push(v)}
     flights.push({table,long:path.getLength(),k:i})
   }
   const here=new V(),ahead=new V(),read=(f,u,v)=>{const x=(((u%1)+1)%1)*SAMPLES,i=floor(x);return v.copy(f.table[i]).lerp(f.table[(i+1)%SAMPLES],x-i)}
   moving.push((t,dt,px,pz)=>{
     const close=px===undefined||hypot(px+118,pz-42)<90;bodies.visible=wings.visible=close;if(!close)return
     flights.forEach((f,i)=>{
       // Quick between the flowers, slow at them.
       const u=t*(7.5+i%4)/f.long+i*.37,slow=u-.055*sin(2*PI*2*u)/(2*PI)*1.6
       read(f,slow,here);read(f,slow+2.4/f.long,ahead)
       const dx=ahead.x-here.x,dy=ahead.y-here.y,dz=ahead.z-here.z,flat=hypot(dx,dz)
       o.position.set(here.x+.35*sin(t*2.3+i*2),here.y+.3*sin(t*3.1+i*1.7),here.z+.35*cos(t*1.9+i))
       o.rotation.set(-.6*atan2(dy,flat+.6),atan2(dx,dz),.16*sin(t*2.3+i),'YXZ');o.scale.setScalar(.88+.08*(i%3));o.updateMatrix();bodies.setMatrixAt(i,o.matrix)
       // A shiver is all that is left to see of the beat.
       o.scale.y*=.75+.5*sin(t*71+i*2);o.updateMatrix();wings.setMatrixAt(i,o.matrix)
     })
     bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
   })
   o.scale.setScalar(1);o.rotation.set(0,0,0)
 }
}
