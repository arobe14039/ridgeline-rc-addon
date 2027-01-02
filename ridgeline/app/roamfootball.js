// The Crumb Bowl in the browser: draws the ball and the score on two rows of beads, and says who scored. roambowl.js has the rules.
// The shapes are from ridgeline-unreal, scripts/kitchen/export/room/crumbbowl.js, things().
import * as T from 'three'
import {ball,SCORE,FIRST,PITCH,holdUnder,words} from './roambowl.js'
import {addPart} from './roomparts.js'
const {min,max,abs,atan2,sqrt,hypot,PI}=Math,teal=0x2f7f7c,red=0xc23b2c,mustard=0xd9a441,blue=0x2f6f9a,cream=0xf6ead0,LATE=.12
// Leather patches on a dark ball: twelve of five corners in four colors, twenty of six.
function sewn(){
 const r=ball.r,g=(1+sqrt(5))/2,P=[],pos=[],nor=[],col=[],idx=[],V=(...a)=>new T.Vector3(...a),c=new T.Color()
 for(const a of [-1,1])for(const b of [-g,g])P.push(V(0,a,b),V(a,b,0),V(b,0,a))
 const near=(a,b)=>a!==b&&a.distanceTo(b)<2.1,third=(a,b)=>a.clone().lerp(b,1/3),m=5
 const patch=(ring,color)=>{
   const mid=ring.reduce((s,p)=>s.add(p),V(0,0,0)).multiplyScalar(1/ring.length),n=mid.clone().normalize(),e=ring[0].clone().sub(mid).projectOnPlane(n).normalize(),f=n.clone().cross(e),turn=p=>{const q=p.clone().sub(mid);return atan2(q.dot(f),q.dot(e))}
   ring.sort((a,b)=>turn(a)-turn(b));c.setHex(color)
   ring.forEach((A,s)=>{const B=ring[(s+1)%ring.length],o=pos.length/3,q=(i,j)=>o+i*(i+1)/2+j
     for(let i=0;i<=m;i++)for(let j=0;j<=i;j++){const u=i/m,p=mid.clone().lerp(A.clone().lerp(B,i?j/i:0),u*.965).normalize();nor.push(p.x,p.y,p.z);p.multiplyScalar(r*(i===m?.974:1-.012*u**5));pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)}
     for(let i=0;i<m;i++)for(let j=0;j<=i;j++){idx.push(q(i,j),q(i+1,j),q(i+1,j+1));if(j<i)idx.push(q(i,j),q(i+1,j+1),q(i,j+1))}})}
 P.forEach((a,i)=>patch(P.filter(b=>near(a,b)).map(b=>third(a,b)),[teal,red,mustard,blue][i%4]))
 for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){const [a,b,d]=[P[i],P[j],P[k]];if(near(a,b)&&near(b,d)&&near(a,d))patch([[a,b],[b,a],[b,d],[d,b],[d,a],[a,d]].map(q=>third(...q)),cream)}
 const s=new T.SphereGeometry(r*.976,28,18),o=pos.length/3;c.setHex(0x3a2a26);pos.push(...s.attributes.position.array);nor.push(...s.attributes.normal.array);for(let i=0;i<s.attributes.position.count;i++)col.push(c.r,c.g,c.b);for(const i of s.index.array)idx.push(i+o)
 return shape(pos,nor,col,idx)
}
const shape=(pos,nor,col,idx)=>{const g=new T.BufferGeometry();for(const [n,a] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),3));g.setIndex(idx);return g}
// A wooden bead on its rod, with a painted ring.
function bead(color){
 const part=(list,hex)=>{const g=new T.LatheGeometry(list.map(([r,y])=>new T.Vector2(r,y)),32).rotateZ(-PI/2),c=new T.Color(hex);return [g,c]},turned=new T.SplineCurve([[.2,-.86],[.62,-.9],[.92,-.6],[1,0],[.92,.6],[.62,.9],[.2,.86]].map(a=>new T.Vector2(...a))).getPoints(24).map(p=>[p.x,p.y])
 const pos=[],nor=[],col=[],idx=[];for(const [g,c] of [part(turned,color),part([[1,-.1],[1.012,-.06],[1.012,.06],[1,.1]],cream)]){const o=pos.length/3;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b);for(const i of g.index.array)idx.push(i+o)}
 return shape(pos,nor,col,idx)
}
export function createFootball(o){
 const root=new T.Group(),p=new T.Vector3(ball.x,ball.y,ball.z),q=new T.Quaternion(),mesh=new T.Object3D(),thing={shape:ball,mesh,p,q,range:ball.r,vx:0,vz:0,touch:0},base=p.clone(),pace=new T.Vector3(),m=new T.Matrix4()
 let built=null,goals=[0,0],heard=0,off=null,shown=[0,1].map(()=>Array(FIRST).fill(0)),first=true
 root.name='roam football';mesh.position.copy(p)
 const there=()=>o.height(PITCH.x,PITCH.z-PITCH.wide-.4,PITCH.y+5)>PITCH.y+3
 function build(){
   const stuff=new T.MeshStandardMaterial({vertexColors:true,roughness:.62}),b=new T.Mesh(sewn(),stuff),rows=[red,blue].map(c=>new T.InstancedMesh(bead(c),new T.MeshStandardMaterial({vertexColors:true,roughness:.35}),FIRST))
   b.castShadow=b.receiveShadow=true;b.userData.item=true;mesh.add(b);root.add(mesh)
   for(const r of rows){r.castShadow=true;r.frustumCulled=false;r.userData.item=true;root.add(r)}
   built={rows};lay(0,true)
   off=addPart({box:{x0:PITCH.x-45,x1:PITCH.x+45,z0:PITCH.z-30,z1:PITCH.z+30},hold:(rig,b)=>max(holdUnder(rig,b),rig===o.sim()?o.shove(rig,[thing]):0)})
 }
 // Beads wait at one end of their rod and slide to the other, the nearest to the gap first. Seen from the pitch, west is on the right.
 function lay(dt,all){
   const {half,r,x,y,z}=SCORE,step=r*2.04
   built.rows.forEach((row,s)=>{let moves=!!all
     for(let i=0;i<FIRST;i++){const want=+(i<goals[s]),was=shown[s][i];if(want!==was){shown[s][i]=was+max(-dt*1.1,min(dt*1.1,want-was));moves=true}
       if(!moves)continue
       const t=shown[s][i],e=t*t*(3-2*t),a=-half+r+(FIRST-1-i)*step,b=half-r-i*step;row.setMatrixAt(i,m.makeRotationX(e*5).setPosition(x-(a+(b-a)*e),y[s],z))}
     if(moves)row.instanceMatrix.needsUpdate=true})
 }
 return {thing,
   get here(){return !!built&&!!root.parent},
   place(a,full){
     const now=performance.now(),t=(now-heard)/1000,far=hypot(a[0]-base.x,a[1]-base.y,a[2]-base.z)
     if(!full&&!first&&t<.4&&far<8)pace.set((a[0]-base.x)/t,(a[1]-base.y)/t,(a[2]-base.z)/t);else pace.set(0,0,0)
     base.fromArray(a);q.fromArray(a,3).normalize();heard=now;if(full||first||far>8){p.copy(base);mesh.position.copy(p);mesh.quaternion.copy(q)}first=false
   },
   score(list,full){goals=[...list];if(full&&built){shown=goals.map(n=>Array.from({length:FIRST},(_,i)=>+(i<n)));lay(0,true)}},
   news(win,idle){if(idle)o.say(words(goals,win),'good',win?5:3);o.sound(win?'win':'done',.8)},
   update(dt){
     if(!built){if(!there())return;build()}
     if(root.parent!==o.scene())o.scene().add(root)
     // It goes on a little by itself between two messages.
     const age=min((performance.now()-heard)/1000,LATE);p.copy(base).addScaledVector(pace,age);p.y=max(p.y,PITCH.y+ball.r)
     mesh.position.lerp(p,1-Math.exp(-30*dt));mesh.quaternion.slerp(q,1-Math.exp(-30*dt))
     const e=o.cam.position;root.visible=hypot(e.x-PITCH.x,e.z-PITCH.z)<260;lay(dt)
   },
   clear(){goals=[0,0];first=true;pace.set(0,0,0);base.set(ball.x,ball.y,ball.z);p.copy(base);q.identity();mesh.position.copy(p);mesh.quaternion.identity();if(built)lay(9);root.removeFromParent()}
 }
}
