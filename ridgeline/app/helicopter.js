import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {sin,cos,exp,max,min}=Math
const Y=new T.Vector3(0,1,0)
export function aircraft(scene,model){
 const p=new T.Group()
 scene.add(p)
 const coat=(color,metalness=.3,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const red=coat(0xff4814),carbon=coat(0x20262f),silver=coat(0xaebec9,.75),white=coat(0xfff5cd)
 const glass=new T.MeshPhysicalMaterial({color:0x122938,metalness:.42,roughness:.13,clearcoat:1})
 function mesh(g,m,x,y,z,parent=p){
   const o=new T.Mesh(g,m)
   o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 const oval=(m,x,y,z,w,h,l)=>{
   const o=mesh(new T.SphereGeometry(1,40,24),m,x,y,z)
   o.scale.set(w,h,l);return o
 }
 const plate=(m,x,y,z,w,h,l,parent)=>mesh(new RoundedBoxGeometry(w,h,l,3,.04),m,x,y,z,parent)
 function rod(a,b,r,m,end=r){
   const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
   const o=mesh(new T.CylinderGeometry(end,r,d.length(),24),m,...v.addScaledVector(d,.5).toArray())
   o.quaternion.setFromUnitVectors(Y,d.normalize());return o
 }
 oval(red,0,.03,-.14,.67,.69,1.42)
 oval(glass,0,.14,-.68,.658,.595,.949)
 oval(red,0,.56,.15,.43,.29,.84)
 rod([0,.02,.7],[0,.35,3.57],.24,red,.073)
 rod([0,.27,3.48],[0,1.06,3.83],.11,carbon,.06)
 plate(red,0,.57,3.5,.09,1.23,.37).rotation.x=.41
 plate(carbon,0,.32,2.82,1.32,.065,.32)
 rod([0,.68,0],[0,1.12,0],.072,silver)
 rod([0,-.78,0],[0,-.47,0],.22,carbon)
 const rotor=new T.Group(),tail=new T.Group()
 rotor.position.y=1.1;tail.position.set(.15,.44,3.57);p.add(rotor,tail)
 for(const s of [-1,1]){
   const x=s*.59
   rod([x,-.79,.99],[x,-.79,-1.13],.048,carbon)
   rod([x,-.79,-1.13],[x,-.65,-1.39],.048,carbon)
   for(const z of [-.7,.66])rod([s*.34,-.32,z],[x,-.79,z],.041,silver)
   rod([s*.23,.63,.65],[s*.23,.72,1.1],.113,silver)
   rod([s*.23,.72,1.1],[s*.23,.725,1.12],.092,carbon)
   oval(white,s*.636,-.09,-.06,.048,.075,.67)
   for(let i=0;i<5;i++)plate(carbon,s*.465,.36,.36+i*.076,.05,.16,.032).rotation.z=s*.56
   const light=coat(s>0?0x13ffac:0xff1324)
   light.emissive.copy(light.color)
   oval(light,s*.647,0,.2,.05,.05,.07)
   plate(carbon,s*1.55,0,0,2.83,.052,.188,rotor).rotation.x=s*.1
   plate(white,s*2.79,0,0,.12,.057,.192,rotor)
   plate(red,s*2.97,0,0,.17,.055,.19,rotor)
   plate(carbon,0,s*.27,0,.056,.54,.12,tail)
   plate(white,0,s*.52,0,.058,.09,.12,tail)
 }
 oval(silver,0,1.1,0,.21,.096,.21)
 oval(white,0,-.42,-1.17,.14,.11,.1)
 const disc=mesh(new T.RingGeometry(.39,3.02,96),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.085,depthWrite:false,color:0xa8c5ce}),0,1.1,0)
 disc.rotation.x=-Math.PI/2;disc.castShadow=false
 return {p,model,fly(position,q,blend,dt=0,rpm=1){
   p.position.lerp(position,blend);p.quaternion.slerp(q,blend)
   rotor.rotation.y+=dt*43*rpm;tail.rotation.x=-rotor.rotation.y*3.4
 }}
}
