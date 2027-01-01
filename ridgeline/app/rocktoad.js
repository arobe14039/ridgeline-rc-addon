// The cabin of the Rock Toad (brackenback.js), seen through its tinted panes: seats, roll cage, dashboard and what lies on the load floor.
// The same as in the Unreal game (scripts/vehicles/models/rocktoad.js there). In millimeters: y = 0 is the ground, z = 0 midway between the axles, nose toward -z.
import * as T from 'three'
import {mat,texture,group,mesh,ring} from './vehicle.js'
import {sweep,rod,lathe,ball,barrel} from './rigkit.js'
import {box,soft,sign2,lighter} from './bodyparts.js'
const {PI,abs,sin,cos}=Math

export function cabin(b){
 const p=group(b)
 const trim=mat(0x16181b,.1,.6),seal=mat(0x090a0c,0,.75),grain=mat(0x23262a,0,.78),seat=mat(0x2b2f34,0,.7),lime=mat(0x84cc00,0,.5),carpet=mat(0x1b1c1e,0,.95),felt=mat(0x8d9296,0,.92),chrome=mat(0xc9ced4,.9,.2)
 const FLOOR=32,LOAD=42.6
 // Tub: floor, toe board, firewall, step up to the load floor, and the walls below the windows.
 box(p,seal,0,FLOOR-.5,6,49,1,56);box(p,carpet,0,FLOOR+.2,5.5,46,.5,54,.2);box(p,seal,0,40.2,-26.2,49,17,1)
 const toe=box(p,carpet,0,35.6,-23.6,46,.6,9,.2);toe.rotation.x=.95
 box(p,seal,0,37.2,34.2,49,10.8,1);box(p,seal,0,LOAD-.5,49.8,49,1,31.4);box(p,carpet,0,LOAD+.2,49.8,47,.6,30.6,.2)
 for(let i=-3;i<=3;i++)box(p,trim,i*6,LOAD+.65,49.8,1.1,.4,29,.18)
 soft(p,grain,0,FLOOR+2.6,-3,8,5.6,34,1.6,{cut:[4,1,1]}) // console
 for(const s of [-1,1]){
  box(p,seal,s*24.25,39.4,18,.5,13.4,88)
  for(const [z,l] of [[-5,29],[23.2,22]]){
   soft(p,grain,s*23.6,39.6,z,1.2,11.6,l,.55,{});box(p,lime,s*22.95,43.6,z,.2,.5,l-4,.09);soft(p,trim,s*22.4,40.8,z+1,2.4,1.5,l*.45,.7,{})
   for(const y of [35.4,36.6,37.8])box(p,seal,s*22.96,y,z,.14,.35,l*.5);rod(p,chrome,.35,[s*22.5,42.6,z-5.5],[s*22.5,42.6,z-2.5],8)
  }
  // Roll cage, padded where heads are.
  sweep(p,trim,.85,[[s*22,33,-20],[s*21.8,46.5,-20.6],[s*20.4,54,-17],[s*19,61,-11.6],[s*18.8,61.8,-9.4],[s*18.6,61.9,13],[s*18.6,61.9,34],[s*18.8,61.2,37.4],[s*21,50,41],[s*21.6,LOAD,42]],10)
  sweep(p,trim,.85,[[s*21.8,33,13.6],[s*21,48,13.5],[s*18.8,61,13],[s*17.8,61.9,13],[0,61.9,13]],10);sweep(p,grain,1.35,[[s*18.8,61.8,-7],[s*18.6,61.9,10]],10)
  // Front seats: tall sides, a lime stripe, head rest.
  const g=group(p,s*11.2,FLOOR,4),pleat=(x,y,z)=>[x,y+(y>0?.9*Math.min(1,Math.max(0,abs(x)/5.4-.62)*2.6)-.18*abs(cos(z*.9))**8:0),z]
  box(g,seal,0,1.6,0,11,3,11,.4);soft(g,seat,0,5,0,13.4,4.2,14,1.7,{fine:4,cut:[24,1,30],bend:pleat})
  const back=group(g,0,6.4,6.3);back.rotation.x=.2
  soft(back,seat,0,8.6,0,13.2,16.6,3.8,1.6,{fine:4,cut:[24,30,1],bend:(x,y,z)=>[x*(1-.0009*Math.max(0,y)**2),y,z-(z<0?.9*Math.min(1,Math.max(0,abs(x)/5.4-.62)*2.6)-.18*abs(cos(y*.9))**8:0)]})
  box(back,lime,0,9,-1.92,1.3,14.4,.3,.12);box(g,lime,0,7.05,-.4,1.3,.35,12.4,.12);for(const x of [-2,2])rod(back,chrome,.28,[x,16.4,.2],[x,19,.2],8);soft(back,seat,0,20.2,.1,7.6,4,2.6,1.2,{})
  sweep(g,trim,.4,[[s*6.6,2,5],[s*6.9,7.6,4.6],[s*3,8.4,1],[-s*4,7.4,-1]],6)
 }
 // Rear bench.
 for(const s of [-1,1]){soft(p,seat,s*9.8,FLOOR+6,27.4,19,4.6,11.4,1.8,{fine:4,cut:[8,1,24],bend:(x,y,z)=>[x,y-(y>0?.2*abs(cos(z*.9))**8:0),z]});const b=group(p,s*9.8,FLOOR+15,33.2);b.rotation.x=.14;soft(b,seat,0,0,0,19,14.6,3.4,1.5,{fine:4,cut:[8,24,1],bend:(x,y,z)=>[x,y,z+(z<0?.2*abs(cos(y*.9))**8:0)]});box(b,lime,0,1,-1.74,1.3,12,.3,.12);soft(b,seat,0,8.9,0,7,3.4,2.2,1,{})}
 box(p,seal,0,FLOOR+2,27.6,38,4,9,.4)
 // Dashboard with gauges, screen and grab bar, wheel, levers, pedals.
 soft(p,grain,0,45,-22.2,45,7,6.4,2,{fine:4});soft(p,trim,-11.2,47.9,-20.8,14,4.4,7,1,{fine:4})
 const dial=texture(512,160,(c,W,H)=>{c.fillStyle='#0d0f11';c.fillRect(0,0,W,H);for(const x of [130,382]){c.strokeStyle='#cfd6da';c.lineWidth=4;c.beginPath();c.arc(x,86,62,PI*.8,PI*2.2);c.stroke();for(let i=0;i<=10;i++){const a=PI*(.8+.14*i);c.beginPath();c.moveTo(x+cos(a)*62,86+sin(a)*62);c.lineTo(x+cos(a)*50,86+sin(a)*50);c.stroke()}const a=PI*(x<200?1.1:1.5);c.strokeStyle='#9ee01a';c.lineWidth=6;c.beginPath();c.moveTo(x,86);c.lineTo(x+cos(a)*48,86+sin(a)*48);c.stroke()}})
 mesh(p,new T.PlaneGeometry(11.6,3.6),mat(0xffffff,0,.35,{map:dial}),-11.2,47.9,-17.26)
 box(p,seal,0,45.8,-19,9,4.6,.5,.25);sign2(p,0,0,45.8,-18.72,8.2,3.9,'PUDDLE  12°','#10222a','#9ee01a','700 60px A')
 box(p,chrome,12,46.6,-18.9,13,.35,.3,.1);sweep(p,trim,.5,[[6.4,44.6,-19],[6.6,44.8,-17.6],[12,44.8,-17.2],[17.4,44.8,-17.6],[17.6,44.6,-19]],8);for(const x of [-20.4,-2.8,2.8,20.4])lathe(p,trim,[x,x*x>100?46.4:42,-18.95],[0,0,1],[[1.3,0],[1.2,.4],[.9,.5],[.85,.1],[0,.1]],20)
 rod(p,trim,.8,[-11.2,43.6,-20],[-11.2,46.6,-14],12);const wheel=group(p,-11.2,46.8,-13.6);wheel.rotation.x=-.5;ring(wheel,trim,0,0,0,5.4,.5,36);lathe(wheel,grain,[0,0,0],[0,0,1],[[1.9,-.3],[1.8,.5],[1.2,.8],[0,.85]],20);for(const a of [PI/2,-PI/2,PI])soft(wheel,trim,sin(a)*3.4,cos(a)*3.4,0,a===PI?1.2:4,a===PI?4:1.2,.5,.24,{})
 for(const [x,h] of [[1.4,8],[-2,6]]){sweep(p,trim,.4,[[x,FLOOR+5,-9],[x,FLOOR+5+h*.6,-8.8],[x,FLOOR+5+h,-7.4]],8);ball(p,x>0?lime:trim,[x,FLOOR+5.4+h,-7.2],.95,14)}
 for(const x of [-14.6,-11.2,-8])box(p,trim,x,FLOOR+3.6,-20.4,2.2,2.8,.5,.2).rotation.x=-.5
 // Headliner, mirror and visors.
 box(p,felt,0,63,24,41,.5,76,.2);rod(p,trim,.25,[0,62.8,-13.5],[0,60.2,-14.6],8);soft(p,trim,0,59.4,-14.4,8,2.4,1,.45,{});for(const s of [-1,1])soft(p,felt,s*10.5,61.2,-13.6,15,.7,4.4,.33,{}).rotation.x=.4
 // On the load floor: a cooler with latches, and a rolled sleeping bag under two straps.
 const cooler=group(p,-9.5,LOAD+.5,49);soft(cooler,mat(0x1e7f86,0,.5),0,4.2,0,19,8.4,12,1.1,{});soft(cooler,mat(0xe9ebeb,0,.5),0,9.4,0,19.8,2.4,12.8,1,{});for(const x of [-6,6])box(cooler,trim,x,8,-6.3,1.6,3.6,.7,.2);sweep(cooler,trim,.45,[[-10.1,7.4,-3.4],[-11,6,-3],[-11,6,3],[-10.1,7.4,3.4]],8)
 barrel(p,mat(0xe07a1f,0,.85),[12,LOAD+5,50],[0,0,1],4.4,19,32,1.6);for(const z of [44.5,55.5])barrel(p,trim,[12,LOAD+5,z],[0,0,1],4.55,1.2,32,.2);for(const z of [40.4,59.6])for(const r of [1,2,3])ring(p,mat(0xb85f14,0,.9),12,LOAD+5,z,r,.16,24)
 lighter(p,.5)
}
