// Draws the Physics Lab (physicslab.js). Every shape comes from the layout.
import * as T from './node_modules/three/build/three.module.js'
import {layout,hall} from './physicslab.js'
export function physicsLab({scene,mat,add,ply,wood}){
 const floor=new T.Mesh(new T.PlaneGeometry(hall.x1-hall.x0+4,hall.z1-hall.z0+2).rotateX(-Math.PI/2),mat(0x5a6480,{roughness:.7}));floor.position.set((hall.x0+hall.x1)/2,0,(hall.z0+hall.z1)/2);floor.receiveShadow=true;scene.add(floor)
 for(const s of layout.solids){
   let g
   if(s.form==='mesh'){g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.indices.flatMap(i=>s.vertices[i]),3));g.setAttribute('uv',new T.Float32BufferAttribute(s.indices.flatMap(i=>[s.vertices[i][0]/15,s.vertices[i][2]/52]),2));g.computeVertexNormals();add(g,ply);continue}
   if(s.form==='box')g=new T.BoxGeometry(...s.size);else{g=new T.CylinderGeometry(s.radius,s.radius,s.height,24);if(s.axis==='x')g.rotateZ(Math.PI/2)}
   add(g,wood,...s.center)
 }
}
