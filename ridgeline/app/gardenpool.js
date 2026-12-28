// The big moment of Backyard Supercross: a paddling pool behind the lip of the Mound,
// and the water slide that cars land on. Shapes of the road are in gardenprix.js.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {puffs} from './trackkit.js'
import {stand,whenScanned} from './scans.js'
const {abs,min,max,sin,cos,PI,floor,hypot,atan2,exp,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const CORAL='#e8583e',CREAM='#fff1d8'
export function splash({kit,scene,layout,terrain,pool,slide,moving}){
 const {paint,mat,strip,show,road,add,rod,box,tube,claim,rand,wooden}=kit,{beside,level}=layout
 const wide=(p,t,more=0)=>-p.left-more+t*(p.left+p.right+2*more),lip=pool.from-3,end=slide.to
 // ---- The liner of the pool, over the lip and up the far side
 const liner=mat(0xffffff,{roughness:.32,map:paint(512,512,(c,w,h)=>{
   c.fillStyle='#2aa3c9';c.fillRect(0,0,w,h)
   // Soft scales, as printed on the floor of a paddling pool.
   for(let j=0;j<9;j++)for(let i=-1;i<9;i++){const x=(i+(j%2)/2)*w/8+w/16,y=j*h/8;c.fillStyle=(i+j)%3?'#36b2d6':'#2497be';c.beginPath();c.arc(x,y,w/15.4,0,PI);c.fill()}
 })})
 const bands=mat(0xffffff,{roughness:.34,map:paint(1024,64,(c,w,h)=>{for(let i=0;i<16;i++){c.fillStyle=i%2?CREAM:CORAL;c.fillRect(i*w/16,0,w/16,h)}c.fillStyle='#ffffff30';c.fillRect(0,8,w,6);c.fillStyle='#7a201018';c.fillRect(0,h-10,w,10)})})
 show(strip(lip+1.6,slide.from+.6,16,(p,t)=>{const o=wide(p,t,.3);return [o,road(p,clamp(o,-p.left,p.right),.05)]},(o,d)=>[o/9,d/9]),liner,{cut:false})
 // Its rim, laid flat over both edges.
 for(const [a,b] of [[lip+.4,lip+2],[slide.from-.9,slide.from+.9]])show(strip(a,b,16,(p,t)=>{const o=wide(p,t,.3);return [o,road(p,clamp(o,-p.left,p.right),.09)]},(o,d,t)=>[t,(d-a)/(b-a)]),bands,{cut:false})
 // ---- Water
 const ripple=paint(512,512,(c,w,h)=>{
   c.clearRect(0,0,w,h);c.fillStyle='#8fe3f01c';c.fillRect(0,0,w,h);c.lineCap='round'
   // A net of light, the same on every edge.
   const N=5,n=v=>(v%N+N)%N,at=(i,j)=>{const a=n(i)*37+n(j)*91;return [(i+.5+.34*sin(a)+.5*(n(j)%2))*w/N,(j+.5+.3*cos(a*1.7))*h/N]}
   for(const [k,color] of [[20,'#ffffff12'],[10,'#ffffff1c'],[3.5,'#ffffff4c']]){c.lineWidth=k;c.strokeStyle=color;for(let i=-1;i<=N;i++)for(let j=-1;j<=N;j++){const [x,y]=at(i,j);for(const [u,v] of [at(i+1,j),at(i,j+1)]){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+(u-x)*.3+22*sin(n(i)*3+n(j)),y+(v-y)*.3+22*cos(n(j)*5+n(i)),x+(u-x)*.7-16*cos(n(i)*2+n(j)*7),y+(v-y)*.7+20*sin(n(i)*4),u,v);c.stroke()}}}
 })
 const water=mat(0x4fc6e4,{roughness:.08,metalness:0,transparent:true,opacity:.62,depthWrite:false,envMapIntensity:1.3}),net=mat(0xffffff,{map:ripple,transparent:true,depthWrite:false,roughness:.3,polygonOffset:true,polygonOffsetFactor:-1})
 const sheet=over=>strip(pool.from-1.4,pool.to+.9,18,(p,t)=>[wide(p,t,.2),pool.level+over],(o,d)=>[o/11,d/11])
 show(sheet(0),water,{order:1,cut:false}).receiveShadow=false;show(sheet(.03),net,{order:2,cut:false}).receiveShadow=false
 // ---- The slide: a long sheet of vinyl, wet all over
 const vinyl=mat(0xffffff,{roughness:.36,envMapIntensity:.8,map:paint(1024,512,(c,w,h)=>{
   c.fillStyle='#f0a92a';c.fillRect(0,0,w,h)
   // Coral borders, seams between the lanes and an arrow in each.
   for(const x of [0,w-92]){c.fillStyle=CORAL;c.fillRect(x,0,92,h)}
   for(const x of [92,w-104]){c.fillStyle=CREAM;c.fillRect(x,0,12,h)}
   for(const u of [.3,.7]){c.fillStyle='#d98e18';c.fillRect(u*w-4,0,8,h);c.fillStyle='#ffd06a';c.fillRect(u*w+4,0,4,h)}
   c.strokeStyle=CREAM;c.lineWidth=40;c.lineJoin='round';for(const u of [.195,.5,.805]){const x=u*w,y=h*.62;c.beginPath();c.moveTo(x-74,y);c.lineTo(x,y-104);c.lineTo(x+74,y);c.stroke()}
   c.fillStyle='#c97e1230';c.fillRect(0,0,w,10)
 })})
 show(strip(slide.from+.5,end,20,(p,t)=>{const o=wide(p,t,.3);return [o,road(p,clamp(o,-p.left,p.right),.055)]},(o,d,t)=>[t,(d-slide.from)/9]),vinyl,{cut:false})
 // Water runs down it in long, thin tongues.
 const run=paint(512,1024,(c,w,h)=>{
   c.clearRect(0,0,w,h)
   for(let i=0;i<150;i++){const x=rand()*w,y0=rand()*h,long=90+rand()*260,k=1.5+rand()*4,bow=rand()*22-11;for(const y of [y0-h,y0]){c.fillStyle=i%3?'#ffffff4c':'#eafcff90';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+bow+k,y+long*.6,x+bow*.6,y+long);c.quadraticCurveTo(x+bow-k,y+long*.6,x,y);c.fill()}}
 }),film=mat(0xffffff,{map:run,transparent:true,depthWrite:false,roughness:.3,opacity:.75,polygonOffset:true,polygonOffsetFactor:-1})
 show(strip(slide.from+.8,end-.2,20,(p,t)=>{const o=wide(p,t,-.3);return [o,road(p,o,.085)]},(o,d)=>[o/16,d/22]),film,{order:1,cut:false}).receiveShadow=false
 // ---- Tubes full of air along both sides instead of the foam blocks
 const calm=(d,s)=>{let y=0;for(let k=-3;k<=3;k++){const p=beside(d+k*1.1).p;y+=level(p,s>0?p.right:-p.left)}return y/7}
 const skinOf=p=>p,R=1.05,top=[]
 for(const s of [-1,1]){
   const heights=new Map(),y=p=>{if(!heights.has(p.i))heights.set(p.i,max(calm(p.distance,s),level(p,s>0?p.right:-p.left)-.4));return heights.get(p.i)}
   for(const [r,h,out] of [[R,.8,.95],[.72,2.25,1.15]]){
     const g=strip(lip-.4,end+1,14,(p,t)=>{const a=-t*2*PI*s;return [s*((s>0?p.right:p.left)+out+cos(a)*r),y(p)+h+sin(a)*r]},(o,d)=>[d/30,.5])
     g.computeVertexNormals();show(g,bands,{cast:true})
     for(const d of [lip-.4,end+1]){const {p}=beside(d),q=beside(d,s*((s>0?p.right:p.left)+out)),cap=new T.SphereGeometry(r,22,14);add(cap,kit.coral??=mat(0xe8583e,{roughness:.36}),q.x,y(p)+h,q.z)}
   }
 }
 // ---- An arch full of air over the landing, held by ropes
 {
   const d=slide.from+2.6,q=beside(d),{p}=q,half=max(p.left,p.right)+3.1,foot=min(...[-1,1].map(s=>{const a=beside(d,s*half);return terrain(a.x,a.z)})),base=level(p,0),H=base+12.4-foot,r=1.35
   const pts=[];const corner=5
   pts.push([-half,0],[-half,H*.5]);for(let i=0;i<=8;i++){const a=PI-i/8*PI/2;pts.push([-half+corner+corner*cos(a),H-corner+corner*sin(a)])}for(let i=0;i<=8;i++){const a=PI/2-i/8*PI/2;pts.push([half-corner+corner*cos(a),H-corner+corner*sin(a)])}pts.push([half,H*.5],[half,0])
   const path=new T.CatmullRomCurve3(pts.map(([u,v])=>new T.Vector3(u,v,0)),false,'centripetal'),long=path.getLength(),rows=150,g=new T.TubeGeometry(path,rows,r,18),P=g.attributes.position,uv=g.attributes.uv,frame=new T.Vector3()
   // Pinched where one color is welded to the next.
   for(let i=0;i<=rows;i++){path.getPointAt(i/rows,frame);const u=i/rows*long/3.7,k=1-.16*exp(-((((u+.5)%1-.5)/.07)**2));for(let j=0;j<=18;j++){const n=i*19+j;P.setXYZ(n,frame.x+(P.getX(n)-frame.x)*k,frame.y+(P.getY(n)-frame.y)*k,P.getZ(n)*k);uv.setXY(n,u/16,.5)}}
   g.computeVertexNormals()
   const arch=new T.Mesh(g,bands);arch.position.set(q.x,foot-.3,q.z);arch.rotation.y=q.turn;arch.castShadow=true;scene.add(arch)
   const face=mat(0xffffff,{roughness:.6,map:paint(1536,256,(c,w,h)=>{
     c.fillStyle='#1c6f8c';c.fillRect(0,0,w,h);c.fillStyle=CREAM;c.fillRect(0,14,w,10);c.fillRect(0,h-24,w,10)
     c.textAlign='center';c.textBaseline='middle';c.fillStyle=CREAM;c.font='italic 800 176px B, sans-serif';c.fillText('SPLASHDOWN',w/2,h/2+8,w-330)
     // A drop on either side.
     for(const x of [92,w-92]){c.fillStyle='#8fe3f0';c.beginPath();c.moveTo(x,48);c.bezierCurveTo(x+22,96,x+50,122,x+50,154);c.arc(x,154,50,0,PI);c.bezierCurveTo(x-50,122,x-22,96,x,48);c.fill();c.strokeStyle='#ffffffa0';c.lineWidth=9;c.beginPath();c.arc(x,154,32,PI*.55,PI*.95);c.stroke()}
   })})
   const Y=foot+H-.3,at=(u,v)=>[q.x-q.dz*u+q.dx*v,q.z+q.dx*u+q.dz*v],white=mat(0xe9e0cc,{roughness:.9})
   for(const s of [-1,1]){const [x,z]=at(0,s*(r+.12));add(new T.PlaneGeometry(17,2.85),face,x,Y,z,0,q.turn+(s>0?PI:0))}
   for(const s of [-1,1]){const [x,z]=at(s*half,0);claim(x,z,2.4);box(kit.coral,x,foot+.35,z,4,.9,4,.4,0,q.turn);for(const k of [-1,1]){const [X,Z]=at(s*(half+2.4),k*8);rod(white,[x,foot+H*.66,z],[X,terrain(X,Z),Z],.07,.07,6);claim(X,Z,.8)}}
   arch.matrixAutoUpdate=true
   moving.push((t,dt,x,z)=>{if(hypot(x-q.x,z-q.z)<110)arch.rotation.z=.008*sin(t*1.3)+.004*sin(t*2.9)})
 }
 // ---- Water over the slide: jets from a hose on each side, in arcs
 const jets=[],drops=[]
 {
   const hose=mat(0x2f7d5a,{roughness:.5}),brass=mat(0xd9a63f,{roughness:.35,metalness:.55}),list=[[480,-1],[486,1],[492,-1],[498,1]],lines={'-1':[],1:[]}
   for(const [d,s] of list){
     const {p}=beside(d),wall=s>0?p.right:p.left,far=s>0?p.left:p.right,a=beside(d,s*(wall+3.2)),b=beside(d+1.2,-s*(far+2.6)),y0=max(terrain(a.x,a.z),level(p,s*wall)-.6)+1.9,y1=level(p,-s*far)-.2,high=8.4
     rod(brass,[a.x,y0-1.9,a.z],[a.x,y0-.1,a.z],.24,.2,12);rod(brass,[a.x,y0-.3,a.z],[a.x+(b.x-a.x)*.035,y0+.75,a.z+(b.z-a.z)*.035],.3,.17,14);box(brass,a.x,y0-1.8,a.z,1.4,.3,1.4,.08);claim(a.x,a.z,1.2)
     const at=u=>[a.x+(b.x-a.x)*u,y0+.6+(y1-y0-.6)*u+high*4*u*(1-u)*.72,a.z+(b.z-a.z)*u]
     const curve=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>new T.Vector3(...at(.03+i/12*.97)))),g=new T.TubeGeometry(curve,40,1,7),P=g.attributes.position,uv=g.attributes.uv,mid=new T.Vector3()
     // Thin at the nozzle, ragged and wide where it comes down.
     for(let i=0;i<=40;i++){curve.getPointAt(i/40,mid);const k=.1+.3*(i/40)**1.5;for(let j=0;j<=7;j++){const n=i*8+j;P.setXYZ(n,mid.x+(P.getX(n)-mid.x)*k,mid.y+(P.getY(n)-mid.y)*k,mid.z+(P.getZ(n)-mid.z)*k);uv.setXY(n,j/7,i/40*3)}}
     jets.push(g);drops.push(at);lines[s].push([a.x,terrain(a.x,a.z)+.25,a.z])
   }
   for(const s of [-1,1])tube(hose,lines[s].flatMap((p,i,l)=>i?[[(p[0]+l[i-1][0])/2,terrain((p[0]+l[i-1][0])/2,(p[2]+l[i-1][2])/2+s*1.4)+.25,(p[2]+l[i-1][2])/2+s*1.4],p]:[p]),.26,40,8)
 }
 const streak=paint(64,512,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#d8f6ff50';c.fillRect(0,0,w,h);for(let i=0;i<90;i++){const x=rand()*w,y0=rand()*h,l=30+rand()*110;for(const y of [y0,y0-h]){c.fillStyle=i%2?'#ffffffb0':'#ffffff60';c.fillRect(x,y,1.5+rand()*4,l)}}})
 const stream=mat(0xe8fbff,{map:streak,transparent:true,depthWrite:false,roughness:.2,side:T.DoubleSide}),wet=new T.Mesh(mergeGeometries(jets),stream);wet.renderOrder=3;scene.add(wet)
 const DROPS=360,where=new Float32Array(DROPS*3),spots=new T.BufferAttribute(where,3),rain=new T.BufferGeometry();rain.setAttribute('position',spots)
 const bead=new T.PointsMaterial({color:0xf2fcff,size:.2,transparent:true,opacity:.75,depthWrite:false});bead.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=smoothstep(.5,.2,length(gl_PointCoord-.5));')}
 const spray=new T.Points(rain,bead);spray.frustumCulled=false;scene.add(spray)
 // A rainbow stands in the mist.
 const q=beside(slide.to-3),bow=new T.Mesh(new T.RingGeometry(12.6,15.6,72,1,0,PI),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{k:{value:0}},
   vertexShader:'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 at;uniform float k;void main(){float r=(length(at)-12.6)/3.,h=(1.-r)*.78;vec3 c=clamp(abs(fract(h+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);c=mix(vec3(1.),c,.72);float a=smoothstep(0.,.28,r)*smoothstep(1.,.72,r)*smoothstep(.5,6.,at.y)*k;gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}'}))
 bow.position.set(q.x,q.y-.6,q.z);bow.rotation.y=q.turn;bow.renderOrder=4;scene.add(bow)
 // ---- Ducks on the water. They make way for a car.
 const flock=[[461.5,-10.4,2.3,.4],[464.6,-10,3.1,2],[468.4,-10.6,2.2,3.6],[462.6,10.3,2.8,5],[466,10.6,2.1,1.2],[469,10,2.6,2.8]].map(([d,o,s,a])=>{const v=beside(d,o);return {x:v.x,z:v.z,s,a,u:0,w:0}}),teams=[]
 whenScanned(()=>{for(const mesh of stand(scene,'duck',flock.map(f=>({x:f.x,y:pool.level-.12*f.s,z:f.z,s:f.s,a:f.a})))){const m=new T.Matrix4();mesh.userData.rest=flock.map((_,i)=>{mesh.getMatrixAt(i,m);return m.clone()});mesh.frustumCulled=false;mesh.castShadow=true;teams.push(mesh)}})
 const burst=puffs({scene,paint})(44,{color:0xeafaff,opacity:.8}),bits=Array.from({length:44},()=>({t:9,x:0,y:0,z:0,u:0,v:0,w:0,s:1}))
 let next=0,lastX=0,lastZ=0,owed=0
 const mid=beside((pool.from+slide.to)/2),m4=new T.Matrix4(),p0=beside(pool.from).p
 moving.push((t,dt,x,z,y=0)=>{
   const near=hypot(x-mid.x,z-mid.z)<120;wet.visible=spray.visible=bow.visible=near;for(const o of teams)o.visible=near
   burst.mesh.visible=near;if(!near){lastX=x;lastZ=z;return}
   ripple.offset.set(.03*sin(t*.5),t*.035);run.offset.y=t*.55;streak.offset.y=-t*1.7
   for(let i=0;i<DROPS;i++){const at=drops[i%drops.length],u=(t*.62+i*.6180339)%1,[a,b,c]=at(u),k=u*.9;where[i*3]=a+k*sin(i*12.9);where[i*3+1]=b-.5*k*(1+sin(i*7.1));where[i*3+2]=c+k*sin(i*78.2)}
   spots.needsUpdate=true
   // Seen from a little way off, never from right below.
   const far=hypot(x-q.x,z-q.z);bow.material.uniforms.k.value=.34*clamp((far-16)/16)*(1-clamp((far-85)/25))
   const s=layout.near(x,z),d=s?s.p.distance:-1,vx=x-lastX,vz=z-lastZ,pace=dt>0?hypot(vx,vz)/dt:0;lastX=x;lastZ=z
   const low=s&&y<level(s.p,clamp(s.off,-s.p.left,s.p.right))+1.3,inPool=low&&d>pool.from-.5&&d<pool.to+1,onSlide=low&&d>slide.from&&d<slide.to
   if((inPool||onSlide)&&pace>2&&pace<60){
     owed+=dt*(inPool?70:26)
     while(owed>1){owed--;const b=bits[next=(next+1)%bits.length],a=rand()*2*PI,f=inPool?3.4:1.4;b.t=0;b.x=x+cos(a)*.8-vx/dt*.03;b.z=z+sin(a)*.8-vz/dt*.03;b.y=(inPool?pool.level:y-.4);b.u=cos(a)*f+vx/dt*.35;b.w=sin(a)*f+vz/dt*.35;b.v=(inPool?5.5:2.2)*(.6+rand()*.7);b.s=inPool?1:.6}
   }else owed=0
   burst.each((i,put)=>{const b=bits[i];b.t+=dt;if(b.t>.8){put(0,-99,0,.01,0);return}b.x+=b.u*dt;b.z+=b.w*dt;b.v-=14*dt;b.y+=b.v*dt;put(b.x,b.y,b.z,b.s*(.8+b.t*2.4),(1-b.t/.8)*min(1,b.t*14))})
   for(const [i,f] of flock.entries()){
     const X=f.x+f.u,Z=f.z+f.w,dx=X-x,dz=Z-z,r=hypot(dx,dz)||1,push=low?max(0,3.6-r)*6*dt:0
     f.u+=dx/r*push-f.u*min(1,dt*.7);f.w+=dz/r*push-f.w*min(1,dt*.7);const l=hypot(f.u,f.w);if(l>1.6){f.u*=1.6/l;f.w*=1.6/l}
   }
   for(const mesh of teams){flock.forEach((f,i)=>{m4.copy(mesh.userData.rest[i]);const e=m4.elements;e[12]+=f.u+.35*sin(t*.5+i*2);e[13]+=.07*sin(t*2.1+i*1.7);e[14]+=f.w+.35*cos(t*.43+i);mesh.setMatrixAt(i,m4)});mesh.instanceMatrix.needsUpdate=true}
 })
}
