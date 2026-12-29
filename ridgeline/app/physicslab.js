// The Physics Lab: the hall south of the Proving Ground's cutting mat, where every
// part of the handling can be measured. All places and shapes come from
// physicslabdata.js, which Unreal builds the same hall from (tools/build-physics-lab.mjs).
// This file says how high the ground is, how it grips and what is solid.
// physicslabscape.js draws it.
import data from './physicslabdata.js'
import {createCovers,plank} from './covers.js'
const {abs,min,max,sqrt,floor}=Math
export const layout=data
// Where vehicles can be, and the way in from the mat.
export const hall={x0:data.bounds.min[0],x1:data.bounds.max[0],z0:data.bounds.min[2],z1:data.bounds.max[2]}
export const gate={x0:-22,x1:-6}
export const labTests=data.stations
// Where somebody could fly over the barrier, a net hangs behind it: a line from one
// end to the other, just outside the hall.
export const NET=15
export const hallNets=[[hall.x0-.5,64,hall.x0-.5,107],[hall.x1+.5,64,hall.x1+.5,132],[213,hall.z1+.5,hall.x1+.5,hall.z1+.5]]
export const byNet=(x,z)=>z>hall.z0&&(x<hall.x0+7&&z<107||x>hall.x1-8&&z<132||z>hall.z1-10&&x>213)
// Names on the map, each in the middle of its stations: [name, x, z, what it is].
export const hallPlaces=[['Physics Lab',-14,72,'Every test'],['Banked turn',-42,85,'R14, 30°'],['Pushing',0,110,'Loose things'],['Ledges',15,105,'0.1 to 0.8'],['Bumps',40,105,'Rods and whoops'],['Grip',75,97,'Ice and wet'],
 ['Side slopes',114,103,'15 to 45°'],['Climbs',151,100,'15 to 45°'],['Kickers',185,126,'10, 20, 30°'],['Drops',214,108,'1, 2.5, 5'],['Flat field',60,161,'Speed and steering'],['Quarter pipe',223,186,'R8']]
export const find=id=>data.solids.find(s=>s.id===id)
const part=(...names)=>data.solids.filter(s=>names.includes(s.part))

// ---- The ground: the drawn triangles, the ledges and the rods -------------------------------
const CELL=2,bins=new Map(),key=(x,z)=>floor((x+64)/CELL)*512+floor((z-60)/CELL)
const enter=(o,x0,x1,z0,z1)=>{for(let x=floor(x0/CELL)*CELL;x<=x1;x+=CELL)for(let z=floor(z0/CELL)*CELL;z<=z1;z+=CELL){const k=key(x,z);bins.has(k)?bins.get(k).push(o):bins.set(k,[o])}}
const EDGE=1e-7
for(const s of data.solids)if(s.form==='mesh')for(let i=0;i<s.indices.length;i+=3){
 const [a,b,c]=[0,1,2].map(k=>s.vertices[s.indices[i+k]]),area=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])
 // Only what faces up. Undersides and sides have no area from above or lie on the floor.
 if(abs(area)<1e-6||max(a[1],b[1],c[1])<=0||(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<=0)continue
 enter((x,z)=>{
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/area,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/area,w=1-u-v
   return u<-EDGE||v<-EDGE||w<-EDGE?0:u*a[1]+v*b[1]+w*c[1]
 },min(a[0],b[0],c[0]),max(a[0],b[0],c[0]),min(a[2],b[2],c[2]),max(a[2],b[2],c[2]))
}
for(const {center:[x,y,z],size:[w,h,d]} of part('step'))enter((u,v)=>abs(u-x)<=w/2&&abs(v-z)<=d/2?y+h/2:0,x-w/2,x+w/2,z-d/2,z+d/2)
for(const {center:[x,,z],radius:r,height:w} of part('rod'))enter((u,v)=>abs(u-x)<=w/2&&abs(v-z)<r?sqrt(r*r-(v-z)**2):0,x-w/2,x+w/2,z-r,z+r)
const roofs=part('ceiling').map(({center:[x,y,z],size:[w,h,d]})=>plank({x,z,w,d,from:y+h/2,thick:h})),lid=createCovers(roofs)
export const physicsSlabs=roofs.map(p=>p.box)
export const inHall=(x,z)=>z>hall.z0-1&&z<hall.z1+2&&x>hall.x0-2&&x<hall.x1+2
// `y` and `head` belong to whoever asks, as on every course with something to pass under.
export function hallHeight(x,z,y,head){
 let h=0
 const found=bins.get(key(x,z))
 if(found)for(const top of found)h=max(h,top(x,z))
 return max(h,lid.top(x,z,y,head))
}
export const hallRoof=(x,z,y,head)=>lid.roof(x,z,y,head)
const patches=data.surfaces.filter(s=>!s.everywhere)
export const hallGrip=(x,z)=>patches.find(s=>x>=s.min[0]&&x<=s.max[0]&&z>=s.min[1]&&z<=s.max[1])?.grip??1

// ---- What stops a vehicle ------------------------------------------------------------------------
// Upright posts [x, z, r, foot, top].
export const hallPosts=part('post').map(({center:[x,y,z],radius,height})=>[x,z,radius,y-height/2,y+height/2])
export const crashWalls=part('wall').map(({center:[x,y,z],size:[w,h,d]})=>({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top:y+h/2}))
// The sheer sides of the high ramps, as strips just inside them. Wheels would run up
// such a side as if it were a steep hill. Each piece ends below the lowest ground
// that a vehicle over it can stand on, so nobody on the ramp ever feels it.
const FACE=.5,PIECE=2,NOSE=1.9,SIDE=1.4
const lowest=(x0,x1,z0,z1)=>{let h=Infinity;for(let i=0;i<=4;i++)for(let j=0;j<=8;j++)h=min(h,hallHeight(x0+(x1-x0)*i/4,z0+(z1-z0)*j/8,-Infinity,0));return h}
export const sideWalls=data.solids.filter(s=>/^(grade|side|drop|quarter)/.test(s.id)).flatMap(s=>{
 const at=k=>s.vertices.map(v=>v[k]),x0=min(...at(0)),x1=max(...at(0)),z0=min(...at(2)),z1=max(...at(2)),list=[]
 for(let z=z0;z<z1-.01;z+=PIECE)for(const [a,b,u,v] of [[x0,x0+FACE,x0+.02,x0+SIDE],[x1-FACE,x1,x1-SIDE,x1-.02]]){
   const end=min(z1,z+PIECE),top=lowest(u,v,max(z0,z-NOSE),min(z1,end+NOSE))-.3
   if(top>.7)list.push({x0:a,x1:b,z0:z,z1:end,top})
 }
 return list
})
// The outside of the banked turn is round, so posts stand in it.
{
 const {start,exit}=data.stations.find(s=>s.id==='bend'),X=(start.x+exit.x)/2,Z=85,R=start.x-X+4-FACE-.02
 for(let i=0;i<=72;i++){const a=i*Math.PI/72,x=X+R*Math.cos(a),z=Z-R*Math.sin(a);hallPosts.push([x,z,FACE,-.3,hallHeight(X+(R-1.6)*Math.cos(a),Z-(R-1.6)*Math.sin(a),-Infinity,0)-.3])}
}
// In the form of props.js: half sizes, and the density of the first part of a cone.
export const hallLoose=data.loose.map(({id,kind,start,mass,friction,shapes,compound})=>({kind:'lab-'+kind,...kind==='ball'&&{lift:.5},id,x:start.x,z:start.z,turn:start.yaw,mass,core:0,friction,shapes:shapes.map((s,i)=>
 [s.form,s.form==='box'?s.size.map(n=>n/2):s.form==='sphere'?[s.radius]:[s.height/2,s.radius],kind==='ball'?[0,0,0]:s.center,...compound&&!i?[5]:[]])}))

// ---- Names and colors ----------------------------------------------------------------------------------
export function hallRegion(x,z){
 const s=labTests.find(({id,clear:{min:a,max:b}})=>id!=='flat'&&id!=='runway'&&id!=='wall-angled'&&x>=a[0]&&x<=b[0]&&z>=a[2]&&z<=min(b[2],140))
 return [s?.name??(z>data.field.min[1]?'Flat field':'Physics Lab')]
}
const tones={ice:[176,220,232],wet:[70,120,168]}
export function hallChart(x,z){
 if(crashWalls.some(w=>x>=w.x0&&x<=w.x1&&z>=w.z0-.5&&z<=w.z1+.5))return [217,89,58]
 if(hallPosts.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+.4)**2))return [217,89,58]
 const patch=patches.find(s=>x>=s.min[0]&&x<=s.max[0]&&z>=s.min[1]&&z<=s.max[1])
 if(patch)return tones[patch.name]
 if(hallHeight(x,z)>.02)return [226,166,98]
 return z>data.field.min[1]?[70,78,104]:[92,100,128]
}
