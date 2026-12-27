import {deckAt,TOL,desk,posts,floorAt,offRoom} from './playroom.js'
const {sin,cos,atan2,asin,hypot,max,min,abs,exp,PI}=Math

export function blocked(x,y,z){
 if(offRoom(x,z,.35)||floorAt(x,z,y,.22)>y-.22)return true
 if(Math.abs(x-desk.x)<desk.w/2+.25&&Math.abs(z-desk.z)<desk.d/2+.25&&y>desk.h-1.3&&y<desk.h+.3)return true
 for(const [u,v,r,h] of posts)if(y<h+.25&&(u-x)**2+(v-z)**2<(r+.24)**2)return true
 return deckAt(x,z,y+.46-TOL,.4)>y-.25
}

// How far a straight line gets from the vehicle towards the lens before it
// meets something solid.
export function clearDistance(pivot,lens,solid=blocked){
 const x=lens.x-pivot.x,y=lens.y-pivot.y,z=lens.z-pivot.z,length=hypot(x,y,z),steps=Math.ceil(length/.18)
 for(let i=1;i<=steps;i++){const f=i/steps;if(solid(pivot.x+x*f,pivot.y+y*f,pivot.z+z*f))return max(.18,(i-1)*length/steps)}
 return length
}

// ---- Keeping the vehicle in view ---------------------------------------------------
// A steep way down puts the ramp a vehicle came from between it and the lens.
// The crane swings the lens over whatever is in the way, or under or past it
// where that is nearer, at the same distance from the vehicle.
const DEG=PI/180,TOP=80*DEG,LOW=7*DEG
// Every place the lens may go, nearest first: [up, round, cost], in radians.
const moves=[]
for(let up=-28;up<=80;up+=4)for(const round of [0,-9,9,-18,18,-30,30,-45,45])moves.push([up*DEG,round*DEG,abs(up)*(up<0?1.15:1)+abs(round)*1.25])
moves.sort((a,b)=>a[2]-b[2])
export function createCrane(){
 let up=0,round=0,boom=Infinity,wait=0,soon=null,count=0
 const lens={x:0,y:0,z:0}
 function clear(pivot,length,pitch,turn,hides){
   const c=cos(pitch)*length
   lens.x=pivot.x+sin(turn)*c;lens.y=pivot.y+sin(pitch)*length;lens.z=pivot.z+cos(turn)*c
   const free=clearDistance(pivot,lens,hides)
   return free>length-1e-6?length:free
 }
 function find(pivot,length,pitch,turn,hides){
   for(const m of moves){
     const e=pitch+m[0]
     if(m[0]&&(e>max(TOP,pitch)||e<min(LOW,pitch)))continue
     if(clear(pivot,length,e,turn+m[1],hides)===length)return m
   }
   return null
 }
 return {
   get up(){return up},get round(){return round},
   reset(){up=round=wait=count=0;boom=Infinity},
   // `pivot` is the vehicle, `at` the place the lens would like. Moves `at`.
   // `hides(x,y,z)` tells whether a point is inside something solid.
   place(pivot,at,velocity,dt,hides){
     const dx=at.x-pivot.x,dy=at.y-pivot.y,dz=at.z-pivot.z,length=hypot(dx,dy,dz)
     if(length<.3)return 0
     const pitch=asin(dy/length),turn=atan2(dx,dz)
     let now=find(pivot,length,pitch,turn,hides)
     // Look a third of a second ahead, so the lens is up before a drop begins.
     // Every other frame will do.
     const s=.34
     if(count++%2===0)soon=find({x:pivot.x+velocity.x*s,y:pivot.y+min(0,velocity.y)*s,z:pivot.z+velocity.z*s},length,pitch,turn,hides)
     const lost=!now
     now??=[0,0,0]
     let toUp=now[0],toRound=now[1]
     if(soon&&soon[2]>now[2]&&!lost){toUp=soon[0];toRound=soon[1]}
     // Go at once, come back at leisure.
     const more=abs(toUp)>abs(up)+.01||toUp*up<0,wide=abs(toRound)>abs(round)+.01
     wait=more||wide?.35:max(0,wait-dt)
     const free=clear(pivot,length,min(max(TOP,pitch),pitch+up),turn+round,hides)===length
     const rate=!free&&!lost?16:more?8:wait?0:2.2,swing=!free&&!lost?16:wide?8:wait?0:2.2
     up+=(toUp-up)*(1-exp(-dt*rate));round+=(toRound-round)*(1-exp(-dt*swing))
     const e=min(max(TOP,pitch),pitch+up),a=turn+round
     // Nothing is clear, or the crane is still on its way: come closer instead.
     const room=clear(pivot,length,e,a,hides)
     boom=room<length?min(boom,max(.9,room)):min(length,(boom<length?boom:length)+(length-min(boom,length))*(1-exp(-dt*5)))
     const c=cos(e)*boom
     at.x=pivot.x+sin(a)*c;at.y=pivot.y+sin(e)*boom;at.z=pivot.z+cos(a)*c
     return boom/length
   }
 }
}
