// What is solid in the Kitchen's room (roompack.js draws it): the counters along the walls, the shelves, the floor and all
// that stands there. Every quarter of a metre there is a list of solid pieces from the top down, each with its top and its
// underside, taken from the drawn shapes by tools/kitchen-room/solids.mjs. No renderer imports: tests read it in Node.
const {floor,min,max,abs,sin,cos,hypot,atan2,sign}=Math
const NONE=-Infinity
let S=null
export const ROOM={x0:-142,x1:242,z0:-197,z1:181,floor:-28}
// The walk-in pantry behind the red door in the east wall, a room of its own.
export const LARDER={x0:242,x1:353,z0:-185.5,z1:-64.5,top:51,door:-123.18,half:15.05,lintel:42.6}
export const inLarder=(x,z)=>x>=LARDER.x0&&x<LARDER.x1&&z>LARDER.z0&&z<LARDER.z1
export const roomIsOpen=()=>!!S
export function openSolid(buffer){
 const [x0,z0,step,w,d,n]=new Float32Array(buffer,0,6),most=new Uint8Array(buffer,32,w*d).slice(),B=new Uint8Array(buffer,32+w*d+(4-w*d%4)%4),tops=new Int16Array(n),lows=new Int16Array(n),first=new Uint32Array(d*Math.ceil(w/16))
 // Written as differences to the piece at the same place from below in the line before, low bytes first.
 const undo=(A,at)=>{const was=new Int16Array(17);let q=0;for(let k=0;k<w*d;k++)for(let i=most[k]-1;i>=0;i--,q++){const z=B[at+q]|B[at+n+q]<<8;A[q]=was[i]+=(z>>>1)^-(z&1)}}
 undo(tops,0);undo(lows,n*2)
 const wide=Math.ceil(w/16);let q=0;for(let j=0;j<d;j++)for(let i=0;i<w;i++){if(!(i&15))first[j*wide+(i>>4)]=q;q+=most[j*w+i]}
 // Poles and the corners of hollow legs (tools/kitchen-room/thin.mjs): cell, piece, height of the ground round it.
 const end=32+w*d+(4-w*d%4)%4+n*4,list=buffer.byteLength>end?new Int32Array(buffer,end+4,new Int32Array(buffer,end,1)[0]*3):[],slim=new Uint8Array(list.length?w*d:0),poles=new Map(),near=new Map()
 S={x0,z0,step,w,d,most,tops,lows,first,wide,slim,poles,near}
 for(let t=0;t<list.length;t+=3){const k=list[t],i=k%w,j=(k/w)|0,q=start(i,j)+list[t+1],pole={x:x0+i*step,z:z0+j*step,top:tops[q]/100,low:lows[q]/100},area=(pole.x>>2)+','+(pole.z>>2)
   slim[k]=1;poles.set(q,list[t+2]/100);near.has(area)?near.get(area).push(pole):near.set(area,[pole])}
}
export const solidGrid=()=>S
const start=(i,j)=>{let q=S.first[j*S.wide+(i>>4)];for(let k=j*S.w+(i&~15);k<j*S.w+i;k++)q+=S.most[k];return q}
// Highest top on one line that is a floor or a wall for a chassis which reaches up to `most`.
function lineTop(i,j,high){const n=S.most[j*S.w+i];let q=start(i,j);for(const e=q+n;q<e;q++)if(S.lows[q]<=high){const top=S.tops[q]/100,g=S.slim[j*S.w+i]?S.poles.get(q):undefined;return g!==undefined&&(top<g+2||high<top*100+60)?g:top}return ROOM.floor}
const inRoom=(x,z)=>x>=ROOM.x0&&x<ROOM.x1&&z>=ROOM.z0&&z<ROOM.z1
// Behind the walls there is something only where the pantry, the mouse's den and its tunnel are.
const inside=(x,z)=>S&&(inRoom(x,z)||behind(x,z)>0)
function behind(x,z){const i=Math.round((x-S.x0)/S.step),j=Math.round((z-S.z0)/S.step);return i<0||j<0||i>=S.w||j>=S.d?0:S.most[j*S.w+i]}
// Is there a way under the floor or behind a wall at this place?
export function hidden(x,z,y){
 if(!S)return false
 const n=behind(x,z);if(!n)return false
 if(!inRoom(x,z))return y<(inLarder(x,z)?LARDER.top:ROOM.floor+13)
 return y<ROOM.floor-.5&&S.tops[start(Math.round((x-S.x0)/S.step),Math.round((z-S.z0)/S.step))+n-1]<ROOM.floor*100-60
}
// The ground at a place for a chassis at height y with `head` above it, as in covers.js. -Infinity outside the room.
// Asked for `wheels`: what reaches from below to over the roof of the vehicle is a wall and no ground.
export function roomTop(x,z,y=Infinity,head=1.2,wheels=false){
 if(!inside(x,z))return NONE
 const u=(x-S.x0)/S.step,v=(z-S.z0)/S.step,i=min(floor(u),S.w-2),j=min(floor(v),S.d-2),a=u-i,b=v-j,top=y+head,high=top*100
 const c=lineTop(i,j,high),d=lineTop(i+1,j,high),e=lineTop(i,j+1,high),f=lineTop(i+1,j+1,high)
 if(!wheels||max(c,d,e,f)<=top)return (c*(1-a)+d*a)*(1-b)+(e*(1-a)+f*a)*b
 let n=0,sum=0;for(const t of [c,d,e,f])if(t<=top){n++;sum+=t}
 const flat=n?sum/n:y-head,g=t=>t>top?flat:t
 return (g(c)*(1-a)+g(d)*a)*(1-b)+(g(e)*(1-a)+g(f)*a)*b
}
// The underside of the lowest thing above it, or Infinity when that is far away, like the ceiling.
const NEAR=8
export function roomRoof(x,z,y,head=1.2){
 if(!inside(x,z)||y===NONE)return Infinity
 const i=min(Math.round((x-S.x0)/S.step),S.w-1),j=min(Math.round((z-S.z0)/S.step),S.d-1),n=S.most[j*S.w+i],high=(y+head)*100;let q=start(i,j),h=Infinity
 for(const e=q+n;q<e;q++){if(S.lows[q]<=high)break;h=S.lows[q]/100}
 return h>y+NEAR?Infinity:h
}
// Is there something solid on this line between two heights? `up`: how far its top must stand out above the lower one.
export function roomBlocks(x,z,low,high){
 if(!S)return false
 if(!inside(x,z))return low<74
 const i=Math.round((x-S.x0)/S.step),j=Math.round((z-S.z0)/S.step),n=S.most[j*S.w+i];let q=start(i,j)
 for(const e=q+n;q<e;q++)if(S.lows[q]<high*100)return S.tops[q]>low*100
 return false
}
// Holds a vehicle out of what it drives into. `box`: its outline (props.js). Points round the outline that are inside
// something push it back the way that is free. Returns the hardest hit. What is lower than STEP is for the wheels.
// The food across the shelves of The Big Chill is there to be climbed by large wheels, up to a salami on its side.
export const stepOf=({p},box)=>box.climbs&&p.x>198&&p.z<-170&&p.y<22?1.5:STEP
const STEP=.55,ROUND=Array.from({length:12},(_,i)=>[cos(i*Math.PI/6),sin(i*Math.PI/6)])
export function holdInRoom(rig,box){
 const {p,v,q}=rig;if(!inside(p.x,p.z))return 0
 const up=1-2*(q.x*q.x+q.z*q.z);if(up<.3)return 0
 let hard=0;const step=stepOf(rig,box)
 // The axes of the chassis in the world.
 const rx=1-2*(q.y*q.y+q.z*q.z),ry=2*(q.x*q.y+q.w*q.z),rz=2*(q.x*q.z-q.w*q.y),fx=2*(q.x*q.z+q.w*q.y),fy=2*(q.y*q.z-q.w*q.x),fz=1-2*(q.x*q.x+q.y*q.y)
 for(let round=0;round<2;round++){
   let px=0,pz=0,worst=0
   for(const [a,b] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1],[-1,-.5],[1,-.5],[-1,.5],[1,.5]]){
     const u=a*box.w,w=b<0?b*(box.ahead??box.front):b*(box.behind??box.rear),x=p.x+rx*u+fx*w,y=p.y+ry*u+fy*w,z=p.z+rz*u+fz*w,low=y+box.low+step,high=max(low+.1,y+box.high*.8)
     if(!roomBlocks(x,z,low,high))continue
     // Which way is out: away from the solid points around, and how far.
     let nx=0,nz=0;for(const [c,s] of ROUND)if(roomBlocks(x+c*.5,z+s*.5,low,high)){nx-=c;nz-=s}
     let l=hypot(nx,nz);if(l<.5){nx=p.x-x;nz=p.z-z;l=hypot(nx,nz)||1}nx/=l;nz/=l
     let d=.1;while(d<1.6&&roomBlocks(x+nx*d,z+nz*d,low,high))d+=.1
     if(d>=1.6)continue
     // Ground that only rises, met by a nose that dips in a hollow or leans in a bend, is for the wheels as well.
     const r=d+.25;if(roomTop(x,z,y)-roomTop(x+nx*r,z+nz*r,y)<min(.5,r*1.3))continue
     if(d>worst){worst=d;px=nx;pz=nz}
   }
   // Poles can stand between those points: out by the nearest side of the body.
   const ahead=box.ahead??box.front,behind=box.behind??box.rear,I=p.x>>2,J=p.z>>2
   if(S.near.size)for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++)for(const o of S.near.get(i+','+j)??[]){
     // Where the pole goes through the plane of the chassis: u to the side, w to the back.
     const dx=o.x-p.x,dz=o.z-p.z,u=dx*rx+dz*rz,w=dx*fx+dz*fz,y=p.y+ry*u+fy*w,low=y+box.low+step
     if(abs(u)>=box.w||w<=-ahead||w>=behind||o.top<=low||o.low>=max(low+.1,y+box.high*.8))continue
     const side=box.w-abs(u),front=w+ahead,back=behind-w,d=min(side,front,back)
     if(d<=worst)continue
     worst=d;if(d===side){const s=-sign(u)||1;px=rx*s;pz=rz*s}else if(d===front){px=fx;pz=fz}else{px=-fx;pz=-fz}
     const l=hypot(px,pz)||1;px/=l;pz/=l
   }
   if(!worst)break
   p.x+=px*worst;p.z+=pz*worst
   const into=-(v.x*px+v.z*pz);if(into>0){
     v.x+=px*into;v.z+=pz*into;const k=1-min(.1,into*.01);v.x*=k;v.z*=k
     // Its nose turns along the wall, unless it met it head on.
     if(rig.omega&&rig.model?.wheelbase){const gx=-pz,gz=px,way=sign(v.x*gx+v.z*gz)||1;let turn=atan2(-gx*way,-gz*way)-rig.yaw;turn=atan2(sin(turn),cos(turn));if(abs(turn)<1.4)rig.omega.y+=(turn*5-rig.omega.y)*.06}
     hard=max(hard,into*.6)}
 }
 return hard
}
