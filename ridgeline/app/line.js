// The quick way round a circuit: a smooth line across the road, and how fast a
// car can be at each point of it. Computer drivers on Medium and Hard follow it.
const {hypot,sin,cos,atan2,min,max,abs,round,floor,sqrt}=Math
import {roadHalf} from './race.js'
const G=9.81,PITCH=.8,STOP=.6
const clamp=(x,l,h)=>max(l,min(h,x))
const lines=[new WeakMap(),new WeakMap()]
// Room at a point of the road. `other`: the other way round what stands in it.
const span=(track,p,other)=>{const r=other&&p.other||p,half=roadHalf(track,p);return [r.lo??-half,r.hi??half]}
// Points along the lap with the offset from the middle, positive to the right,
// that makes the bends as wide as the road allows.
function lineOf(track,height,other=0){
 if(lines[other].has(track))return lines[other].get(track)
 const {path,length}=track
 let n=round(length/12.8),side=Array(n).fill(0)
 const at=(s,n)=>{const p=path[round(s*path.length/n)%path.length],[lo,hi]=span(track,p,other);return {x:p.x,z:p.z,nx:-p.dz,nz:p.dx,lo:lo+1.9,hi:hi-1.9}}
 let road
 // Coarse to fine, so long bends settle quickly.
 for(;;){
   road=Array.from({length:n},(_,i)=>at(i,n))
   const x=i=>road[i].x+road[i].nx*side[i],z=i=>road[i].z+road[i].nz*side[i]
   for(let k=0;k<600;k++)for(let i=0;i<n;i++){
     const a=(i+n-2)%n,b=(i+n-1)%n,c=(i+1)%n,d=(i+2)%n,r=road[i]
     const X=(4*(x(b)+x(c))-x(a)-x(d))/6,Z=(4*(z(b)+z(c))-z(a)-z(d))/6
     side[i]=clamp((X-r.x)*r.nx+(Z-r.z)*r.nz,r.lo,r.hi)
   }
   if(length/n<=PITCH*1.01)break
   side=Array.from({length:2*n},(_,i)=>i%2?(side[i>>1]+side[((i>>1)+1)%n])/2:side[i>>1]);n*=2
 }
 const line=road.map((r,i)=>({x:r.x+r.nx*side[i],z:r.z+r.nz*side[i],side:side[i]}))
 line.forEach((p,i)=>{const q=line[(i+1)%n];p.step=hypot(q.x-p.x,q.z-p.z);p.y=height(p.x,p.z)})
 const W=3
 line.forEach((p,i)=>{
   // Sharpness of the bend, and of the crest, over a car length either way.
   const a=line[(i+n-W)%n],b=line[(i+W)%n],u=hypot(p.x-a.x,p.z-a.z),v=hypot(b.x-p.x,b.z-p.z)
   const turn=atan2((p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x),(p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z))
   p.bend=abs(turn)*2/(u+v)
   p.crest=max(0,((p.y-a.y)/u-(b.y-p.y)/v)*2/(u+v))
 })
 lines[other].set(track,line)
 return line
}
// Speeds from grip and shape alone. `corner` is the sideways grip to use in g,
// `hop` how far over the speed at which a crest throws the car.
export const guess=(track,height,corner,hop)=>lineOf(track,height).map(p=>min(40,sqrt(corner*G/max(1e-4,p.bend)),hop*sqrt(G/max(1e-4,p.crest))))
// `top` holds the highest speeds round the lap, evenly spaced from the start.
export function plan(track,height,top,other=0){
 const line=lineOf(track,height,other),n=line.length,speed=line.map((_,i)=>{
   const at=i/n*top.length,k=floor(at)
   return top[k]+(top[(k+1)%top.length]-top[k])*(at-k)
 })
 // Brake in time for the next bend.
 for(let i=2*n-1;i>=0;i--){
   const k=i%n,next=speed[(k+1)%n]
   speed[k]=min(speed[k],sqrt(next*next+2*STOP*G*line[k].step))
 }
 return {line,speed,other}
}
// Where the line is across the road, at path point `at`.
export const sideAt=({line},track,at)=>line[round(at*line.length/track.path.length)%line.length].side
// Stick inputs for a car on the road at path point `at`, `shift` right of the line.
export function follow({line,speed,other},track,car,at,pace=1,shift=0){
 const n=line.length,here=at*n/track.path.length,v=hypot(car.v.x,car.v.z),pitch=track.length/n
 const spot=round(here+(1.8+v*.24)/pitch)%n,q=line[spot],r=track.path[round(spot*track.path.length/n)%track.path.length]
 const [lo,hi]=span(track,r,other),move=clamp(q.side+shift,lo+1.2,hi-1.2)-q.side
 let turn=atan2(car.p.x-q.x+r.dz*move,car.p.z-q.z-r.dx*move)-car.yaw
 turn=atan2(sin(turn),cos(turn))
 const limit=speed[round(here+v*.09/pitch)%n]*pace
 // In the air, bring the car level for the landing.
 const {x,y,z,w}=car.q,c=cos(car.yaw),d=sin(car.yaw)
 const nose=2*(w*x-y*z),spin=car.omega.x*c-car.omega.z*d
 const roll=2*(w*z+x*y),lean=car.omega.x*d+car.omega.z*c
 return {limit,gas:v>limit?0:min(1,pace+.02),brake:v>limit+1.2,steering:clamp(turn*2.4/(1+v*.02),-1,1),
   airPitch:clamp(-nose*3-spin*.65,-1,1),airRoll:abs(roll)>.12?clamp(-roll*3-lean*.5,-1,1):0}
}
