// Larger things that stand about on the Playroom floor: a blanket fort to drive
// through, a parking garage with a ramp to its roof, and a marble run.
// Positions and sizes only; playthingscape.js draws them, playroom.js and
// props.js make them solid.
import {plank} from './covers.js'
const {PI,sin,cos,sqrt}=Math

// ---- Blanket fort -----------------------------------------------------------------
// A sheet over a broomstick. The ridge runs along z; both ends are open.
export const fort={x:-92,z:31,half:9.4,ridge:12.6,long:22}
// Heavy books and tins hold down the hem: x, z, radius, height.
export const hem=[-1,1].flatMap(s=>Array.from({length:10},(_,i)=>[fort.x+s*(fort.half+.2),fort.z+(i-4.5)*2.3,1.15,[1.5,2.4,1.5,1.9,1.5,2.7,1.5,1.9,2.4,1.5][i]]))
// Two crossed sticks at each end carry the ridge.
export const sticks=[-1,1].flatMap(e=>[-1,1].map(s=>[fort.x+s*(fort.half-.5),fort.z+e*(fort.long/2+.5),.5,3]))
// Cushions along the walls inside.
export const cushions=[[-5.6,-6.4,1.9,1.6],[5.7,-3.2,1.9,1.5],[-5.7,4.6,1.9,1.5],[5.6,6.6,1.9,1.6]].map(([x,z,r,h])=>[fort.x+x,fort.z+z,r,h])
// The foam mat under it: tiles across and along, and their size.
export const mat={x:fort.x,z:fort.z,across:5,along:6,size:6}

// ---- Parking garage -----------------------------------------------------------------
export const garage={x:83,z:96,w:16,d:16,h:5.5,thick:.45,rail:.9}
const {x:gx,z:gz,w:gw,d:gd,h:gh}=garage
export const ramp={x:gx-4.6,w:5.8,from:gz-gd/2,long:15.5}
export const columns=[-1,0,1].flatMap(i=>[-1,1].map(j=>[gx+i*(gw/2-.7),gz+j*(gd/2-.7),.55]))
// The lift: a tower beside the deck. x, z, half its width, height.
export const lift={x:gx+gw/2-2.9,z:gz-gd/2-2.9,half:2.6,h:13}
// Cars that are parked up there for good: x, z, turn.
export const lodgers=[[gx+4.6,gz+4.8,PI/2],[gx+4.6,gz+.6,PI/2]]
const railing=(x,z,w,d)=>plank({x,z,w,d,from:gh+garage.rail,thick:garage.rail+garage.thick})
// Where the deck has a rail. The west side is open: a way down in one jump.
export const rails=[[gx+gw/2-.2,gz,.4,gd],[gx,gz+gd/2-.2,gw,.4],[(ramp.x+ramp.w/2+gx+gw/2)/2,gz-gd/2+.2,gx+gw/2-ramp.x-ramp.w/2,.4]]
const boards=[
 plank({x:gx,z:gz,w:gw,d:gd,from:gh,thick:garage.thick}),
 plank({x:ramp.x,z:ramp.from-ramp.long/2,w:ramp.w,d:ramp.long,from:0,to:gh,thick:garage.thick}),
 ...rails.map(r=>railing(...r)),
 // The sheet, as two boards that lean together.
 ...[-1,1].map(s=>plank({x:fort.x+s*(fort.half/2-.02),z:fort.z,w:fort.long,d:fort.half+.04,from:s<0?0:fort.ridge,to:s<0?fort.ridge:0,thick:.3,a:PI/2}))
]
export const thingCovers=boards.map(({box,...cover})=>cover),thingSlabs=boards.map(o=>o.box)

// ---- Marble run -----------------------------------------------------------------------
export const run={x:28,z:82,r:7.4,base:.25,top:21,lift:1.1}
export const runPosts=[-1,1].flatMap(a=>[-1,1].map(b=>[run.x+a*5.4,run.z+b*2.6,.42,run.top-1.2]))
// The way of a marble: down five chutes from side to side, round to the screw in
// the middle, and up with it. Points in the run's own coordinates.
const chute=[]
for(let i=0;i<5;i++){
 const s=i%2?-1:1,y=run.top-2.2-i*3.5
 // On the front and on the back of the lift by turns.
 const z=s*1.9
 if(!i)chute.push([.62,run.top-.4,0],[-.9,run.top-.7,1.1],[-2.6,run.top-1.2,1.9])
 for(let k=0;k<=6;k++)chute.push([s*(-4.6+k*9.2/6),y-k*.33,z])
 // A round corner at the end drops it onto the next.
 if(i<4)for(const a of [.25,.5,.75])chute.push([s*(4.6+1.9*sin(a*PI)),y-2-a*1.5,s*1.9*cos(a*PI)])
}
chute.push([5.9,run.top-18.9,1],[4.4,run.top-19.4,0],[1.4,run.top-20,0],[.62,.9,0])
export const chutes=chute
const lengths=[0];for(let i=1;i<chute.length;i++){const [a,b]=[chute[i-1],chute[i]];lengths.push(lengths[i-1]+sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2))}
export const ROLL=11,RISE=9,marblesOn=9
const total=lengths.at(-1)
// The screw: where it starts, how fast it lifts, and the rise of one turn, two
// turns from marble to marble.
export const SCREW={low:.9,speed:(run.top-1.3)/RISE,pitch:(run.top-1.3)/RISE*(ROLL+RISE)/marblesOn/2}
// Where marble `i` is at a moment: [x, y, z, how far it has rolled].
export function marbleAt(time,i,out=[0,0,0,0]){
 let t=(time+i*(ROLL+RISE)/marblesOn)%(ROLL+RISE)
 if(t>=ROLL){
   // Held by the tube, pushed up by the screw.
   out[0]=run.x+.62;out[1]=SCREW.low+(t-ROLL)*SCREW.speed;out[2]=run.z;out[3]=0
   return out
 }
 const s=t/ROLL*total;let k=1
 while(k<lengths.length-1&&lengths[k]<s)k++
 const u=(s-lengths[k-1])/(lengths[k]-lengths[k-1]),[a,b]=[chute[k-1],chute[k]]
 out[0]=run.x+a[0]+(b[0]-a[0])*u;out[1]=a[1]+(b[1]-a[1])*u;out[2]=run.z+a[2]+(b[2]-a[2])*u;out[3]=s
 return out
}
// Solid parts of the run in the air, for aircraft: x, z, radius, from, to.
export const runSpans=[[run.x,run.z,run.lift,0,run.top],...chute.slice(1).flatMap(([x,y,z],i)=>{
 const [a,b,c]=chute[i],n=Math.ceil(Math.hypot(x-a,y-b,z-c)/.9)
 return Array.from({length:n},(_,k)=>{const t=(k+1)/n,h=b+(y-b)*t;return [run.x+a+(x-a)*t,run.z+c+(z-c)*t,.66,h-.35,h+.4]})
})]
// The board of the floor piano, between its posts.
export const pianoPanel=()=>Array.from({length:19},(_,i)=>[pianoBoard.x+(i-9)*.4,pianoBoard.z,.16,pianoBoard.foot-.2,pianoBoard.foot+pianoBoard.h+.2])

// ---- On the floor and under the ceiling --------------------------------------------------
// What the children drew: x, z, turn, which drawing.
export const drawings=[[-86,-97,.3,0],[-41,-110,-.25,1],[1,-73,.2,2],[-12,-72,-.5,3],[56,87,.4,4],[97,-97,-.35,5],[-74,-90,.9,4],[52,80,-.2,0],[-83,-24,.5,2],[-2,86,.15,5],[84,32,1.3,3],[60,-73,-.3,1]]
export const mobile={x:-74,z:4,y:46,r:9}
// What can be heard where it stands. The train takes its sound along.
export const playSounds=[
 {x:run.x,z:run.z,sound:'marbles',reach:30,level:.4},{x:mobile.x,z:mobile.z,sound:'musicbox',reach:36,level:.32},{x:0,z:0,sound:'train',reach:24,level:.34}
]
// Everything above that stops a car: x, z, radius, height.
// A floor piano for wheels, east of the loop: the middle of its keys, their
// length along x and depth along z, how far the black ones reach and half their
// width. The board beside it names the song. Rules in floorpiano.js.
export const piano={x:74.5,z:-52.2,long:30,deep:8.2,keys:15,black:.6,half:.58}
export const pianoBoard={x:83,z:-58.6,w:7,h:4.4,foot:1.5}
export const pianoPosts=[-1,1].map(s=>[pianoBoard.x+s*2.6,pianoBoard.z,.22,pianoBoard.foot+pianoBoard.h])
export const thingPosts=[...pianoPosts,...hem,...sticks,...cushions,...columns.map(([x,z,r])=>[x,z,r,garage.h-garage.thick]),...runPosts,[run.x,run.z,run.r,run.base],[run.x,run.z,run.lift,run.top]]
