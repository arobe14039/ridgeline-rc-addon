// The room around the Kitchen's counter and table in free roam, as in the Unreal version: roompack.js draws it, and this
// file adds what moves there by itself, the train on its shelf and the clock. Race tracks keep the simpler room of
// kitchenroom.js.
import * as T from './node_modules/three/build/three.module.js'
import {placeRoom} from './roompack.js'
import {roomKit} from './roomkit.js'
import {trainShelf,shelfTrain} from './shelftrain.js'
const {PI}=Math
export const room={x0:-142,x1:242,z0:-197,z1:181,floor:-28,top:74}
const SHELF=63.4,CLOCK=[238.7,42,-155.2]
export function kitchenPack(scene,{oak}){
 const {x0,x1,z0,z1}=room,placed=placeRoom(scene,{oak}),width=x1-x0,mx=(x0+x1)/2
 // Only the way of the shelf is needed: the shelf itself is part of the pack.
 const kit=roomKit({x0,x1,z0,z1,FLOOR:room.floor,TOP:room.top});kit.lamps.push(...placed.lamps);if(placed.panes)kit.panes.push(...placed.panes)
 const way=trainShelf(kit,{x0,x1,z0,z1,inset:8.5,y:SHELF,tunnel:[mx-width*.1-9,mx-width*.1+9]}),light=kit.finish(new T.Scene(),{sun:[-1,.13,-.42],windows:['x',x0]})
 const train=shelfTrain(scene,kit,light.material,way,SHELF);train(0)
 const ink=new T.MeshBasicMaterial({color:0x33283a}),hands=[[5,.9,60],[7,.55,1]].map(([l,w],i)=>{const o=new T.Mesh(new T.BoxGeometry(w,l,.2).translate(0,l*.4,i*.25),ink);o.position.set(...CLOCK);o.rotation.set(0,-PI/2,0,'YXZ');scene.add(o);return o})
 const tell=()=>{const d=new Date(),m=d.getMinutes()+d.getSeconds()/60;hands[0].rotation.z=-(d.getHours()%12+m/60)*PI/6;hands[1].rotation.z=-m*PI/30}
 let told=0;tell()
 const eye=new T.Vector3()
 return (t,x=0,y=0,z=0)=>{if(t-told>1){told=t;tell()}train(t);light(t);placed.update(t,eye.set(x,y,z))}
}
