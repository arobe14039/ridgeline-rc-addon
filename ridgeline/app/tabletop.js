import {heightField} from './height.js'

// All measurements are in the same game units as the original 40 x 33 board.
export const tableWidth=120,tableDepth=110
export const tablePlaces=[
 ['Pit Lane',0,1,'Tabletop'],['Paper Peaks',-11,-10,'Papier-mâché'],
 ['Tin Can Crossing',0,-11,'Stick bridge'],['The Library',11,-11,'Book steps'],
 ['Pencil Flats',-10,7,'Rollers'],['Soda Slalom',12,7,'Tin cans'],
 ['Pantry Pass',0,-37,'High bridge'],['Flour Alps',-39,-27,'Baking slopes'],
 ['Dish Stack',39,-30,'Porcelain steps'],['Rolling Pins',-39,6,'Log crawl'],
 ['Citrus Grove',39,5,'Fruit slalom'],['The Mixer',-38,31,'Banked turn'],
 ['Kitchen Cup',0,47,'Rhythm jumps'],['Toast Bend',38,31,'Banked turn'],
 ['Pit Paddock',0,32,'RC service']
]
export const offTable=(x,z,pad=0)=>Math.abs(x)>tableWidth/2-pad||Math.abs(z)>tableDepth/2-pad
const {min,max,abs,sin,cos,hypot,PI}=Math
export function tableRegion(x,z){
 if(z< -33&&z> -41&&abs(x)<27)return tablePlaces[6]
 if(x>24&&z< -6)return tablePlaces[8]
 if(x< -23&&z< -3)return tablePlaces[7]
 if(z>14&&abs(x)<48){
   if(abs(x)>29)return tablePlaces[x<0?11:13]
   if(abs(z-32)>6)return tablePlaces[12]
   return tablePlaces[14]
 }
 const distance=p=>hypot(p[1]-x,p[2]-z)
 return tablePlaces.reduce((a,b)=>distance(a)<distance(b)?a:b)
}
const clamp=x=>max(0,min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const peak=(x,z,w,d)=>Math.exp(-((x/w)**2+(z/d)**2))
export function paperHeight(x,z){
 const u=x+11,v=z+10
 const edge=smooth(min(7-abs(u),8-abs(v))*.65)
 const seam=abs(sin(x*1.08+sin(z*1.6)))*.16+abs(sin(z*2.72+x*1.3))*.09
 return edge*(.18+seam+3.5*peak(u+2,v-1,3.2,3.8)+4.1*peak(u-2,v+3,2.7,3)+
  1.2*peak(u-3,v-3,2.3,2.5)+.36*sin(1.7*x+.7*z)*sin(.85*z)+.07*sin(x*6)*cos(z*5))
}
export const books=Array.from({length:9},(_,i)=>[10+sin(i*.77)*.64,-10+i*.09,8.7-i*.36,16-i*1.61,.235*(i+1)])
export const cans=[[-2.52,-8.6],[2.52,-8.6],[-2.52,-13.4],[2.52,-13.4],[6,3],[11,6],[16,2],[-17,3]]
export const rollers=Array.from({length:9},(_,i)=>[-15+i*1.27,.12+(i%3)*.026])
export const deck=z=>max(0,min(3.22,(-z-3)*.575,(z+19)*.575))
export function surface(paper,patches=terrainPatches(),live=false){
 const outside=outerSurface(patches,live)
 const height=(x,z)=>{
  if(abs(x)>20||z< -22||z>11)return outside(x,z)
  let h=x< -4&&x> -18&&z< -2&&z> -18?max(0,paper(x,z)):0
  if(abs(x)<1.91&&z< -3&&z> -19)h=deck(z)+.024*cos(z*PI*5)
  if(!live&&x>4&&z<0)for(const [u,v,w,d,y] of books)if(abs(x-u)<w/2&&abs(z-v)<d/2)h=y
  if(!live&&x< -3&&abs(z-6)<3.1)for(const [u,r] of rollers)if(abs(x-u)<r)h=r+Math.sqrt(r*r-(x-u)**2)
  for(const [u,v] of (live?supports:cans))if(abs(x-u)<1.04&&abs(z-v)<1.04&&hypot(x-u,z-v)<1.04)h=3.15
  if(hypot(x-18,z+15)<2.13)h=4.4
  return h
 }
 height.grip=kitchenGrip
 return height
}
// Same triangle interpolation as the desert, scaled to a 10 cm paper grid.
export function heightFieldGrid(positions){
 const sample=heightField(positions,140,160,0,0)
 return (x,z)=>sample((x+18)*3,(z+18)*3)
}

// Sample the same triangles for the flour drifts, raised raceway and towel
// that are sent to the renderer. Flat border vertices blend into the counter.
function terrainGrid(x,z,w,d,step,fn){
 const cols=Math.round(w/step),rows=Math.round(d/step)
 const data=new Float32Array((cols+1)*(rows+1)*3)
 let k=0
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i*w/cols-w/2,v=j*d/rows-d/2
   data[k++]=x+u;data[k++]=max(0,fn(u,v));data[k++]=z+v
 }
 const sample=heightField(data,cols,rows,0,0)
 return {x,z,w,d,cols,rows,data,at:(u,v)=>sample((u+w/2)*.3*cols/w,(v+d/2)*.3*rows/d)}
}
export function raceLine(u,v){
 return hypot(max(0,abs(u)-29),v)-12
}
export function terrainPatches(){
 return [
 terrainGrid(-39,-25,32,44,.2,(u,v)=>{
   const edge=smooth(min(16-abs(u),22-abs(v))*.4)
   const ridge=5.7*peak(u+6,v-7,6.6,8)+6.6*peak(u-5,v+6,6.9,8.2)
    +4.6*peak(u+7,v+14,5.6,6)+3.4*peak(u-8,v-12,4.5,6)
   const folds=.36*sin(u*1.1+v*.54)*sin(v*.72)+.15*cos(v*2.1+sin(u))
   const rampClearance=smooth((13-u+min(3,max(-5,v+5)))*.33)
   return edge*rampClearance*(.33+ridge+folds+.056*cos(4*u)*sin(3*v))
 }),
 terrainGrid(0,32,96,36,.25,(u,v)=>{
   const t=raceLine(u,v)
   if(abs(t)>=6)return 0
   const bank=smooth((abs(u)-26)/6)*smooth((t+3)/7)*2.25
   const jumps=v>0?3*peak(u-16,0,4.6,1)+2.4*peak(u-5,0,4,1)+1.8*peak(u+6,0,3.4,1)
     :1.35*peak(u+16,0,3,1)+.8*peak(u+9,0,2.8,1)
   return smooth((6-abs(t))/2.5)*(.08+bank+jumps)
 }),
 terrainGrid(49,-23,12,36,.15,(u,v)=>{
   const edge=smooth(min(6-abs(u),18-abs(v))*.6)
   return edge*(.29+.22*sin(v*1.16+.4*cos(u))+.043*cos(v*2.32+.44*cos(u))+.018*cos(6*u)*sin(6*v))
 })]
}
export const highRoad=x=>max(0,min(6.6,(26-abs(x))*.5))
export const dishes=Array.from({length:16},(_,i)=>[32+.85*sin(i*.52),-23,9.2-i*.31,34-i*1.95,.235*(i+1)])
export const pins=Array.from({length:12},(_,i)=>[-52+i*2.26,5+.8*sin(i),.102+(i%4)*.009])
export const fruit=[[26,-1],[31,6],[36,-3],[40,4],[44,-1],[48,8],[52,1],[54,-7],[-54,-1],[-25,-5]]
export const bowls=[[-51,-48,4.5,4.8],[-30,-48,3.8,4],[-53,26,4.5,4.8],[53,-49,4.5,4.8],[53,27,4,4.2]]
export const jars=[[-20,-27],[-15,-29],[-9,-27],[10,-28],[16,-29],[21,-27],[-25,13],[25,13],[-25,49],[25,49]]
export const towers=[[-19,-47,0],[-8,-48,1],[4,-47,2],[16,-48,0],[-5,-29,2],[5,-29,1]]
const supports=cans.slice(0,4)
const looseFruit=fruit.map(([x,z])=>[x,z,1.65,3.24])
const extraProps=[
 ...bowls,
 ...jars.map(([x,z])=>[x,z,1.48,4.9]),
 ...towers.flatMap(([x,z])=>[-2.4,0,2.4].map(d=>[x+d,z,1.75,10.4])),
 ...[39.4,48.6].map(z=>[0,z,.3,5]),
 ...[-39,-31,-23,-15].flatMap(z=>[-2.6,-1.3,0,1.3,2.6].map(dx=>[40+dx,z,.68,5.62])),
 ...[-18,18].flatMap(x=>[-2.72,0,2.72].map(d=>[x+d,32,1.35,2.4])),
 ...[-8,8].flatMap(x=>[-2,0,2].map(d=>[x+d,32,1.36,2.2])),
 ...[-14,14].flatMap(x=>[-41,-33].map(z=>[x,z,.16,10]))
]
// Small spatial bins keep tire probes independent of total course size.
function outerSurface(patches,live){
 const bins=new Map()
 const key=(i,j)=>i*64+j
 function zone(x,z,w,d,fn){
   for(let i=Math.floor((x-w/2)/6);i<=Math.floor((x+w/2)/6);i++)
   for(let j=Math.floor((z-d/2)/6);j<=Math.floor((z+d/2)/6);j++){
     const id=key(i,j)
     if(!bins.has(id))bins.set(id,[])
     bins.get(id).push((X,Z)=>abs(X-x)<=w/2&&abs(Z-z)<=d/2?fn(X-x,Z-z):0)
   }
 }
 for(const g of patches)zone(g.x,g.z,g.w,g.d,g.at)
 for(const x of [38.5,41.5])zone(x,-27,.22,29,()=>.19)
 zone(0,-37,52,6.4,u=>highRoad(u))
 for(const [x,z,w,d,y] of dishes)zone(x,z,w,d,()=>y)
 for(const [x,z,r] of pins)zone(x,z,2*r,9.6,u=>r+Math.sqrt(max(0,r*r-u*u)))
 for(const [x,z,r,h] of (live?extraProps:extraProps.concat(looseFruit)))zone(x,z,r*2,r*2,(u,v)=>u*u+v*v<=r*r?h:0)
 return (x,z)=>{
   const entries=bins.get(key(Math.floor(x/6),Math.floor(z/6)))
   let h=0
   if(entries)for(const sample of entries)h=max(h,sample(x,z))
   return h
 }
}

// Upright cans and the mug have solid walls. Keep a truck below the lid
// from treating a vertical side as a ramp, while allowing roof-top contact.
const fixedProps=[...extraProps,...supports.map(([x,z])=>[x,z,1,3.15]),[18,-15,2.12,4.4]]
const props=[...looseFruit,...extraProps,...cans.map(([x,z])=>[x,z,1,3.15]),[18,-15,2.12,4.4]]
export function bumpProps(rig,live=false){
 const {p,v,model,yaw}=rig,c=cos(yaw),s=sin(yaw)
 const width=(model.track+model.width)/2
 for(const [x,z,r,h] of (live?fixedProps:props)){
   if(p.y>h+.12||abs(p.x-x)>r+2||abs(p.z-z)>r+2)continue
   const dx=(p.x-x)*c-(p.z-z)*s,dz=(p.x-x)*s+(p.z-z)*c
   const u=dx-max(-width,min(width,dx)),w=dz-max(model.halfLength?-model.halfLength:model.pick.rear?-1.76:-1.57,min(model.halfLength??(model.pick.front?1.76:1.54),dz))
   const d=hypot(u,w)
   if(d>=r||d<1e-6)continue
   const nx=(u*c+w*s)/d,nz=(w*c-u*s)/d
   p.x+=nx*(r-d);p.z+=nz*(r-d)
   const approach=min(0,v.x*nx+v.z*nz)
   v.x-=nx*approach;v.z-=nz*approach
 }
}

// Grip multipliers for the RC tires. Keep the exposed worktop neutral.
export function kitchenGrip(x,z){
 if(z< -3&&z> -47&&x> -55&&x< -23&&!(z< -33&&z> -41&&x> -26))return .9
 if(z< -6&&z> -40&&Math.abs(x-32)<4.6)return .84
 if(z< -5&&z> -41&&Math.abs(x-49)<6)return 1.12
 if(Math.abs(raceLine(x,z-32))<4.8)return 1.06
 if(Math.abs(x)<1.91&&z< -3&&z> -19)return 1.05
 return 1
}
