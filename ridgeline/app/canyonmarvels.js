// The big moments of Red Rock Canyon Run, one function each: the leap between two
// waterfalls, the steam train that runs over the road, the ropeway in the mine and
// the slot canyon before Main Street. canyonscape.js puts them in place.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {layout,mine,narrows,gate,railway,crossing,derrick,grates,cave} from './canyonprix.js'
const {abs,min,max,sin,cos,PI,floor,round,hypot,atan2}=Math
const {beside,level,near}=layout
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const HIGH=64   // one picture of the rock, from bottom to top

// Many small parts in one color each become one mesh that carries its colors.
function bake(parts,{roughness=.5,metalness=.1}={}){
 const list=parts.map(({geometry,material})=>{
   const g=geometry.index?geometry.toNonIndexed():geometry;for(const name of Object.keys(g.attributes))if(name!=='position'&&name!=='normal')g.deleteAttribute(name)
   const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)material.color.toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 })
 const o=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}));o.castShadow=o.receiveShadow=true;return o
}
// A span of rock from a to b, `rise` high in the middle, thinner there than at its feet.
export function span(a,b,{rise,thick,deep=thick,round:bow=.6,seed=0,K=34,R=16}){
 const pos=[],uv=[],idx=[],ux=b[0]-a[0],uz=b[2]-a[2],L=hypot(ux,uz),nx=-uz/L,nz=ux/L
 for(let i=0;i<=K;i++){
   const t=i/K,g=PI*t,x=a[0]+ux*(.5-.5*cos(g)),z=a[2]+uz*(.5-.5*cos(g)),y=a[1]+(b[1]-a[1])*t+rise*sin(g)**bow+.5*sin(t*9+seed)*sin(g)
   const k=(1.35-.35*sin(g))*(1+.07*sin(i*1.9+seed)),ox=-cos(g),oy=sin(g)
   for(let j=0;j<=R;j++){const w=j/R*2*PI,q=k*(1+.09*sin(w*3+i*.7)+.05*sin(w*5+seed)),u=cos(w)*q*thick,v=sin(w)*q*deep,Y=y+oy*u;pos.push(x+ux/L*ox*u+nx*v,Y,z+uz/L*ox*u+nz*v);uv.push((L*t+v)/70,Y/HIGH)}
 }
 for(let i=0;i<K;i++)for(let j=0;j<R;j++){const p=i*(R+1)+j;idx.push(p,p+1,p+R+2,p,p+R+2,p+R+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return toCreasedNormals(g,.55)
}

// ---- The leap: two waterfalls beside a hole in the rock ------------------------------------------
export function twinFalls({kit,scene,terrain,mesa,stone,fall,spray,moving}){
 const q=beside(gate.at),feet=[],{high,reach}=gate
 for(const s of [-1,1]){
   const c=beside(gate.at,s*reach),y=terrain(c.x,c.z)-3
   kit.claim(c.x,c.z,10);feet.push([c.x,high-9,c.z])
   kit.add(mesa(c.x,y,c.z,7.6,8,high-y-.8,{wild:.8,seed:4+s,K:46}),stone)
   // Broken ledges on the outside, so that it grows out of the ground.
   const e=beside(gate.at+3,s*(reach+9));kit.claim(e.x,e.z,6);kit.add(mesa(e.x,terrain(e.x,e.z)-2,e.z,6,5.4,high*.55,{wild:.8,seed:8+s,K:30}),stone)
 }
 kit.add(span(feet[0],feet[1],{rise:6.6,thick:2.7,deep:5,round:.34,seed:2}),stone)
 // The water comes over the shoulder of each pillar and stands a little free of it.
 const sheets=[],foot=[]
 for(const s of [-1,1]){
   const at=beside(gate.at-9.6,s*(reach-3.6));at.turn+=s*.42;const low=min(terrain(at.x,at.z),.9)-.3,H=high-1.6-low,g=new T.PlaneGeometry(9.6,H,12,20),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++){const v=uv.getY(i),u=uv.getX(i)-.5;p.setXYZ(i,p.getX(i)*(1.16-.22*v),low+v*H,-2.6*v**5+.55*sin(u*9+s)*(1-.4*v)+.9*(1-v)**2);uv.setY(i,v*H/27)}
   g.computeVertexNormals();g.rotateY(at.turn).translate(at.x,0,at.z);sheets.push(g);foot.push([at.x,low+.4,at.z,at.turn])
   for(let i=0;i<7;i++){const u=(i-3)*1.9,x=at.x+cos(at.turn)*u+sin(at.turn)*(2+i%3*.6),z=at.z-sin(at.turn)*u+cos(at.turn)*(2+i%3*.6);kit.add(mesa(x,low-1.2,z,1.5+.4*(i%2),1.2,1.9+.7*(i*.618%1),{K:14,wild:.6,seed:i+s}),stone)}
 }
 const water=new T.Mesh(mergeGeometries(sheets),fall);water.castShadow=true;scene.add(water)
 const mist=spray(64,{color:0xe9f7f1,opacity:.34})
 moving.push((t,dt,px,pz)=>{
   mist.mesh.visible=hypot(px-q.x,pz-q.z)<130;if(!mist.mesh.visible)return
   mist.each((i,put)=>{const [x,y,z,a]=foot[i%2],f=(t*.42+i*.618)%1,u=((i*.377)%1-.5)*10,v=1+5*f;put(x+cos(a)*u+sin(a)*v,y+4.6*f*(1.3-f),z-sin(a)*u+cos(a)*v,2.2+4.2*f,(1-f)*min(1,f*6))})
 })
 return foot.map(([x,,z])=>({x,z,loop:'roll-water',rate:.72,reach:48,level:.55}))
}

// ---- The Canyon Express -------------------------------------------------------------------------
export function express({kit,scene,terrain,timber,spray,moving}){
 const {mat,add,rod,box,saw,many}=kit,line=railway.line,long=line.getLength(),P=new T.Vector3(),D=new T.Vector3(),o=new T.Object3D(),iron=mat(0x6a5a58,{roughness:.38,metalness:.6})
 const at=(t,s=0,h=0)=>{line.getPointAt((t%1+1)%1,P);line.getTangentAt((t%1+1)%1,D);const k=hypot(D.x,D.z);return [P.x-D.z/k*s,P.y+h,P.z+D.x/k*s]}
 // Rails, beams under them and sleepers.
 const run=(s,h,r,m,sides)=>kit.put(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:120},(_,i)=>new T.Vector3(...at(i/120,s,h))),true),330,r,sides,true),m)
 for(const s of [-1,1]){run(s*.9,.12,.12,iron,6);run(s*1.05,-.52,.36,timber[0],6)}
 {
   const ties=[],N=round(long/1.5),g=new T.BoxGeometry(3.3,.24,.72);saw(g,3.3,.24,.72)
   for(let i=0;i<N;i++){const p=at(i/N);o.position.set(p[0],p[1]-.1,p[2]);o.rotation.set(0,atan2(D.x,D.z),0);o.updateMatrix();ties.push(o.matrix.clone())}
   many(g,timber[2],ties,{cell:70})
 }
 // Bents down to the ground, and a truss where there is a road or a rock below.
 {
   const N=round(long/7.6),open=i=>{const p=at(i/N),s=near(p[0],p[2]);if(s&&(s.off>0?s.off-s.p.right:-s.off-s.p.left)<2.6)return true;return p[1]-terrain(p[0],p[2])<1.6||hypot(p[0]-railway.over[0],p[2]-railway.over[1])<railway.over[2]}
   for(let i=0;i<N;i++){
     const t=i/N
     if(open(i)){
       if(!railway.rock(at(t)))for(const s of [-1,1]){const a=at(t-.5/N,s*1.2,-.7),b=at(t+.5/N,s*1.2,-.7),c=at(t-.5/N,s*1.2,-2.7),d=at(t+.5/N,s*1.2,-2.7),m=at(t,s*1.2,-2.7);rod(timber[1],c,d,.26,.26,7);rod(timber[2],a,m,.17,.17,6);rod(timber[2],m,b,.17,.17,6);rod(timber[0],a,c,.2,.2,6)}
       continue
     }
     const top=at(t),drop=top[1]-terrain(top[0],top[2]),wide=1.5+drop*.13,feet=[-1,1].map(s=>{const f=at(t,s*wide);return [f[0],terrain(f[0],f[2])-.7,f[2]]}),heads=[-1,1].map(s=>at(t,s*1.05,-.8))
     for(const k of [0,1])rod(timber[k*2],feet[k],heads[k],.4,.32,8)
     const cap=[at(t,-1.7,-.95),at(t,1.7,-.95)];rod(timber[1],...cap,.34,.34,8)
     const mix=(k,u)=>feet[k].map((v,j)=>v+(heads[k][j]-v)*u),floors=max(1,round(drop/6.5))
     for(let f=0;f<floors;f++){const u=(f+.12)/floors,v=(f+.95)/floors;rod(timber[1],mix(0,u),mix(1,v),.16,.16,6);rod(timber[1],mix(1,u),mix(0,v),.16,.16,6);rod(timber[0],mix(0,v),mix(1,v),.22,.22,6)}
     // Long braces from one bent to the next.
     if(i%2&&!open((i+1)%N)){const n=at(t+1/N),low=(terrain(n[0],n[2])+n[1])/2;for(const s of [-1,1]){const p=at(t,s*1.05,-1);rod(timber[2],p,[n[0]+(p[0]-top[0])*1.3,low,n[2]+(p[2]-top[2])*1.3],.15,.15,6)}}
   }
 }
 // ---- What runs on it. Everything points along +z.
 const red=mat(0xb93a2a),green=mat(0x2c5c55),cream=mat(0xf0dfba),dark=mat(0x26232a),brass=mat(0xd9a441),steel=mat(0xa9a3a0),wood=mat(0x9a6636),roof=mat(0x3a4450),coal=mat(0x1b1a1f),glow=new T.MeshStandardMaterial({color:0xffc46a,emissive:0xffa94a,emissiveIntensity:1.7,roughness:.4})
 const R=(w,h,d,r=.08)=>new RoundedBoxGeometry(w,h,d,2,r),C=(r,h,n=28,top=r)=>new T.CylinderGeometry(top,r,h,n),along=g=>g.rotateX(PI/2),turned=(pts,n=30)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n)
 const wheels=[],make=draw=>{const lit=[],g=new T.Group(),shine=(geo,x,y,z)=>lit.push(geo.translate(x,y,z)),parts=kit.piece(()=>draw(shine));g.add(bake(parts,{roughness:.42,metalness:.18}));if(lit.length)g.add(new T.Mesh(mergeGeometries(lit.map(g=>{const n=g.index?g.toNonIndexed():g;n.deleteAttribute('uv');return n})),glow));scene.add(g);return g}
 const engine=make(shine=>{
   add(R(1.5,.34,7.6),dark,0,.98,-.1)
   // Boiler with its bands, smokebox, front plate and lamp.
   add(along(C(.98,4.5,36)),green,0,2.2,1);for(const z of [-.9,.15,1.2,2.25])add(along(C(1.02,.12,36)),brass,0,2.2,z)
   add(along(C(1.04,1.1,36)),dark,0,2.2,3.3);add(along(turned([[.94,-.1],[.94,0],[.86,.12],[.4,.3],[0,.34]],32)),steel,0,2.2,3.88);add(along(C(.14,.3,14)),brass,0,2.2,4.2);add(new T.TorusGeometry(.42,.05,8,24),brass,0,2.2,4.12)
   add(along(C(.42,.62,26)),brass,0,3.62,3.5);add(R(.5,.2,.5,.05),brass,0,3.2,3.5);shine(along(C(.27,.1,24)),0,3.62,3.83)
   // Funnel, sand dome, bell and steam dome.
   add(turned([[.3,0],[.3,1.1],[.4,1.3],[.74,1.9],[.78,2.05],[.62,2.1],[.5,1.7]],30),dark,0,3,2.75);add(new T.TorusGeometry(.75,.07,8,30).rotateX(PI/2),brass,0,5.02,2.75)
   add(turned([[.5,0],[.5,.5],[.42,.78],[.2,.92],[0,.95]],26),brass,0,3.02,1.45);add(turned([[.56,0],[.54,.6],[.44,.92],[.2,1.08],[0,1.12]],26),red,0,3.02,-.45)
   for(const s of [-1,1])add(C(.05,.9,8),brass,s*.34,3.5,.55);add(C(.05,.76,8).rotateZ(PI/2),brass,0,3.92,.55);add(turned([[.26,0],[.3,0],[.2,.1],[.14,.4],[0,.42]],20),brass,0,3.5,.55)
   // Cab with a curved roof, windows and a floor.
   for(const s of [-1,1]){add(R(.14,1.15,2.1,.05),red,s*1.16,1.9,-2.75);for(const z of [-1.8,-2.75,-3.7])add(R(.16,1.35,.2,.05),red,s*1.16,3.05,z);add(R(.18,.12,2.1,.04),brass,s*1.17,2.48,-2.75)}
   add(R(2.3,2.6,.14,.05),red,0,2.55,-1.75);for(const s of [-1,1])shine(R(.5,.62,.06,.02),s*.66,3.05,-1.66)
   {const g=C(1.72,3,40);g.rotateX(PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,max(p.getY(i),1.15)-1.15);g.computeVertexNormals();add(g,dark,0,3.68,-2.75)}
   add(R(2.7,.12,3.1,.05),brass,0,3.68,-2.75);add(R(2.3,.16,2.2,.04),wood,0,1.28,-2.75)
   // Cylinders, running boards, steps and the cowcatcher.
   for(const s of [-1,1]){add(along(C(.42,1.25,24)),red,s*1.12,1.05,2.8);for(const z of [2.16,3.44])add(along(C(.46,.1,24)),brass,s*1.12,1.05,z);add(R(.34,.1,5.2,.04),wood,s*1.12,1.66,.8);add(new T.TubeGeometry(new T.CatmullRomCurve3([[s*1.02,2.55,-1.6],[s*1.1,2.6,1],[s*1.08,2.6,3.6]].map(p=>new T.Vector3(...p))),16,.045,6),brass,0,0,0)}
   add(R(2.3,.34,.36,.07),red,0,1.05,3.98);for(let i=-4;i<=4;i++){const g=C(.075,1.5-.06*abs(i),6);g.rotateX(-.92+.05*abs(i));g.rotateY(i*.1);add(g,cream,i*.25,.62,4.62-.07*abs(i))}add(R(2.15,.12,.14,.04),cream,0,.2,5.02)
 })
 const tender=make(()=>{add(R(2.3,1.5,3.3,.14),green,0,1.95,0);add(R(2.42,.16,3.42,.05),brass,0,2.72,0);add(R(1.9,.3,3.5),dark,0,1,0);for(let i=0;i<26;i++)add(new T.IcosahedronGeometry(.34+.12*sin(i*3),0).rotateX(i).rotateY(i*2),coal,.78*sin(i*2.4),2.78+.4*cos(i*.8)**2,1.25*cos(i*2.4));for(const s of [-1,1])add(R(.06,.5,2.2,.02),cream,s*1.16,1.95,0)})
 // Two coaches with lit windows and a wagon with barrels.
 const coach=color=>make(shine=>{
   add(R(1.8,.3,6),dark,0,1,0);add(R(2.44,1.05,5.7,.1),color,0,1.68,0);add(R(2.5,.14,5.8,.04),cream,0,2.24,0);add(R(2.44,.3,5.7,.08),color,0,3.42,0)
   for(const s of [-1,1])for(let i=0;i<7;i++)add(R(.12,1.1,.24,.04),color,s*1.15,2.8,-2.7+i*.9)
   shine(new T.BoxGeometry(2.1,.95,5.3),0,2.8,0);for(const s of [-1,1])for(let i=0;i<6;i++)add(R(.05,.05,.7,.01),cream,s*1.17,2.78,-2.25+i*.9)
   {const g=C(1.62,6.5,40);g.rotateX(PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,max(p.getY(i),.92)*.8-.74);g.computeVertexNormals();add(g,roof,0,3.56,0)}
   for(let i=0;i<3;i++)add(R(.5,.26,.7,.08),roof,0,4.14,-1.9+i*1.9);for(const e of [-1,1]){add(R(2.3,.12,.7,.04),wood,0,1.2,e*3.1);for(const s of [-1,1])add(C(.05,1.1,8),brass,s*1.05,1.8,e*3.4);add(C(.05,2.1,8).rotateZ(PI/2),brass,0,2.34,e*3.4)}
 })
 const flat=make(()=>{add(R(2.4,.3,5),wood,0,1.1,0);for(const s of [-1,1])for(let i=0;i<4;i++)add(R(.12,.9,.16,.03),dark,s*1.14,1.6,-2.1+i*1.4);for(const s of [-1,1])add(R(.1,.2,4.8,.03),wood,s*1.18,1.85,0)
   for(let i=0;i<6;i++){const x=i%2?.55:-.55,z=-1.5+floor(i/2)*1.5;add(turned([[0,0],[.42,0],[.52,.4],[.54,.6],[.52,.8],[.42,1.2],[0,1.2]],22),i%3?wood:red,x,1.26,z);for(const y of [.22,.98])add(C(.49,.09,22),steel,x,1.26+y,z)}})
 engine.name="express"
 const cars=[engine,tender,coach(0xb93a2a?red:red),coach(mat(0xd99a35)),flat],back=[0,6.1,11.6,18.4,24.6]
 // Spoked wheels: where they are along the train, how big, on which car.
 const axles=[[0,-1.5,.95],[0,.6,.95],[0,2.3,.5],[0,3.4,.5],[1,-1,.5],[1,1,.5],...[2,3].flatMap(c=>[-2.2,-1.2,1.2,2.2].map(z=>[c,z,.48])),[4,-1.6,.48],[4,1.6,.48]]
 const spokes=[new T.TorusGeometry(.88,.12,8,30),new T.CylinderGeometry(.2,.2,.3,14).rotateX(PI/2)].map(g=>g.toNonIndexed());for(let i=0;i<8;i++)spokes.push(new T.BoxGeometry(.09,.8,.1).translate(0,.45,0).rotateZ(i*PI/4).toNonIndexed())
 const disc=new T.InstancedMesh(mergeGeometries(spokes).rotateY(PI/2),mat(0xa8362a,{roughness:.45,metalness:.2}),axles.length*2);disc.castShadow=true;disc.frustumCulled=false;scene.add(disc)
 const rods=[-1,1].map(s=>{const m=new T.Mesh(R(.1,.16,2.5,.04),mat(0xb9b2a8,{roughness:.3,metalness:.6}));m.castShadow=true;engine.add(m);return {m,s}})
 const smoke=spray(30,{color:0xfff3e4,opacity:.62}),turn=new T.Quaternion(),axis=new T.Vector3(1,0,0),M=new T.Matrix4(),v=new T.Vector3(),size=new T.Vector3(),SPEED=8.5,voice={x:0,z:0,sound:'train',rate:.8,reach:52,level:.5}
 const pose=(t,dt,px=1e6,pz=0)=>{
   const run=t*SPEED,spin=run/.95;[voice.x,,voice.z]=at((run+1)/long)
   cars.forEach((g,i)=>{const u=(run-back[i])/long,a=at(u-2/long),b=at(u+2/long);g.position.set((a[0]+b[0])/2,(a[1]+b[1])/2+.2+.03*sin(t*9+i*2),(a[2]+b[2])/2);g.rotation.set(-atan2(b[1]-a[1],hypot(b[0]-a[0],b[2]-a[2])),atan2(b[0]-a[0],b[2]-a[2]),.012*sin(t*6+i),'YXZ');g.updateMatrixWorld()})
   axles.forEach(([c,z,r],i)=>{for(const s of [-1,1]){turn.setFromAxisAngle(axis,run/r);M.compose(v.set(s*.86,r,z),turn,size.setScalar(r));M.premultiply(cars[c].matrixWorld);disc.setMatrixAt(i*2+(s>0),M)}})
   disc.instanceMatrix.needsUpdate=true
   for(const {m,s} of rods)m.position.set(s*1.08,.95+.42*sin(-spin+(s>0?PI/2:0)),-.45+.42*cos(-spin+(s>0?PI/2:0)))
   smoke.each((i,put)=>{const age=(t*.5+i/30)%1,p=at((run+2.75-age*2*SPEED)/long);put(p[0]+.8*age*sin(i),p[1]+5.2+age*6.5,p[2]+.8*age*cos(i*2),1.5+4.6*age,(1-age)*min(1,age*9))})
 }
 pose(0);moving.push(pose);return [voice]
}

// ---- A ropeway that carries ore through the mine ---------------------------------------------------
export function ropeway({kit,scene,timber,moving}){
 const {mat,rod,box,add}=kit,d0=mine.from-5,d1=mine.to+5,points=[],steel=mat(0xa9a3a0,{roughness:.35,metalness:.5}),N=34
 // Out over the left lane and back over the right one, narrow where it turns.
 const lane=d=>{const t=min(ease((d-d0)/13),ease((d1-d)/13));return 2.1+5.9*t},spot=(d,s,h=9.4)=>{const v=beside(d,s);return new T.Vector3(v.x,v.p.lift+h,v.z)}
 for(let i=0;i<=N;i++){const d=d0+(d1-d0)*i/N;points.push(spot(d,-lane(d)))}
 for(const a of [.25,.5,.75])points.push(spot(d1+2.1*sin(a*PI),-2.1*cos(a*PI)))
 for(let i=N;i>=0;i--){const d=d0+(d1-d0)*i/N;points.push(spot(d,lane(d)))}
 for(const a of [.25,.5,.75])points.push(spot(d0-2.1*sin(a*PI),2.1*cos(a*PI)))
 const rope=new T.CatmullRomCurve3(points,true),long=rope.getLength(),P=new T.Vector3(),D=new T.Vector3()
 kit.put(new T.TubeGeometry(rope,260,.07,6,true),steel)
 // Big wheels at both ends, under a frame that reaches out of the mouth.
 const discs=[]
 for(const [d,s] of [[d0,1],[d1,-1]]){
   const c=beside(d),y=c.p.lift
   for(const k of [-1,1]){const a=beside(d+s*5.4,k*3.2),b=beside(d-s*1.2,k*3.2);rod(timber[1],[a.x,y+10.6,a.z],[b.x,y+10.6,b.z],.34,.34,8)}
   for(const e of [-.9,.9]){const a=beside(d+e,-3.7),b=beside(d+e,3.7);rod(timber[0],[a.x,y+10.3,a.z],[b.x,y+10.3,b.z],.26,.26,8)}
   rod(steel,[c.x,y+10.6,c.z],[c.x,y+9,c.z],.16,.16,10)
   const parts=[new T.TorusGeometry(2.05,.13,8,36),new T.CylinderGeometry(.34,.34,.4,16).rotateX(PI/2),...[0,1,2,3,4,5].map(i=>new T.BoxGeometry(.16,1.9,.12).translate(0,1.05,0).rotateZ(i*PI/3))].map(g=>g.toNonIndexed())
   const o=new T.Mesh(mergeGeometries(parts).rotateX(PI/2),mat(0xd2492a,{roughness:.45}));o.position.set(c.x,y+9.4,c.z);o.castShadow=true;scene.add(o);discs.push(o)
 }
 // Tubs on hangers, heaped with ore that glows a little.
 const COUNT=16,tub=(()=>{const parts=[],part=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,rgb=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)k.toArray(rgb,i*3);g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)}
   const shell=new T.LatheGeometry([[.5,-.62],[.62,-.6],[.95,.42],[1.02,.46],[1.02,.56],[.9,.56],[.84,.3]].map(p=>new T.Vector2(...p)),22).scale(1,1,1.25);part(shell,'#2f7d7c')
   for(const y of [-.3,.16])part(new T.CylinderGeometry(.86+y*.35,.85+y*.35,.09,22,1,true).scale(1,1,1.25),'#d9a441')
   for(const s of [-1,1])part(new T.BoxGeometry(.12,1.75,.2).translate(s*1.06,1.1,0),'#4a4038');part(new T.BoxGeometry(2.24,.14,.22).translate(0,1.98,0),'#4a4038');part(new T.BoxGeometry(.14,.5,.18).translate(0,2.2,0),'#4a4038');part(new T.CylinderGeometry(.2,.2,.16,14).rotateZ(PI/2).translate(0,2.46,0),'#a9a3a0')
   return mergeGeometries(parts)})()
 const tubs=new T.InstancedMesh(tub,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,side:T.DoubleSide}),COUNT);tubs.castShadow=true
 const rocks=[];for(let i=0;i<9;i++)rocks.push(new T.IcosahedronGeometry(.36+.1*sin(i*3),0).rotateX(i).rotateZ(i*2).translate(.5*sin(i*2.4)*(i>5?.4:1),.42+(i>5?.34:0),.68*cos(i*2.4)*(i>5?.4:1)))
 const ore=new T.InstancedMesh(mergeGeometries(rocks),mat(0xffffff,{roughness:.3,flatShading:true,emissive:0xffffff,emissiveIntensity:.0}),COUNT);ore.material.emissive.set(0x4a3a20);ore.material.emissiveIntensity=1
 for(let i=0;i<COUNT;i++)ore.setColorAt(i,new T.Color(i%2?0x54e0d0:0xf0a83c))
 scene.add(tubs,ore);for(const m of [tubs,ore])m.frustumCulled=false
 const o=new T.Object3D(),mid=beside((d0+d1)/2);o.rotation.order='YXZ'
 const pose=(t,dt,px=1e6,pz=0)=>{
   const seen=px===1e6||hypot(px-mid.x,pz-mid.z)<120;tubs.visible=ore.visible=seen;if(!seen)return
   for(let i=0;i<COUNT;i++){const u=((t*5.4/long+i/COUNT)%1+1)%1;rope.getPointAt(u,P);rope.getTangentAt(u,D);o.position.set(P.x,P.y-2.55,P.z);o.rotation.set(.05*sin(t*1.7+i*2),atan2(D.x,D.z),.07*sin(t*2.1+i*1.3));o.updateMatrix();tubs.setMatrixAt(i,o.matrix);ore.setMatrixAt(i,o.matrix)}
   tubs.instanceMatrix.needsUpdate=ore.instanceMatrix.needsUpdate=true
   for(const w of discs)w.rotation.y=-t*5.4/2.1
 }
 pose(0);moving.push(pose)
}

// ---- The slot canyon: tall walls, washed smooth, that lean over the road ------------------------------
// How far the face of a wall stands out from the barrier at height y over the road.
// Low down it follows the barrier closely, so what stops a car is what is seen.
export const face=(d,y,side,high)=>{
 const free=ease((y-1.5)/5),k=y/max(1,high)
 return .16+.12*sin(d*.5+side)*ease(y/1.4)+free*(1.25*sin(d*.15+y*.4+side)+.75*sin(d*.29-y*.27+2)+.4)-(side>0?3.4:1)*ease((k-.35)/.65)
}
export function slot({kit,scene,terrain,mesa}){
 const {mat,paint,rand,add,rod,box}=kit,{from,to}=narrows
 // Long flowing layers, from wine red over orange to pale rose, as wide as they are readable.
 const swirl=paint(1024,1024,(c,w,h)=>{
   const tones=['#8e3a2c','#b4512f','#d9753c','#efa05c','#f6c08a','#e2824a','#c05a35','#9c4231','#cf6a3c','#f0ad72','#d9753c','#a8472e'],n=tones.length
   const wave=(x,i)=>30*sin(x/w*2*PI+i*.8)+16*sin(x/w*4*PI+i*1.7)
   for(let i=-2;i<=n+2;i++){c.fillStyle=tones[(i+n)%n];c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,i*h/n+wave(x,((i%n)+n)%n));for(let x=w;x>=0;x-=16)c.lineTo(x,(i+1)*h/n+wave(x,(((i+1)%n)+n)%n)+2);c.fill()}
   for(let i=0;i<n*3;i++){const y=i*h/n/3,k=(i/3)%n;c.strokeStyle=i%3?'#ffe0b430':'#5a1c1830';c.lineWidth=i%3?5:12;for(const Y of [y-h,y,y+h]){c.beginPath();for(let x=-8;x<=w+8;x+=16)c.lineTo(x,Y+wave(x,k));c.stroke()}}
 })
 const rock=mat(0xffffff,{map:swirl,roughness:.82,side:T.DoubleSide,emissive:0xffa070,emissiveMap:swirl,emissiveIntensity:.2})
 const tall=(d,s)=>{const e=ease((d-from)/13)*ease((to-d)/13);return s>0?.4+e*(15.5+2.6*sin(d*.11)+1.4*sin(d*.23)):.4+e*(4.4+1.1*sin(d*.2+1))}
 const edge=p=>s=>s>0?p.right:p.left
 for(const s of [-1,1]){
   const pos=[],uv=[],idx=[],ROWS=15,BACK=s>0?5:3,W=ROWS+1+BACK;let n=0
   for(let d=from;d<=to+.01;d+=1.4,n++){
     const {p}=beside(d),wall=edge(p)(s),H=tall(d,s),foot=level(p,s*wall)-.35,thick=(s>0?7.5:4.6)*min(1,H/4)
     for(let r=0;r<W;r++){
       let o,y
       if(r<=ROWS){y=H*(r/ROWS)**1.15;o=wall+face(d,y,s,H)}
       else{const k=(r-ROWS)/BACK,top=wall+face(d,H,s,H);o=top+thick*k**.8;const q=beside(d,s*o);y=k<.6?H+.35*sin(k*5):(H+.2)*(1-ease((k-.6)/.4))+ease((k-.6)/.4)*(terrain(q.x,q.z)-foot-1.5)}
       const q=beside(d,s*o);pos.push(q.x,foot+y,q.z);uv.push(d/52+(r>ROWS?(r-ROWS)*.05:0),(foot+y)/23+.05*sin(d*.09+s))
     }
   }
   for(let i=0;i+1<n;i++)for(let r=0;r+1<W;r++){const a=i*W+r,t=[a,a+1,a+W+1,a,a+W+1,a+W];idx.push(...s>0?t:[t[0],t[2],t[1],t[3],t[5],t[4]])}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();kit.show(g,rock,{cast:true})
 }
 // A tower inside each bend, and bridges of rock from it to the wall.
 const bridges=[]
 for(const [d,o,r,h] of narrows.towers){
   const v=beside(d,-o),y=terrain(v.x,v.z)-1.5,S=40,V=16,g=new T.CylinderGeometry(1,1,1,S,V,false),P=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<P.count;i++){const k=P.getY(i)+.5,a=atan2(P.getZ(i),P.getX(i)),q=hypot(P.getX(i),P.getZ(i)),R=r*q*(1.12-.34*k+.1*sin(k*9+a)+.13*sin(a*3+k*5)+.05*sin(a*5-k*8));P.setXYZ(i,cos(a)*R,k*h+(1-q)*.8*(k>.5?1:-1),sin(a)*R);uv.setXY(i,a/6.283*.6,(k*h+y)/23)}
   g.computeVertexNormals();add(g,rock,v.x,y,v.z);kit.claim(v.x,v.z,r+1)
   const w=beside(d+3),e=beside(d+3,w.p.right+4),H=tall(d+3,1);bridges.push([[v.x,y+h*.66,v.z],[e.x,level(w.p,w.p.right)+H*.45,e.z]])
 }
 bridges.forEach(([a,b],i)=>add(span(a,b,{rise:3.4,thick:1.5,deep:2.2,seed:i*3,K:26,R:14}),rock))
 // Arrow boards on the wall, where the usual ones would be inside the rock.
 const sign=paint(256,256,(c,w,h)=>{c.fillStyle='#f4b92e';c.fillRect(0,0,w,h);c.fillStyle='#1f2224';c.translate(w,0);c.scale(-1,1);for(const x of [10,120]){c.beginPath();c.moveTo(x,20);c.lineTo(x+54,20);c.lineTo(x+116,128);c.lineTo(x+54,236);c.lineTo(x,236);c.lineTo(x+62,128);c.fill()}}),front=mat(0xffffff,{map:sign,roughness:.6}),backing=kit.wooden(0x74492a)
 for(const d of narrows.arrows){
   const {p}=beside(d),y=3.3,o=p.right+min(face(d,y-1.3,1,tall(d,1)),face(d,y+1.3,1,tall(d,1)))-.55,q=beside(d,o),Y=level(p,p.right)+y,a=q.turn-PI/2+.5
   box(backing,q.x,Y,q.z,2.9,2.9,.2,.05,0,a);add(new T.PlaneGeometry(2.7,2.7),front,q.x+sin(a)*.12,Y,q.z+cos(a)*.12,0,a)
   for(const u of [-1,1])rod(backing,[q.x+cos(a)*u,Y,q.z-sin(a)*u],[q.x+cos(a)*u-sin(q.turn-PI/2)*2.4,Y,q.z-sin(a)*u-cos(q.turn-PI/2)*2.4],.12,.12,6)
 }
}

// ---- What moves on the road, see hazards.js --------------------------------------------------------
// Where the ore train crosses: two rocks with timbered mouths, rails in the road, lamps.
export function levelCrossing({kit,terrain,mesa,stone,timber,moving}){
 const {mat,rod,box,add,road}=kit,d=crossing.at,c=beside(d),steel=mat(0xa9a3a0,{roughness:.35,metalness:.6}),dark=mat(0x150d10,{roughness:1}),red=mat(0x5a0f0a,{emissive:0xff2a12,emissiveIntensity:.05,roughness:.3}),blue=red.clone(),cream=mat(0xf0dfba,{roughness:.6})
 const wall=s=>s>0?c.p.right:c.p.left,at=(o,along,h=0)=>{const v=beside(d+along,o);return [v.x,road(v.p,o)+h,v.z]}
 kit.show(kit.strip(d-1.7,d+1.7,18,(p,t)=>{const o=-p.left-.4+t*(p.left+p.right+.8);return [o,road(p,o,.05)]},(o,d,t)=>[.03+(d%3)/24,o/24]),timber[1],{cut:false})
 for(const k of [-.9,.9]){let last=null;for(let o=-wall(-1)-.8;o<=wall(1)+.8;o+=1.2){const p=at(max(-wall(-1),min(wall(1),o)),k,.03),q=beside(d+k,o);p[0]=q.x;p[2]=q.z;if(last)rod(steel,last,p,.1,.1,6);last=p}}
 for(const s of [-1,1]){
   const w=wall(s),q=beside(d,s*(w+.9)),y=level(c.p,s*w),a=q.turn-s*PI/2,face=[-sin(a),-cos(a)],B=(m,u,h,f,W,H,D,r=.08)=>box(m,q.x+cos(a)*u+sin(a)*f,y+h,q.z-sin(a)*u+cos(a)*f,W,H,D,r,0,a)
   // `f` counts out of the rock towards the road.
   const m=beside(d,s*(w+9.4)),foot=terrain(m.x,m.z)-1.5;kit.claim(m.x,m.z,8);add(mesa(m.x,foot,m.z,7.4,7.4,y-foot+9.5,{wild:.7,seed:s+3,K:34}),stone)
   B(dark,0,1.7,-.5,3.3,3.6,.6,0);for(const u of [-1,1])B(timber[0],u*1.95,1.9,0,.7,4.5,1.1);B(timber[1],0,4.1,.05,5.6,.8,1.3);B(stone,0,3,-2.2,6.4,7.6,3,.5)
   // Crossed boards and two lamps that take turns.
   for(const e of [-1,1]){
     const v=beside(d-e*4.6,s*(w+1.7)),g=terrain(v.x,v.z)-.4,b=v.turn+(e>0?0:PI),top=level(v.p,s*w)
     rod(cream,[v.x,g,v.z],[v.x,top+5.4,v.z],.16,.14,10);const f=(u,h,o)=>[v.x+cos(b)*u+sin(b)*o,top+h,v.z-sin(b)*u+cos(b)*o]
     for(const k of [-1,1])box(cream,...f(0,4.7,.2+.06*k),3.1,.5,.09,.03,0,b,k*.62)
     box(dark,...f(0,3.2,.16),2.1,.24,.16,.05,0,b);for(const k of [-1,1]){add(new T.CylinderGeometry(.5,.5,.12,20).rotateX(PI/2),dark,...f(k*.8,3.2,.24),0,b);add(new T.SphereGeometry(.34,16,10).scale(1,1,.5),k>0?red:blue,...f(k*.8,3.2,.32),0,b)}
   }
 }
 moving.push(t=>{const on=performance.now()-crossing.seen<250,k=Math.floor(t*3.2)%2;red.emissiveIntensity=on&&k?2.6:.05;blue.emissiveIntensity=on&&!k?2.6:.05})
}
// A small locomotive and four tubs of ore, built facing -z.
export const oreCart=kit=>parent=>{
 const {mat,add}=kit,o=new T.Group(),R=(w,h,d,r=.08)=>new RoundedBoxGeometry(w,h,d,2,r),iron=mat(0x3a3438),brass=mat(0xd9a441),steel=mat(0xb9b2a8),glow=new T.MeshStandardMaterial({color:0xffe2a0,emissive:0xffc262,emissiveIntensity:2.2})
 const cars=[-7.2,-3.6,0,3.6,7.2].map((z,i)=>{
   const g=new T.Group(),wheels=()=>{add(R(1.3,.26,2.9),iron,0,.58,0);for(const s of [-1,1])for(const k of [-.85,.85]){add(new T.CylinderGeometry(.44,.44,.16,20).rotateZ(PI/2),iron,s*.9,.46,k);add(new T.CylinderGeometry(.17,.17,.24,12).rotateZ(PI/2),brass,s*.93,.46,k)}for(const k of [-1,1])add(R(.3,.2,.5),steel,0,.6,k*1.6)}
   g.add(bake(kit.piece(()=>{
     wheels()
     if(!i){
       const red=mat(0xb93a2a);add(R(1.9,1.2,2.9,.2),red,0,1.35,0);add(R(1.7,.2,2.7,.06),brass,0,1.98,0);add(R(1.5,1,1.1,.14),red,0,2.5,.7);add(R(1.8,.16,1.5,.06),iron,0,3.08,.7);add(R(1.1,.5,.06,.02),iron,0,2.58,.13)
       add(new T.CylinderGeometry(.36,.3,.34,20).rotateX(PI/2),brass,0,1.55,-1.52);for(const s of [-1,1])add(R(.06,.16,2.4,.02),brass,s*.97,1.3,0);add(new T.CylinderGeometry(.1,.1,.5,10),iron,0,2.3,-.7);add(new T.SphereGeometry(.26,16,8,0,7,0,PI/2),brass,0,2.5,-.7)
       for(let k=-3;k<=3;k++)add(R(.16,.34,.1,.02).rotateZ(.5),k%2?iron:brass,k*.26,.86,-1.5)
     }else{
       const skin=mat(i%2?0x2f7d7c:0xd9943a),g=new T.CylinderGeometry(1.44,.98,1.5,4,1).rotateY(PI/4).scale(1,1,1.28).toNonIndexed();g.computeVertexNormals();add(g,skin,0,1.5,0)
       for(const s of [-1,1]){add(R(.16,.2,2.72,.05),iron,s*1.02,2.26,0);add(R(2.2,.2,.16,.05),iron,0,2.26,s*1.3);for(const k of [-.6,.6])add(R(.1,1.45,.2,.03).rotateZ(-s*.2),iron,s*.9,1.5,k)}
       for(let j=0;j<11;j++){const r=new T.IcosahedronGeometry(.38+.13*sin(j*3+i),0).rotateX(j*2).rotateY(j);add(r,mat(i%2?(j%3?0xf0a83c:0xffd072):(j%3?0x54d8cc:0xa8f0e4)),.62*sin(j*2.4),2.32+(j>7?.4:0)+.1*cos(j),.95*cos(j*2.4)*(j>7?.4:1))}
     }
   }),{roughness:.45,metalness:.12}))
   if(!i){const l=new T.Mesh(new T.SphereGeometry(.29,16,10).scale(1,1,.4),glow);l.position.set(0,1.55,-1.7);g.add(l)}
   g.position.z=z;o.add(g);return g
 })
 parent.add(o)
 return Object.assign(o,{go(t,side,pace,at){
   crossing.seen=performance.now()
   // They come out of the rock on one side and go into the one on the other.
   const way=Math.sign(at.across||1)
   cars.forEach((g,i)=>{const s=at.side-way*g.position.z;g.visible=s>-at.p.left-1.1&&s<at.p.right+1.1;g.position.y=.03*sin(t*17+i*2);g.rotation.z=.015*sin(t*13+i)})
 }})
}
// A geyser in the road. Its mouth boils before it goes off, and whoever is over it flies.
export function geyser({kit,scene,spray}){
 const {mat,paint}=kit
 const pool=paint(256,256,(c,w)=>{c.clearRect(0,0,w,w);for(const [r,color] of [[126,'#e08a4a'],[108,'#f0c463'],[90,'#fff1d2'],[70,'#7fd6c4'],[52,'#2fa9b4'],[30,'#17627c']]){c.fillStyle=color;c.beginPath();for(let a=0;a<6.3;a+=.12)c.lineTo(128+cos(a)*r*(1+.05*sin(a*5+r)),128+sin(a)*r*(1+.05*sin(a*5+r)));c.fill()}})
 const jet=paint(256,512,(c,w,h)=>{c.fillStyle='#bfeeea';c.fillRect(0,0,w,h);for(let i=0;i<60;i++){const x=(i*.618%1)*w,y=(i*.377%1)*h,l=90+i%7*34;c.lineCap='round';c.lineWidth=5+i%5*3;c.strokeStyle=['#ffffff','#e2faf5','#8fd8d6'][i%3];for(const Y of [y-h,y,y+h])for(const X of [x-w,x,x+w]){c.beginPath();c.moveTo(X,Y);c.lineTo(X+6*sin(i),Y+l);c.stroke()}}})
 const flat=mat(0xffffff,{map:pool,transparent:true,depthWrite:false,roughness:.35,emissive:0x9fe8dc,emissiveIntensity:0,polygonOffset:true,polygonOffsetFactor:-2})
 // A rope of water: wavy all round, with thick and thin places on the way up.
 const shape=new T.LatheGeometry([[.92,0],[.68,.05],[.56,.14],[.52,.28],[.58,.42],[.54,.56],[.62,.7],[.68,.82],[.84,.92],[.9,1]].map(p=>new T.Vector2(...p)),28),S=shape.attributes.position
 for(let i=0;i<S.count;i++){const x=S.getX(i),y=S.getY(i),z=S.getZ(i),a=Math.atan2(z,x),k=1+.1*sin(a*3+y*9)+.07*sin(a*5-y*14);S.setXYZ(i,x*k,y,z*k)}
 shape.computeVertexNormals()
 const water=mat(0xffffff,{map:jet,roughness:.3,side:T.DoubleSide,emissive:0xbff2ea,emissiveIntensity:.25}),foam=mat(0xffffff,{roughness:.55,emissive:0xbfeee8,emissiveIntensity:.3}),drop=new T.IcosahedronGeometry(1,2),M=new T.Matrix4()
 // Foam: a cloud on top, a collar round the foot, and drops that fall back.
 const TOP=16,FOOT=9,FALL=15,white=new T.Color(0xffffff),aqua=new T.Color(0xa6e6e0),
 dome=new T.SphereGeometry(1,20,10,0,7,0,PI/2)
 return parent=>{
   const o=new T.Group(),ring=new T.Mesh(new T.PlaneGeometry(6,6).rotateX(-PI/2),flat.clone()),column=new T.Mesh(shape,water),bulge=new T.Mesh(dome,water),mist=spray(26,{color:0xf4fcf8,opacity:.6}),blobs=new T.InstancedMesh(drop,foam,TOP+FOOT+FALL),seed=parent.children.length*.37
   for(let i=0;i<blobs.count;i++)blobs.setColorAt(i,i%3?white:aqua);blobs.frustumCulled=false;blobs.castShadow=true
   ring.position.y=.07;ring.renderOrder=2;column.castShadow=true;o.add(ring,column,bulge,blobs,mist.mesh);parent.add(o)
   return Object.assign(o,{go(t,side,pace,at){
     const up=at.here?ease(at.burst/.14)*ease((1-at.burst)/.3):0,boil=at.here?0:at.warn
     const high=6.6*up,wide=.7+.3*up
     column.visible=blobs.visible=up>.01;column.scale.set(wide,high+.01,wide);column.rotation.y=t*1.1;jet.offset.y=-t*2.6
     if(up>.01){
       const blob=(i,x,y,z,r,tall=1)=>blobs.setMatrixAt(i,M.makeScale(r,r*tall,r).setPosition(x,y,z))
       for(let i=0;i<TOP;i++){const out=1.45*Math.sqrt(i/TOP),a=i*2.4+t*.5,beat=.5+.5*sin(t*11+i*1.9);blob(i,cos(a)*out*wide,high+(.95-.75*out*out*.5+.3*beat)*up,sin(a)*out*wide,(.78-.2*out+.16*beat)*(.35+.65*up))}
       for(let i=0;i<FOOT;i++){const a=i*2*PI/FOOT-t*.7,beat=.5+.5*sin(t*13+i*2.3);blob(TOP+i,cos(a)*1.05,.12+.12*beat,sin(a)*1.05,(.3+.2*beat)*(.4+.6*up),.8)}
       for(let i=0;i<FALL;i++){const f=(t*.95+i*.618)%1,a=i*2.4,out=1+2.3*f;blob(TOP+FOOT+i,cos(a)*out,Math.max(.05,high*(1+.62*f-1.62*f*f)),sin(a)*out,(.07+.09*(i*.377%1))*Math.min(1,f*6),1.15)}
       blobs.instanceMatrix.needsUpdate=true
     }
     bulge.visible=boil>.02;bulge.scale.set(.9*boil+.3,(.28+.12*sin(t*31))*boil+.02,.9*boil+.3)
     ring.material.emissiveIntensity=.55*boil*(.6+.4*sin(t*22))+.3*up
     mist.each((i,put)=>{const f=(t*(at.here?1.5:.8)+i/26+seed)%1,a=i*2.4;if(at.here)put(cos(a)*(.4+3.4*f*f),6.6*up*(.35+.75*f*(1.7-f)),sin(a)*(.4+3.4*f*f),1.4+3*f,up*(1-f)*min(1,f*6));else put(cos(a)*1.2*f,.2+(1.4+2.4*boil)*f,sin(a)*1.2*f,.7+1.4*f,(.16+.6*boil)*(1-f)*min(1,f*5))})
   }})
 }
}

// Panels of iron bars let into the deck of the trestle: through them you see how high it is.
export function gratings({kit}){
 const {mat,rod,road}=kit,iron=mat(0x4a4246,{roughness:.45,metalness:.6}),edge=mat(0xd9943a,{roughness:.6})
 for(const [from,to] of grates){
   const {p}=beside((from+to)/2),half=p.half+.1,at=(d,o,y)=>{const v=beside(d,o);return [v.x,level(v.p,o)+y,v.z]},across=(d,m,r,y)=>{for(let i=0;i<4;i++)rod(m,at(d,-half+i*half/2,y),at(d,-half+(i+1)*half/2,y),r,r,8)}
   for(let o=-half+.35;o<half;o+=.62)rod(iron,at(from,o,-.1),at(to,o,-.1),.1,.1,6)
   for(let d=from+1.2;d<to-.5;d+=1.25)across(d,iron,.13,-.24)
   for(const d of [from,to])across(d,edge,.2,-.1)
 }
}
// The gallows over the trestle, from which the ore bucket swings.
export function gallows({kit,terrain,timber}){
 const {mat,rod,box}=kit,iron=mat(0x3a3438,{roughness:.45,metalness:.5}),d=derrick.at,c=beside(d),top=c.p.lift+derrick.rope+3.4,wall=[-c.p.left-2.3,c.p.right+2.3]
 for(const o of wall){
   const a=beside(d,o),y=terrain(a.x,a.z)-.6
   box(timber[0],a.x,(y+top)/2,a.z,1.2,top-y+.6,1.2,.08,0,a.turn)
   for(const k of [-1,1])rod(timber[1],[a.x+a.dx*k*4.6,level(c.p,o<0?-c.p.left:c.p.right)-1.2,a.z+a.dz*k*4.6],[a.x+a.dx*k*.4,top-3.5,a.z+a.dz*k*.4],.32,.28,8)
   const b=beside(d,o*.55);rod(timber[1],[a.x,top-4.6,a.z],[b.x,top-.4,b.z],.34,.3,8)
 }
 const mid=beside(d,(wall[0]+wall[1])/2);box(timber[2],mid.x,top,mid.z,wall[1]-wall[0]+2.4,1.1,1.1,.08,0,mid.turn)
 box(iron,c.x,top-.75,c.z,1.1,.7,1.3,.08,0,c.turn)
}
// An iron ore bucket on two chains. Its place comes from the hazard, the chain from the beam.
export const oreBucket=kit=>{
 const {mat,add}=kit
 return parent=>{
   const o=new T.Group(),hang=new T.Group(),turned=(l,k=26)=>new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),k)
   const skin=mat(0xb8452e),iron=mat(0x3a3438),brass=mat(0xd9a441),bucket=bake(kit.piece(()=>{
     add(turned([[0,.25],[1.05,.25],[1.25,.42],[1.72,2.3],[1.86,2.36],[1.86,2.62],[1.6,2.62],[1.5,2.1]]),skin,0,0,0)
     for(const [y,r] of [[.62,1.33],[1.75,1.62]])add(new T.TorusGeometry(r,.11,8,32).rotateX(PI/2),iron,0,y,0)
     for(let i=0;i<12;i++){const a=i*PI/6;for(const [y,r] of [[.62,1.43],[1.75,1.72]])add(new T.SphereGeometry(.1,8,6),brass,cos(a)*r,y,sin(a)*r)}
     for(let i=0;i<15;i++){const a=i*2.4,r=1.25*Math.sqrt(i/15);add(new T.IcosahedronGeometry(.46+.14*sin(i*3),0).rotateX(i*2).rotateY(i),mat(i%3?0xf0a83c:0x54d8cc),cos(a)*r,2.72-.24*r+(i<5?.3:0),sin(a)*r)}
     // The bail: a bow of iron over the top, with a ring for the chain.
     add(new T.TorusGeometry(1.86,.12,8,24,PI),iron,0,2.3,0);add(new T.TorusGeometry(.3,.1,8,16),iron,0,4.4,0)
     for(const k of [-1,1])add(new T.CylinderGeometry(.24,.24,.3,14).rotateZ(PI/2),brass,k*1.86,2.3,0)
   }),{roughness:.48,metalness:.25})
   // Chain links, every second one turned.
   const LINKS=26,link=new T.InstancedMesh(new T.TorusGeometry(.2,.065,6,14).scale(1,1.5,1),new T.MeshStandardMaterial({color:0x4a4246,roughness:.4,metalness:.6}),LINKS);link.castShadow=true;link.frustumCulled=false
   hang.add(bucket,link);o.add(hang);parent.add(o)
   const pivot=new T.Vector3(),up=new T.Vector3(0,1,0),M=new T.Matrix4(),q=[0,PI/2].map(a=>new T.Matrix4().makeRotationY(a))
   return Object.assign(o,{go(t,side,pace,at){
     pivot.set(at.p.x,at.p.lift+derrick.rope+2.4,at.p.z);o.updateMatrixWorld(true);o.worldToLocal(pivot)
     const long=pivot.length(),step=(long-4.6)/(LINKS-1);hang.quaternion.setFromUnitVectors(up,pivot.normalize())
     for(let i=0;i<LINKS;i++)link.setMatrixAt(i,M.copy(q[i%2]).setPosition(0,4.65+i*step,0));link.instanceMatrix.needsUpdate=true
   }})
 }
}
// The sheriff of Main Street: a cactus as high as a house who waves the racers off and
// lifts his hat to whoever comes past.
export function sheriff({kit,scene,terrain,x,z,turn,size=1.5,moving}){
 const {mat,add,claim}=kit,green=mat(0x4f8f58),deep=mat(0x3b7047),white=mat(0xfff6e4),black=mat(0x1d1a1e),tash=mat(0x6b3d22),felt=mat(0xc08a4c),band=mat(0x7a2f22),red=mat(0xc8402c),gold=mat(0xf0b73a),wood=mat(0x9a6636),pink=mat(0xe8729a)
 const turned=(l,k=40)=>new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),k)
 // Ribs all round, as on the other cacti.
 const rib=(g,n=12,deepness=.075)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){const a=atan2(P.getZ(i),P.getX(i)),k=1+deepness*cos(a*n);P.setXYZ(i,P.getX(i)*k,P.getY(i),P.getZ(i)*k)}g.computeVertexNormals();return g}
 const limb=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),26,r,16),ball=(r,a=20)=>new T.SphereGeometry(r,a,14)
 const root=new T.Group(),hat=new T.Group(),arm=new T.Group()
 root.add(bake(kit.piece(()=>{
   add(turned([[0,-3],[3.3,-3],[3.4,.2],[3.1,.5],[0,.5]],30),wood);for(const y of [-.5,-1.6])add(new T.TorusGeometry(3.42,.12,8,40).rotateX(PI/2),black,0,y,0)
   add(rib(turned([[0,.4],[1.75,.4],[2,1.4],[1.95,3.4],[1.86,5.4],[1.9,7.2],[1.72,8.6],[1.2,9.5],[.5,9.9],[0,9.95]],96)),green)
   for(let i=0;i<34;i++){const a=i*2.4,y=1+(i*.618%1)*7.6;if(cos(a-PI/2)>.55&&y>4.4)continue;add(new T.ConeGeometry(.045,.34,5).rotateZ(-PI/2).rotateY(-a),white,cos(a)*2.06,y,sin(a)*2.06)}
   // Face.
   for(const s of [-1,1]){add(ball(.58).scale(1,1.15,.55),white,s*.68,7.5,1.68);add(ball(.29).scale(1,1.2,.6),black,s*.6,7.46,2);add(ball(.09),white,s*.6-.1,7.62,2.16);add(new T.CapsuleGeometry(.13,.8,6,12).rotateZ(PI/2-s*.22),deep,s*.7,8.32,1.78)
     add(limb([[0,6.5,2.12],[s*.55,6.62,2.18],[s*1.15,6.3,1.95],[s*1.6,6.62,1.6]],.21),tash);add(ball(.21,12),tash,s*1.6,6.62,1.6)}
   add(ball(.36),deep,0,6.95,2.05);add(limb([[-.42,5.98,2.02],[0,5.82,2.1],[.42,5.98,2.02]],.08),black)
   // Bandana, belt, and a badge in the shape of a cog.
   add(new T.TorusGeometry(1.88,.3,12,44).rotateX(PI/2),red,0,5.2,0);add(new T.ConeGeometry(1.05,1.7,4,1).rotateY(PI/4).rotateX(PI).scale(1,1,.3),red,0,4.4,1.86)
   add(new T.TorusGeometry(2,.24,10,44).rotateX(PI/2).scale(1,1.3,1),tash,0,2.2,0);add(new RoundedBoxGeometry(1.05,.8,.3,2,.1),gold,0,2.2,2.24)
   add(new T.CylinderGeometry(.42,.42,.16,24).rotateX(PI/2),gold,1,3.7,1.86);for(let i=0;i<8;i++)add(new RoundedBoxGeometry(.2,.24,.15,1,.04).translate(0,.48,0).rotateZ(i*PI/4),gold,1,3.7,1.86);add(ball(.17,14),band,1,3.7,1.95)
   // The arm at rest, with a hand on the hip, and a flower on its bend.
   add(rib(limb([[-1.7,4.4,0],[-3,4.3,.1],[-3.5,3.4,.4],[-2.9,2.6,1],[-2.1,2.4,1.5]],.62),1,0),green);add(ball(.72),white,-2,2.45,1.6)
   for(let i=0;i<6;i++)add(ball(.24,10).scale(1,.5,1),pink,-3.5+.3*cos(i*PI/3),4.5,.1+.3*sin(i*PI/3));add(ball(.17,10),gold,-3.5,4.62,.1)
 }),{roughness:.62,metalness:0}))
 hat.add(bake(kit.piece(()=>{
   const brim=turned([[0,0],[1.6,0],[2.6,.05],[3.05,.22],[3.1,.36],[2.6,.24],[1.6,.2],[0,.2]],48),P=brim.attributes.position;for(let i=0;i<P.count;i++){const a=atan2(P.getZ(i),P.getX(i)),r=hypot(P.getX(i),P.getZ(i));P.setY(i,P.getY(i)+.085*r*r*cos(a)**2-.03*r*r*sin(a)**2)}brim.computeVertexNormals();add(brim,felt)
   const crown=turned([[1.72,.1],[1.66,.9],[1.5,1.8],[1.2,2.15],[.6,2.05],[0,1.8]],40),C=crown.attributes.position;for(let i=0;i<C.count;i++){const a=atan2(C.getZ(i),C.getX(i)),k=C.getY(i)>1?1-.16*max(0,sin(a))**3:1;C.setXYZ(i,C.getX(i)*k,C.getY(i),C.getZ(i)*k)}crown.computeVertexNormals();add(crown,felt)
   add(turned([[1.74,.22],[1.79,.26],[1.76,.72],[1.7,.76]],40),band);add(new T.CylinderGeometry(.3,.3,.12,18).rotateX(PI/2),gold,0,.5,1.78)
 }),{roughness:.75,metalness:0}))
 hat.position.set(0,8.9,-.1);root.add(hat)
 // The waving arm holds a checkered flag.
 arm.add(bake(kit.piece(()=>{
   add(limb([[-.4,0,0],[1.1,-.1,0],[1.9,.6,0],[2,1.9,0],[2,2.9,0]],.62),green);add(ball(.74),white,2,3.1,0);add(new T.TorusGeometry(.62,.16,8,24).rotateX(PI/2),red,2,2.5,0)
   add(new T.CylinderGeometry(.09,.09,5,10),wood,2,5.2,.2);add(ball(.2,12),gold,2,7.7,.2)
 }),{roughness:.62,metalness:0}));arm.position.set(1.7,4.5,0);root.add(arm)
 const cloth=new T.PlaneGeometry(3,2,18,8).translate(1.5,0,0),still=cloth.attributes.position.array.slice(),flag=new T.Mesh(cloth,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.7,map:kit.paint(384,256,(c,w,h)=>{for(let i=0;i<6;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#1f2224':'#fbf3e2';c.fillRect(i*w/6,j*h/4,w/6,h/4)}})}))
 flag.position.set(2.05,6.5,.2);flag.castShadow=true;arm.add(flag)
 const y=terrain(x,z);root.position.set(x,y+1.4*size,z);root.rotation.order='YXZ';root.rotation.y=turn;root.scale.setScalar(size);scene.add(root);claim(x,z,4*size)
 let near=0
 moving.push((t,dt=0,px=1e9,pz=1e9)=>{
   const far=hypot(px-x,pz-z);if(far>190)return
   near+=((far<46?1:0)-near)*min(1,dt*4)
   root.rotation.z=.035*sin(t*1.7);root.position.y=y+1.4*size+.12*abs(sin(t*1.7))
   arm.rotation.z=.1+.3*sin(t*3.1);arm.rotation.x=.12*cos(t*3.1)
   hat.position.y=8.9+near*(1.5+.25*sin(t*5));hat.rotation.x=.06+near*.32;hat.rotation.z=.05*sin(t*1.7+1)
   if(far<130){const P=cloth.attributes.position;for(let i=0;i<P.count;i++){const u=still[i*3]/3;P.setZ(i,.36*u*sin(t*7-u*7+still[i*3+1]));P.setY(i,still[i*3+1]-.12*u*sin(t*3.5-u*4))}P.needsUpdate=true;cloth.computeVertexNormals()}
 })
}

// The short way past the trestle: a tunnel through the rock, deep in loose ore.
export function stampMill({kit,scene,terrain,timber,stone,strata,soil,lanterns,glowing}){
 const {mat,add,box,rod,lathe,cylinder,claim,paint,show}=kit,cut=layout.cuts[0],list=cut.path,edge=(p,s)=>s*(s>0?p.right:p.left),at=(p,o,h=0)=>[p.x-p.dz*o,layout.level(p,o,0,true)+h,p.z+p.dx*o]
 // `line(p,t)` gives the place across and the height over the road, from t=0 to 1.
 const ribbon=(a,b,cols,line,uv)=>{
   const pos=[],tex=[],idx=[],W=cols+1
   for(let i=a;i<=b;i++)for(let k=0;k<=cols;k++){const p=list[i],[o,h]=line(p,k/cols,i);pos.push(...at(p,o,h));tex.push(...uv(o,p.s,k/cols))}
   for(let r=0;r<b-a;r++)for(let k=0;k<cols;k++){const q=r*W+k;idx.push(q,q+1,q+W+1,q,q+W+1,q+W)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals();return g
 }
 const lap=layout.path.filter(p=>p.distance>cut.from-30&&p.distance<cut.to+30),beyond=(x,z)=>{let best=1e9,out=9;for(const q of lap){const d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;const off=(z-q.z)*q.dx-(x-q.x)*q.dz;out=off>0?off-q.right:-off-q.left}}return out}
 // Broken ore: dark stones with veins of gold and turquoise.
 const ore=mat(0xffffff,{roughness:.85,map:paint(512,512,(c,w,h)=>{
   c.fillStyle='#5e4032';c.fillRect(0,0,w,h);const rand=kit.rand
   for(let i=0;i<420;i++){const x=rand()*w,y=rand()*h,r=7+rand()*17,a0=rand()*7,tone=i%19===0?'#e6b04a':i%31===0?'#5fc4bc':['#7d5742','#8d6650','#6d4a39','#9b745b'][i%4];for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h])for(const [s,color,k] of [[1.14,'#3d2820b0',3],[1,tone,0],[.55,'#ffffff18',-2]]){c.fillStyle=color;c.beginPath();for(let j=0;j<7;j++){const a=a0+j*PI*2/7,R=r*s*(.82+.18*sin(j*2.3+i));c.lineTo(X+cos(a)*R,Y+k+sin(a)*R*.85)}c.fill()}}
 })})
 const a=max(2,cut.free[0]-10),b=min(list.length-3,cut.free[1]+10)
 show(ribbon(a,b,16,(p,t)=>{const o=-p.left+t*(p.left+p.right),q=at(p,o),s=beyond(q[0],q[2]);return [o,s<-.25?-.12:s<.4?.02:.03+.05*sin(p.s*1.3+o*1.1)**2]},(o,d)=>[o/8,d/8]),ore,{cut:false})
 const index=s=>list.findIndex(p=>p.s>=s),from=index(cave.from),to=index(cave.to)
 // Logs along both edges, outside the rock.
 for(const s of [-1,1])for(const [i,j] of layout.closed(list,s,.35)){
   const post=k=>{const p=list[k],[x,y,z]=at(p,edge(p,s)+s*.4);add(new T.CylinderGeometry(.3,.34,3,12),timber[1],x,y+.4,z);add(new T.SphereGeometry(.31,14,8,0,7,0,PI/2).scale(1,.5,1),timber[0],x,y+1.9,z)}
   for(const [m,n] of [[i,min(j,from+1)],[max(i,to-1),j]])if(n-m>2){const step=6;for(let k=m;k<n;k+=step){const e=min(n,k+step);post(k);for(const h of [.55,1.25]){const p=list[k],q=list[e];rod(timber[2],at(p,edge(p,s)+s*.4,h),at(q,edge(q,s)+s*.4,h),.24,.24,10)}}post(n)}
 }
 // Where the barrier of the lap ends.
 for(const s of [-1,1])for(const [i,j] of layout.closed(layout.path,s,.4))for(const k of [i,j]){if(k<=0||k>=layout.path.length-1)continue;const p=layout.path[k],o=edge(p,s)+s*.6,x=p.x-p.dz*o,z=p.z+p.dx*o,y=level(p,edge(p,s));add(new T.CylinderGeometry(.55,.6,3.2,16),timber[0],x,y+.7,z);add(new T.TorusGeometry(.58,.1,8,20).rotateX(PI/2),kit.iron??=mat(0x3a3438,{roughness:.5,metalness:.4}),x,y+1.7,z);add(new T.SphereGeometry(.56,18,10,0,7,0,PI/2).scale(1,.5,1),timber[2],x,y+2.3,z)}
 // The rock: a smooth vault inside, layered cliffs outside, closed at both mouths.
 const K=26,pow=(v,k)=>Math.sign(v)*abs(v)**k,inside=(p,k)=>{const a=PI*(1-k/K),W=p.right+.42;return [cos(a)<0?-W*abs(cos(a))**.42:W*abs(cos(a))**.42,-.5+8.9*sin(a)**.62*(1+.035*sin(p.s*.9+k*1.7))]}
 const outside=(p,k)=>{const a=PI*(1-k/K),side=cos(a),wide=side>0?9.2:14,end=1-.16*(1-ease(min(p.s-cave.from,cave.to-p.s)/7)),o=pow(side,.34)*wide*end*(1+.05*sin(p.s*.42+k)+.03*sin(p.s*1.1+k*2)),h=min(15,(16.4+.8*sin(p.s*.23))*end*sin(a)**.3);const x=p.x-p.dz*o,z=p.z+p.dx*o;return [o,k===0||k===K?terrain(x,z)-2-layout.level(p,o,0,true):h-(sin(a)<.12?1.5:0)]}
 const vault=[],shell=[]
 const sheet=(ring,flip,out)=>{const pos=[],uv=[],idx=[],W=K+1;for(let i=from,r=0;;i=min(to,i+4),r++){const p=list[i];for(let k=0;k<=K;k++){const [o,h]=ring(p,k),[x,y,z]=at(p,o,h);pos.push(x,y,z);uv.push((p.s+abs(o)*.6)/64,y/HIGH)}if(i===to){for(let q=0;q<r;q++)for(let k=0;k<K;k++){const e=q*W+k;flip?idx.push(e,e+1,e+W+1,e,e+W+1,e+W):idx.push(e,e+W+1,e+1,e,e+W,e+W+1)}break}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();out.push(g)}
 sheet(inside,true,vault);sheet(outside,false,shell)
 for(const i of [from,to]){const p=list[i],pos=[],uv=[],idx=[];for(let k=0;k<=K;k++)for(let r=0;r<=4;r++){const u=inside(p,k),v=outside(p,k),t=r/4,o=r===4?v[0]:u[0]+(v[0]-u[0])*t,h=r===4?v[1]:u[1]+(v[1]-u[1])*t,push=r%4?(i===from?-1:1)*1.5*sin(PI*t)*(1+.3*sin(k*1.9)):0,[x,y,z]=at(p,o,h);pos.push(x+p.dx*push,y,z+p.dz*push);uv.push(o/64,y/HIGH)}
   for(let k=0;k<K;k++)for(let r=0;r<4;r++){const e=k*5+r;i===from?idx.push(e,e+1,e+6,e,e+6,e+5):idx.push(e,e+6,e+1,e,e+5,e+6)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();shell.push(g)}
 const dark=mat(0xe0a488,{map:strata,roughness:.95,side:T.DoubleSide,emissive:0xa8704a,emissiveMap:strata,emissiveIntensity:.3})
 for(const g of vault){const o=new T.Mesh(g,dark);o.castShadow=o.receiveShadow=true;scene.add(o)}
 {const o=new T.Mesh(toCreasedNormals(mergeGeometries(shell),.7),stone);o.castShadow=o.receiveShadow=true;scene.add(o)}
 // Frames of timber inside with a lantern on each, and a sign over the way in.
 const frames=[from+1,to-1];for(let s=cave.from+8;s<cave.to-4;s+=9)frames.push(index(s))
 for(const i of frames){
   const p=list[i],yaw=atan2(-p.dx,-p.dz),big=i===from+1||i===to-1,W=p.right+.1,T0=big?7.2:6.7
   for(const s of [-1,1]){const [x,y,z]=at(p,s*W);box(timber[0],x,y+T0/2-.3,z,.62,T0+.6,.7,.06,0,yaw);const e=at(p,s*(W-.2),T0-1.9),f=at(p,s*(W-2),T0-.2);rod(timber[1],e,f,.2,.2,8)}
   const [x,y,z]=at(p,0,T0);box(timber[1],x,y,z,W*2+1.5,.75,.8,.06,0,yaw)
   if(!big)for(const s of [-1,1]){const [u,v,w]=at(p,s*(W-1.35),T0-1.3);rod(kit.iron,[u,v+.6,w],[u,v+1.1,w],.05,.05,6);lathe(glowing(),[[0,-.6],[.32,-.55],[.38,0],[.32,.42],[0,.46]],u,v,w,12);lathe(timber[1],[[0,.8],[.42,.6],[.46,.45],[0,.45]],u,v,w,10);lanterns.push([u,v,w,.7])}
 }
 {
   const p=list[from],yaw=atan2(-p.dx,-p.dz),[x,y,z]=at(p,0,8.7),face=mat(0xffffff,{roughness:.7,map:paint(1024,256,(c,w,h)=>{c.fillStyle='#f2b233';c.fillRect(0,0,w,h);c.strokeStyle='#1f2226';c.lineWidth=16;c.strokeRect(14,14,w-28,h-28);c.fillStyle='#1f2226';c.textAlign='center';c.textBaseline='middle';c.font='800 128px B, sans-serif';c.fillText('STAMP MILL',w/2+70,h/2+8,700);c.beginPath();for(const [u,v] of [[150,34],[72,142],[122,142],[104,222],[186,108],[136,108]])c.lineTo(u+10,v);c.fill()})})
   box(timber[2],x-p.dx*1.9,y,z-p.dz*1.9,8,2.3,.3,.08,0,yaw);add(new T.PlaneGeometry(7.7,1.95),face,x-p.dx*2.07,y,z-p.dz*2.07,0,yaw)
   for(const s of [-1,1])rod(timber[0],at(p,s*3,7),[x-p.dx*1.7-p.dz*s*3,y-.6,z-p.dz*1.7+p.dx*s*3],.2,.2,8)
 }
 // Crystals in the walls, above the cars, and one lamp each side of the way in.
 for(let n=0,s=cave.from+4;s<cave.to-3;s+=3,n++){
   const p=list[index(s)],side=n%2?1:-1,o=side*(p.right+.35),h=3.7+1.5*sin(n*2.1)**2,color=n%3?(kit.teal??=mat(0x54d8cc,{roughness:.3,emissive:0x1f8f88,emissiveIntensity:.6})):(kit.gold??=mat(0xe0a03c,{roughness:.4,emissive:0x8a5210,emissiveIntensity:.5}))
   {const [x,y,z]=at(p,o+side*.1,h);add(new T.SphereGeometry(.75,14,10).scale(.3,.62,1.7),kit.lode??=mat(0xa04a38,{roughness:.9}),x,y,z)}
   for(let k=0;k<5;k++){const [x,y,z]=at(p,o,h+.3*sin(k*2.4)*(k>0)),size=k?.5+.14*sin(k*3+n):.95,g=new T.CylinderGeometry(.02,.24*size+.06,1.5*size,6).translate(0,.6*size,0).rotateX((k-2)*.3).rotateZ(side*(1.05+.3*sin(k*4)));add(g,color,x,y,z+(k?(k-2.5)*.42:0),0,atan2(-p.dx,-p.dz))}
 }
 for(const s of [-1,1]){const p=list[from-1],[x,y,z]=at(p,s*(p.right+.75),5.1);lathe(glowing(),[[0,-.6],[.32,-.55],[.38,0],[.32,.42],[0,.46]],x-p.dx,y,z-p.dz,12);lathe(timber[1],[[0,.8],[.42,.6],[.46,.45],[0,.45]],x-p.dx,y,z-p.dz,10);rod(timber[1],[x-p.dx*1.2,y+.8,z-p.dz*1.2],[x+p.dx*.6,y+.8,z+p.dz*.6],.12,.12,8);lanterns.push([x-p.dx,y,z-p.dz,.9])}
 // Heaps of ore before the mouth and behind.
 for(const [i,s] of [[from-6,1],[to+6,-1],[to+5,1]]){const p=list[clamp(i,0,list.length-1)],o=edge(p,s)+s*3,x=p.x-p.dz*o,z=p.z+p.dx*o,y=terrain(x,z);if(layout.near(x,z)&&beyond(x,z)<2.5)continue;for(let k=0;k<16;k++){const a=k*2.4,r=1.9*Math.sqrt(k/16);add(new T.IcosahedronGeometry(.62+.2*sin(k*3),0).rotateX(k).rotateY(k*2),k%4?(kit.gold??=mat(0xe0a03c,{roughness:.45})):(kit.teal??=mat(0x54d8cc,{roughness:.35})),x+cos(a)*r,y+.25+(1-r/2)*1.1,z+sin(a)*r)}claim(x,z,2.4)}
 for(let i=a;i<b;i+=8)claim(list[i].x,list[i].z,i>from&&i<to?9:5)
}
// Three iron stamps in a row across the tunnel. They shiver, drop, and are wound up again.
export const stamps=({kit,spray})=>{
 const {mat,add}=kit
 return parent=>{
   const o=new T.Group(),iron=mat(0x4a4348),bright=mat(0x9d9698),brass=mat(0xd9a441),red=mat(0xb93a2a),R=(w,h,d,r=.08)=>new RoundedBoxGeometry(w,h,d,3,r)
   const group=[-1,0,1].map(k=>{const m=bake(kit.piece(()=>{
     add(R(3,.5,2.2,.12),bright,0,.25,0);add(R(2.7,1.3,1.95,.16),red,0,1.1,0);for(const s of [-1,1]){add(R(.12,1.36,2.02,.04),iron,s*.9,1.1,0);for(const u of [-.7,.7])add(new T.SphereGeometry(.09,10,8),brass,s*1.37,1.45,u)}
     add(new T.CylinderGeometry(.62,.8,.5,24),iron,0,1.95,0);add(new T.CylinderGeometry(.3,.3,7,18),bright,0,5.4,0);add(new T.CylinderGeometry(.55,.55,.35,20),brass,0,4.2,0)
   }),{roughness:.42,metalness:.45});m.position.z=k*2.35;o.add(m);return m})
   // The plate they fall on, striped yellow and black, flush with the road.
   const plate=new T.Mesh(new T.PlaneGeometry(3.6,7.2).rotateX(-PI/2),mat(0xffffff,{roughness:.6,metalness:.2,polygonOffset:true,polygonOffsetFactor:-2,map:kit.paint(256,512,(c,w,h)=>{c.fillStyle='#5a5256';c.fillRect(0,0,w,h);c.save();c.beginPath();c.rect(0,0,w,h);c.rect(w-34,34,68-w,h-68);c.clip();for(let y=-w;y<h+w;y+=64){c.fillStyle='#f2b233';c.beginPath();c.moveTo(0,y);c.lineTo(w,y-w);c.lineTo(w,y-w+32);c.lineTo(0,y+32);c.fill()}c.restore()})}))
   plate.position.y=.1;plate.receiveShadow=true;const lamp=new T.Mesh(new T.SphereGeometry(.34,18,12),mat(0x5a120a,{emissive:0xff2a12,emissiveIntensity:0,roughness:.3})),dust=spray(18,{color:0xd9b48a,opacity:.5});lamp.position.set(1.8,6.1,0);o.add(plate,lamp,dust.mesh);parent.add(o)
   return Object.assign(o,{go(t,side,pace,at){
     const down=at.here?ease(at.burst/.1)*(1-ease((at.burst-.55)/.45)):0,warn=at.here?0:at.warn
     group.forEach((m,i)=>{m.position.y=.12+4.9*(1-down)+(warn?.3*warn+.06*sin(t*46+i*2):0)})
     lamp.material.emissiveIntensity=at.here?3:warn>0&&Math.floor(t*8)%2?3:.1
     dust.each((i,put)=>{const f=at.here?at.burst:1,a=i*2.4;put(cos(a)*(1.6+2.4*f),.2+.9*f,sin(a)*(2.6+1.4*f),.8+1.8*f,at.here&&f>.08?.8*(1-f):0)})
   }})
 }
}
