// A boulder is a few flat faces with softened edges, so the drawn stone and the
// surface under the tires are the same function.
const {max,min,abs,sin,cos,PI}=Math
export function boulder(rand,{round=.1,faces=7,lean=.22}={}){
 const start=rand()*PI,planes=Array.from({length:faces},(_,i)=>{
   const a=start+(i+rand()*.6)*2*PI/faces,d=.66+rand()*.3,k=1.5+rand()*2.1
   return [cos(a)*k/d,sin(a)*k/d,k]
 })
 planes.push([(rand()-.5)*lean*2,(rand()-.5)*lean*2,1],[(rand()-.5)*lean*5,(rand()-.5)*lean*5,1.12])
 return {planes,round,tone:rand()}
}
// Height of a boulder's surface over its own base, negative once below it.
export function rockAt(o,u,v){
 const s=u/o.r,t=v/o.r,k=o.round
 let f=9
 for(const [a,b,c] of o.planes){
   const g=c-a*s-b*t,m=max(0,k-abs(f-g))/k
   f=min(f,g)-m*m*k*.25
 }
 return f*o.h
}
