// The tow line as it is seen: baker's twine from a spool on the bumper to a paper clip at the other end. It lies on the ground and on books, and goes round
// cans, posts and vehicles. Seen only, it pulls nothing. From ridgeline-unreal, Roam/RidgeTwine.cpp.
import * as T from 'three'
import {TwineLine,BENDS,FINE,NONE} from './roamtwinerules.js'
import {loadRoamModels,roamModel} from './roammodels.js'
import {outline} from './props.js'
const {min,max,abs,cos,sin,hypot,atan2,asin,PI}=Math,V=T.Vector3
const RINGS=BENDS*FINE+1,SIDES=8,RADIUS=.025,TURN=.22,WIDEST=4,STEP=.6
// A red strand among cream ones, wound around the cord.
let cord=null
function material(){
 if(cord)return cord
 cord=new T.MeshStandardMaterial({roughness:.85});cord.defines={USE_UV:''}
 cord.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`float s=fract(vUv.x+vUv.y),edge=max(fwidth(vUv.x+vUv.y),.02),red=smoothstep(0.,edge,s)*(1.-smoothstep(.34,.34+edge,s));
  diffuseColor.rgb=mix(vec3(.8,.72,.58),vec3(.55,.035,.03),red)*mix(1.,.6+.4*abs(sin(s*9.42478)),clamp(1.-edge*3.,0.,1.));`)}
 cord.customProgramCacheKey=()=>'twine'
 return cord
}
function createTwine(){
 const group=new T.Group(),line=new TwineLine(),spool=new T.Group(),clip=new T.Group(),n=RINGS*(SIDES+1),g=new T.BufferGeometry(),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),index=[]
 for(let k=0;k+1<RINGS;k++)for(let j=0;j<SIDES;j++){const a=k*(SIDES+1)+j,b=a+SIDES+1;index.push(a,a+1,b,a+1,b+1,b)}
 for(const [name,a,size] of [['position',P,3],['normal',N,3],['uv',U,2]])g.setAttribute(name,new T.BufferAttribute(a,size).setUsage(T.DynamicDrawUsage))
 g.setIndex(index);const mesh=new T.Mesh(g,material());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh,spool,clip);group.name='tow line'
 const mid=Array.from({length:RINGS},()=>new V()),p=[0,0,0],way=new V(),aside=new V(),other=new V(),turn=new T.Euler(0,0,0,'YZX'),from=new V(),to=new V()
 return {group,spool,clip,line,far:new V(),key:'',seen:true,
   // The spool stands already. `far`: where the clip's tip is.
   draw(long,dt,floor,shape){
     from.set(.17,0,0).applyQuaternion(spool.quaternion).add(spool.position)
     way.subVectors(this.far,spool.position);const d=way.length()||1;turn.set(0,atan2(-way.z,way.x),asin(way.y/d));clip.quaternion.setFromEuler(turn);clip.position.copy(this.far)
     to.set(-.44,0,0).applyQuaternion(clip.quaternion).add(this.far)
     line.step([from.x,from.z,from.y],[to.x,to.z,to.y],long,min(dt,.25),floor,shape)
     mesh.position.copy(from);let run=0
     for(let k=0;k<RINGS;k++){line.point(k,p);mid[k].set(p[0],p[2],p[1]).sub(from)}
     for(let k=0;k<RINGS;k++){
       if(k)run+=mid[k].distanceTo(mid[k-1])
       way.subVectors(mid[min(k+1,RINGS-1)],mid[max(k-1,0)]);if(way.lengthSq()<1e-9)way.set(0,0,1);way.normalize()
       // Carried on from ring to ring, so that the cord never twists.
       if(!k)aside.set(+(abs(way.y)>=.95),+(abs(way.y)<.95),0)
       aside.addScaledVector(way,-aside.dot(way));if(aside.lengthSq()<1e-9)aside.set(1,0,0);aside.normalize();other.crossVectors(way,aside)
       for(let j=0;j<=SIDES;j++){const a=2*PI*j/SIDES,c=cos(a),s=sin(a),i=k*(SIDES+1)+j,x=aside.x*c+other.x*s,y=aside.y*c+other.y*s,z=aside.z*c+other.z*s
         N[i*3]=x;N[i*3+1]=y;N[i*3+2]=z;P[i*3]=mid[k].x+x*RADIUS;P[i*3+1]=mid[k].y+y*RADIUS;P[i*3+2]=mid[k].z+z*RADIUS;U[i*2]=run/TURN;U[i*2+1]=j/SIDES}
     }
     for(const a of Object.values(g.attributes))a.needsUpdate=true
   },
   dispose(){group.removeFromParent();g.dispose()}}
}
const EIGHT=Array.from({length:8},(_,k)=>[cos(PI/4*(k+.5))/cos(PI/8),sin(PI/4*(k+.5))/cos(PI/8)])
// `o.height`: the ground, `o.top`: how high a loose thing is at a place, `o.posts`: fixed upright things near a place.
export function createTwines(o){
 const twines=new Map(),v=new V(),q=new T.Quaternion();let ready=false
 // link: the server's row. cars: {id, p, q, model} of everybody who is seen.
 function one(t,data,cars,loose,dt){
   const [a,b,index,long]=data,car=cars.get(a),friend=b?cars.get(b):null,rear=data[14]??0,size=outline(car.model),{spool,far,line}=t
   spool.position.set(0,.04,rear?size.rear-.02:.02-size.front).applyQuaternion(car.q).add(car.p);spool.quaternion.copy(car.q).multiply(q.setFromAxisAngle(v.set(0,1,0),rear?-PI/2:PI/2))
   if(friend){const s=outline(friend.model);far.set(0,.04,data[15]?s.rear-.02:.02-s.front).applyQuaternion(friend.q).add(friend.p)}
   else{v.fromArray(data,7);if(line.fresh||far.distanceToSquared(v)>9)far.copy(v);else far.lerp(v,1-Math.exp(-30*dt))}
   const held=index<=-110?-110-index:-1,things=new Map()
   for(const [i,l] of loose.entries())if(i!==held&&l.shape.kind!=='pencil'&&hypot(l.mesh.position.x-far.x,l.mesh.position.z-far.z)<long+6)things.set('toy'+i,l)
   for(const [id,c] of cars)if(id!==a&&id!==b&&c.p.distanceToSquared(far)<(long+6)**2)things.set('car'+id,c)
   const posts=new Map()
   // What holds a wheel holds the cord: it climbs onto a book, and what is too high to climb it goes round, if that is not too big.
   function floor(last,x,z,y){
     const high=last[2]+STEP;let ground=NONE
     for(const u of [.34,.67,1]){
       const X=last[0]+(x-last[0])*u,Z=last[1]+(z-last[1])*u,meet=(id,top,bottom)=>{if(bottom>high)return;if(top>high)line.meet(id);else if(u===1)ground=max(ground,top)}
       for(const [id,l] of things){
         if(l.shape){const s=l.shape,m=l.mesh.position;if(hypot(m.x-X,m.z-Z)>l.range||l.range>WIDEST)continue
           if(s.kind==='fruit'){if(hypot(m.x-X,m.z-Z)<s.r)meet(id,m.y+s.r,m.y-s.r)}else{const top=o.top(l,X,Z);if(top>-1e6)meet(id,top,m.y-l.range)}}
         else{const s=outline(l.model),d=v.set(X-l.p.x,0,Z-l.p.z).applyQuaternion(q.copy(l.q).invert());if(abs(d.x)<s.w&&d.z>-s.front&&d.z<s.rear)meet(id,l.p.y+s.high,l.p.y+s.low)}
       }
       for(const s of o.posts(X,Z)??[])if(s.r<WIDEST&&hypot(s.x-X,s.z-Z)<s.r&&s.y1>last[2]-.1){const id='post'+s.x+','+s.z;posts.set(id,s);meet(id,s.y1,s.y0)}
     }
     const h=o.height(x,z,last[2],STEP);return max(ground,h<=high+.01?h:NONE)
   }
   function shape(id){
     const s=posts.get(id)??t.posts?.get(id);if(s){posts.set(id,s);return EIGHT.map(([c,d])=>[s.x+c*s.r,s.z+d*s.r])}
     const l=things.get(id);if(!l)return null
     const at=(x,y,z,p,turned)=>{v.set(x,y,z).applyQuaternion(turned).add(p);return [v.x,v.z]}
     if(!l.shape){const b=outline(l.model);return [[-1,-b.front],[1,-b.front],[-1,b.rear],[1,b.rear]].flatMap(([k,z])=>[b.low,b.high].map(y=>at(k*b.w,y,z,l.p,l.q)))}
     const {shape:g,mesh:{position:p,quaternion:turned}}=l
     if(g.kind==='fruit')return EIGHT.map(([c,d])=>[p.x+c*g.r,p.z+d*g.r])
     return [-g.h,g.h].flatMap(y=>g.w?[[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,k])=>at(i*g.w,y,k*g.d,p,turned)):EIGHT.map(([c,d])=>at(c*g.r,y,d*g.r,p,turned)))
   }
   t.draw(long,dt,floor,shape);t.posts=posts
 }
 return {
   draw(scene,links,cars,loose,dt){
     for(const t of twines.values())t.seen=false
     for(const data of links){
       if(!cars.has(data[0])||data[1]&&!cars.has(data[1]))continue
       const key=data.slice(0,3)+','+(data[14]??0);let t=twines.get(data[0])
       if(!t){twines.set(data[0],t=createTwine());if(!ready){ready=true;loadRoamModels().catch(()=>ready=false)}}
       if(!t.spool.children.length){const s=roamModel('Spool'),c=roamModel('Clip');if(s&&c){t.spool.add(s);t.clip.add(c)}}
       if(t.key!==key){t.key=key;t.line.lay()}
       if(t.group.parent!==scene)scene.add(t.group)
       t.seen=true;one(t,data,cars,loose,dt)
     }
     for(const [id,t] of twines)if(!t.seen){t.dispose();twines.delete(id)}
   },get all(){return twines}}
}
