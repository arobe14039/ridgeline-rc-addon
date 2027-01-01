// Loose paper and suds that a passing car whirls up: round The Big Dipper's finish, on the Victory Hop's tea towel and on the
// mat of the Scrub-a-Dub. The same flight as RidgeConfettiSim.h of the Unreal version: wind of vehicles, more drag flat than
// edge on, a tumbling fall, and rest. Only drawn: no car feels it. Inside x and y are level, z is up; web axes at the edges.
import * as T from './node_modules/three/build/three.module.js'
import {isLean} from './pictures.js'
const {sin,cos,abs,min,max,exp,sqrt,hypot,PI}=Math
// ---- Where it lies: [x, y, z, turn, size, a number of its own, how high it lies], sorted by kind -----------------
const dice=s=>()=>{s=Math.imul(s^s>>>15,2246822519)+1|0;const v=Math.imul(s^s>>>13,3266489917);return ((v^v>>>16)>>>0)/4294967296}
const HOP={x:123.4,z:-36.9,foot:3.2,ramp:0,top:8,long:31.6,half:7.3}
{const t=Math.tan(7*PI/180),f=20*t;HOP.ramp=f+(.7-f*t/2)/t}
// The towel: paper lies on `ground`, asked once.
export function hopPapers(ground,n=320,kinds=8){const r=dice(90210),K=Array.from({length:kinds},()=>[])
 for(let i=0;i<n;i++){const land=r()<.7,d=land?HOP.foot+HOP.ramp+HOP.top+2+r()*14:1+r()*(HOP.foot+HOP.ramp+HOP.top),w=(r()+r()-1)*(land?8.6:7),lift=.075+.09*r(),x=HOP.x-d,z=HOP.z+w
  K[i%kinds].push([x,ground(x,z,1.5)+lift,z,r()*2*PI,.8+r()*.5,r(),lift])}
 return K}
const LIE=[.11,.13,.1]
export function washSuds(n=390){const r=dice(4711),K=[[],[],[]]
 for(let i=0;i<n;i++){const k=i%3,z=.6+.8*r(),w=(r()+r()-1)*3.1,u=(r()-.5)*24,lie=LIE[k]*z;K[k].push([-85-w,-27.97+lie,102+u,r()*6.28,z,r(),lie])}
 return K}
// ---- Shapes ----------------------------------------------------------------------------------------------------
function sheet(l,b,bend){const nu=l>b*2?6:3,nv=3,P=[],I=[]
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)P.push(...bend((i/nu-.5)*l,(j/nv-.5)*b))
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,c=a+nv+1;I.push(a,a+1,c+1,a,c+1,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
const strip=(x,z)=>[x,.05*cos(x*5)-.03,z],square=(x,z)=>[x,.35*x*z+.04*sin(x*8),z],curl=(x,z)=>[x*.8,.055*sin(x*9),z*cos(x*2)+.09*sin(x*4)]
const round=(x,z)=>{const m=max(abs(x),abs(z)),l=hypot(x,z)||1;return [x/l*m*1.1,.9*(x/l*m)**2-.02,z/l*m*1.1]}
const PAPER=[[.62,.22,0xc8452f,strip],[.62,.22,0xe0a63a,strip],[.36,.36,0xfbf4e4,round],[.36,.36,0x2f7f7c,round],[.36,.36,0xc06a3f,square],[.36,.36,0xf2c14e,square],[1,.13,0x4a90d9,curl],[1,.13,0xf08bb0,curl]]
const papers=()=>PAPER.map(([l,b,c,bend])=>({geometry:sheet(l,b,bend),material:new T.MeshLambertMaterial({color:c,side:T.DoubleSide})}))
const bubble=(r,color)=>({geometry:new T.IcosahedronGeometry(r,isLean()?1:2),material:new T.MeshPhongMaterial({color,shininess:90,specular:0x888888})})
const suds=()=>[bubble(.15,0xfffdf4),bubble(.13,0xc9ecf6),bubble(.1,0xf7d3e2)]
// ---- Flight ----------------------------------------------------------------------------------------------------
const REACH=8,BROAD=5,EDGE=.3,QUIET=45,REST=0,FLY=1,LEAVE=2,RETURN=3
const W=[0,0,0]
// The air that a vehicle drags along, pushes aside and leaves turning behind it, added to W.
function wind(px,py,pz,c){
 const v=c.v;if(v<1.5)return
 const dx=c.vx/v,dy=c.vy/v,dz=c.vz/v,rx=px-c.x,ry=py-c.y,rz=pz-c.z,a=rx*dx+ry*dy+rz*dz;if(a>3||a<-14)return
 const lx=rx-dx*a,ly=ry-dy*a,lz=rz-dz*a,off=sqrt(lx*lx+ly*ly+lz*lz);if(off>REACH)return
 const s=min(v,34),wide=2.5+(a<0?-a*.12:0),e=exp(-((off/wide)**2))*(a>0?1-a/3:exp(a/6)),o=off>.05?.26*s*e*(a>-3?1:.3)/off:0,f=.3*s*e
 W[0]+=dx*f+lx*o;W[1]+=dy*f+ly*o;W[2]+=dz*f+lz*o+f
 // Two whirls behind it, turning against each other.
 if(a<-1){const sx=-dy,sy=dx,y=lx*sx+ly*sy,k=-.12*s*e*(y>0?1:-1)*(lz>.6?1:-1);W[0]+=sx*k;W[1]+=sy*k}
}
const turnBy=(p,x,y,z,k)=>{x*=k;y*=k;z*=k;const {qx,qy,qz,qw}=p,a=qx+x*qw+y*qz-z*qy,b=qy-x*qz+y*qw+z*qx,c=qz+x*qy-y*qx+z*qw,d=qw-x*qx-y*qy-z*qz,l=1/sqrt(a*a+b*b+c*c+d*d);p.qx=a*l;p.qy=b*l;p.qz=c*l;p.qw=d*l}
const home=p=>{p.x=p.hx;p.y=p.hy;p.z=p.hz;p.qx=p.qy=0;p.qz=sin(-p.turn/2);p.qw=cos(p.turn/2)}
// One step of one piece. True while it has to be drawn anew. `ground`(x,z,y) in web axes.
export function fly(p,dt,t,cars,nearest,ground){
 W[0]=W[1]=W[2]=0;for(const c of cars)wind(p.x,p.y,p.z,c)
 const ax=W[0],ay=W[1],az=W[2],blow=sqrt(ax*ax+ay*ay+az*az)
 if(p.state>=LEAVE){
  p.show+=(p.state===LEAVE?-1:1)*dt*2.5
  if(p.state===LEAVE&&p.show<=0){p.show=0;home(p);p.state=RETURN}else if(p.state===RETURN&&p.show>=1){p.show=1;p.state=REST;p.waited=0}
  return true}
 if(p.state===REST){
  if(blow>1+1.8*p.seed){p.state=FLY;p.waited=0;p.floor=p.z-p.lie;p.sx=p.x;p.sy=p.y;p.wx=9*sin(p.seed*71);p.wy=9*sin(p.seed*113);p.wz=5*sin(p.seed*37)}
  else{if(hypot(p.x-p.hx,p.y-p.hy,p.z-p.hz)<.02)return false;p.waited=nearest>QUIET?p.waited+dt:0;if(p.waited>5+6*p.seed)p.state=LEAVE;return false}}
 if(blow>hypot(p.gx,p.gy,p.gz)){const k=.6+.5*p.seed;p.gx=ax*k;p.gy=ay*k;p.gz=az*k}
 const die=exp(-dt);p.gx*=die;p.gy*=die;p.gz*=die
 const g=min(hypot(p.gx,p.gy,p.gz),8),rx=p.gx+g*.38*sin(t*3.1+p.y*.9+p.seed*6)-p.vx,ry=p.gy+g*.38*cos(t*2.7+p.x*.8+p.seed*9)-p.vy,rz=p.gz+g*.16*sin(t*4.3+p.x+p.seed*20)-p.vz
 const nx=2*(p.qx*p.qz+p.qw*p.qy),ny=2*(p.qy*p.qz-p.qw*p.qx),nz=1-2*(p.qx*p.qx+p.qy*p.qy),u=sqrt(rx*rx+ry*ry+rz*rz),flat=rx*nx+ry*ny+rz*nz,B=1-exp(-BROAD*u*dt),E=1-exp(-EDGE*u*dt),k=flat*(B-E)
 p.vx+=nx*k+rx*E;p.vy+=ny*k+ry*E;p.vz+=nz*k+rz*E-9.81*dt
 const q=(flat>0?2.2:-2.2)*dt;let wx=p.wx+(ny*rz-nz*ry)*q+sin(t*5+p.seed*40)*7*dt,wy=p.wy+(nz*rx-nx*rz)*q+cos(t*4+p.seed*60)*7*dt,wz=p.wz+(nx*ry-ny*rx)*q+4.2*dt
 const slow=exp(-.9*dt),w=hypot(wx,wy,wz)*slow,cap=w>16?slow*16/w:slow;p.wx=wx*=cap;p.wy=wy*=cap;p.wz=wz*=cap
 turnBy(p,wx,wy,wz,dt/2);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
 if((p.x-p.sx)**2+(p.y-p.sy)**2>.36){p.floor=ground(p.x,p.y,p.z+.5);p.sx=p.x;p.sy=p.y}
 const hit=p.floor>-1e6
 if(p.z<p.hz-40||!hit&&p.z<p.hz-5){p.state=LEAVE;p.vx=p.vy=p.vz=0;return true}
 if(hit&&p.z<p.floor+p.lie){
  p.z=p.floor+p.lie;if(p.vz<0)p.vz=0;const a=exp(-6*dt),b=exp(-14*dt);p.vx*=a;p.vy*=a;p.vz*=a;p.wx*=b;p.wy*=b;p.wz*=b
  // It lies down on whichever side is under it.
  const mx=2*(p.qx*p.qz+p.qw*p.qy),my=2*(p.qy*p.qz-p.qw*p.qx),s=2*(p.qx*p.qx+p.qy*p.qy)>1?-1:1,lean=hypot(mx,my);turnBy(p,my*s,-mx*s,0,(1-exp(-9*dt))/2)
  if(blow<1.2&&lean<.06&&hypot(p.vx,p.vy,p.vz)<.25){p.state=REST;p.vx=p.vy=p.vz=p.wx=p.wy=p.wz=p.gx=p.gy=p.gz=0;p.waited=0}}
 return true
}
export const piece=([x,y,z,turn,size,seed,lie])=>{const p={x:0,y:0,z:0,qx:0,qy:0,qz:0,qw:1,hx:x,hy:z,hz:y,turn,size,seed,lie,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,gx:0,gy:0,gz:0,sx:0,sy:0,floor:0,waited:0,show:1,state:REST};home(p);return p}
// ---- In the Kitchen --------------------------------------------------------------------------------------------
// `dipper`: the places round The Big Dipper's finish, eight kinds. `watch`: where the vehicles are. Returns what to call once a picture.
export function loosePaper(scene,{ground,dipper,watch}){
 const share=isLean()?.5:1,sets=[],M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3()
 const group=new T.Group();group.name='loose paper';group.userData.loose=true;scene.add(group)
 for(const [looks,lists] of [[papers,hopPapers(ground)],[suds,washSuds()],...dipper?[[papers,dipper]]:[]]){
  const all=[],L=looks()
  lists.forEach((list,i)=>{const few=list.slice(0,Math.ceil(list.length*share)).map(piece);if(!few.length)return
   const mesh=new T.InstancedMesh(L[i].geometry,L[i].material,few.length);mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.userData.whole=true;mesh.name='loose paper';group.add(mesh);all.push({mesh,list:few})})
  const X=all.flatMap(o=>o.list),x=X.reduce((s,p)=>s+p.hx,0)/X.length,y=X.reduce((s,p)=>s+p.hy,0)/X.length,z=X.reduce((s,p)=>s+p.hz,0)/X.length,r=max(...X.map(p=>hypot(p.hx-x,p.hy-y)))
  for(const o of all)o.mesh.boundingSphere=new T.Sphere(new T.Vector3(x,z,y),r+14)
  sets.push({all,x,y,z,r,busy:true})}
 const draw=(mesh,p,i)=>{const s=p.size*p.show||1e-4;mesh.setMatrixAt(i,M.compose(P.set(p.x,p.z,p.y),Q.set(-p.qx,-p.qz,-p.qy,p.qw),S.set(s,s,s)))}
 for(const {all} of sets)for(const {mesh,list} of all)list.forEach((p,i)=>draw(mesh,p,i))
 const seen=new WeakMap(),cars=[],under=(x,y,z)=>ground(x,y,z);let clock=0
 return dt=>{
  dt=min(dt,.05);if(!(dt>0))return;clock=(clock+dt)%1000;cars.length=0
  // From its way, not its physics: also right for those who came over the net. A jump of more than 100 m/s is a rescue, not wind.
  for(const at of watch){let c=seen.get(at);if(!c){seen.set(at,c={x:at.x,y:at.z,z:at.y,vx:0,vy:0,vz:0,v:0})}
   let vx=(at.x-c.x)/dt,vy=(at.z-c.y)/dt,vz=(at.y-c.z)/dt;if(vx*vx+vy*vy+vz*vz>1e4)vx=vy=vz=0
   const k=min(1,dt*20);c.vx+=(vx-c.vx)*k;c.vy+=(vy-c.vy)*k;c.vz+=(vz-c.vz)*k;c.x=at.x;c.y=at.z;c.z=at.y;c.v=hypot(c.vx,c.vy,c.vz);cars.push(c)}
  for(const s of sets){
   let nearest=1e9;for(const c of cars)nearest=min(nearest,max(0,hypot(c.x-s.x,c.y-s.y)-s.r)+max(0,abs(c.z-s.z)-6))
   if(nearest>14&&!s.busy)continue
   s.busy=false
   for(const {mesh,list} of s.all){let moved=false;list.forEach((p,i)=>{if(fly(p,dt,clock,cars,nearest,under)){moved=true;draw(mesh,p,i)}if(p.state||p.waited||hypot(p.x-p.hx,p.y-p.hy)>.02)s.busy=true});if(moved)mesh.instanceMatrix.needsUpdate=true}}
 }
}
