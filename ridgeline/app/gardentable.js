// What stands and hangs over the road of Backyard Supercross: a garden table laid
// for supper above the Whoops, and the washing above the climb to the Mound.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {festoon} from './evening.js'
const {sin,cos,abs,min,max,hypot,atan2,sqrt,PI,floor,round}=Math

// ---- The table ---------------------------------------------------------------------
// Local places are [along the road, height, across it to the right].
const TOP=20.4,HALF=13.4,SEAT=11.6
export function picnic({kit,scene,layout,terrain,from,to,moving}){
 const {paint,mat,wooden,box,add,claim}=kit,mid=layout.beside((from+to)/2),long=to-from+4,yaw=atan2(-mid.dz,mid.dx),y0=mid.y
 const at=(u,h,v)=>[mid.x+mid.dx*u-mid.dz*v,y0+h,mid.z+mid.dz*u+mid.dx*v]
 const block=(m,u,h,v,l,t,w,r=.14,roll=0)=>box(m,...at(u,h,v),l,t,w,r,roll,yaw)
 const tones=[0x9a6236,0xa86d3d,0x8d5830].map(c=>wooden(c,.8)),frame=wooden(0x7a4a2a,.85),steel=mat(0xb4babd,{metalness:.55,roughness:.4})
 // Five planks for the top, three for each bench, rounded at the edges.
 const N=5,W=2*HALF/N
 for(let i=0;i<N;i++)block(tones[i*2%3],.18*sin(i*3),TOP-.8,-HALF+(i+.5)*W,long,1.6,W-.34,.26)
 for(const s of [-1,1])for(let i=0;i<3;i++)block(tones[(i+(s>0))%3],.2*cos(i*4+s),SEAT-.7,s*(19.6+i*2.5),long,1.4,2.24,.24)
 // Battens below the planks.
 for(const u of [-long/2+3,0,long/2-3])block(frame,u,TOP-2.1,0,1.7,1,2*HALF-1.6,.16)
 const bolts=[],bolt=(u,h,v)=>{const p=at(u,h,v);for(const k of [-1,1]){const x=p[0]+mid.dx*k*.1,z=p[2]+mid.dz*k*.1;bolts.push([x,p[1],z])}
   add(new T.CylinderGeometry(.42,.42,2.5,14).rotateZ(PI/2),steel,...p,0,yaw);add(new T.CylinderGeometry(.24,.3,2.86,6).rotateZ(PI/2),steel,...p,0,yaw)}
 for(const e of [-1,1]){
   const u=e*(long/2-7)
   // One long beam carries both benches; the legs are bolted to its sides.
   block(frame,u,SEAT-2.45,0,1.5,2.1,53,.2)
   block(frame,u,TOP-2.45,0,1.5,1.7,2*HALF-2.4,.2)
   for(const s of [-1,1]){
     const a=[HALF-3.2,TOP-1.7],p=at(u,0,s*22.6),b=[22.6,terrain(p[0],p[2])-y0-.7],l=hypot(b[0]-a[0],a[1]-b[1])
     block(tones[(e+s+2)/2%3],u-e*1.5,(a[1]+b[1])/2,s*(a[0]+b[0])/2,1.5,l,2.7,.2,-s*atan2(b[0]-a[0],a[1]-b[1]))
     claim(p[0],p[2],2.6)
     // Where the leg meets the beam and the top.
     const along=h=>a[0]+(b[0]-a[0])*(a[1]-h)/(a[1]-b[1]);for(const [h,o] of [[SEAT-2.1,-.55],[SEAT-2.9,.55],[TOP-2.5,0]])bolt(u-e*.75,h,s*(along(h)+o))
     // A brace from the beam up to the middle batten.
     {const u0=u-e*.4,u1=e*2,h0=SEAT-1.7,h1=TOP-2.4,l=hypot(u1-u0,h1-h0);box(frame,...at((u0+u1)/2,(h0+h1)/2,s*4.4),1.1,l,1.3,.16,0,yaw,atan2(u0-u1,h1-h0))}
   }
   for(const s of [-1,1])for(const i of [0,2])bolt(u,SEAT-2.6,s*(19.6+i*2.5))
 }
 // The name of this part of the lap, on a board that hangs from the beam.
 {
   const face=mat(0xffffff,{roughness:.8,map:paint(1024,192,(c,w,h)=>{
     c.fillStyle='#f0e0bc';c.fillRect(0,0,w,h);for(let i=0;i<5;i++){c.fillStyle=i%2?'#c9a87030':'#ffffff30';c.fillRect(0,i*h/5+4,w,h/9)}
     c.fillStyle='#c23b2a';c.fillRect(0,0,w,16);c.fillRect(0,h-16,w,16)
     c.font='italic 800 124px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#26343c';c.fillText('THE WHOOPS',w/2,h/2+6)
     c.strokeStyle='#e8862a';c.lineWidth=20;c.lineJoin='round';for(const s of [-1,1])for(let i=0;i<2;i++){const x=w/2+s*(372+i*66);c.beginPath();c.moveTo(x-34,h/2+30);c.lineTo(x,h/2-28);c.lineTo(x+34,h/2+30);c.stroke()}
   })})
   for(const e of [-1,1]){const u=e*(long/2-6.1);block(tones[1],u,SEAT-2.3,0,.34,3.5,17.6,.1);add(new T.PlaneGeometry(17.2,3.2),face,...at(u+e*.19,SEAT-2.3,0),0,yaw+e*PI/2)}
 }
 // ---- The cloth: checked, longer than the table on all sides
 {
   const hang=4.6,cell=.72,U=long/2+.12,V=HALF+.12,nu=round(2*(U+hang)/cell),nv=round(2*(V+hang)/cell),pos=[],uv=[],loose=[],way=[],idx=[],CHECK=5.2
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
     const s=(i/nu*2-1)*(U+hang),t=(j/nv*2-1)*(V+hang),eu=max(0,abs(s)-U),ev=max(0,abs(t)-V),r=hypot(eu,ev),su=Math.sign(s),sv=Math.sign(t)
     // Round over the edge, then down, in folds that grow towards the hem.
     const ou=r?su*eu/r:0,ov=r?sv*ev/r:0,bend=.5,down=r<bend?bend*(1-cos(r/bend*1.4)):bend*.83+(r-bend),k=min(1,r/hang)
     const run=eu>ev?t:s,corner=min(eu,ev)>0?1:0,fold=k*(.5*sin(run*1.05+su*2+sv)+.22*sin(run*2.3+1))*(1-corner)+k*corner*(.9+.5*cos((atan2(ev,eu)-PI/4)*8))
     const out=min(r,bend)*.95+.1*r+fold+.12
     const p=at(max(-U,min(U,s))+ou*out,TOP+.1-down+(r?0:.05*sin(s*.7)*cos(t*.9)),max(-V,min(V,t))+ov*out)
     pos.push(...p);uv.push(s/CHECK,t/CHECK);loose.push(k*k);way.push(mid.dx*ou-mid.dz*ov,mid.dz*ou+mid.dx*ov)
     if(i<nu&&j<nv){const a=j*(nu+1)+i,b=a+nu+1;idx.push(a,a+1,b,a+1,b+1,b)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('loose',new T.Float32BufferAttribute(loose,1));g.setAttribute('way',new T.Float32BufferAttribute(way,2));g.setIndex(idx);g.computeVertexNormals()
   if(g.attributes.normal.getY(((nv>>1)*(nu+1))+(nu>>1))<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals()}
   const time={value:0},cloth=mat(0xffffff,{side:T.DoubleSide,roughness:.9,map:paint(256,256,(c,w,h)=>{
     c.fillStyle='#f6ead0';c.fillRect(0,0,w,h);c.fillStyle='#cf3f2ea0';c.fillRect(0,0,w/2,h);c.fillRect(0,0,w,h/2)
     // Two broad threads in every stripe.
     c.fillStyle='#ffffff16';for(const x of [w*.12,w*.32]){c.fillRect(x,0,10,h);c.fillRect(0,x,w,10)}
   })})
   cloth.onBeforeCompile=s=>{s.uniforms.time=time;s.vertexShader='uniform float time;attribute float loose;attribute vec2 way;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float gust=time*1.7+position.x*.23+position.z*.31;transformed.xz+=way*loose*(.26+.34*sin(gust)+.12*sin(gust*2.7));transformed.y+=loose*.1*sin(gust+.8);')}
   cloth.customProgramCacheKey=()=>'tablecloth'
   const o=new T.Mesh(g,cloth);o.castShadow=o.receiveShadow=true;scene.add(o)
   moving.push(t=>{time.value=t})
 }
 supper({kit,at:(u,v)=>at(u,TOP+.14,v),yaw,end:long/2})
 // ---- Bulbs below the top: a warm way through the shade
 festoon(scene,[-1,1].map(s=>[-long/2+1,-long/6,long/6,long/2-1].map(u=>at(u,TOP-1.7,s*7.6))),{gap:4.2,bulb:.62,glow:6.5,sag:.05})
 // The light they throw on the road, soft and warm.
 {
   const pool=paint(64,64,(c,w,h)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,190,104,.62)');g.addColorStop(.55,'rgba(255,170,84,.26)');g.addColorStop(1,'rgba(255,160,70,0)');c.clearRect(0,0,w,h);c.fillStyle=g;c.fillRect(0,0,w,h)}),m=new T.MeshBasicMaterial({map:pool,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55,polygonOffset:true,polygonOffsetFactor:-2})
   kit.show(kit.strip(from-4,to+4,8,(p,t)=>{const o=(t*2-1)*p.half;return [o,layout.level(p,o,0,true)+.05]},(o,d,t)=>[(d-from+4)/(to-from+8)*4,t]),m,{order:2})
 }
}

// Supper for a summer evening. `at(u,v)` is a place on the cloth; most of it stands
// near the ends and the sides, where drivers see it over the edge.
function supper({kit,at,yaw,end}){
 const {mat,add,lathe,paint,tube}=kit,V2=(x,y)=>new T.Vector2(x,y)
 const enamel=mat(0xf4ead2,{roughness:.25}),rim=mat(0x2f6f9a,{roughness:.25}),teal=mat(0x2f8a86,{roughness:.25}),lemon=mat(0xf4c63a,{roughness:.45}),leaf=mat(0x5f9440,{roughness:.6}),red=mat(0xcf3526,{roughness:.35}),wood=mat(0xb9793e,{roughness:.7}),cream=mat(0xfbf0dc,{roughness:.6}),sponge=mat(0xdca457,{roughness:.85}),jam=mat(0xb02c38,{roughness:.35}),crust=mat(0xb8702e,{roughness:.8}),dark=mat(0x4a2a1c,{roughness:.6}),mustard=mat(0xeaa826,{roughness:.35})
 const put=(g,m,u,h,v,rx=0,ry=0,rz=0)=>{const [x,y,z]=at(u,v);add(g,m,x,y+h,z,rx,yaw+ry,rz)}
 const turned=(m,u,h,v,points,k=36)=>{const [x,y,z]=at(u,v);lathe(m,points,x,y+h,z,k)}
 const pipe=(m,u,v,points,r)=>tube(m,points.map(([a,h,b])=>{const [x,y,z]=at(u+a,v+b);return [x,y+h,z]}),r,24,8)
 const plate=(u,v,r,h=0,m=teal)=>{turned(enamel,u,h,v,[[0,.06],[r*.62,.06],[r*.7,.2],[r*.96,.5],[r,.56],[r*.96,.64],[r*.66,.34],[0,.24]]);turned(m,u,h,v,[[r*.97,.5],[r*1.02,.57],[r*.97,.66]])}
 const mug=(u,v,m,a)=>{turned(m,u,0,v,[[0,.02],[1.1,.02],[1.22,.16],[1.22,2.5],[1.1,2.5],[1.08,.4],[0,.4]],28);turned(rim,u,0,v,[[1.1,2.46],[1.18,2.6],[1.28,2.5],[1.24,2.4]],28);turned(dark,u,0,v,[[1.08,1.9],[0,1.9]],24);const c=cos(a),s=sin(a);pipe(m,u,v,[[1.15*c,2.1,1.15*s],[2*c,2,2*s],[2.05*c,.9,2.05*s],[1.15*c,.6,1.15*s]],.17)}
 // The jug, with lemons round its foot.
 const jug=(u,v,m,a)=>{
   turned(m,u,0,v,[[0,.02],[1.75,.02],[1.9,.2],[2.3,1.4],[2.36,2.6],[1.95,4.1],[1.42,5.2],[1.38,5.7],[1.72,6.6],[1.58,6.6],[1.24,5.7],[1.2,5],[0,5]],40)
   turned(rim,u,0,v,[[1.56,6.52],[1.66,6.72],[1.8,6.6],[1.7,6.46]],40);turned(rim,u,0,v,[[1.72,.02],[1.96,.02],[2.0,.3],[1.9,.36]],40)
   const c=cos(a),s=sin(a);pipe(m,u,v,[[1.55*c,6.1,1.55*s],[2.9*c,6.3,2.9*s],[3.5*c,4.6,3.5*s],[2.2*c,2.4,2.2*s]],.24)
   const lip=new T.SphereGeometry(.85,20,10,0,2*PI,PI/2,PI/2).scale(1.3,.95,.8);put(lip,m,u-1.45*c,6.62,v-1.45*s,0,-a+PI)
 }
 const citrus=(u,v,h=0,a=0)=>{const g=new T.LatheGeometry([[0,-1.12],[.16,-1.06],[.3,-.86],[.66,-.56],[.8,0],[.66,.56],[.3,.86],[.16,1.06],[0,1.12]].map(p=>V2(...p)),24).rotateZ(PI/2);put(g,lemon,u,h+.78,v,0,a)}
 // Watermelon: a rind outside, flesh with seeds on both cut sides.
 const flesh=mat(0xffffff,{roughness:.5,map:paint(256,256,(c,w,h)=>{
   c.fillStyle='#4f8a3a';c.fillRect(0,0,w,h);const ring=(r,f)=>{c.fillStyle=f;c.beginPath();c.arc(128,128,r,0,7);c.fill()};ring(121,'#e4edb4');ring(110,'#ee8a72');ring(103,'#e2463a');ring(62,'#ea574a')
   for(const [n,r] of [[13,84],[8,52]])for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI+r;c.save();c.translate(128+cos(a)*r,128+sin(a)*r);c.rotate(a);c.fillStyle='#3a1c18';c.beginPath();c.ellipse(0,0,8,4.4,0,0,7);c.fill();c.restore()}
 })}),rind=mat(0xffffff,{roughness:.4,map:paint(256,128,(c,w,h)=>{c.fillStyle='#6fae4a';c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.strokeStyle='#2f6a35';c.lineWidth=12;c.lineJoin='round';c.beginPath();for(let y=-4;y<=h+4;y+=6)c.lineTo((i+.5)*w/8+3.6*sin(y*.21+i*2),y);c.stroke()}})})
 const wedge=(u,v,R,a,lean=0,wide=.92)=>{
   // Lies on its rind, the point of the wedge up.
   const m4=new T.Matrix4().makeRotationFromEuler(new T.Euler(lean,yaw+a,0,'YXZ')),[x,y,z]=at(u,v),place=(g,m)=>{g.applyMatrix4(m4);add(g,m,x,y+R*.98,z)}
   const shell=new T.SphereGeometry(R,26,40,-wide/2,wide);{const uv=shell.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,.02+uv.getX(i)*.24)}
   // The seam of the sphere stands upright: turn the poles sideways.
   place(shell.rotateX(-PI/2).rotateY(PI/2).rotateX(0).applyMatrix4(new T.Matrix4().makeRotationX(PI/2*0)),rind)
   for(const s of [-1,1]){const g=new T.CircleGeometry(R*.995,30,0,PI);place(g,flesh)}
 }
 const half=(u,v,R,tip,a)=>{const e=new T.Euler(tip,yaw+a,0,'YXZ'),m4=new T.Matrix4().makeRotationFromEuler(e),[x,y,z]=at(u,v),lift=R*.97
   add(new T.SphereGeometry(R,40,20,0,2*PI,PI/2,PI/2).applyMatrix4(m4),rind,x,y+lift,z);add(new T.CircleGeometry(R,44).rotateX(-PI/2).applyMatrix4(m4),flesh,x,y+lift,z)}
 // A slice: a flat piece of the round, point up.
 const slice=(u,v,R,a,lean)=>{const [x,y,z]=at(u,v),m4=new T.Matrix4().makeRotationFromEuler(new T.Euler(lean,yaw+a,0,'YXZ')),A=.62,thick=1.1
   const pie=(k,flip)=>{const g=new T.CircleGeometry(R,20,-PI/2-A,2*A);if(flip)g.rotateY(PI);return g.translate(0,R,k)}
   for(const [k,f] of [[thick/2,false],[-thick/2,true]])add(pie(k,f).applyMatrix4(m4),flesh,x,y+.05,z)
   const edge=new T.CylinderGeometry(R,R,thick,20,1,true,-A,2*A).rotateX(-PI/2).rotateZ(PI);add(edge.translate(0,R,0).applyMatrix4(m4),leaf,x,y+.05,z)
   for(const s of [-1,1]){const g=new T.PlaneGeometry(thick,R).rotateY(s*PI/2).translate(0,-R/2,0).rotateZ(s*A).translate(0,R,0);add(g.applyMatrix4(m4),red,x,y+.05,z)}
 }
 // Cake on a stand, three layers and berries.
 const cake=(u,v)=>{
   turned(teal,u,0,v,[[0,.02],[2.1,.02],[2,.3],[.7,.6],[.5,1.3],[.7,2.1],[1.6,2.4],[4,2.5],[4.15,2.7],[4.05,2.9],[0,2.9]],44)
   let h=2.9;for(let i=0;i<3;i++){turned(sponge,u,h,v,[[0,0],[2.95,0],[3.05,.12],[3.05,.78],[2.95,.9],[0,.9]],44);h+=.9;const m=i<2?jam:cream;turned(m,u,h-.06,v,i<2?[[0,0],[3.1,0],[3.2,.12],[3.1,.26],[0,.26]]:[[2.9,-.7],[3.2,-.4],[3.22,.1],[3,.36],[0,.42]],44);h+=.2}
   // Icing runs down the side here and there.
   for(let i=0;i<11;i++){const a=i/11*2*PI,l=.5+.55*((i*.618)%1),x=u+cos(a)*3.12,z=v+sin(a)*3.12;put(new T.CapsuleGeometry(.24,l,4,10),cream,x,h-.45-l/2,z)}
   for(let i=0;i<8;i++){const a=i/8*2*PI,r=i?2.1:2.1;put(new T.ConeGeometry(.46,.9,16).rotateX(PI),red,u+cos(a)*r,h+.62,v+sin(a)*r);put(new T.SphereGeometry(.46,16,8,0,2*PI,0,PI/2).scale(1,.45,1),red,u+cos(a)*r,h+1.06,v+sin(a)*r);for(let k=0;k<4;k++)put(new T.ConeGeometry(.1,.5,5).rotateZ(1.2).translate(.22,0,0),leaf,u+cos(a)*r,h+1.26,v+sin(a)*r,0,k*PI/2)}
 }
 const squeeze=(u,v,m,lean=0,a=0)=>{const g=new T.LatheGeometry([[0,0],[1,0],[1.12,.15],[1.12,3.3],[1,3.9],[.62,4.4],[.6,4.5]].map(p=>V2(...p)),30),cap=new T.LatheGeometry([[.72,4.4],[.72,4.9],[.5,5.1],[.16,6.3],[0,6.3]].map(p=>V2(...p)),24),band=new T.LatheGeometry([[1.14,1.1],[1.16,1.14],[1.16,2.7],[1.14,2.74]].map(p=>V2(...p)),30);for(const [q,k] of [[g,m],[cap,m],[band,enamel]])put(q,k,u,0,v,0,a,lean)}
 const loaf=(u,v,a)=>{const g=new T.CapsuleGeometry(1.5,4.6,10,28).rotateZ(PI/2).scale(1,.86,1);put(g,crust,u,1.7,v,0,a);for(let i=-2;i<=2;i++){const o=i*1.15;put(new T.TorusGeometry(1.5,.16,6,16,PI*.7).rotateZ(PI*.15).rotateY(PI/2-.5).scale(1,.86,1).translate(o,0,0),sponge,u,1.74,v,0,a)}
   put(new T.BoxGeometry(9.4,.5,4.6),wood,u,.25,v,0,a)}
 const bowl=(u,v)=>{turned(teal,u,0,v,[[0,.02],[1.5,.02],[1.6,.3],[3,1.6],[3.5,2.9],[3.62,3],[3.5,3.12],[3.3,2.9],[2.6,1.7],[0,.9]],40);for(const [a,r,h,m] of [[0,1.7,2.4,red],[1.3,1.8,2.4,leaf],[2.6,1.7,2.45,red],[3.9,1.8,2.4,mustard],[5.2,1.7,2.4,red],[.6,.3,3.5,leaf]]){const x=u+cos(a)*r,z=v+sin(a)*r;put(new T.LatheGeometry(new T.SplineCurve([[0,-.72],[.34,-.86],[.84,-.6],[1.06,.05],[.88,.66],[.42,.86],[0,.62]].map(p=>V2(...p))).getPoints(26),30),m,x,h+.75,z,.15,a);put(new T.CylinderGeometry(.06,.08,.6,6),dark,x,h+1.6,z,.2,a)}}

 const E=end-3
 // Towards the driver, left to right.
 half(-E+1,8.4,3.6,-.0+.0,0);slice(-E+2,3.6,4.4,PI/2+.12,-.16);slice(-E+3.8,2.4,4.4,PI/2-.1,-.16);jug(-E+1.4,-3.4,enamel,-2.2);mug(-E+.8,-7.4,teal,2.3);mug(-E+.6,-10.6,enamel,1);citrus(-E+.2,.4,0,.6);citrus(-E+3.6,-.8,0,2)
 // Along the sides.
 cake(-8,8.6);cake(9,-8.4);bowl(-7,-8.6);loaf(7,8.6,.12);squeeze(-1.6,10.4,red);squeeze(-.2,8,mustard,.0);squeeze(2,-10.6,red);squeeze(-.8,-9.6,mustard)
 for(const [u,v,n] of [[-13.2,-10.2,1],[-13.4,9.9,1],[14.4,9.9,1],[15.4,-9.8,4]])for(let i=0;i<n;i++)plate(u+.12*i,v,2.8,i*.34)
 for(const [u,v,a] of [[-13.2,-10.2,.5],[-13.4,9.9,-.4]])for(const k of [0,1]){const g=new T.CylinderGeometry(1.9,1.9,.42,3,1);put(g,crust,u,.62+k*.95,v,0,a);put(new T.CylinderGeometry(1.96,1.96,.24,3,1),k?leaf:red,u,.96+k*.5,v,0,a)}
 // The far end, as seen when you look back or arrive over the lawn.
 half(E-1,-4,3.8,0,0);slice(E-2,3,4.4,PI/2,.16);jug(E-2,8.2,enamel,1);mug(E-1.4,5.2,teal,-1);citrus(E-3,.2,0,1);citrus(E-1,-9,0,2.4)
}

// ---- Washing over the climb to the Mound --------------------------------------------------
// One picture holds every piece, side by side: how wide and long it is, how it is drawn.
const CREAM='#f3e6cb',RED='#c8402f',BLUE='#2f6f8f',GOLD='#eab03a',GREEN='#3f8a7c',ORANGE='#d9622b'
const hem=(c,w,h)=>{c.strokeStyle='#00000024';c.lineWidth=3;for(const d of [7,h-11]){c.beginPath();c.moveTo(0,d);c.lineTo(w,d);c.stroke()}}
const rows=(ground,ink,list)=>(c,w,h)=>{c.fillStyle=ground;c.fillRect(0,0,w,h);c.fillStyle=ink;for(const [y,k] of list)c.fillRect(0,y*h,w,k*h);hem(c,w,h)}
const strips=(ground,ink,n)=>(c,w,h)=>{c.fillStyle=ground;c.fillRect(0,0,w,h);c.fillStyle=ink;for(let i=0;i<n;i++)c.fillRect((i+.25)*w/n,0,w/n/2,h);hem(c,w,h)}
const dots=(ground,ink)=>(c,w,h)=>{c.fillStyle=ground;c.fillRect(0,0,w,h);c.fillStyle=ink;for(let i=0;i<6;i++)for(let j=0;j<5;j++){c.beginPath();c.arc((i+.25+(j%2)*.5)*w/6,(j+.5)*h/5,w*.036,0,7);c.fill()}hem(c,w,h)}
// Shirts are pegged by the hem, so they hang upside down. A driver reads the
// number all the same: it is printed the other way up.
const shirt=(color,trim,number)=>(c,w,h)=>{
 c.save();c.translate(w,h);c.rotate(PI)
 const p=new Path2D();p.moveTo(w*.34,h*.02);p.quadraticCurveTo(w*.5,h*.15,w*.66,h*.02);p.lineTo(w*.8,h*.06);p.lineTo(w*.99,h*.34);p.lineTo(w*.83,h*.44);p.lineTo(w*.77,h*.34);p.lineTo(w*.78,h);p.lineTo(w*.22,h);p.lineTo(w*.23,h*.34);p.lineTo(w*.17,h*.44);p.lineTo(w*.01,h*.34);p.lineTo(w*.2,h*.06);p.closePath()
 c.fillStyle=color;c.fill(p);c.save();c.clip(p);c.strokeStyle='#0000002c';c.lineWidth=5;for(const s of [0,1]){c.beginPath();c.moveTo(w*(s?.77:.23),h*.36);c.quadraticCurveTo(w*(s?.82:.18),h*.2,w*(s?.78:.22),h*.05);c.stroke()}
 c.strokeStyle=trim;c.lineWidth=11;c.beginPath();c.moveTo(w*.33,h*.02);c.quadraticCurveTo(w*.5,h*.17,w*.67,h*.02);c.stroke();c.fillStyle=trim;c.fillRect(0,h*.95,w,h*.03);c.restore();c.restore()
 c.fillStyle=trim;c.font=`italic 800 ${h*.44}px B, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(number,w/2,h*.36)
}
const sock=(color,trim)=>(c,w,h)=>{
 const p=new Path2D();p.moveTo(w*.22,0);p.lineTo(w*.66,0);p.lineTo(w*.66,h*.55);p.quadraticCurveTo(w*.68,h*.66,w*.86,h*.76);p.quadraticCurveTo(w*1.03,h*.9,w*.82,h*.98);p.quadraticCurveTo(w*.7,h*1.01,w*.55,h*.93);p.lineTo(w*.3,h*.78);p.quadraticCurveTo(w*.2,h*.7,w*.22,h*.55);p.closePath()
 c.fillStyle=color;c.fill(p);c.save();c.clip(p);c.fillStyle=trim;c.fillRect(0,0,w,h*.08);c.fillRect(0,h*.14,w,h*.05);c.beginPath();c.arc(w*.88,h*.93,w*.26,0,7);c.arc(w*.2,h*.72,w*.17,0,7);c.fill();c.restore()
}
const wardrobe={
 sheet:{w:15,h:10.6,draw:rows(CREAM,BLUE,[[.06,.05],[.14,.02],[.78,.03],[.84,.08]])},
 dotted:{w:13,h:10.2,draw:dots(GREEN,CREAM)},
 towel:{w:7,h:10.8,draw:strips(CREAM,ORANGE,4)},
 beach:{w:7.4,h:11,draw:rows(GOLD,RED,[[.08,.1],[.26,.1],[.62,.1],[.8,.1]])},
 blue:{w:6.6,h:9.4,draw:strips(BLUE,CREAM,3)},
 seven:{w:9.4,h:9.8,cut:true,draw:shirt(ORANGE,CREAM,'07')},
 two:{w:9.4,h:9.8,cut:true,draw:shirt('#26343c',GOLD,'23')},
 eight:{w:9,h:9.6,cut:true,draw:shirt(CREAM,RED,'88')},
 sock:{w:3.4,h:5.4,cut:true,sock:true,draw:sock(GOLD,RED)},
 other:{w:3.4,h:5.4,cut:true,sock:true,draw:sock(BLUE,CREAM)}
}
// [distance, lowest place of the line over the road, what hangs on it from left to right].
const lines=[
 [409,19.6,['towel','seven','sock','sock','beach']],
 [420,19.8,['other','sheet','eight','blue','other']],
 [431,19.4,['two','dotted','sock','towel']]
]
export function washing({kit,scene,layout,terrain,time}){
 const {paint,mat,wooden,rod,claim}=kit,PX=34,names=Object.keys(wardrobe),wide=names.reduce((n,k)=>n+wardrobe[k].w*PX+8,8),tall=11*PX+8
 const map=paint(2048,256,(c,W,H)=>{
   c.clearRect(0,0,W,H);c.scale(W/wide,H/tall);let x=4
   for(const k of names){const p=wardrobe[k];c.save();c.translate(x,2);if(!p.cut){c.beginPath();c.rect(-2,0,p.w*PX+4,p.h*PX);c.clip()}p.draw(c,p.w*PX,p.h*PX);c.restore();p.x=x;x+=p.w*PX+8}
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const post=wooden(0x7d5a33),white=mat(0xe9e2d2,{roughness:.8}),peg=mat(0xd9a560,{roughness:.75}),cloths=[],REACH=14.6
 for(const [d,over,list] of lines){
   const q=layout.beside(d),base=q.y,SAG=1.7,ends=[-1,1].map(s=>{const v=layout.beside(d,s*REACH);return [v.x,base+over+SAG,v.z]}),[a,b]=ends
   const ux=(b[0]-a[0])/(2*REACH),uz=(b[2]-a[2])/(2*REACH),ox=-uz,oz=ux,L=2*REACH,lineAt=u=>base+over+SAG*(2*u/L-1)**2
   const place=u=>[a[0]+ux*u,lineAt(u),a[2]+uz*u]
   // Posts with a cross arm, and a guy rope to a peg.
   for(const s of [-1,1]){
     const [x,y,z]=ends[(s+1)/2],foot=terrain(x,z);claim(x,z,1.6)
     const yaw=atan2(-uz,ux);kit.box(post,x+ux*s*.4,(foot-.6+y+1.2)/2,z+uz*s*.4,.95,y+1.8-foot,.95,.14,0,yaw)
     kit.box(post,x+ux*s*.4,y+.25,z+uz*s*.4,1.15,.6,5.4,.12,0,yaw)
     const X=x+ux*s*6.5,Z=z+uz*s*6.5,G=terrain(X,Z);rod(white,[x+ux*s*.8,y-.4,z+uz*s*.8],[X,G+.3,Z],.07,.07,5);rod(post,[X+ux*s*.3,G+.8,Z+uz*s*.3],[X-ux*s*.3,G-.6,Z-uz*s*.3],.2,.16,8)
   }
   kit.tube(white,Array.from({length:13},(_,i)=>place(i/12*L)),.11,40,6)
   const full=list.reduce((n,k)=>n+wardrobe[k].w,0),margin=1.2,gap=(L-2*margin-full)/(list.length-1)
   let u=margin
   list.forEach((name,k)=>{
     const p=wardrobe[name],g=new T.PlaneGeometry(p.w,p.h,p.sock?5:16,p.sock?6:12),at=g.attributes.position,uv=g.attributes.uv,hang=new Float32Array(at.count),way=new Float32Array(at.count*2),pins=p.sock?[.44]:p.w>9.5?[.03,.36,.67,.97]:[.05,.5,.95].map(t=>p.cut?.24+t*.52:t)
     for(let i=0;i<at.count;i++){
       const s=uv.getX(i),v=1-uv.getY(i),U=u+s*p.w,drop=v*p.h
       // It dips between its pegs, and folds run down from them.
       let dip=1;for(let j=1;j<pins.length;j++)if(s>=pins[j-1]&&s<=pins[j]){const t=(s-pins[j-1])/(pins[j]-pins[j-1]);dip=4*t*(1-t)}
       const slack=p.sock?0:.42*dip*(1-v)**2,fold=(p.sock?.12:.34)*(.3+.7*v)*sin(s*PI*3.2+k*1.9+d)+.16*v*sin(s*15+k)
       at.setXYZ(i,a[0]+ux*U+ox*fold,lineAt(U)-.08-drop-slack,a[2]+uz*U+oz*fold);hang[i]=drop;way[i*2]=ox;way[i*2+1]=oz
       uv.setXY(i,(p.x+s*p.w*PX)/wide,1-(2+v*(p.h*PX-2)+1)/tall)
     }
     g.computeVertexNormals();g.setAttribute('hang',new T.BufferAttribute(hang,1));g.setAttribute('way',new T.BufferAttribute(way,2));cloths.push(g)
     for(const s of pins){const [x,y,z]=place(u+s*p.w);kit.box(peg,x,y-.05,z,.34,1.35,.5,.08,0,atan2(-uz,ux))}
     u+=p.w+gap
   })
 }
 const cloth=mat(0xffffff,{map,alphaTest:.5,side:T.DoubleSide,roughness:.92,envMapIntensity:.7})
 cloth.onBeforeCompile=s=>{
   s.uniforms.time=time
   s.vertexShader='uniform float time;attribute float hang;attribute vec2 way;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float run=dot(position.xz,vec2(way.y,-way.x)),gust=.6+.4*sin(time*.47+position.x*.05);
    transformed.xz+=way*gust*hang*(.1+.13*sin(time*1.5+run*.16+position.x*.1)+.035*sin(time*3.8+run*.9-hang*.4));
    transformed.y+=gust*hang*.02*(1.+sin(time*1.5+run*.16+position.x*.1));`)
   // The low sun shines through thin cotton.
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.22,.15,.1);')
 }
 cloth.customProgramCacheKey=()=>'supercross-washing'
 const o=new T.Mesh(mergeGeometries(cloths),cloth);o.castShadow=o.receiveShadow=true;o.geometry.computeBoundingSphere();o.geometry.boundingSphere.radius+=3;scene.add(o)
}
