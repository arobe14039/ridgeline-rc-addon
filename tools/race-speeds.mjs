// Finds how fast each car can go round each race circuit without a mistake, for
// the computer drivers on Medium and Hard. Writes ridgeline/app/speeds.js.
//   node tools/race-speeds.mjs [minutes per car and track] [course] [vehicle id]
// It starts from the speeds in the file and only replaces them with better ones,
// or with slower ones where a car can no longer hold them.
import {readFileSync,writeFileSync} from 'node:fs'
import {ground} from '../ridgeline/app/bots.js'
import {guess,plan,follow} from '../ridgeline/app/line.js'
import {cups,tracks,grid,Tracker,raceTune,roadHalf} from '../ridgeline/app/race.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
import {bumpProps} from '../ridgeline/app/tabletop.js'
import {wade} from '../ridgeline/app/yard.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {speeds} from '../ridgeline/app/speeds.js'
const POINTS=32,LAPS=2,FILE=new URL('../ridgeline/app/speeds.js',import.meta.url)
const {min,max,floor,round}=Math
// The line itself, both sides of it, and a little slower and faster than planned.
const tries=[{},{shift:.9,slot:3},{shift:-.9,slot:4},{pace:.95,slot:1},{pace:1.03,slot:6}]
const TOP=vehicle=>vehicle.road?20:15
const [minutes=4,onlyCourse,onlyCar]=process.argv.slice(2)

function drive(course,vehicle,top,{pace=1,shift=0,slot=0}){
 const track=tracks[course],height=ground(course),route=plan(track,height,top),{layout}=track
 const posts=solidField(solids(course,height)),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),tracker=new Tracker(track),spot=grid(track,slot),kart=createKart()
 kart.set(-1,true)
 car.reset(spot.x,spot.z,spot.a)
 for(let i=0,laps=0,before=0,still=0;i*STEP<200;i++){
   const time=i*STEP,p=tracker.find(car.p),{distance}=p,half=p.right?Math.max(p.left,p.right):roadHalf(track,p),c=follow(route,track,car,tracker.at,pace,shift)
   car.power=car.hold=1;kart.before(car)
   car.step(c.gas,c.steering,c.brake,false,undefined,c.airPitch,c.airRoll)
   if(course===1)bumpProps(car);else if(course===4)wade(car,STEP);else layout?.rails(car,STEP)
   kart.after(car,STEP,{c})
   posts.bump(car)
   if(before>track.length*.8&&distance<track.length*.2&&time>4&&++laps===LAPS)return {time}
   before=distance
   still=time>2&&car.v.length()<1?still+1:0
   if(time>3&&tracker.off>half+.6||1-2*(car.q.x**2+car.q.z**2)<.25||still>1/STEP)return {fault:distance/track.length}
 }
 return {fault:0}
}
function judge(course,vehicle,top){
 let time=0
 for(const t of tries){
   const run=drive(course,vehicle,top,t)
   if(run.time===undefined)return run
   time+=run.time/tries.length
 }
 return {time}
}
function start(course,vehicle){
 const list=guess(tracks[course],ground(course),1.3,1.3),n=list.length
 return Array.from({length:POINTS},(_,k)=>min(TOP(vehicle),...[-6,-4,-2,0,2,4,6].map(i=>list[(round(k*n/POINTS)+i+n)%n])))
}
function search(course,vehicle){
 let top=speeds[course]?.[vehicle.id]??start(course,vehicle),best=judge(course,vehicle,top)
 const end=Date.now()+minutes*60000
 while(Date.now()<end||best.time===undefined){
   let next
   if(best.time===undefined){
     // Slow down ahead of the mistake.
     next=top.map((s,i)=>{const back=((best.fault*POINTS-i)%POINTS+POINTS)%POINTS;return back<4.5?max(5,s*(back<2.5?.92:.96)):s})
   }else{
     const at=floor(Math.random()*POINTS),wide=1+floor(Math.random()*5),by=Math.random()<.8?1.04+Math.random()*.16:1-Math.random()*.08
     next=top.map((s,i)=>(i-at+POINTS)%POINTS<wide?min(TOP(vehicle),s*by):s)
   }
   const run=judge(course,vehicle,next)
   if(best.time===undefined||run.time<best.time-.005){top=next;best=run}
 }
 console.log(tracks[course].name,vehicle.id,(best.time/LAPS).toFixed(1)+' s a lap')
 return top.map(s=>+s.toFixed(1))
}
// A named course need not be in a cup.
for(const cup of cups)if(!cup.air)for(const course of onlyCourse===undefined?cup.races.map(r=>r.course):[+onlyCourse])if(course!==2)for(const i of cup.cars){
 const vehicle=vehicles[i]
 if(onlyCar&&vehicle.id!==onlyCar)continue
 const found=search(course,vehicle)
 // Others may have run at the same time.
 const {speeds:now}=await import(FILE+'?'+Date.now());(now[course]??={})[vehicle.id]=found
 const head=readFileSync(FILE,'utf8').split('export')[0]
 writeFileSync(FILE,head+'export const speeds={\n'+Object.entries(now).map(([c,cars])=>' '+c+':{\n'+Object.entries(cars).map(([id,list])=>"  '"+id+"':["+list+']').join(',\n')+'\n }').join(',\n')+'\n}\n')
}
