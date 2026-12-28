// Outside the Compost Berm: a wheelbarrow tipped over its wheel, the compost it has
// just poured out, still warm, and the earthworms that live in it. Everything stands
// behind the barrier.
import * as T from './node_modules/three/build/three.module.js'
import {puffs} from './trackkit.js'
import {pumpkin,peel} from './pumpkins.js'
const {abs,min,max,sin,cos,PI,hypot,atan2,sqrt,floor}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>x*x*(3-2*x)
const V=(...a)=>new T.Vector3(...a)

// Where the wheel stands and which way it pours: towards the road, over the
// widest spot of the corner. `TIP` is how far the barrow leans over its wheel.
const PLACE=[-130.4,-7.8],POUR=[.5,-.866],TIP=.84,AXLE=5
// The heap: its middle as seen from the wheel, how long, wide and high it is.
const HEAP={u:14.6,v:0,long:10.2,wide:12,high:13}

// ---- The barrow, standing on its legs: x runs forward, y up, the wheel at 0 -----------------
// The tray from its floor (t 0) to its rim (t 1), as rounded corners seen from above.
const FLOOR=[-19,-6.5,5.6,10.4,9.3],RIM=[-25,3.4,8.8,17.4,18.4]
function outline(t,a){
 const [x0,x1,w,y0,y1]=FLOOR.map((v,i)=>mix(v,RIM[i],t)),c=cos(a),s=sin(a),k=(abs(c)**5+abs(s)**5)**-.2
 const x=(x0+x1)/2+k*c*(x1-x0)/2
 return V(x,mix(y0,y1,(x-x0)/(x1-x0)),k*s*w*(1+.12*c))
}
function sheet(rows,cols,at,inward){
 const pos=[],uv=[],idx=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){pos.push(...at(i/rows,j/cols*2*PI));uv.push(pos[pos.length-3]/7,pos[pos.length-1]/7)}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;inward?idx.push(a,a+1,b,b,a+1,b+1):idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const n=g.attributes.normal
 for(let i=0;i<=rows;i++){const a=i*(cols+1),b=a+cols,m=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,...m);n.setXYZ(b,...m)}
 return g
}
function barrow(kit){
 const {mat,add,box,rod,tube,lathe,wooden,put}=kit
 const paint=mat(0xa23f2c,{roughness:.5}),worn=mat(0x8b4a38,{roughness:.5}),frame=mat(0x2c3236,{roughness:.5}),steel=mat(0xb4b8b6,{roughness:.5}),wood=wooden(0xb98246),rubber=mat(0x24262a,{roughness:1}),cream=mat(0xe6d9b8,{roughness:.5})
 // Tray: pressed steel, painted red, dulled inside by years of loads.
 const shell=(t,a,out)=>{const p=outline(t,a),soft=.7*(1-t)**6;p.x-=cos(a)*soft;p.z-=sin(a)*soft;p.x+=cos(a)*out;p.z+=sin(a)*out;return p}
 put(sheet(12,72,(t,a)=>shell(t,a,.14),false),paint);put(sheet(12,72,(t,a)=>shell(t,a,-.14).add(V(0,.16,0)),true),worn)
 const middle=V((FLOOR[0]+FLOOR[1])/2,(FLOOR[3]+FLOOR[4])/2,0)
 for(const [out,m,over] of [[.14,paint,0],[-.14,worn,.16]])put(sheet(3,72,(t,a)=>shell(0,a,out).lerp(middle,t).add(V(0,over,0)),out>0),m)
 // The rim is rolled round a wire, and two ribs are pressed into the sides.
 const ring=(t,out,r,m)=>{const pts=Array.from({length:48},(_,i)=>shell(t,i/48*2*PI,out));put(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),r>.3?100:72,r,r>.3?8:5,true),m)}
 ring(1,.1,.46,paint);ring(.62,.12,.17,paint);ring(.3,.12,.17,paint)
 // One long tube each side: fork of the wheel, under the tray, back to the hands.
 for(const s of [-1,1]){
   const run=[[1.6,AXLE-.1,s*2.5],[-2,AXLE+.9,s*2.6],[-6,8.1,s*3.4],[-12,9,s*4.6],[-20,10.4,s*5.9],[-27,13.1,s*7],[-31,14.6,s*7.3]]
   tube(frame,run,.52,36,10);rod(frame,[1.5,AXLE-.1,s*2.5],[-.4,AXLE,s*2.5],.62,.62,14)
   // Handles of turned wood pushed on, with rubber ends.
   const a=V(-28.6,13.7,s*7.1),b=V(-36.6,16.7,s*7.6),at=t=>a.clone().lerp(b,t).toArray()
   rod(wood,at(0),at(.62),.82,.74,18);rod(rubber,at(.56),at(1),.94,.98,18);for(let i=0;i<5;i++)rod(rubber,at(.6+i*.08),at(.63+i*.08),1.08,1.08,18)
   add(new T.SphereGeometry(.98,18,10),rubber,...b);rod(steel,at(-.02),at(.02),.95,.95,18)
   // Leg: a bent tube with a foot plate, and a stay to the front.
   tube(frame,[[-14.6,9.4,s*5],[-17.4,5.6,s*5.7],[-18.6,1.2,s*6.1],[-19.6,.6,s*6.1],[-20.6,1.2,s*6.1],[-21.2,5.4,s*6.1],[-21.4,10.7,s*6.1]],.44,40,10)
   box(frame,-19.6,.3,s*6.1,3.4,.36,1.7,.12)
   rod(frame,[-17.6,5,s*5.7],[-7,8.4,s*3.6],.24,.24,8)
   // Bolts through the floor of the tray.
   for(const x of [-9,-16.6])add(new T.CylinderGeometry(.42,.5,.4,6),steel,x,mix(10.4,9.3,(x+19)/12.5)+.3,s*3.6)
   // Nut on the axle.
   add(new T.CylinderGeometry(.62,.62,.5,6).rotateX(PI/2),steel,0,AXLE,s*3.2)
 }
 rod(steel,[0,AXLE,-3.4],[0,AXLE,3.4],.34,.34,12);rod(frame,[-19.6,3.4,-6],[-19.6,3.4,6],.34,.34,10);rod(frame,[-24.6,12.2,-6.6],[-24.6,12.2,6.6],.4,.4,10)
 // Guard in front of the wheel.
 tube(frame,[[1.4,AXLE-.1,-2.5],[5.4,AXLE+1.2,-2.4],[6.3,AXLE+1.5,-1.2],[6.3,AXLE+1.5,1.2],[5.4,AXLE+1.2,2.4],[1.4,AXLE-.1,2.5]],.42,40,10)
 // Pneumatic wheel: a round tire with blocks, a pressed rim and its valve.
 const turned=(pts,m)=>add(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),44).rotateX(PI/2),m,0,AXLE,0)
 turned(Array.from({length:19},(_,i)=>{const a=(i/18-.5)*2*(PI-.5);return [3.72+1.14*cos(a),1.36*sin(a)]}),rubber)
 turned([[2.9,-.86],[3.16,-.98],[3,-.62],[2.5,-.42],[1.5,-.3],[1.1,-1],[.5,-1.2],[.5,1.2],[1.1,1],[1.5,.3],[2.5,.42],[3,.62],[3.16,.98],[2.9,.86]],cream)
 for(let i=0;i<30;i++)for(const s of [-1,1]){const a=(i+(s>0?.5:0))/30*2*PI,g=new T.BoxGeometry(.34,.6,.95);g.rotateX(-s*.32).translate(4.78,0,s*.56).rotateZ(a);add(g,rubber,0,AXLE,0)}
 rod(steel,[2.2,AXLE+1.7,.5],[1.8,AXLE+1.4,1.05],.14,.1,8)
}

// ---- An earthworm: rings, a paler saddle, blunt at the end that comes out ----------------------
// It stands along y from 0 to 1 and is bent by the shader, so five of them are one
// thing to draw. `pose`: how far it leans, towards x and z, how far it is out, its time.
const BEND=`
 float s=position.y,lean=length(pose.xy)+.001,out_=pose.z;vec2 way=pose.xy/lean;
 float B=lean,L=out_,thick=.78+.22*smoothstep(1.,.35,out_/9.);
 vec2 side_=vec2(-way.y,way.x);float wag=.95*sin(s*5.6-pose.w*1.3)*s*(1.1-.5*s);
 float along=L*(1.-cos(B*s))/B,high=L*sin(B*s)/B,cb=cos(B*s),sb=sin(B*s);
 float swell=1.+.09*sin(s*13.-pose.w*2.6);
 vec2 q=position.xz*thick*swell;float d=dot(q,way),e=dot(q,side_);
 vec3 bent=vec3(0.,high-d*sb,0.);bent.xz=way*(along+d*cb)+side_*(e+wag);
`,TURN=`
 float nd=dot(normal.xz,way),ne=dot(normal.xz,side_);vec3 bentN;bentN.xz=way*(nd*cb+normal.y*sb)+side_*ne;bentN.y=normal.y*cb-nd*sb;
`
function worms(count){
 const R=90,M=10,pos=[],col=[],idx=[],nor=[],flesh=new T.Color(0xa0584a),dark=new T.Color(0x6a3436),saddle=new T.Color(0xd8966f),c=new T.Color()
 const radius=s=>{
   const tip=s>.72?sqrt(max(0,1-((s-.72)/.28)**2.2)):1,band=clamp((s-.5)/.03)*clamp((.68-s)/.03)
   return .52*(1-.25*s)*tip*(1+.17*ease(band)-.055*(.5+.5*cos(s*2*PI*30))**3)
 }
 for(let i=0;i<=R;i++){
   const s=i/R,r=radius(s),slope=(radius(min(1,s+.004))-radius(max(0,s-.004)))/(min(1,s+.004)-max(0,s-.004))/8,band=ease(clamp((s-.49)/.03)*clamp((.69-s)/.03)),groove=(.5+.5*cos(s*2*PI*30))**3
   for(let j=0;j<=M;j++){
     const a=j/M*2*PI;pos.push(cos(a)*r,s,sin(a)*r);const n=V(cos(a),-slope,sin(a)).normalize();if(i===R)n.set(0,1,0);nor.push(...n)
     c.copy(flesh).lerp(saddle,band).lerp(dark,.42*groove*(1-.6*band)+.4*max(0,s-.72)/.28*(1-groove*.4)).toArray(col,col.length)
     if(i<R&&j<M){const k=i*(M+1)+j,w=k+M+1;idx.push(k,w,k+1,w,w+1,k+1)}
   }
 }
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx)
 const pose=new T.InstancedBufferAttribute(new Float32Array(count*4),4);g.setAttribute('pose',pose)
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.34}),shade=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 skin.onBeforeCompile=s=>{s.vertexShader='attribute vec4 pose;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',BEND+TURN+'vec3 objectNormal=normalize(bentN);').replace('#include <begin_vertex>','vec3 transformed=bent;')}
 shade.onBeforeCompile=s=>{s.vertexShader='attribute vec4 pose;\n'+s.vertexShader.replace('#include <begin_vertex>',BEND+'vec3 transformed=bent;')}
 skin.customProgramCacheKey=()=>'earthworm';shade.customProgramCacheKey=()=>'earthworm shade'
 const o=new T.InstancedMesh(g,skin,count);o.customDepthMaterial=shade;o.castShadow=o.receiveShadow=true
 return {o,pose}
}

export function compostcorner({kit,scene,layout,terrain,moving}){
 const {mat,add,rod,put,piece,wooden,claim,paint}=kit
 const [X,Z]=PLACE,[fx,fz]=POUR,yaw=atan2(-fz,fx),Y=terrain(X,Z)-.12
 // u runs the way it pours, v across.
 const at=(u,v)=>[X+u*fx-v*fz,Z+u*fz+v*fx]
 const over=(x,z)=>{const dx=x-X,dz=z-Z;return [dx*fx+dz*fz,-dx*fz+dz*fx]}
 for(const [u,v,r] of [[HEAP.u,0,12.5],[0,0,9],[-12,0,8]])claim(...at(u,v),r)

 const stand=new T.Matrix4().makeRotationY(yaw).setPosition(X,Y,Z)
 stand.multiply(new T.Matrix4().makeTranslation(0,AXLE,0)).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(.035,0,-TIP))).multiply(new T.Matrix4().makeTranslation(0,-AXLE,0))
 for(const {geometry,material} of piece(()=>barrow(kit)))put(geometry.applyMatrix4(stand),material)

 // ---- The heap ------------------------------------------------------------------------------
 const lumps=(u,v)=>.34*sin(u*1.3+1.7*sin(v*.8))*cos(v*1.2+u*.3)+.2*sin(u*2.7-v*2.1)+.13*sin(v*4.1+u*3.3)
 const heap=(u,v)=>{
   const a=atan2(v,u-HEAP.u),r=hypot((u-HEAP.u)/HEAP.long,v/HEAP.wide,.17)/(1+.07*sin(a*3+1)+.05*sin(a*5))
   if(r>=1)return -.5
   // Steep above, running out flat below, where the last of it rolled.
   return HEAP.high*(.62*(1-r)**1.15+.38*(1-r*r)**2)+lumps(u,v)*min(1,(1-r)*5)-.3*r**6
 }
 const top=(x,z)=>terrain(x,z)+heap(...over(x,z))
 const soil=mat(0xffffff,{vertexColors:true,roughness:1,map:paint(512,512,(c,w,h)=>{
   // Crumbs lying on crumbs, with straw, bark and bits of leaf in between.
   const {rand}=kit;c.fillStyle='#b4a89e';c.fillRect(0,0,w,h)
   const around=(x,y,r,draw)=>{for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h])if(X>-r&&X<w+r&&Y>-r&&Y<h+r)draw(X,Y)}
   for(let i=0;i<620;i++){
     const r=5+rand()**2*17,a=rand()*3,fill=['#d9ccbf','#c2b3a6','#a59689','#8c7d72','#e8ddd0'][floor(rand()*5)]
     around(rand()*w,rand()*h,40,(X,Y)=>{const oval=(dx,dy,k,style)=>{c.fillStyle=style;c.beginPath();c.ellipse(X+dx,Y+dy,r*k,r*.76*k,a,0,7);c.fill()};oval(r*.2,r*.32,1.14,'#4a382c88');oval(0,0,1,fill);oval(-r*.2,-r*.24,.58,'#ffffff30')})
   }
   for(let i=0;i<70;i++){
     const long=14+rand()*30,a=rand()*3.1,style=['#fff0c8','#f3d79a','#d8e0a0','#6b4c38'][i%4]
     around(rand()*w,rand()*h,50,(X,Y)=>{c.save();c.translate(X,Y);c.rotate(a);c.fillStyle='#4a382c70';c.fillRect(1,3,long,4);c.fillStyle=style;c.fillRect(0,0,long,4);c.restore()})
   }
 })}),deep=new T.Color(0x402a1e),brown=new T.Color(0x6b4830),straw=new T.Color(0x8d6a45),tone=new T.Color()
 const color=(g,pick)=>{const n=g.attributes.position.count,rgb=new Float32Array(n*3),p=g.attributes.position;for(let i=0;i<n;i++)pick(p.getX(i),p.getY(i),p.getZ(i),i).toArray(rgb,i*3);g.setAttribute('color',new T.BufferAttribute(rgb,3));return g}
 const shade=(l,w)=>tone.copy(deep).lerp(brown,clamp(.45+l*.75)).lerp(straw,.32*clamp(w))
 {
   const R=28,S=80,pos=[],idx=[],uv=[]
   for(let i=0;i<=R;i++)for(let j=0;j<=S;j++){
     const a=j/S*2*PI,r=(i/R)*1.13,[x,z]=at(HEAP.u+cos(a)*r*HEAP.long,sin(a)*r*HEAP.wide);pos.push(x,top(x,z),z);uv.push(x/7,z/7)
     if(i<R&&j<S){const k=i*(S+1)+j,w=k+S+1;idx.push(k,k+1,w,w,k+1,w+1)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
   if(g.attributes.normal.getY(200)<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals()}
   put(color(g,(x,y,z)=>{const [u,v]=over(x,z);return shade(lumps(u,v)*1.6,sin(u*.7+v*.4)*sin(v*.9-u*.2)-.3)}),soil)
 }
 // What is left in the tray, sliding out over its lip.
 {
   const M=new T.Matrix4().copy(stand),level=x=>clamp(mix(.12,1.02,clamp((x+17)/19)))
   const spot=(r,a)=>{let x=-8,p;for(let k=0;k<6;k++){p=outline(level(x),a);x=mix(-9,p.x,r)}const t=level(x);p=outline(t,a);return V(x,p.y+(1-r**4)*(.9+1.5*clamp((x+14)/14))+.7*lumps(x+3,p.z*r)*(1-r**6),p.z*r*.985)}
   const g=sheet(16,64,(t,a)=>spot(max(.001,t),a),true),n=g.attributes.normal
   if(n.getY(200)<0){g.setIndex([...g.index.array].map((_,i,q)=>q[i-i%3+[0,2,1][i%3]]));g.computeVertexNormals()}
   color(g,(x,y,z)=>shade(lumps(x+3,z)*1.6,sin(x*.8+z)-.2));put(g.applyMatrix4(M),soil)
 }
 // Clods and crumbs, more of them where the heap runs out.
 {
   const {rand}=kit,ball=new T.IcosahedronGeometry(1,1)
   for(let i=0;i<70;i++){
     const a=rand()*2*PI,r=.35+.72*sqrt(rand()),[x,z]=at(HEAP.u+cos(a)*r*HEAP.long,sin(a)*r*HEAP.wide),s=(.22+.6*rand()**2.4)*(r>.98?.7:1)
     if(kit.layout.near(x,z)&&(()=>{const q=kit.layout.near(x,z);return (q.off>0?q.off-q.p.right:-q.off-q.p.left)<2.2})())continue
     const g=ball.clone(),p=g.attributes.position;for(let k=0;k<p.count;k++){const n=1+.2*sin(p.getX(k)*5+i)+.16*sin(p.getZ(k)*6+p.getY(k)*4);p.setXYZ(k,p.getX(k)*n,p.getY(k)*n*.72,p.getZ(k)*n)}
     const l=rand();g.computeVertexNormals();g.scale(s,s,s).rotateY(rand()*6);color(g,()=>shade(l*1.3-.5,l-.5));put(g.translate(x,max(top(x,z),terrain(x,z))+s*.2,z),soil)
   }
 }
 // ---- What the kitchen threw out -------------------------------------------------------------
 const carrot=mat(0xe8751f,{roughness:.5}),leaf=mat(0x5c943a,{roughness:.5,side:T.DoubleSide}),shell=mat(0xf0e3cd,{roughness:.5,side:T.DoubleSide}),lining=mat(0xfffaf0,{roughness:.5,side:T.DoubleSide})
 for(const [u,v,r,t,tilt] of [[19.6,-4.6,2.7,0,.4],[22.8,2.4,2,1,-.5],[12.4,8.6,2.3,2,.6],[15.4,-9.8,1.6,3,-.3],[17.2,3.4,1.7,1,.9]]){
   const [x,z]=at(u,v);for(const {geometry,material} of pumpkin(mat,r,peel[t]))put(geometry.rotateX(tilt).rotateZ(-.3-tilt*.3).rotateY(u*3).translate(x,top(x,z)+r*.52,z),material)
 }
 // Carrots: a tapered root with rings, and feathery tops.
 const root=[[.02,-2.7],[.16,-2.3],[.3,-1.6],[.44,-.7],[.47,-.6],[.52,.2],[.55,.28],[.63,1],[.62,1.3],[.42,1.52],[0,1.56]].map(p=>new T.Vector2(...p))
 for(const [u,v,yawing,lie] of [[21.6,-1.4,.4,1.15],[17.6,-8,2.3,1.3],[13.6,5.4,4,1],[20.4,5.8,5.2,1.35],[23.6,-5,1.4,1.45],[10.6,-7.4,3.2,1.1]]){
   const [x,z]=at(u,v),m=new T.Matrix4().makeRotationFromEuler(new T.Euler(lie,yawing,0,'YXZ')).setPosition(x,top(x,z)+.42,z)
   put(new T.LatheGeometry(root,12).applyMatrix4(m),carrot)
   for(let i=0;i<5;i++){
     const a=i*2.4,reach=1.7+.5*(i%3),stalk=new T.TubeGeometry(new T.QuadraticBezierCurve3(V(0,1.4,0),V(cos(a)*.3,1.4+reach*.7,sin(a)*.3),V(cos(a)*reach*.6,1.4+reach,sin(a)*reach*.6)),5,.07,5)
     put(stalk.applyMatrix4(m),leaf)
     for(let k=0;k<3;k++){const f=.5+k*.24,g=new T.SphereGeometry(.46-.06*k,6,4).scale(1,.3,.62).rotateY(a+k*1.9).translate(cos(a)*reach*.6*f*f+.16*cos(k*3),1.4+reach*f,sin(a)*reach*.6*f*f+.16*sin(k*3));put(g.applyMatrix4(m),leaf)}
   }
 }
 // Halves of eggshells, cracked along a zigzag.
 for(const [u,v,a,b] of [[20.8,1.2,.5,.5],[16.4,-5.6,2,2.5],[22,-7.2,4,.8],[18.6,7.6,1,2.7],[11.6,3.4,5,.6],[24.4,.4,3,2.4]]){
   const [x,z]=at(u,v),cut=j=>.55*PI+.13*(j%2?1:-1)+.07*sin(j*2.3)
   for(const [k,m] of [[1,shell],[.94,lining]]){const g=new T.SphereGeometry(1.02*k,16,6),p=g.attributes.position;for(let i=0;i<=6;i++)for(let j=0;j<=16;j++){const th=PI-i/6*(PI-cut(j%16)+.35),ph=j/16*2*PI,q=i*17+j;p.setXYZ(q,1.02*k*sin(th)*cos(ph),1.24*k*cos(th),1.02*k*sin(th)*sin(ph))}g.computeVertexNormals();add(g,m,x,top(x,z)+.72,z,b,a)}
 }
 // ---- The fork it was dug with ------------------------------------------------------------------
 {
   const steel=mat(0x9aa3a5,{roughness:.5}),dark=mat(0x2c3236,{roughness:.5}),wood=wooden(0xc18c4e),[x,z]=at(14.6,11.4),y=top(x,z)
   const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(.06,yaw+.5,-.27,'YXZ')).setPosition(x,y,z)
   for(const {geometry,material} of piece(()=>{
     for(const u of [-2.55,-.85,.85,2.55])kit.tube(steel,[[u,-3,.1],[u,1.6,-.16],[u*.99,4,.12],[u*.93,4.6,.2]],.2,16,8)
     kit.tube(steel,[[-2.5,4.5,.2],[-1.6,5.2,.2],[0,5.4,.2],[1.6,5.2,.2],[2.5,4.5,.2]],.3,24,10)
     rod(steel,[0,5.2,.2],[0,9.4,0],.5,.62,14);rod(wood,[0,9,0],[0,21.6,0],.56,.5,16)
     for(const s of [-1,1])kit.tube(dark,[[0,21.2,0],[s*.7,22.3,0],[s*1.7,23.6,0],[s*1.75,24.6,0]],.32,16,10)
     rod(wood,[-1.9,24.6,0],[1.9,24.6,0],.46,.46,14);rod(dark,[0,20.4,0],[0,21.6,0],.62,.6,14)
   }))put(geometry.applyMatrix4(m),material)
 }

 // ---- Worms ----------------------------------------------------------------------------------------
 // Place in the heap, length when all the way out, thickness.
 const colony=[[19.8,-7.2,9,1],[23,-1.2,7.4,.85],[18.8,.4,10.5,1.1],[19.2,5.2,8.4,.95],[14.6,6.6,9,1]]
 const {o:brood,pose}=worms(colony.length),m4=new T.Matrix4(),state=colony.map(([u,v,long,r],i)=>{
   const [x,z]=at(u,v),y=top(x,z)-.5;brood.setMatrixAt(i,m4.makeScale(r,1,r).setPosition(x,y,z))
   // A ring of crumbs where it came up.
   for(let k=0;k<6;k++){const a=k*1.05,s=.2+.14*sin(k*5)**2,X1=x+cos(a)*r*.95,Z1=z+sin(a)*r*.95,g=new T.IcosahedronGeometry(s*1.35,1);color(g,()=>shade(sin(k*3)*.5,0));put(g.scale(1,.8,1).translate(X1,top(X1,Z1)+.08,Z1),soil)}
   return {x,z,long,k:i*1.9,a:0,b:0,out:long*.6}
 })
 brood.computeBoundingSphere();brood.boundingSphere.radius+=9;scene.add(brood)

 // ---- Steam --------------------------------------------------------------------------------------------
 const N=18,mist=puffs({scene,paint})(N,{color:0xfff1de,opacity:.15}),[hx,hz]=at(HEAP.u,0),hy=top(hx,hz)
 let first=true
 moving.push((t,dt,px,pz)=>{
   const far=hypot(px-hx,pz-hz);mist.mesh.visible=far<120
   if(far>90&&!first)return
   first=false
   mist.each((i,set)=>{const q=(t*.085+i/N)%1,a=i*2.4;set(hx+4.6*cos(a)+q*3.5+1.4*sin(t*.3+i),hy-2.6+q*15,hz+4.6*sin(a)+1.2*sin(t*.4+i*2),2+5.5*q,sin(PI*q)**1.3*(.6+.4*sin(i*5)))})
   state.forEach((s,i)=>{
     const dx=px-s.x,dz=pz-s.z,d=hypot(dx,dz)+.01,near=ease(clamp((52-d)/20)),ease_=min(1,(dt??.016)*3.2)
     // Alone it noses about; when a car comes it stands up and turns after it.
     const w=t*.5+s.k,lx=mix(1.5*cos(w)+.4*sin(w*2.3),1.55*dx/d,near),lz=mix(1.5*sin(w)+.4*cos(w*1.9),1.55*dz/d,near)
     s.a+=(lx-s.a)*ease_;s.b+=(lz-s.b)*ease_;s.out+=(s.long*mix(.62+.24*sin(t*.42+s.k*2),.94+.06*sin(t*5+s.k),near)-s.out)*ease_
     pose.setXYZW(i,s.a,s.b,s.out,t+s.k)
   })
   pose.needsUpdate=true
 })
}
