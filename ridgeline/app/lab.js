// The Proving Ground's floor: where the test lanes are and how high they stand.
// labscape.js draws it.
import {createCovers,plank} from './covers.js'
import {byCourse} from './stages.js'
import {bay,bayHeight,bayChart,onLoop,van} from './bay.js'
import {hall,inHall,hallHeight,hallRoof,hallGrip,hallRegion,hallChart,physicsSlabs} from './physicslab.js'
const {PI}=Math,slopes=[15,25,35],clamp=n=>Math.min(1,Math.max(0,n))
export const stations=[
 ...slopes.map((a,i)=>[a+'°',-45+13*i,-4,'Grade']),
 ['Cross steps',-6,-4,'Articulation'],['Brake',8,30,'Stop at zero'],
 ['Launch',24,3,'Air trim'],['Skidpad',45,30,'R13'],
 ['Cardboard jumps',-25,38.5,'Table, double, big table'],['Paint shelf',40,-8,'Giant tins and nuts'],
 // A fifth value turns the start.
 ['Washboard',-55,47,'16 rods'],['Quarter pipe',31,46.5,'Steep wall',PI],['Box tunnel',56,54.5,'Drive through'],['Slalom',56.5,32,'Seven cones']
]
// Free practice beside the lanes: cardboard jumps that run north, and large
// things from the workbench as [kind, x, z, radius, height, turn].
export const cartonJumps=[
 {x:-45,z:32,w:5.4,turn:PI/2,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]},
 {x:-25,z:34,w:5.4,turn:PI/2,line:[[0,0],[3,.95],[3.7,.95],[6.4,.12],[7,.12],[9.7,.95],[10.4,.95],[13.4,0]]},
 {x:-12,z:32,w:5.4,turn:PI/2,line:[[0,0],[5.2,1.9],[9,1.9],[14.2,0]]}
]
export const giants=[
 ['tin',44,-50,3.5,7.6,0],['tin',52,-46,3.5,7.6,1],['spray',36.5,-52,1.7,9.6,0],['roll',44,-36,3.9,3.2,0],['roll',52.5,-34,3.1,2.6,1],
 ['nut',36,-24,2.5,2,.2],['nut',41.5,-20,2.5,2,.6],['nut',37,-15.6,2.5,2,1],['cotton',53,-20,3,6.4,0]
]
// Rods across a lane, each thicker than the last: x, half width, first z, spacing.
export const washboard={x:-55,half:3,z:42,step:1.9,count:16,rod:i=>.1+i*.013}
// A bent sheet of plywood against the south edge, with a deck on top.
export const quarter={x0:14,x1:48,z:50.5,run:7,R:8,back:62.2}
// Hung over the barrier behind it, for whoever leaves the ramp too fast.
export const net={x0:9,x1:53,z:62.7,top:15}
export const quarterTop=quarter.R-Math.sqrt(quarter.R**2-quarter.run**2)
// A large carton without ends. `half` is inside; the walls stand outside it.
export const tunnel={x:56,z:42,half:3.2,wall:.35,long:12,h:5.2}
export const cones=Array.from({length:7},(_,i)=>[56.5,26-i*6])
// The board that shows the speed over the line and the way to a stop.
export const board={x:15,z:-22,w:5.7,h:3.45,foot:1.7}
// The radio on the workbench plays all day.
export const labSounds=[{x:27,z:-68,sound:'radio',reach:74,level:.3}]
// The one between the cardboard jumps that shows how far the last jump went.
export const jumpBoard={x:-18.5,z:13,w:5.7,h:3.45,foot:1.7}
export const labPosts=[board,jumpBoard].flatMap(b=>[-2,0,2].map(u=>[b.x+u,b.z,.28,b.foot+b.h]))
// What the crew keeps at the back of the quarter pipe's deck.
export const deckPosts=[...[-.5,.5].map(u=>[quarter.x0+2.4+u,quarter.back-1,.8,1.6]),...[-.4,.4].map(u=>[quarter.x1-2.2+u,quarter.back-1,.68,1.2])]
const lid=createCovers([plank({x:tunnel.x,z:tunnel.z,w:2*(tunnel.half+tunnel.wall),d:tunnel.long,from:tunnel.h,thick:.3})])
const south=(x,z,y,head)=>{
 const q=quarter
 if(x>=q.x0&&x<=q.x1&&z>=q.z&&z<=q.back)return z>=q.z+q.run?quarterTop:q.R-Math.sqrt(q.R**2-(z-q.z)**2)
 const w=washboard
 if(Math.abs(x-w.x)<=w.half){
   const i=Math.round((w.z-z)/w.step),r=w.rod(i),u=w.z-i*w.step-z
   return i>=0&&i<w.count&&Math.abs(u)<r?Math.sqrt(r*r-u*u):0
 }
 const t=tunnel,a=Math.abs(x-t.x)
 if(a<=t.half+t.wall&&Math.abs(z-t.z)<=t.long/2)return a>t.half?t.h:Math.max(0,lid.top(x,z,y,head))
 return onCartons(x,z)
}
const onCartons=(x,z)=>{
 for(const j of cartonJumps){
   const s=j.z-z
   if(Math.abs(x-j.x)>j.w/2||s<0||s>j.line.at(-1)[0])continue
   const i=Math.max(1,j.line.findIndex(([a])=>a>=s)),[a,p]=j.line[i-1],[b,q]=j.line[i]
   return p+(q-p)*(s-a)/(b-a)
 }
 return 0
}
function floorHeight(x,z,y,head){
 if(z>hall.z0)return hallHeight(x,z,y,head)
 if(x>bay.x0)return bayHeight(x,z)
 const d=-z-10
 if(z>10)return south(x,z,y,head)
 if(d<=0||d>=44)return 0
 for(let i=0;i<6;i++){
   const dx=x-stations[i][1],edge=clamp((6-Math.abs(dx))/2)
   if(!edge)continue
   if(i<3)return edge*Math.min(d,14,44-d)*Math.tan(slopes[i]*Math.PI/180)
   if(i===3){
     let h=0
     for(let j=0;j<6;j++)h+=(.09+.025*j)*clamp((d-2-j*4+dx*(j%2?.3:-.3))/.36)
     return edge*h*clamp((44-d)/10)
   }
   if(i===5)return edge*(d<8?d*d/42:d<11?(64/42)*(11-d)/3:0)
 }
 return 0
}
floorHeight.grip=(x,z)=>z>hall.z0?hallGrip(x,z):1
floorHeight.roof=(x,z,y,head)=>z>hall.z0?hallRoof(x,z,y,head):lid.roof(x,z,y,head)
// The offroad trials stand on top of all that.
export const labHeight=byCourse[3].over(floorHeight)
// How far a vehicle may go before it is off the course.
export const offLab=(x,z,edge=0)=>x< -64+edge||x>bay.x1+2-edge||z< -64+edge||z>hall.z1+2-edge
export const labSlabs=[plank({x:tunnel.x,z:tunnel.z,w:2*(tunnel.half+tunnel.wall),d:tunnel.long,from:tunnel.h,thick:.3}).box,...physicsSlabs]
export function labRegion(x,z){
 if(inHall(x,z))return hallRegion(x,z)
 if(x>bay.x0+4)return Math.abs(x-van.x)<van.long&&Math.abs(z-van.z)<van.wide?['Under the camper']:z< -34?['Tool Time']:z>34?['Crash Test']:onLoop(x,z)?['Garage Circuit']:['The second bay']
 if(x>50&&z>34)return stations[11]
 if(z>46&&x>12)return stations[10]
 if(x>52&&z>-14)return stations[12]
 if(x<-50&&z>8)return stations[9]
 if(z>14&&x<-8)return stations[7]
 if(x>32&&z<-10)return stations[8]
 return stations.slice(0,7).find(([,u,v])=>Math.abs(u-x)<5&&z<v+5)??['Test Division']
}
// Colors on the map.
export function labChart(x,z){
 if(inHall(x,z))return hallChart(x,z)
 if(x>bay.x0)return bayChart(x,z)
 if(x>=quarter.x0&&x<=quarter.x1&&z>=quarter.z&&z<=quarter.back)return z<quarter.z+quarter.run?[226,166,98]:[240,214,160]
 if(Math.abs(x-tunnel.x)<=tunnel.half+.3&&Math.abs(z-tunnel.z)<tunnel.long/2)return [196,142,84]
 if(Math.abs(x-washboard.x)<=washboard.half&&z<=washboard.z+1&&z>washboard.z-31)return Math.abs((washboard.z-z)/3.8%1-.5)<.25?[47,111,184]:[241,226,190]
 if(cones.some(([u,v])=>(x-u)**2+(z-v)**2<1.4))return [232,116,42]
 if(onCartons(x,z)>.02)return [214,158,92]
 if(giants.some(([,u,v,r])=>(x-u)**2+(z-v)**2<r*r))return [236,214,170]
 const i=stations.slice(0,6).findIndex(([,u])=>Math.abs(x-u)<4.4)
 if(i>=0&&z<-2&&z>-54||i===4&&z>-3&&z<34)return i===4?[28,64,72]:labHeight(x,z)>.02?[212,150,84]:[[47,154,146],[224,160,46],[217,89,58],[150,76,108],[0,0,0],[217,89,58]][i]
 const r=Math.hypot(x-32,z-30)
 if(r>10&&r<16)return Math.abs(r-13)<.3?[240,178,58]:[28,64,72]
 return [38,132,112]
}

// Reads the Brake lane: the speed while a vehicle comes up, the speed over the
// line, and the way from there to a stop. step() returns what to show.
export function createTrap(){
 const lane=stations[4][1],line=-10,end=-54,shown={mode:'ready',speed:0,stop:0}
 let px=null,pz=0,v=0,still=0
 return {shown,step(dt,x,z){
   if(!(dt>0))return shown
   const moved=px===null?Infinity:Math.hypot(x-px,z-pz),was=pz
   px=x;pz=z
   // Moved by a reset, not by driving.
   if(moved>6){v=0;if(shown.mode!=='done')shown.mode='ready';return shown}
   v+=(moved/dt-v)*Math.min(1,dt*14)
   const inside=Math.abs(x-lane)<4.4
   if(shown.mode==='braking'){
     still=v<.3?still+dt:0
     if(still>.25){shown.mode='done';shown.stop=line-z}
     else if(!inside||z<end||z>line+1)shown.mode='missed'
   }else if(inside&&was>=line&&z<line&&v>2){shown.mode='braking';shown.speed=v;still=0}
   else if(inside&&z>=line&&z<34&&v>1){shown.mode='live';shown.speed=v}
   else if(shown.mode==='live')shown.mode='ready'
   return shown
 }}
}

// Measures jumps, anywhere on the course: from where the last wheel left the
// ground to where the first one touches it again. `best` is the longest so far.
export function createJumps(best=0){
 const shown={mode:'ready',far:0,best,record:false}
 let from=null,time=0,since=9,px=null,pz=0
 return {shown,step(dt,x,z,air){
   if(!(dt>0))return shown
   const moved=px===null?Infinity:Math.hypot(x-px,z-pz),was=[px,pz]
   px=x;pz=z;since+=dt
   // Moved by a reset, not by driving.
   if(moved>6){from=null;if(shown.mode==='air')shown.mode='ready';return shown}
   if(air){
     if(!from){from=was;time=0}
     time+=dt
     // A short hop after landing leaves the result up.
     if(time>.25&&since>1.2){shown.mode='air';shown.far=Math.hypot(x-from[0],z-from[1])}
   }else if(from){
     const far=Math.hypot(x-from[0],z-from[1])
     if(shown.mode==='air'){
       // Tumbling on the spot is no jump.
       if(far<1.5)shown.mode='ready'
       else{shown.mode='done';shown.far=far;shown.record=far>shown.best+.01;if(shown.record)shown.best=far;since=0}
     }
     from=null
   }
   return shown
 }}
}

// 180 Hz contact detection, 20 Hz samples, last 90 seconds per attempt.
export class Recorder {
 constructor(){this.reset()}
 reset(){this.rows=[];this.tick=this.air=this.rebound=this.window=0}
 step(s){
   if(!s.wheels.some(w=>w.load))this.air++
   else{
     if(this.air>=18){this.window=72;this.rebound=0}
     this.air=0
   }
   if(this.window>0){this.window--;this.rebound=Math.max(this.rebound,s.v.y)}
   if(++this.tick%9)return
   const {x,y,z,w}=s.q
   const roll=Math.asin(Math.min(1,Math.max(-1,2*(w*z+x*y))))*180/Math.PI
   const row={seconds:this.tick/180,speed:s.v.length(),roll,rebound:this.rebound,
     wheels:s.wheels.map(t=>({newtons:t.load*s.model.mass,slip:t.slip,travel:t.length}))}
   this.rows.push(row)
   if(this.rows.length>1800)this.rows.shift()
   const values=k=>row.wheels.map(t=>t[k].toFixed(1)).join('  ')
   return 'ROLL '+roll.toFixed(1)+'°   REBOUND '+row.rebound.toFixed(2)+' m/s\nLOAD N    '+values('newtons')+'\nSLIP m/s  '+values('slip')
 }
}
