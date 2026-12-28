// Red Rock Rally: one dirt loop in the valley south of the pass. World, trial,
// props and map all read this path. No renderer imports.
const {abs,min,max,hypot,sin,cos,PI,floor,ceil,atan2,tan,acos,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
// Half the driven width, the flat shoulder and where the desert takes over.
export const rallyHalf=5,shoulder=7.6,rallyEdge=11
// Corners in driving order: [x, z, radius of the bend].
const corners=[
 [59,120,15],[62,156,13],[36,156,12],[24,138,12],[2,140,12],[3,171,13],[-25,172,13],
 [-26,146,11],[-49,149,11],[-51,171,11],[-74,167,11],[-70,121,14]
]
// Height of the road at points along the lap, as [share of the lap, height].
const profile=[[0,0],[.1,.4],[.2,3.4],[.27,5],[.36,5.2],[.42,7.2],[.5,6.6],[.57,3],[.64,2.2],[.71,4.6],[.79,5],[.87,2.4],[.94,.2]]
// Crests to fly over: [x, z, height, length].
const crests=[[-31,120.4,1,3.6],[-19,120.3,1.15,4.2],[19,120,1.3,5],[2.4,154,1.3,4],[-50,160,1,3.2],[-72,143,1.35,5]]

// Straights joined by round bends.
const line=[]
{
 const n=corners.length,raw=[]
 const parts=corners.map(([x,z,r],i)=>{
   const [ax,az]=corners[(i+n-1)%n],[bx,bz]=corners[(i+1)%n]
   const p=hypot(x-ax,z-az),q=hypot(bx-x,bz-z),ux=(x-ax)/p,uz=(z-az)/p,vx=(bx-x)/q,vz=(bz-z)/q
   const turn=acos(clamp(ux*vx+uz*vz,-1,1)),cut=r*tan(turn/2),side=Math.sign(ux*vz-uz*vx)
   return {turn,side,r,from:[x-ux*cut,z-uz*cut],to:[x+vx*cut,z+vz*cut],cx:x-ux*cut-uz*side*r,cz:z-uz*cut+ux*side*r}
 })
 parts.forEach((p,i)=>{
   const [x0,z0]=parts[(i+n-1)%n].to,[x1,z1]=p.from,steps=ceil(hypot(x1-x0,z1-z0)/.4)
   for(let k=0;k<steps;k++)raw.push([x0+(x1-x0)*k/steps,z0+(z1-z0)*k/steps,0])
   const a=atan2(z1-p.cz,x1-p.cx),bends=ceil(p.r*p.turn/.4)
   for(let k=0;k<bends;k++){
     const t=a+p.side*p.turn*k/bends
     raw.push([p.cx+p.r*cos(t),p.cz+p.r*sin(t),p.side/p.r])
   }
 })
 // The lap starts at the line on the long straight.
 const first=raw.reduce((best,p,i)=>hypot(p[0],p[1]-120)<hypot(raw[best][0],raw[best][1]-120)?i:best,0)
 let distance=0
 raw.forEach((_,i)=>{
   const [x,z,curve]=raw[(i+first)%raw.length],[u,v]=raw[(i+first+1)%raw.length],length=hypot(u-x,v-z)
   line.push({i,x,z,curve,length,dx:(u-x)/length,dz:(v-z)/length,distance})
   distance+=length
 })
}
export const rallyPath=line
export const rallyLength=line.at(-1).distance+line.at(-1).length
{
 const n=line.length
 const level=s=>{
   let i=profile.length-1
   while(profile[i][0]>s)i--
   const [a,h]=profile[i],[b,g]=profile[i+1]??[1,profile[0][1]]
   return h+(g-h)*ease((s-a)/(b-a))
 }
 line.forEach((p,i)=>{
   // Berms rise and fall over a car length or two.
   let bank=0
   for(let k=-12;k<=12;k++)bank+=line[(i+k+n)%n].curve/25
   p.bank=-bank*22
   p.base=level(p.distance/rallyLength)
   p.y=p.base
   for(const [x,z,h,w] of crests){const d=hypot(p.x-x,p.z-z);if(d<w*3)p.y+=h*exp(-((d/w)**2))}
 })
}
const CELL=4,bins=new Map(),key=(i,j)=>(i+64)*256+j
for(const p of line)for(let i=floor((p.x-12)/CELL);i<=floor((p.x+12)/CELL);i++)for(let j=floor((p.z-12)/CELL);j<=floor((p.z+12)/CELL);j++){
 if(hypot((i+.5)*CELL-p.x,(j+.5)*CELL-p.z)>14.5)continue
 const k=key(i,j)
 if(!bins.has(k))bins.set(k,[])
 bins.get(k).push(p)
}
// Closest point of the road within 11 units, or null.
export function nearRally(x,z){
 if(z<100)return null
 const bin=bins.get(key(floor(x/CELL),floor(z/CELL)))
 let best=121,hit=null
 if(bin)for(const p of bin){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<best){best=d;hit=p}
 }
 return hit
}
// Signed distance from the middle of the road. Positive is to the right.
export function rallyLine(x,z){
 const p=nearRally(x,z)
 return p?(z-p.z)*p.dx-(x-p.x)*p.dz:Infinity
}
// Road height and how far to blend it over the desert, or null.
export function rallyRoad(x,z){
 const p=nearRally(x,z)
 if(!p)return null
 const n=line.length,across=(z-p.z)*p.dx-(x-p.x)*p.dz,along=(x-p.x)*p.dx+(z-p.z)*p.dz
 const q=line[(p.i+(along<0?-1:1)+n)%n],f=clamp(abs(along)/(along<0?q.length:p.length))
 const d=hypot(x-p.x,z-p.z),bank=p.bank+(q.bank-p.bank)*f
 // Only the outside of a bend is banked, and the berm rounds off past the edge.
 const lift=abs(bank)*ease((Math.sign(bank)*across+1.5)/7.5)
 return {d,across,blend:1-ease((d-shoulder)/(rallyEdge-shoulder)),y:p.y+(q.y-p.y)*f+lift}
}
// Broad ground level of the valley: it follows the road, so climbs sit on
// hills and dips in hollows instead of on embankments.
const nodes=line.filter((_,i)=>i%10===0)
export function valley(x,z){
 let sum=.0004,total=0
 for(const p of nodes){const w=1/((p.x-x)**2+(p.z-z)**2+16)**2;sum+=w*16;total+=w*16*p.base}
 return total/sum
}
// Rough distance to the middle of the road from anywhere.
export const rallyGap=(x,z)=>nodes.reduce((d,p)=>min(d,hypot(p.x-x,p.z-z)),Infinity)
// Fixed structures. props.js makes their legs solid.
export const gantry={reach:6.7,top:4.3,r:.26}
export const tent={x:-7,z:111.2,w:2.2,d:1.6,h:2.7}
export const beside=(p,lat)=>[p.x-p.dz*lat,p.z+p.dx*lat]
export const rallyPosts=[
 ...[-1,1].map(s=>[...beside(line[0],s*gantry.reach),gantry.r,gantry.top+.8]),
 ...[-1,1].flatMap(s=>[-1,1].map(t=>[tent.x+s*tent.w,tent.z+t*tent.d,.08,tent.h]))
]
// What spans them: the printed beam with its lamps, and the roof of the tent.
export const rallySpans=ground=>{
 const p=line[0],a=atan2(-p.dx,-p.dz),deck=p.y+gantry.top,{x,z,w,d,h}=tent,roof=max(...[-1,1].flatMap(s=>[-1,1].map(t=>ground(x+s*w,z+t*d))))+h
 return [...Array.from({length:29},(_,i)=>{const u=(i-14)*.488;return [p.x+u*cos(a),p.z-u*sin(a),.31,deck-.5,deck+.85]}),
   ...[[1,-.34,.12],[.78,.1,.36],[.52,.34,.62],[.26,.6,.92]].flatMap(([k,y0,y1])=>{
     const W=(w+.15)*k,D=(d+.15)*k,r=D*.36,n=Math.ceil((W-r)/r),m=2
     return Array.from({length:2*n+1},(_,i)=>i/n-1).flatMap(u=>Array.from({length:2*m+1},(_,i)=>[x+u*(W-r),z+(i/m-1)*(D-r),r,roof+y0,roof+y1]))
   })]
}
export const rallyStart={x:line.at(-14).x,z:line.at(-14).z,a:atan2(-line.at(-14).dx,-line.at(-14).dz)}
