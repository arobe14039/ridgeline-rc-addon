// The solid parts of the Kitchen's courses that move, as in the Unreal version: the food in The Big Chill that bobs, tips and
// gives way, the lazy Susan, the paddles in the mixing bowl, the Cutlery Tray and the Lemon Seesaw. moverdata.js has their
// numbers; the shape that a car meets comes with each model in kitchen-room-movers.bin, as the highest and lowest point of
// every cell seen from above. Picture and solid follow one clock, the one all players share. No renderer: tests read it in Node.
import {stepOf} from './roomsolid.js'
import {pieces,rings} from './moverdata.js'
import {addPart} from './roomparts.js'
import {overlap,strike,outline as outlineOf} from './props.js'
const {sin,cos,tan,abs,min,max,PI,hypot,floor,sign}=Math,TAU=2*PI,NONE=-32768
const clamp=(v,a,b)=>max(a,min(b,v))
// Which places of the Unreal Kitchen stand in this room yet: the campsite under the table, the mouse's den under the floor.
// What lives there comes in with them.
export const places={camp:true,den:true,larder:true}
export const moving=[...pieces,...places.camp?rings:[]].map(o=>({rate:0,...o,at:[...o.at],home:o.at,angle:0,dy:0,spin:o.move==='spin'&&o.axis[1]?o.axis[1]*TAU/o.period:0,map:null,reach:0,A:TAU*(o.phase??0),pace:1,near:false,wait:false,c:1,s:0,ball:o.rope?{x:0,y:0,z:0,vx:0,vz:0}:null}))
// ---- Where each is --------------------------------------------------------------------------
function pose(o,time){
 const turn=o.period?time/o.period:0
 if(o.move==='heave'){const a=o.amp*sin(TAU*(turn-o.phase));o.dy=o.axis[1]*a;o.at[0]=o.home[0]+o.axis[0]*a;o.at[2]=o.home[2]+o.axis[2]*a} // up and down, or to and fro
 else if(o.move==='turn')o.angle=o.amp*sin(TAU*(turn-o.phase))
 else if(o.move==='spin')o.angle=TAU*((turn+o.phase)%1)
 else if(o.move==='ring')o.angle=-o.A
 // How far it is turned about the upright axis.
 const a=o.move==='tip'?o.a:o.spin||o.move==='ring'?o.axis[1]*o.angle:0;o.c=cos(a);o.s=sin(a)
 if(o.ball){const b=o.ball,k=o.amp*TAU/o.period*cos(TAU*(turn-o.phase))*o.rope*cos(o.angle),x=sin(o.angle)*o.rope
  b.x=o.at[0]+x*o.axis[2];b.z=o.at[2]-x*o.axis[0];b.y=o.at[1]-cos(o.angle)*o.rope;b.vx=k*o.axis[2];b.vz=-k*o.axis[0]}
}
// Its place for the picture: turned about y, then z, then x.
export const placeOf=(o,put,m)=>{
 const [x,y,z]=o.at,a=o.angle
 // A boat under way rocks a little about its own middle. While it waits it lies still.
 if(o.move==='ring'&&o.r<7){const t=clockOf(),calm=min(1,o.pace),k=.04*calm*sin(t*1.3+o.phase*TAU),c=cos(k),s=sin(k),u=5.6-5.6*c+.3*s;return put(m,x+u*cos(a),y+.3-5.6*s-.3*c+.025*calm*sin(t*.9+o.phase*4*PI),z-u*sin(a),a,k)}
 return o.move==='tip'?put(m,x,y,z,o.a,0,-a):o.move==='heave'||o.move==='press'?put(m,x,y+o.dy,z):put(m,x,y,z,o.axis[1]*a,o.axis[2]*a,o.axis[0]*a)
}
// ---- Its shape at a place in the room ---------------------------------------------------------
const L={x:0,z:0}
// From the room into the piece. `y`: the height of its surface there, over its own middle.
function local(o,x,z,y){
 const dx=x-o.at[0],dz=z-o.at[2],u=dx*o.c-dz*o.s,w=dx*o.s+dz*o.c;L.x=u;L.z=w
 if(o.move==='tip')L.z=w/cos(o.angle)
 else if(o.move==='turn'){const c=cos(o.angle),s=sin(o.angle);if(o.axis[2])L.x=(u+y*s*o.axis[2])/c;else L.z=(w-y*s*o.axis[0])/c}
 return L
}
// From a height in the piece at L to a height in the room.
const world=(o,h)=>o.move==='tip'?o.at[1]+h*cos(o.angle)+L.z*sin(o.angle):o.move==='turn'?o.at[1]+h*cos(o.angle)+(o.axis[2]?L.x*o.axis[2]:-L.z*o.axis[0])*sin(o.angle):o.at[1]+o.dy+h
const cell=(m,x,z)=>{const i=floor((x-m.x0)/m.step),j=floor((z-m.z0)/m.step);return i<0||j<0||i>=m.w||j>=m.d?-1:j*m.w+i}
const near=(o,x,z,pad=0)=>o.map&&abs(x-o.at[0])<o.reach+pad&&abs(z-o.at[2])<o.reach+pad
// The cell under a place, or -1. Tilted things are asked twice, since their surface shifts sideways as they tip.
function find(o,x,z){
 const m=o.map;local(o,x,z,0);let k=cell(m,L.x,L.z)
 if(o.move==='turn'){const y=k<0||m.top[k]===NONE?0:m.top[k]/100;local(o,x,z,y);k=cell(m,L.x,L.z)}
 return k<0||m.top[k]===NONE?-1:k
}
function topOf(o,x,z,high){
 const k=find(o,x,z),m=o.map;if(k<0||world(o,m.low[k]/100)>high)return -Infinity
 // Smooth between the middles of the cells round it that belong to the same surface.
 const u=(L.x-m.x0)/m.step-.5,v=(L.z-m.z0)/m.step-.5,i=floor(u),j=floor(v),a=u-i,b=v-j;let sum=0,all=0
 for(let e=0;e<4;e++){const p=i+(e&1),q=j+(e>>1),n=q*m.w+p;if(p<0||q<0||p>=m.w||q>=m.d||m.top[n]===NONE||world(o,m.low[n]/100)>high)continue
  const w=(e&1?a:1-a)*(e>>1?b:1-b);sum+=m.top[n]*w;all+=w}
 return world(o,(all>.001?sum/all:m.top[k])/100)
}
const lowOf=(o,x,z)=>{const k=find(o,x,z);return k<0?Infinity:world(o,o.map.low[k]/100)}
const mapInWay=(o,x,z,low,high)=>{const k=find(o,x,z);return k>=0&&world(o,o.map.top[k]/100)>low&&world(o,o.map.low[k]/100)<high}
// ---- Pushing a vehicle out, as holdInRoom does, but by something that may be on its way --------
const ROUND=Array.from({length:12},(_,i)=>[cos(i*PI/6),sin(i*PI/6)]),EDGE=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1],[-1,-.5],[1,-.5],[-1,.5],[1,.5]]
export function holdOut(rig,box,o,inWay=mapInWay){
 const {p,v,q}=rig,up=1-2*(q.x*q.x+q.z*q.z);if(up<.3)return 0
 const rx=1-2*(q.y*q.y+q.z*q.z),ry=2*(q.x*q.y+q.w*q.z),rz=2*(q.x*q.z-q.w*q.y),fx=2*(q.x*q.z+q.w*q.y),fy=2*(q.y*q.z-q.w*q.x),fz=1-2*(q.x*q.x+q.y*q.y)
 let hard=0;const step=stepOf(rig,box)
 for(let round=0;round<2;round++){
  let px=0,pz=0,at=0,az=0,worst=0
  for(const [a,b] of EDGE){
   const u=a*box.w,w=b<0?b*(box.ahead??box.front):b*(box.behind??box.rear),x=p.x+rx*u+fx*w,y=p.y+ry*u+fy*w,z=p.z+rz*u+fz*w,low=y+box.low+step,high=max(low+.1,y+box.high*.8)
   if(!inWay(o,x,z,low,high))continue
   let nx=0,nz=0;for(const [c,s] of ROUND)if(inWay(o,x+c*.5,z+s*.5,low,high)){nx-=c;nz-=s}
   let l=hypot(nx,nz);if(l<.5){nx=p.x-x;nz=p.z-z;l=hypot(nx,nz)||1}nx/=l;nz/=l
   let d=.1;while(d<1.6&&inWay(o,x+nx*d,z+nz*d,low,high))d+=.1
   if(d<1.6&&d>worst){worst=d;px=nx;pz=nz;at=x;az=z}
  }
  if(!worst)break
  p.x+=px*worst;p.z+=pz*worst
  const sx=o.spin*(az-o.at[2]),sz=-o.spin*(at-o.at[0]),into=-((v.x-sx)*px+(v.z-sz)*pz)
  if(into>0){v.x+=px*into;v.z+=pz*into;hard=max(hard,into*.6)}
 }
 return hard
}
// ---- What gives way under a car -----------------------------------------------------------------
function press(o,dt,rigs){
 const [x,y,z]=o.at,on=rigs.some(r=>{const h=r.p.y-y-o.dy;return abs(r.p.x-x)<o.box[0]&&abs(r.p.z-z)<o.box[1]&&h>-.2&&h<1.8})
 o.dy=on?max(-o.depth,o.dy-o.down*dt):min(0,o.dy+o.up*dt)
}
// The seesaw: weight turns it, and whoever lands on one end throws up whoever stands on the other.
function tip(o,dt,rigs){
 let push=0;const c=cos(o.a),s=sin(o.a)
 for(const r of rigs){const x=r.p.x-o.at[0],z=r.p.z-o.at[2],u=x*c-z*s,t=x*s+z*c;if(abs(u)>o.w/2+.4||abs(t)>o.d/2+.3)continue
  const over=r.p.y-o.at[1]-t*tan(o.angle);if(over<0||over>1.5)continue
  const weight=clamp((r.model?.mass??3)/3,.5,1.4),closing=t*o.rate-(r.v?.y??0)
  push-=t*o.gain*weight;if(over<1.1&&closing>1.5)push-=t*o.hit*weight*min(closing,12)}
 o.rate=clamp(o.rate+(push+(o.angle<0?-.6:.6)-o.rate*.8)*dt,-1.35,1.35);o.angle+=o.rate*dt
 if(abs(o.angle)>o.limit){o.angle=sign(o.angle)*o.limit;o.rate*=-.12}
}
// The walnut boats on the campsite's pond and the toy train on the cheese go round, wait for whoever is in their way, and
// make up for it later, so that every player sees them at the same place again.
const wrap=a=>a-TAU*floor(a/TAU+.5)
function blocked(o,rigs){
 const boat=o.r<7
 for(const r of rigs){
  if(hypot(r.p.x-o.at[0],r.p.y-o.at[1],r.p.z-o.at[2])>22)continue
  // The vehicle's box seen from the ring, and the points of the boat or train now and as far ahead as it needs to stop.
  const b=outlineOf(r.model),c=cos(r.yaw),s=sin(r.yaw),x0=r.p.x-o.at[0],z0=r.p.z-o.at[2],y=r.p.y-o.at[1],low=y+b.low-.15,high=y+b.high+.15
  if(low>(boat?3.5:3)||high<.1)continue
  const inside=(x,z)=>{const u=(x-x0)*c-(z-z0)*s,w=(x-x0)*s+(z-z0)*c;return abs(u)<b.w+.15&&w>-b.front-.15&&w<b.rear+.15}
  for(let i=0;i<=(boat?2:4);i++){const a=o.A+i*(boat?.3:.45)/o.r
   if(boat){const C=cos(a),S=sin(a);if(inside(5.6*C,5.6*S))return true;for(let k=0;k<20;k++){const e=k*PI/10,x=5.6+1.14*sin(e)*(1-.18*cos(e)**2),z=1.64*cos(e);if(inside(x*C-z*S,x*S+z*C))return true}}
   else for(let k=0;k<=41;k+=2)for(const R of [8.15,9,9.85])if(inside(R*cos(a+.21-.04*k),R*sin(a+.21-.04*k)))return true}
 }
 return false
}
function round(o,dt,rigs,time,list){
 const to=wrap(TAU*o.phase+time*o.rate%TAU)
 if(!rigs.some(r=>hypot(r.p.x-o.at[0],r.p.z-o.at[2])<30)){o.A=to;o.pace=1;o.spin=-o.rate;return}
 // Looking for who is in the way every tenth step is soon enough.
 o.tick=((o.tick??0)+1)%10;if(!o.tick)o.wait=blocked(o,rigs)||list.some(q=>{if(q===o||q.r!==o.r)return false;const gap=wrap(q.A-o.A);return gap>0&&gap<4.4/o.r})
 o.pace+=((o.wait?0:min(1.7,max(.5,1+1.2*wrap(to-o.A))))-o.pace)*(1-Math.exp(-dt*(o.wait?5:1.2)));if(o.wait&&o.pace<.01)o.pace=0
 o.A=wrap(o.A+o.pace*o.rate*dt);o.spin=-o.pace*o.rate
}
let added=false
export const clockOf=()=>Date.now()/1000%3600
// Puts them into the room, one part for each course. `pack`: kitchen-room-movers.bin as loadRoom gives it.
export function openParts(pack){
 if(added)return;added=true
 const maps=new Map();for(const m of pack.models)if(m.h){const {at,w,d,...h}=m.h,n=w*d;maps.set(m.n,{...h,w,d,top:new Int16Array(pack.buffer,pack.at+at,n),low:new Int16Array(pack.buffer,pack.at+at+n*2,n)})}
 const courses=new Map()
 for(const o of moving){
  const m=o.map=o.ball?null:maps.get(o.n)??null
  if(m){const x=max(abs(m.x0),abs(m.x0+m.w*m.step)),z=max(abs(m.z0),abs(m.z0+m.d*m.step));o.reach=(o.spin||o.move==='tip'||o.move==='ring'?hypot(x,z):max(x,z))+(o.move==='turn'?.6:0)}
  if(o.move==='tip')o.angle=o.limit
  pose(o,clockOf());if(m||o.ball)courses.has(o.course)?courses.get(o.course).push(o):courses.set(o.course,[o])
 }
 for(const list of courses.values()){
  const box={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9},shapes=list.filter(o=>o.map),balls=list.filter(o=>o.ball),rounds=list.filter(o=>o.move==='ring'),belts=shapes.filter(o=>o.spin||o.move==='ring')
  for(const o of list){const r=o.ball?o.rope*sin(o.amp)+o.r:o.reach+(o.move==='heave'&&!o.axis[1]?2*o.amp:0);box.x0=min(box.x0,o.at[0]-r);box.x1=max(box.x1,o.at[0]+r);box.z0=min(box.z0,o.at[2]-r);box.z1=max(box.z1,o.at[2]+r)}
  const part={box,
   move(dt,rigs,time){for(const o of list){if(o.move==='press')press(o,dt,rigs);else if(o.move==='tip')tip(o,dt,rigs);else if(o.move==='ring')round(o,dt,rigs,time,rounds);pose(o,time)}},
   hold(rig,outline){let hard=0
    for(const o of shapes)if(near(o,rig.p.x,rig.p.z,2.5))hard=max(hard,holdOut(rig,outline,o))
    for(const {ball:b,r} of balls){const h=overlap(rig,b.x,b.z,r,b.y-r*.85,b.y+r*.85);if(!h)continue;rig.p.x+=h.nx*h.depth;rig.p.z+=h.nz*h.depth;hard=max(hard,strike(rig,h,Infinity,.18,b.vx,b.vz))}
    return hard}}
  if(shapes.length){
   // What stands out higher than the vehicle on something that turns, like the jars on the lazy Susan, is a wall for `hold`. Tires
   // that reach past the bumper would climb its edge and turn the vehicle over, so they stand on what is beside it.
   const beside=(o,x,z,high,h)=>{
    for(let r=.5;r<1.8;r+=.4){let low=Infinity,wall=h>high;for(const [c,s] of ROUND){const g=topOf(o,x+c*r,z+s*r,high);if(g>high)wall=true;else if(g>-Infinity)low=min(low,g)}
     if(!wall)return h;if(low<Infinity)return min(h,low)}
    return h}
   part.top=(x,z,y,head=1.2)=>{let t=-Infinity;for(const o of shapes)if(near(o,x,z)){let h=topOf(o,x,z,y+head);if(o.move==='spin'&&o.axis[1]&&y<1e6&&h>-Infinity)h=beside(o,x,z,y+head,h);t=max(t,h)}return t}
   // Not asked for what comes down ahead (y is -Infinity then, see keepUnder in covers.js): it would shove off whoever drives up a board.
   part.roof=(x,z,y,head=1.2)=>{let t=Infinity;if(y===-Infinity)return t;for(const o of shapes)if(near(o,x,z)){const l=lowOf(o,x,z);if(l>y+head)t=min(t,l)}return t}
  }
  // How fast a floor that turns runs under the wheels at a place.
  if(belts.length)part.flow=(x,z,y)=>{for(const o of belts)if(near(o,x,z)){const t=topOf(o,x,z,y+1.2);if(y-t<1.7)return [o.spin*(z-o.at[2]),-o.spin*(x-o.at[0])]}}
  addPart(part)
 }
}
// Once a picture, for those that only follow the clock.
export function pictureParts(){const t=clockOf();for(const o of moving)pose(o,t)}
