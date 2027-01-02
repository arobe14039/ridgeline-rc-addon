// When a checkpoint between two flags counts (Alex, 2027-01-02): the vehicle goes through between the flags, or it
// touches one of them. Nothing beside them counts, and nothing far above or below. The same rule as in the Unreal game,
// Ui/RidgePass.h there; change both. No renderer or DOM imports.
const {abs,min,max,hypot,ceil}=Math
export const POLE=.09,TALL=1.58 // radius of a flag's stem at size 1, and how high up it is touched
export const LAP_FLAGS=1.5      // size of the flags on a lap. In an offroad trial they are of size 1.
const UNDER=2,BESIDE=8          // so far below the floor it still counts, so far beside the flags somebody has missed them
// A gate: {x, z, dx, dz, half, floor, top, post: [left, right], over, size}. Without `floor` its height is not known and
// not asked for. A body: {x, y, z, nx, nz, w, front, rear, low, high, flip}, the outline of props.js and where its nose points.
const BOX={w:.8,front:1.3,rear:1.3,low:-.5,high:1}
export function bodyAt({x,y,z},q,box=BOX){
 const ax=-2*(q.x*q.z+q.w*q.y),az=2*(q.x*q.x+q.y*q.y)-1,n=hypot(ax,az)
 return {x,y,z,nx:n>1e-6?ax/n:0,nz:n>1e-6?az/n:-1,w:box.w,front:box.front,rear:box.rear,low:box.low,high:box.high,flip:q.x*q.x+q.z*q.z>.5}
}
// Where the way from a to b goes through the plane of the gate, forward only: share of the step, how far to the right of
// the middle, height.
function through(g,a,b){
 const s0=(a.x-g.x)*g.dx+(a.z-g.z)*g.dz,s1=(b.x-g.x)*g.dx+(b.z-g.z)*g.dz
 if(s0>=0||s1<0)return null
 const t=s0/(s0-s1),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
 return {t,side:(z-g.z)*g.dx-(x-g.x)*g.dz,y:a.y+(b.y-a.y)*t}
}
// The ground between the flags may be hollow or banked, so the height is taken from the middle and from the flag on that side.
function level(g,c){
 if(g.floor===undefined)return true
 const ground=g.floor+(g.post[c.side>0?1:0]-g.floor)*min(1,abs(c.side)/max(g.half,.1))
 return c.y>=min(g.floor,ground)-UNDER&&c.y<=max(g.top,ground)+g.over
}
function flagHigh(g,side,b,y){
 if(g.floor===undefined)return true
 const belly=y+(b.flip?-b.high:b.low),roof=y+(b.flip?-b.low:b.high)
 return belly<=g.post[side]+TALL*g.size&&roof>=g.post[side]
}
// Does the outline, standing at x, y, z, touch a flag?
function touches(g,b,x,y,z){
 const r=POLE*g.size
 for(let side=0;side<2;side++){
   if(!flagHigh(g,side,b,y))continue
   const k=side?g.half:-g.half,dx=g.x-g.dz*k-x,dz=g.z+g.dx*k-z,ahead=dx*b.nx+dz*b.nz,right=dz*b.nx-dx*b.nz
   const u=right-max(-b.w,min(b.w,right)),w=ahead-max(-b.rear,min(b.front,ahead))
   if(u*u+w*w<=r*r)return true
 }
 return false
}
// Share of the step at which a flag is touched, or -1. In short steps, so that a fast vehicle can't jump over a flag.
function touch(g,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,way=hypot(dx,dz)
 if(hypot(b.x-g.x,b.z-g.z)>way+g.half+b.front+b.rear+b.w+1)return -1
 const steps=max(1,min(200,ceil(way/.1)))
 for(let i=1;i<=steps;i++){const t=i/steps;if(touches(g,b,a.x+dx*t,a.y+(b.y-a.y)*t,a.z+dz*t))return t}
 return -1
}
// The gate as a line: share of the step at which the vehicle's middle goes over it, between the flags or with a part of
// the vehicle at one of them. For starts and finishes, where the time is taken at the line and not at the flag. `slack`
// is for paths with few points.
export function overLine(g,a,b,slack=0){
 const c=through(g,a,b)
 if(!c||!level(g,c))return -1
 const beyond=abs(c.side)-g.half-slack
 if(beyond<=0)return c.t
 // How far the outline reaches toward the flags.
 const side=c.side>0?1:0,to=side?-1:1,ahead=(b.nz*g.dx-b.nx*g.dz)*to,right=(b.nx*g.dx+b.nz*g.dz)*to
 const reach=max(ahead*b.front,-ahead*b.rear)+abs(right)*b.w
 return beyond<=reach+POLE*g.size&&flagHigh(g,side,b,c.y)?c.t:-1
}
// A checkpoint on the way: through between the flags or a flag touched, whichever comes first. Share of the step, or -1.
export function checkpoint(g,a,b,slack=0){
 const line=overLine(g,a,b,slack),hit=touch(g,a,b)
 return line<0?hit:hit<0?line:min(line,hit)
}
// Gone past beside the flags. Only to be asked when the checkpoint did not count.
export function wentPast(g,a,b){
 const c=through(g,a,b)
 return !!c&&abs(c.side)>g.half&&abs(c.side)<=g.half+BESIDE&&level(g,c)
}
