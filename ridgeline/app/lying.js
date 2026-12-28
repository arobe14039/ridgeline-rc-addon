// What lies on the sand of Red Rock Pass as ground for wheels: fallen trees,
// branches and boulders, by the tops of their scans in deserttops.js. No
// renderer imports: the browser physics, the room server and the tests use it.
import {desertTops} from './deserttops.js'
const {abs,sin,cos,ceil,floor,max,min}=Math
// How a branch lies flat, as turns about x, y and z. The scans stand upright.
export const branchPose={branch:[Math.PI/2+.65,0,-1.5],branchB:[Math.PI/2+.1,0,.05]}
const shapes=Object.fromEntries(Object.entries(desertTops).map(([name,[cols,rows,pitch,x,z,low,high,text]])=>
 [name,{cols,rows,pitch,x,z,low,high,data:Uint8Array.from(atob(text),c=>c.charCodeAt(0))}]))
// The lowest point of a scan of size 1, in its pose.
export const lowest=name=>shapes[name]?.low??0
export const lies=name=>name in shapes
// Samples on a square net over the course, kept only where something lies.
const STEP=.2,SIDE=40,HALF=128,WIDE=HALF*2/(STEP*SIDE)
// things: {scan, x, y, z, s, a, rx, rz} as scans.js stands them. Returns the top
// at a point, or -Infinity where nothing lies.
export function layField(things,ground){
 const tiles=[],node=(i,j,y)=>{
   const key=floor(j/SIDE)*WIDE*4+floor(i/SIDE)
   const t=tiles[key]??=new Float32Array(SIDE*SIDE).fill(-Infinity)
   const k=(j%SIDE)*SIDE+i%SIDE;if(y>t[k])t[k]=y
 }
 for(const {scan,x,y,z,s,a=0,rx=0,rz=0} of things){
   const m=shapes[scan];if(!m)continue
   // Branches are baked in their pose; the rest is turned about y, x and z.
   const flat=scan in branchPose,cx=flat?1:cos(rx),sx=flat?0:sin(rx),cz=flat?1:cos(rz),sz=flat?0:sin(rz),ca=cos(a),sa=sin(a)
   const at=[]
   for(let j=0;j<m.rows;j++)for(let i=0;i<m.cols;i++){
     const h=m.data[j*m.cols+i],px=(m.x+i*m.pitch)*s,pz=(m.z+j*m.pitch)*s,py=(m.low+h/255*m.high)*s
     const X=px*cz-py*sz,Y=px*sz+py*cz,v=Y*cx-pz*sx,w=Y*sx+pz*cx
     at.push([(x+X*ca+w*sa+HALF)/STEP,y+v,(z-X*sa+w*ca+HALF)/STEP,h])
   }
   const face=(p,q,r)=>{
     if(!p[3]||!q[3]||!r[3])return
     const area=(q[0]-p[0])*(r[2]-p[2])-(r[0]-p[0])*(q[2]-p[2]);if(abs(area)<1e-9)return
     for(let j=ceil(min(p[2],q[2],r[2]));j<=max(p[2],q[2],r[2]);j++)for(let i=ceil(min(p[0],q[0],r[0]));i<=max(p[0],q[0],r[0]);i++){
       const u=((i-p[0])*(r[2]-p[2])-(r[0]-p[0])*(j-p[2]))/area,v=((q[0]-p[0])*(j-p[2])-(i-p[0])*(q[2]-p[2]))/area
       if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)node(i,j,p[1]+u*(q[1]-p[1])+v*(r[1]-p[1]))
     }
   }
   // A thin twig between the samples of the net counts at the nearest one.
   for(const p of at)if(p[3])node(Math.round(p[0]),Math.round(p[2]),p[1])
   for(let j=0;j<m.rows-1;j++)for(let i=0;i<m.cols-1;i++){
     const k=j*m.cols+i;face(at[k],at[k+1],at[k+m.cols]);face(at[k+1],at[k+m.cols+1],at[k+m.cols])
   }
 }
 const read=(i,j)=>tiles[floor(j/SIDE)*WIDE*4+floor(i/SIDE)]?.[(j%SIDE)*SIDE+i%SIDE]??-Infinity
 return (x,z)=>{
   const u=(x+HALF)/STEP,v=(z+HALF)/STEP,i=floor(u),j=floor(v)
   if(i<0||j<0)return -Infinity
   // Nothing in this tile or the next: the usual case.
   const q=floor(j/SIDE)*WIDE*4+floor(i/SIDE)
   if(!tiles[q]&&(i%SIDE<SIDE-1||!tiles[q+1])&&(j%SIDE<SIDE-1||!tiles[q+WIDE*4]&&!tiles[q+WIDE*4+1]))return -Infinity
   const a=read(i,j),b=read(i+1,j),c=read(i,j+1),d=read(i+1,j+1)
   if(a===-Infinity&&b===-Infinity&&c===-Infinity&&d===-Infinity)return -Infinity
   // Beside its edge the shape runs down to the sand.
   const base=ground(x,z)-.02,f=u-i,g=v-j
   return (max(a,base)*(1-f)+max(b,base)*f)*(1-g)+(max(c,base)*(1-f)+max(d,base)*f)*g
 }
}
