// What boost hoops do to a plane. Shared by the browser and the tests.
import {pass} from './rings.js'
const {min,max}=Math,clamp=(x,l,h)=>max(l,min(h,x))
// ---- Boosts and slipstream -----------------------------------------------------------
export const BOOST=2.2
const PUSH=.75,DRAFT=.24,WAKE=15,MOST=1.5
export class Rush{
 constructor(track){this.boosts=track.boosts;this.clear()}
 clear(){this.boost=this.draft=0;this.last=null}
 // Once a physics step, after the plane has moved. `others` are {p}. Returns
 // the number of the boost hoop it has just flown, or -1.
 step(s,dt,others=[]){
   const {p,v}=s,a=this.last,pace=v.length()
   this.last={x:p.x,y:p.y,z:p.z}
   this.boost=max(0,this.boost-dt)
   let hit=-1
   if(a&&s.air&&!s.wreck)this.boosts.forEach((ring,i)=>{
     const through=pass(ring,a,p)
     if(through&&through.off<=ring.reach){this.boost=BOOST;hit=i}
   })
   let towed=false
   if(s.air&&!s.wreck&&pace>6)for(const o of others){
     const dx=o.p.x-p.x,dy=o.p.y-p.y,dz=o.p.z-p.z,along=(dx*v.x+dy*v.y+dz*v.z)/pace
     if(along>2.5&&along<WAKE&&dx*dx+dy*dy+dz*dz-along*along<6.5){towed=true;break}
   }
   this.draft=clamp(this.draft+(towed?dt/.5:-dt/.7),0,1)
   // `help` is what an item does to the plane, see soar in effects.js.
   s.rush=min(MOST,PUSH*min(1,this.boost/.5)+DRAFT*this.draft+(s.help||0))
   return hit
 }
}
