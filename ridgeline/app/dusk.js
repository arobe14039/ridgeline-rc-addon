// The Kitchen's evening, as in the Unreal version: the sun becomes the moon, the lamps in the room lead,
// and stars and string lights come out behind the windows. 0 is day, 1 is evening.
import * as T from './node_modules/three/build/three.module.js'
import {beamCode,beamUniforms,createHeadlights} from './headlights.js'
// Sunlight in the room's own shader. It has to become moonlight there too.
const SUN='vec3(3.5,1.5,.55)*lit',MOON='mix(vec3(3.5,1.5,.55),vec3(.34,.46,.8),Dusk)*lit'
// sun, sky, bounce: the lights of vehicles and loose things. rooms: materials that work out their own light.
export function createDusk(scene,{sun,sky,bounce,rooms}){
 const pairs=[],tint=(color,night)=>pairs.push([color,color.clone(),new T.Color().setRGB(...night)])
 const dim=(object,key,night)=>pairs.push([object,object[key],night,key])
 tint(sun.color,[.42,.56,1]);dim(sun,'intensity',.75)
 tint(sky.color,[.22,.27,.6]);tint(sky.groundColor,[.62,.34,.16]);dim(sky,'intensity',.42)
 // From the lamps: warm, and from the side that the moon leaves dark.
 tint(bounce.color,[1,.62,.3]);dim(bounce,'intensity',.75)
 dim(scene,'environmentIntensity',.09);tint(scene.fog.color,[.055,.05,.1]);tint(scene.background,[.02,.02,.045])
 for(const {uniforms:u} of rooms){
   tint(u.low.value,[.045,.03,.037]);tint(u.high.value,[.028,.032,.075])
   for(const lamp of u.lampColor.value)tint(lamp,[lamp.r*1.25,lamp.g*1.05,lamp.b*.85])
   u.Dusk??={value:0};Object.assign(u,beamUniforms())
 }
 for(const m of rooms){
   if(!m.fragmentShader.includes('uniform float Dusk'))m.fragmentShader='uniform float Dusk;\n'+m.fragmentShader
   m.fragmentShader=m.fragmentShader.replace('uniform float Dusk;',()=>'uniform float Dusk;\n'+beamCode).replace('light+='+SUN,'light+=beams(at,n);light+='+SUN)
   m.fragmentShader=m.fragmentShader.replace(SUN,MOON)
 }
 const lights=createHeadlights(scene,rooms.map(m=>m.uniforms))
 let now=0,goal=0
 const paint=()=>{
   const k=now*now*(3-2*now)
   for(const [what,day,night,key] of pairs)key?what[key]=day+(night-day)*k:what.lerpColors(day,night,k)
   for(const {uniforms:u} of rooms)u.Dusk.value=k
 }
 return {
   get value(){return now},
   get coming(){return goal>0||now>0},
   lamp:lights.lamp,lights:(own,others)=>lights.update(now,own,others),
   // Three seconds from one to the other, or at once.
   set(evening,soon=false){goal=+!!evening;if(soon&&now!==goal){now=goal;paint()}},
   update(dt){if(now===goal)return;now=goal>now?Math.min(goal,now+dt/3):Math.max(goal,now-dt/3);paint()}
 }
}
