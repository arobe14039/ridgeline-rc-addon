// Headlights in the Kitchen's evening, as in the Unreal version: one warm beam for each land
// vehicle, without shadows. The room works out its own light, so there a beam is a few numbers in its
// shader and costs nothing by day. A real light joins in for vehicles and loose things, for the own
// beam only, and not on Low graphics.
import * as T from './node_modules/three/build/three.module.js'
export const BEAMS=4,REACH=38
const INNER=12*Math.PI/180,OUTER=34*Math.PI/180,DOWN=7*Math.PI/180,DARK=new Set(['apex-27','fernowl-71'])
// The two race cars have no lamps, like their models.
export const shines=(model,fly)=>!fly&&!!model&&!DARK.has(model.id)
export const beamCode=`uniform vec4 beamAt[${BEAMS}];uniform vec3 beamWay[${BEAMS}];
vec3 beams(vec3 p,vec3 n){
 vec3 sum=vec3(0.);
 if(Dusk>0.)for(int i=0;i<${BEAMS};i++){
  vec3 d=p-beamAt[i].xyz;float r=length(d);
  if(beamAt[i].w<=0.||r>${REACH}.)continue;
  d/=max(r,.01);float far=1.-r/${REACH}.;
  sum+=vec3(1.,.8,.5)*beamAt[i].w*far*far*smoothstep(${Math.cos(OUTER).toFixed(4)},${Math.cos(INNER).toFixed(4)},dot(d,beamWay[i]))*max(0.,.25-.75*dot(n,d));
 }
 return sum*Dusk;
}
`
export const beamUniforms=()=>({beamAt:{value:Array.from({length:BEAMS},()=>new T.Vector4())},beamWay:{value:Array.from({length:BEAMS},()=>new T.Vector3(0,0,-1))}})
const from=new T.Vector3(),way=new T.Vector3()
// Where the beam of a vehicle starts and points. Its nose is -z.
export function aim(model,p,q,at,to){
 at.set(0,.08,-(model.halfLength??1.3)-.08).applyQuaternion(q).add(p)
 return to.set(0,-Math.sin(DOWN),-Math.cos(DOWN)).applyQuaternion(q)
}
export function createHeadlights(scene,uniforms,strength=2.6){
 const lamp=new T.SpotLight(0xffe8c4,0,REACH,OUTER,.65,0);lamp.visible=false;lamp.castShadow=false
 scene.add(lamp,lamp.target)
 return {
   lamp,
   // own: this player's vehicle, or null without lamps. others: vehicles as {model,p,q,fly}.
   update(dusk,own,others){
     const list=[]
     if(dusk>0){
       if(own&&shines(own.model,own.fly))list.push(own)
       if(others.length)list.push(...others.filter(o=>shines(o.model,o.fly)).map(o=>[o,o.p.distanceToSquared(own?.p??o.p)]).filter(([,d])=>d<8100).sort((a,b)=>a[1]-b[1]).slice(0,BEAMS-list.length).map(([o])=>o))
     }
     for(let i=0;i<BEAMS;i++){
       const v=list[i]
       if(v)aim(v.model,v.p,v.q,from,way)
       for(const u of uniforms){if(v){u.beamAt.value[i].set(from.x,from.y,from.z,strength);u.beamWay.value[i].copy(way)}else u.beamAt.value[i].w=0}
       if(!i){
         lamp.intensity=v&&v===own?dusk*10:0
         if(v){// Higher than the lamps, or it would only graze the ground.
           lamp.position.copy(from);lamp.position.y+=2.6;lamp.target.position.copy(from).addScaledVector(way,16)}
       }
     }
   }
 }
}
