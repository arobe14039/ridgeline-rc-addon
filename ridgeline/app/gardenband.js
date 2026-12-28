// The Root Notes: four garden gnomes with home-made instruments, who play for the
// cars that come onto the Decking of Backyard Supercross. `moving` takes functions
// (time, dt, x, z) that run every frame.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {halos} from './evening.js'
import {whenScanned,loose} from './scans.js'
const {abs,min,max,sin,cos,PI,hypot}=Math
const V=T.Vector3,UP=new V(0,1,0)
const BEAT=112/60
// Straight ahead of whoever drives up the ramp onto the boards. `HIGH` is the
// floor of the stage, so far above the ground that the rail does not hide the band.
const X=101,Z=-39.6,TURN=.04,HIGH=10.2,W=31,D=10.5
const TIN=0xb9bfc0,CLAY=0xb4603a,CLAY2=0x96492c,HIDE=0xf0e2c0,ASH=0xc79a62,OAK=0x8a5a34,DARK=0x2c2523,BRASS=0xc99a45

// Several parts, each in one color, as one shape.
function tinted(parts){
 const c=new T.Color()
 return mergeGeometries(parts.map(([g,color])=>{
   g=g.index?g.toNonIndexed():g;c.set(color)
   const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(rgb,i*3)
   for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 }))
}
const between=(a,b)=>new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(UP,b.clone().sub(a).normalize()),new V(1,1,1))
const bar=(a,b,r,k=10,top=r)=>{const A=new V(...a),B=new V(...b);return new T.CylinderGeometry(top,r,A.distanceTo(B),k).applyMatrix4(between(A,B))}
const slab=(w,h,d,x,y,z,r=.07,rx=0,ry=0,rz=0)=>new RoundedBoxGeometry(w,h,d,1,min(r,w/2.1,h/2.1,d/2.1)).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z))
const turned=(points,k=28)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k)
const bent=(points,r,n=24,k=8)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),n,r,k)

// The garden's own gnome holds a lantern in one raised hand. Without the lantern,
// and with that half of him mirrored, he has two fists to hold something with:
// at (.175, .49, .11) of his height on either side.
function musician(){
 const [{geometry,material}]=loose('gnome',1),P=geometry.attributes.position,N=geometry.attributes.normal,U=geometry.attributes.uv,I=geometry.index.array
 // The lantern is a piece of its own: find what hangs together.
 const root=Array.from({length:P.count},(_,i)=>i),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i},seen=new Map()
 for(let i=0;i<P.count;i++){const key=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>v.toFixed(4)).join();if(seen.has(key))root[find(i)]=find(seen.get(key));else seen.set(key,i)}
 for(let i=0;i<I.length;i+=3){root[find(I[i])]=find(I[i+1]);root[find(I[i+1])]=find(I[i+2])}
 const sizes=new Map();for(let i=0;i<P.count;i++)sizes.set(find(i),(sizes.get(find(i))??0)+1)
 const body=[...sizes].sort((a,b)=>b[1]-a[1])[0][0]
 const MID=.025,corner=i=>[P.getX(i)-MID,P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),U.getX(i),U.getY(i)]
 const pos=[],nor=[],uv=[],out=v=>{pos.push(v[0],v[1],v[2]);nor.push(v[3],v[4],v[5]);uv.push(v[6],v[7])},other=v=>v.map((n,i)=>i===0||i===3?-n:n)
 for(let i=0;i<I.length;i+=3){
   if(find(I[i])!==body)continue
   // Cut at the middle.
   const from=[0,1,2].map(k=>corner(I[i+k])),cut=[]
   from.forEach((a,k)=>{const b=from[(k+1)%3];if(a[0]<=0)cut.push(a);if((a[0]<0&&b[0]>0)||(a[0]>0&&b[0]<0)){const t=a[0]/(a[0]-b[0]),m=a.map((n,j)=>n+(b[j]-n)*t);m[0]=0;cut.push(m)}})
   for(let k=2;k<cut.length;k++){const tri=[cut[0],cut[k-1],cut[k]];tri.forEach(out);[tri[0],tri[2],tri[1]].map(other).forEach(out)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return {geometry:g,material}
}

// ---- Instruments, in the hands of a gnome of 8 units who looks along +z ---------------------
// A cake tin with a skin over it, a slat for a neck and four screws to tune it.
function banjo(){
 const parts=[[turned([[0,-.36],[1.3,-.36],[1.42,-.3],[1.42,.3],[1.5,.33],[1.5,.44],[1.36,.46]],36).rotateX(PI/2),TIN],[new T.CylinderGeometry(1.36,1.36,.1,36).rotateX(PI/2).translate(0,0,.38),HIDE]]
 for(let i=0;i<12;i++){const a=i*PI/6;parts.push([new T.CylinderGeometry(.07,.07,.5,6).rotateX(PI/2).translate(cos(a)*1.52,sin(a)*1.52,.16),BRASS])}
 parts.push([slab(5,.52,.26,3.4,0,.4,.1),ASH],[slab(1.25,.82,.24,6.25,0,.36,.1),OAK],[slab(.16,.8,.16,-.45,0,.5,.05),OAK])
 for(let i=0;i<6;i++)parts.push([slab(.06,.54,.04,1.7+i*.66-i*i*.02,0,.55,.01),TIN])
 for(let i=0;i<4;i++){const y=(i-1.5)*.11;parts.push([bar([-1.05,y,.5],[5.9,y,.6],.022,5),0xe9e4d4]);const k=i%2?1:-1,x=5.95+(i>>1)*.5;parts.push([bar([x,k*.36,.36],[x,k*.74,.36],.075,8),BRASS],[new T.SphereGeometry(.13,8,6).scale(1.4,.7,.6).translate(x,k*.78,.36),BRASS])}
 return tinted(parts).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(0,.06,.66)).setPosition(-.78,2.32,1.14))
}
// A watering can, blown through a tap at the back.
function horn(){
 const zinc=0x8fa9a6,dark=0x6d8784,parts=[]
 parts.push([turned([[0,-1.2],[1.16,-1.2],[1.24,-1.12],[1.24,-1],[1.16,-.94],[1.1,.8],[1.17,.86],[1.17,1],[1.08,1.05],[1.0,.98],[0,.9]],32),zinc],[turned([[1.145,-.28],[1.19,-.22],[1.19,.1],[1.12,.16]],32),0xd9622b])
 // Half a lid, the spout and its rose, the handle over the top.
 parts.push([new T.SphereGeometry(1.1,20,8,-PI/2,PI,0,PI/2).scale(1,.42,1).rotateY(-PI/2).translate(0,1,0),dark])
 parts.push([bar([0,-.7,.95],[0,1.75,3.75],.44,16,.24),zinc],[bar([0,.55,1.02],[0,.95,2.75],.07,8),dark])
 parts.push([turned([[.24,-.5],[.3,-.2],[.95,.55],[1.02,.6],[1.02,.76],[.9,.8],[0,.88]],28).applyMatrix4(new T.Matrix4().compose(new V(0,2,4.02),new T.Quaternion().setFromUnitVectors(UP,new V(0,.66,.75).normalize()),new V(1,1,1))),BRASS])
 parts.push([bent([[0,1.05,.75],[0,1.95,.5],[0,2.15,-.35],[0,1.55,-1.2],[0,.35,-1.5],[0,-.55,-1.1]],.15,30,9),dark])
 parts.push([bar([0,1.02,-.55],[0,1.42,-1],.15,10),BRASS],[bar([0,1.4,-.97],[0,1.5,-1.3],.12,10,.22),BRASS])
 return tinted(parts).scale(1.16,1,1).translate(0,-.55,1.14)
}
// A fruit crate with the handle of a spade for a neck. It stands on a peg.
function bass(){
 const parts=[],w=3,h=3.9,d=1.7
 for(const s of [-1,1]){for(const v of [-1,1])parts.push([slab(.34,h,.34,s*(w/2-.2),0,v*(d/2-.2)),OAK]);for(let i=0;i<4;i++)parts.push([slab(.16,.82,d,s*(w/2),-h/2+.52+i*.96,0,.05),i%2?ASH:0xb9894f])}
 for(let i=0;i<4;i++)parts.push([slab(w+.1,.86,.17,0,-h/2+.52+i*.96,d/2,.05),i%2?0xb9894f:ASH])
 parts.push([slab(w,.2,d,0,h/2,0,.06),OAK],[slab(w,.2,d,0,-h/2,0,.06),OAK])
 parts.push([new T.CylinderGeometry(.62,.62,.03,28).rotateX(PI/2).translate(0,.55,d/2+.09),DARK],[new T.TorusGeometry(.66,.07,8,32).translate(0,.55,d/2+.1),CLAY2],[slab(1.5,.24,.42,0,-.85,d/2+.24,.08),OAK],[slab(.9,.5,.2,0,-1.55,d/2+.14,.08),DARK])
 parts.push([bar([0,h/2-.1,.5],[0,h/2+2.7,.5],.27,14,.22),ASH],[bent([[0,h/2+2.6,.5],[-.62,h/2+3.05,.5],[-.66,h/2+3.95,.5],[.66,h/2+3.95,.5],[.62,h/2+3.05,.5],[0,h/2+2.6,.5]],.17,34,9),OAK],[bar([-.62,h/2+3.8,.5],[.62,h/2+3.8,.5],.22,12),CLAY],[bar([0,h/2+2.2,.5],[0,h/2+2.8,.5],.31,14),TIN])
 for(let i=0;i<3;i++){const x=(i-1)*.22;parts.push([bar([x*1.4,-1.5,d/2+.3],[x*1.4,-.75,d/2+.4],.03,5),0xe9e4d4],[bar([x*1.4,-.8,d/2+.4],[x*.8,h/2+2.3,.8],.03,5),0xe9e4d4])}
 parts.push([bar([0,-h/2-.75,0],[0,-h/2,0],.1,10,.2),TIN])
 return tinted(parts).translate(1.75,h/2+.75,2.05)
}

export function gnomeband({kit,scene,terrain,time,moving}){
 const {rand,paint,mat,add,rod,box,cylinder,lathe,tube,wooden,claim}=kit
 const co=cos(TURN),si=sin(TURN),at=(u,h,v)=>[X+u*co+v*si,HIGH+h,Z-u*si+v*co]
 const boxAt=(m,u,h,v,w,t,d,r=.06,rx=0,ry=0,rz=0)=>box(m,...at(u,h,v),w,t,d,r,rx,TURN+ry,rz)
 for(let u=-W/2;u<=W/2;u+=5){const [x,,z]=at(u,0,0);claim(x,z,D/2+1)}
 const slats=[0xb98850,0xa97840,0xc4955c].map(c=>wooden(c)),frame=wooden(0x7a5230),deck=[0xa87443,0x98673a].map(c=>wooden(c)),black=mat(0x2a2422,{roughness:.75}),tin=mat(0x9aa3a6,{roughness:.25,metalness:.5}),brass=mat(BRASS,{roughness:.25,metalness:.5}),cane=mat(0xc9a35c,{roughness:.75}),cord=mat(0xe8dcc0,{roughness:.75}),clay=mat(CLAY,{roughness:.75}),clay2=mat(CLAY2,{roughness:.75}),hide=mat(HIDE,{roughness:.75})

 // ---- The stage: fruit crates, bottom up, under a floor of boards ---------------------------
 {
   const long=W/5,floorT=.5,foot=min(...[-1,1].flatMap(a=>[-1,1].map(b=>{const [x,,z]=at(a*W/2,0,b*D/2);return terrain(x,z)})))-.3,tall=(HIGH-floorT-foot)/2
   for(let row=0;row<2;row++)for(let i=0;i<5;i++){
     const shift=(rand()-.5)*.24,u=(i-2)*long+shift,y=foot-HIGH+row*tall,w=long-.34,d=D-.7-row*.3,turn=(rand()-.5)*.025
     for(const a of [-1,1])for(const b of [-1,1])boxAt(frame,u+a*(w/2-.3),y+tall/2,b*(d/2-.3),.5,tall-.06,.5,0,0,turn)
     for(let k=0;k<3;k++){
       const h=y+tall*(k+.5)/3,t=tall/3-.34,m=slats[(i+k+row)%3]
       for(const b of [-1,1])boxAt(m,u,h,b*(d/2),w,t,.24,row&&b>0?.06:0,0,turn)
       for(const a of [-1,1])if(i===(a<0?0:4))boxAt(m,u+a*(w/2),h,0,.24,t,d-.3,0,0,turn)
     }
     // Dark inside, so that no light falls through from behind.
     boxAt(black,u,y+tall/2,0,w-.7,tall-.3,d-1.2,0)
   }
   const n=7;for(let k=0;k<n;k++){const v=(k+.5)*D/n-D/2;for(const s of [0,1]){const seam=(k%3-1)*4,a=s?seam+.04:-W/2-.3+rand()*.4,b=s?W/2+.3-rand()*.4:seam-.04;boxAt(deck[(k+s)%2],(a+b)/2,-floorT/2,v,b-a,floorT,D/n-.09,.07)}}
 }

 // ---- Backdrop: a painted sheet on a frame of bean poles -------------------------------------
 {
   const wide=23.5,top=14.2,low=.7,v=-D/2+.5
   for(const s of [-1,1]){rod(cane,at(s*(wide/2+.7),-.5,v),at(s*(wide/2+.7),top+1.1,v),.3,.24,12);rod(cane,at(s*(wide/2+.7),6.6,v),at(s*(wide/2+.7),-.1,v-.2+4.4),.18,.18,10);for(const h of [4,8.6,12.4])cylinder(clay2,...at(s*(wide/2+.7),h,v),.32,.12,12)}
   rod(cane,at(-wide/2-1.7,top+.35,v),at(wide/2+1.7,top+.35,v),.24,.24,12)
   for(let i=0;i<=12;i++)add(new T.TorusGeometry(.33,.07,5,12),cord,...at((i/12-.5)*(wide-.6),top+.24,v),0,TURN+PI/2)
   const art=paint(1024,612,(c,w,h)=>{
     // Sun rays in two quiet tones, and the name of the band sewn on.
     c.fillStyle='#d8ac62';c.fillRect(0,0,w,h);const cx=w/2,cy=h*.98
     for(let i=0;i<13;i++)if(i%2===0){const a=PI+(i/13)*PI,b=PI+((i+1)/13)*PI;c.fillStyle='#c78d48';c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+1100*cos(a),cy+1100*sin(a));c.lineTo(cx+1100*cos(b),cy+1100*sin(b));c.fill()}
     c.fillStyle='#a85a34';c.beginPath();c.arc(cx,cy,205,0,7);c.fill();c.fillStyle='#bd6d3e';c.beginPath();c.arc(cx,cy,172,0,7);c.fill()
     c.fillStyle='#8c4a2c';c.fillRect(0,0,w,20);c.fillRect(0,h-20,w,20);c.fillRect(0,0,16,h);c.fillRect(w-16,0,16,h)
     c.save();c.translate(cx,140);c.textAlign='center';c.textBaseline='middle';c.font='italic 800 158px B, sans-serif';c.lineJoin='round';c.strokeStyle='#5c3323';c.lineWidth=26;c.strokeText('THE ROOT NOTES',0,0,w-120);c.fillStyle='#fbeed2';c.fillText('THE ROOT NOTES',0,0,w-120);c.restore()
     // Two patches where it was mended.
     for(const [x,y,s,a,col] of [[118,430,74,.12,'#3f7a76'],[886,356,62,-.2,'#8c4a2c']]){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.fillRect(-s/2,-s/2,s,s);c.strokeStyle='#f3e2bd';c.lineWidth=4;c.setLineDash([9,8]);c.strokeRect(-s/2+7,-s/2+7,s-14,s-14);c.restore()}
     for(let i=0;i<260;i++){c.fillStyle='rgba(92,56,30,'+rand()*.22+')';c.beginPath();c.arc(rand()*w,h-rand()**2.4*h*.6,1+rand()*5,0,7);c.fill()}
   })
   const g=new T.PlaneGeometry(wide,top-low,56,18),P=g.attributes.position
   // Hangs in soft folds from the rings, which move a little in the wind.
   for(let i=0;i<P.count;i++){const u=P.getX(i),f=.5-P.getY(i)/(top-low);P.setZ(i,.24*cos(u/(wide-.6)*12*2*PI)*(.35+.4*f)+.16*sin(u*.7)*f);P.setY(i,P.getY(i)-.12*(1-cos(u/(wide-.6)*12*2*PI))*(1-f)*.6)}
   g.translate(0,(top+low)/2,0);g.computeVertexNormals()
   const m=mat(0xffffff,{map:art,side:T.DoubleSide,roughness:.9})
   m.onBeforeCompile=s=>{s.uniforms.time=time;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     float loose=clamp((14.2-position.y)/13.5,0.,1.);transformed.z+=loose*(.2*sin(time*1.3+position.x*.5)+.1*sin(time*2.9+position.x*1.3+position.y*.5));`)}
   m.customProgramCacheKey=()=>'bandcloth'
   const o=new T.Mesh(g,m);o.position.set(...at(0,0,v+.1));o.rotation.y=TURN;o.castShadow=o.receiveShadow=true;scene.add(o)
 }
 // ---- String lights along the top and down the sides, cups with a lamp along the front --------
 {
   const wire=black,glow=mat(0xffd08a,{emissive:0xffa53c,emissiveIntensity:2.6,roughness:.4}),spots=[]
   const span=(a,b,n,sag)=>{
     const p=t=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t-(i===1?4*sag*t*(1-t):0));tube(wire,Array.from({length:9},(_,i)=>p(i/8)),.06,20,5)
     for(let i=0;i<n;i++){const [x,y,z]=p((i+.5)/n);cylinder(wire,x,y-.2,z,.15,.4,8);add(new T.SphereGeometry(.31,10,7).scale(1,1.22,1),glow,x,y-.68,z);spots.push([x,y-.7,z])}
   }
   const top=15.1,v=-D/2+.5,e=12.45,f=D/2-.5
   // Two canes at the front corners carry the string round the stage.
   for(const s of [-1,1]){rod(cane,at(s*(W/2-.5),-.4,f),at(s*(W/2-.5),11.4,f),.24,.2,10);span(at(s*e,top,v),at(s*(W/2-.5),11.2,f),5,.8)}
   span(at(-e,top,v+.1),at(0,top-.4,v+.3),5,.5);span(at(0,top-.4,v+.3),at(e,top,v+.1),5,.5)
   for(let i=0;i<5;i++){const u=(i-2)*5.6+(i-2)*.2;lathe(clay2,[[0,0],[.5,0],[.54,.06],[.54,.72],[.6,.78],[.54,.84],[.48,.78],[.48,.3],[0,.3]],...at(u,0,D/2-.7),18);add(new T.SphereGeometry(.36,12,8),glow,...at(u,.72,D/2-.7));spots.push(at(u,.9,D/2-.7))}
   halos(scene,spots,{size:3.4,strength:.5})
 }
 // ---- Two old speakers ------------------------------------------------------------------------
 const cones=[]
 for(const s of [-1,1]){
   const u=s*(W/2-3),v=.6,ry=-s*.24,w=4.2,h=6.6,d=3.4,face=(a,b,c)=>{const q=TURN+ry,[x,y,z]=at(u,0,v);return [x+a*cos(q)+c*sin(q),y+b,z-a*sin(q)+c*cos(q)]},yaw=TURN+ry
   const put=(m,a,b,c,W,H,D,r=.06)=>box(m,...face(a,b,c),W,H,D,r,0,yaw)
   put(frame,0,h/2+.24,0,w,h,d,.18);put(black,0,h/2+.24,d/2-.02,w-.6,h-.6,.14,.05)
   for(const a of [-1,1]){for(const b of [-1,1]){put(black,a*(w/2-.6),.14,b*(d/2-.6),.6,.3,.6);put(tin,a*(w/2-.22),h/2+.24+b*(h/2-.22),d/2-.12,.62,.62,.34,.12)}put(black,a*(w/2+.12),h*.68,0,.14,.3,1.5,.06)}
   for(const [b,r] of [[2.35,1.45],[5.15,.72]]){add(new T.CylinderGeometry(r*1.09,r*1.12,.34*r,36,1,true).rotateX(PI/2),black,...face(0,b,d/2+.05+.1*r),0,yaw);add(new T.TorusGeometry(r*1.05,.09*r**.5,8,28),tin,...face(0,b,d/2+.05+.26*r),0,yaw);cones.push({p:face(0,b,d/2+.07),r,yaw})}
   // A plate with two knobs between them.
   for(const a of [-1,1])add(new T.CylinderGeometry(.17,.2,.24,14).rotateX(PI/2),brass,...face(a*1.42,5.15,d/2+.14),0,yaw)
 }
 {
   // Somebody has left a plant on one of them.
   const [x,y,z]=at(-(W/2-3),6.84,.6);lathe(clay,[[0,0],[.75,0],[1,1.3],[1.14,1.3],[1.14,1.75],[1,1.75],[.95,1.45],[0,1.45]],x,y,z,24);add(new T.SphereGeometry(.92,14,8).scale(1,.3,1),mat(0x3e2a1c,{roughness:.75}),x,y+1.4,z)
   for(let i=0;i<9;i++){const a=i*2.4,l=1.5+.5*(i%3);add(new T.SphereGeometry(.34,10,7).scale(.8,2.6,.28).translate(0,.86,0).rotateX(.25+.11*i),mat(i%2?0x5f8a4a:0x7aa35c,{roughness:.75}),x,y+1.35,z,0,a)}
 }
 // ---- Where everybody stands: [across, forward, height, size, turn] --------------------------
 const crew=[[-8.4,.2,0,8,.2],[-3.1,1.7,0,7.7,.1],[2.5,-2.9,.8,8.1,0],[7.6,.9,0,7.8,-.62]],[BASS,BANJO,DRUM,HORN]=[0,1,2,3]
 // ---- Drums: a big flowerpot, two small ones and a tin on a plank between crates ---------------
 {
   const [u,v,up]=crew[DRUM],p=(a,h,b)=>at(u+a,up+h,v+b),B=(m,a,h,b,w,t,d,r=.06)=>box(m,...p(a,h,b),w,t,d,r,0,TURN)
   // His riser is a pallet.
   for(const b of [-1,0,1])B(frame,0,-.52,b*1.35-.1,5,.56,.5);for(let i=0;i<4;i++)B(slats[i%3],0,-.12,-1.6+i*1.02,5.4,.24,.9)
   const shelf=2.35,z=3.05
   for(const s of [-1,1]){for(const h of [-.35,.55,1.45])for(const b of [-1,1])B(slats[(h>0)+(s>0)],s*2.55,h,z+b*.8,1.5,.72,.18);for(const a of [-1,1])for(const b of [-1,1])B(frame,s*2.55+a*.62,.68,z+b*.62,.26,2.9,.26);B(black,s*2.55,.66,z,1.24,2.7,1.36,0)}
   B(deck[0],0,shelf-.13,z,7,.26,1.95,.07)
   // Lying on its side: the wide end looks at the road, with a skin over it.
   add(new T.LatheGeometry([[0,-1.35],[.86,-1.35],[.92,-1.3],[1.26,.75],[1.42,.78],[1.45,.85],[1.45,1.32],[1.4,1.38],[1.28,1.38]].map(q=>new T.Vector2(...q)),36).rotateX(PI/2),clay,...p(0,.66,z+.45),0,TURN)
   add(new T.CylinderGeometry(1.3,1.3,.08,36).rotateX(PI/2),hide,...p(0,.66,z+1.82),0,TURN);add(new T.TorusGeometry(.78,.09,8,36).scale(1,1,.3),mat(0xd9622b,{roughness:.75}),...p(0,.66,z+1.87),0,TURN);add(new T.TorusGeometry(1.36,.09,8,36),cord,...p(0,.66,z+1.68),0,TURN)
   for(const s of [-1,1])lathe(s>0?clay:clay2,[[1.0,0],[1.06,.02],[1.06,.36],[.96,.4],[.78,1.02],[.74,1.07],[0,1.07]],...p(s*1.62,shelf,z-.05),28)
   lathe(tin,[[.62,0],[.66,.04],[.62,.09],[.62,.28],[.66,.33],[.62,.38],[.62,.52],[.66,.57],[.62,.62],[.62,.78],[.67,.83],[.6,.84],[.56,.78],[0,.78]],...p(0,shelf,z+.1),26)
   // Two lids on canes.
   for(const s of [-1,1]){rod(cane,p(s*3.75,-.8,1.5),p(s*3.6,5.35,1.7),.12,.1,8);for(const k of [0,1,2]){const a=k*2.1+.4;rod(cane,p(s*3.75+cos(a)*.9,-.78,1.5+sin(a)*.9),p(s*3.75,.7,1.5),.08,.08,7)}
     add(new T.LatheGeometry([[0,.2],[.34,.2],[.4,.08],[1.25,-.08],[1.42,-.02],[1.44,-.08],[1.25,-.16],[.38,0],[0,.04]].map(q=>new T.Vector2(...q)),32),brass,...p(s*3.6,5.3,1.7),.2,TURN,-s*.16);add(new T.SphereGeometry(.17,10,8),clay2,...p(s*3.6,5.52,1.7))}
 }

 // ---- The players and what moves with them -------------------------------------------------------
 whenScanned(()=>{
   const O=new T.Matrix4(),base=new T.Matrix4().makeRotationY(TURN).setPosition(X,HIGH,Z),spin=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),p=new V(),s=new V(),hand=new T.Matrix4()
   const {geometry,material}=musician(),gnomes=new T.InstancedMesh(geometry,material,crew.length)
   const shade=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,side:T.DoubleSide}),play=[]
   const solo=(i,g)=>{const o=new T.Mesh(g,shade);o.matrixAutoUpdate=false;o.castShadow=o.receiveShadow=true;scene.add(o);play[i]=o}
   solo(BASS,bass());solo(BANJO,banjo());solo(HORN,horn())
   // Two drumsticks and the bow of the bass, all the same peeled twig, 1 long from the fist.
   const sticks=new T.InstancedMesh(tinted([[bar([0,0,-.12],[0,0,.94],.034,10,.022),ASH],[new T.SphereGeometry(.05,10,8).scale(1,1,1.5).translate(0,0,.97),HIDE]]),shade,3)
   // Paper cones, seen from the front.
   const cone=new T.InstancedMesh(tinted([[turned([[1,.17],[.93,.24],[.85,.19],[.34,.03],[0,.03]],32).rotateX(PI/2),0x4a3c38],[new T.SphereGeometry(.4,20,8,0,2*PI,0,PI/2).scale(1,.5,1).rotateX(PI/2).translate(0,0,.03),0xc9793f]]),shade,cones.length)
   for(const o of [gnomes,sticks,cone]){o.receiveShadow=true;o.castShadow=o!==cone;scene.add(o)}
   const local=(x,y,z,rx,ry,rz,k=1)=>O.compose(p.set(x,y,z),q.setFromEuler(spin.set(rx,ry,rz)),s.setScalar(k)),bodies=crew.map(()=>new T.Matrix4())
   const pose=t=>{
     const b=t*BEAT,beat=abs(sin(b*PI)),sway=sin(b*PI)
     crew.forEach(([u,v,h,size,turn],i)=>{
       // Each in a way of their own: the bass rocks on the spot, the banjo steps, the drummer nods, the horn leans back.
       const slow=sin(b*PI/2+i),hop=[0,.28*beat,.1*beat,.12*beat][i],lean=[.05*sway,.085*sway,.035*sway,.04*sway][i],nod=[.015*slow,.03*beat,.05*beat-.02,-.09*max(0,sin(b*PI/4))**.7][i]
       bodies[i].multiplyMatrices(base,local(u,h+hop,v,nod,turn+[.03,.12,.04,.08][i]*slow,lean));gnomes.setMatrixAt(i,O.copy(bodies[i]).scale(s.setScalar(size)))
       const o=play[i];if(!o)return
       const k=size/8
       // The horn tips up in long notes, two bars of rest between them; it turns about the fists.
       if(i===HORN)local(0,3.95*k,.95*k,-.42*max(0,sin(b*PI/4))**.7+.1+.02*sin(b*2*PI),0,0,k);else local(i===BANJO?.04*sin(b*2*PI):0,0,0,0,0,0,k)
       o.matrix.multiplyMatrices(bodies[i],O);o.matrixWorldNeedsUpdate=true
     })
     // Left and right in turn, a tap on every half beat.
     for(const [i,side] of [-1,1].entries()){
       const f=((b+i*.5)%1+1)%1,up=sin(min(1,f*1.12)*PI)**.8,K=crew[DRUM][3]
       sticks.setMatrixAt(i,hand.multiplyMatrices(bodies[DRUM],local(side*.17*K,.488*K,.115*K,.27-.85*up,side*.17-side*.25*up,0,2.45)))
     }
     {const K=crew[BASS][3],draw=.55*sin(b*PI/2);sticks.setMatrixAt(2,hand.multiplyMatrices(bodies[BASS],local(-.17*K+.86*draw,.488*K-.06*draw,.118*K+.5*draw,.09,1.04,0,4.4)))}
     // Bass on the beat, the small ones between.
     cones.forEach(({p:[x,y,z],r,yaw},i)=>{const k=i%2?max(0,cos((b+.5)*2*PI))**6*.5:max(0,cos(b*2*PI))**4;local(x+sin(yaw)*(.1*k*r-.02),y,z+cos(yaw)*(.1*k*r-.02),0,yaw,0,r*(1+.015*k));cone.setMatrixAt(i,O)})
     for(const o of [gnomes,sticks,cone])o.instanceMatrix.needsUpdate=true
   }
   pose(.3);for(const o of [gnomes,sticks,cone]){o.computeBoundingSphere();o.boundingSphere.radius+=1.5}
   moving.push((t,dt,x,z)=>{if(hypot(x-X,z-Z)<90)pose(t)})
 })
}
