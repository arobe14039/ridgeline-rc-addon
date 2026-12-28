// What answers a driver in a trial: a chime at each checkpoint that climbs as
// the run goes on, a buzz for a fault, and a finish worth reaching.
import {createRaceFx} from './racefx.js'
import {posts} from './trials.js'
const HOW={Platinum:[70,9,true],Gold:[54,8,true],Silver:[34,7,true],Bronze:[20,6,false]}
export function createApplause({sound,pulse,ground}){
 const fx=createRaceFx(ground)
 let again=null
 const burst=(gate,n,force)=>posts(gate).forEach(([x,z])=>fx.confetti({x,y:(gate.y??ground(x,z))+1.6,z},n,force))
 return {
   object:fx.object,
   split(gate,share){
     sound.item?.('cog',.5,0,1+share*.5);pulse?.(.25,.35,.07)
     fx.ready();for(const [x,z] of posts(gate))fx.sparks({x,y:(gate.y??ground(x,z))+1.5,z},7,{force:2.4,tint:0x7dffa4})
   },
   fault(){sound.item?.('deny',.5);pulse?.(.6,.2,.16)},
   finish(gate,medal,best){
     const [n,force,grand]=HOW[medal]??(best?HOW.Silver:[0,0,false])
     sound.item?.(grand?'win':'done',.8);pulse?.(.5,.6,.25)
     if(!n)return
     fx.ready();burst(gate,n,force)
     // The best two get a second round.
     again=medal==='Platinum'||medal==='Gold'?{gate,n,force,time:.7}:null
   },
   clear(){again=null;fx.clear();fx.update(0)},
   update(dt){
     if(again&&(again.time-=dt)<0){burst(again.gate,again.n,again.force);again=null}
     fx.update(dt)
   }}
}
