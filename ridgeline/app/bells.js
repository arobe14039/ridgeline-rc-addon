// Five brass bells on the summits of Red Rock Pass. Drive up and under one to
// ring it. Where they hang and what counts as a ring; bellscape.js draws them.
const {abs,hypot,cos,sin}=Math
// x, z, the note in half tones above middle C, and the way the gate faces:
// across the top, where a truck can climb up on one side at least.
export const summits=[[48.5,-35.5,0,.2],[-44,32,2,.6],[-58,-80,4,1.97],[9,-98,7,1.38],[-50,100,9,1.75]].map(([x,z,note,turn])=>({x,z,note,turn}))
export const GATE={half:2.7,tall:5.2,mouth:2.7}
// The two posts of each gate: x, z, radius, height.
export const bellPosts=summits.flatMap(({x,z,turn})=>[-1,1].map(s=>[x+s*GATE.half*cos(turn),z-s*GATE.half*sin(turn),.24,GATE.tall]))
// What spans them: the beam the bell hangs from, and the braces below it.
export const bellBeams=ground=>summits.flatMap(({x,z,turn})=>{
 const y=ground(x,z),at=(u,r,y0,y1)=>({x:x+u*cos(turn),z:z-u*sin(turn),r,y0:y+y0,y1:y+y1})
 return [...Array.from({length:19},(_,i)=>at((i-9)*.37,.2,GATE.tall-.68,GATE.tall-.24)),...[-1,1].flatMap(s=>[.2,.5,.8].map(t=>at(s*(GATE.half-.1-1.15*t),.14,GATE.tall-1.9+1.2*t,GATE.tall-1.3+1.2*t)))]
})
export const bellGap=(x,z)=>Math.min(...summits.map(b=>hypot(b.x-x,b.z-z)))
// ring(bell, loudness) sounds one. rang(count, bell) after each new one, all(bell) after the last.
export function createBells({height,ring,rang,all}){
 const bells=summits.map(b=>({...b,y:height(b.x,b.z),swing:0,time:9,inside:false,rung:false}))
 let queue=[],time=0
 const strike=(b,loud=1)=>{b.time=0;b.swing=loud;ring(b,loud)}
 return {
   bells,
   get count(){return bells.filter(b=>b.rung).length},
   update(dt,movers){
     time+=dt
     for(const b of bells){
       b.time+=dt;b.swing*=Math.exp(-dt*.55)
       const now=movers.some(({p})=>hypot(p.x-b.x,p.z-b.z)<(b.inside?2.6:1.7)&&abs(p.y-b.y-1.2)<2.2)
       if(now&&!b.inside&&!queue.length){
         strike(b)
         if(!b.rung){
           b.rung=true;rang(this.count,b)
           if(this.count===bells.length){
             // All of them together, up and down the hills.
             all(b);[0,1,2,3,4,3,4,2,3,1,2,0].forEach((i,k)=>queue.push({at:time+1.4+k*.34,b:bells[i]}))
           }
         }
       }
       b.inside=now
     }
     if(queue.length){
       queue=queue.filter(q=>{if(q.at>time)return true;strike(q.b,.8);return false})
       if(!queue.length)for(const b of bells)b.rung=false
     }
   }}
}
