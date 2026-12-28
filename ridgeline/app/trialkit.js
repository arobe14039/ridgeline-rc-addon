// What every offroad trial is written with: the pen, the materials of each
// course and the way a layout becomes a trial. stages.js collects them.
import {pen} from './stagekit.js'
export {pen}
const {PI}=Math
export const EAST=-PI/2,WEST=PI/2,NORTH=0,SOUTH=PI

export const skins={
 desert:{deck:'plank',beam:'sleeper',step:'slab',bar:'log',rock:'sandstone',tray:'sandbed',tip:'plank',bend:'plank'},
 kitchen:{deck:'board',beam:'ruler',step:'book',bar:'pin',drum:'can',rock:'chocolate',tray:'traybake',tip:'chopping',bend:'beech'},
 toys:{deck:'rulerwood',beam:'track',step:'block',bar:'crayon',drum:'drum',rock:'marble',tray:'crate',tip:'rulerwood',bend:'raceway'},
 yard:{deck:'board',beam:'timber',step:'cinder',bar:'log',rock:'stone',tray:'pallet',tip:'ply',bend:'board'},
 lab:{deck:'plank',beam:'timber',step:'cinder',bar:'steelbar',rock:'stone',tray:'pallet',tip:'ply',bend:'plank'}
}
// Drivers line up a little behind the first checkpoint.
export const trial=(id,course,name,grade,medals,p)=>{
 const s=p.done(),[g]=s.gates
 return {id,course,name,grade,medals,start:{x:g.x-g.dx*2.4,z:g.z-g.dz*2.4,y:g.y+.8,a:Math.atan2(-g.dx,-g.dz)},...s}
}
