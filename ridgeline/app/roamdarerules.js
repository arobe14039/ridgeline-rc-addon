// The rules of a dare: what one player sets for the others in free roam, from here to there by any way, for the best time.
// From ridgeline-unreal, Roam/RidgeDareRules.h. Metres and seconds, y up. No DOM and no renderer: the server uses it too.
const {hypot,abs,min,max,round}=Math
export const DARE={reach:4,high:2.5,least:15,quick:3,longest:180,count:3,again:12,settle:.5,known:7}
export const apart=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
// Somewhere between two pictures they passed the mark.
export function arrives(was,is,mark){
 const x=is.x-was.x,z=is.z-was.z,l=x*x+z*z,t=l>0?max(0,min(1,((mark.x-was.x)*x+(mark.z-was.z)*z)/l)):1
 return hypot(was.x+t*x-mark.x,was.z+t*z-mark.z)<=DARE.reach&&abs(was.y+t*(is.y-was.y)-mark.y)<=DARE.high
}
// Where somebody has driven since the start. Falling off the table and being put back on it is part of driving; being put down
// where they never were is not.
export function createTrail(at){
 let been=[{...at}],last={...at},quiet=DARE.settle
 return {get last(){return last},get calm(){return quiet<=0},
   // False: they were put somewhere new.
   step({x,y,z},speed,dt){
     const is={x,y,z},far=apart(is,last);last=is
     if(quiet>0){quiet-=dt;return true}
     if(far>3+3*speed*dt&&!been.some(b=>apart(b,is)<DARE.known))return false
     if(apart(been.at(-1),is)>3&&been.length<4000)been.push(is)
     return true
   }}
}
// For the server that keeps it: nobody can send nonsense.
export const fair=(time,start,end)=>time>=DARE.quick&&time<=DARE.longest+.5&&apart(start,end)>=DARE.least-.5&&apart(start,end)<2000
// How long the others have once the first is there, and everybody at most.
export const rest=time=>max(20,min(90,time*1.5)),most=time=>max(90,min(600,time*6))
// Places at the start, by turn: three beside each other, the next three behind them. Metres ahead and to the right.
export const lane=turn=>[-5.5*Math.floor(turn/3),[0,-3,3][turn%3]]
export const hundredths=s=>max(1,round(s*100))/100
// One driven alone, at any time the browser says: no vehicle is faster than 45 m/s, and nobody takes ten minutes.
export const tried=(time,start,end)=>Number.isFinite(time)&&time<=600&&time>=max(.5,(apart(start,end)-2*DARE.reach)/45)
