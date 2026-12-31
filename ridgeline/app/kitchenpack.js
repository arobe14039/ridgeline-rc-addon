// The room around the Kitchen's counter and table in free roam, as in the Unreal version: roompack.js draws it, and this
// file adds what moves there by itself (moverpack.js) and the clock. Race tracks keep the simpler room of
// kitchenroom.js.
import * as T from './node_modules/three/build/three.module.js'
import {placeRoom} from './roompack.js'
import {placeMovers} from './moverpack.js'
const {PI}=Math
export const room={x0:-142,x1:242,z0:-197,z1:181,floor:-28,top:74}
const CLOCK=[238.7,42,-155.2]
export function kitchenPack(scene,{oak}){
 const placed=placeRoom(scene,{oak})
 // People, animals, the train and all else that moves by itself.
 const movers=placeMovers(scene)
 const ink=new T.MeshBasicMaterial({color:0x33283a}),hands=[[5,.9,60],[7,.55,1]].map(([l,w],i)=>{const o=new T.Mesh(new T.BoxGeometry(w,l,.2).translate(0,l*.4,i*.25),ink);o.position.set(...CLOCK);o.rotation.set(0,-PI/2,0,'YXZ');scene.add(o);return o})
 const tell=()=>{const d=new Date(),m=d.getMinutes()+d.getSeconds()/60;hands[0].rotation.z=-(d.getHours()%12+m/60)*PI/6;hands[1].rotation.z=-m*PI/30}
 let told=0;tell()
 const eye=new T.Vector3()
 return Object.assign((t,x=0,y=0,z=0)=>{if(t-told>1){told=t;tell()}placed.update(t,eye.set(x,y,z));movers([eye])},{rooms:[placed.material].filter(Boolean)})
}
