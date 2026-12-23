import {heightField} from './physics.js'

export const tablePlaces=[
 ['Pit Lane',0,1,'Tabletop'],['Paper Peaks',-11,-10,'Papier-mâché'],
 ['Tin Can Crossing',0,-11,'Stick bridge'],['The Library',11,-11,'Book steps'],
 ['Pencil Flats',-10,7,'Rollers'],['Soda Slalom',12,7,'Tin cans']
]
export const offTable=(x,z,pad)=>Math.abs(x)>20-pad||z>11-pad||z< -22+pad
const {min,max,abs,sin,cos,hypot,PI}=Math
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
export function surface(paper){
 return (x,z)=>{
  let h=x< -4&&x> -18&&z< -2&&z> -18?max(0,paper(x,z)):0
  if(abs(x)<1.91&&z< -3&&z> -19)h=deck(z)+.024*cos(z*PI*5)
  if(x>4&&z<0)for(const [u,v,w,d,y] of books)if(abs(x-u)<w/2&&abs(z-v)<d/2)h=y
  if(x< -3&&abs(z-6)<3.1)for(const [u,r] of rollers)if(abs(x-u)<r)h=r+Math.sqrt(r*r-(x-u)**2)
  for(const [u,v] of cans)if(abs(x-u)<1.04&&abs(z-v)<1.04&&hypot(x-u,z-v)<1.04)h=3.15
  if(hypot(x-16,z+15)<2.13)h=4.4
  return h
 }
}
// Same triangle interpolation as the desert, scaled to a 10 cm paper grid.
export function heightFieldGrid(positions){
 const sample=heightField(positions,140,160,0,0)
 return (x,z)=>sample((x+18)*3,(z+18)*3)
}

// Upright cans and the mug have solid walls. Keep a truck below the lid
// from treating a vertical side as a ramp, while allowing roof-top contact.
const props=[...cans.map(([x,z])=>[x,z,1,3.15]),[16,-15,2.12,4.4]]
export function bumpProps(rig){
 const {p,v,model,yaw}=rig,c=cos(yaw),s=sin(yaw)
 const width=(model.track+model.width)/2
 for(const [x,z,r,h] of props){
   if(p.y>h+.12||abs(p.x-x)>r+2||abs(p.z-z)>r+2)continue
   const dx=(p.x-x)*c-(p.z-z)*s,dz=(p.x-x)*s+(p.z-z)*c
   const u=dx-max(-width,min(width,dx)),w=dz-max(model.pick.rear?-1.76:-1.57,min(model.pick.front?1.76:1.54,dz))
   const d=hypot(u,w)
   if(d>=r||d<1e-6)continue
   const nx=(u*c+w*s)/d,nz=(w*c-u*s)/d
   p.x+=nx*(r-d);p.z+=nz*(r-d)
   const approach=min(0,v.x*nx+v.z*nz)
   v.x-=nx*approach;v.z-=nz*approach
 }
}
