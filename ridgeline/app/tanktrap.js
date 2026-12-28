// What gave the Tank Trap its name: a moulded plastic toy tank left on the bank,
// and barriers of ice lolly sticks bound with string.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {sin,cos,PI,hypot,min,max}=Math

// Three sticks at right angles, along the axes of the body.
export function hedgehogModel({mat}){
 const wood=mat(0xe3c08e,{roughness:.8}),dyed=mat(0xc8452c,{roughness:.8}),twine=mat(0xb08f5c,{roughness:1})
 const shape=new T.Shape(),r=.22,h=1.6
 shape.absarc(0,h-r,r,0,PI);shape.absarc(0,-h+r,r,PI,2*PI);shape.closePath()
 const stick=()=>new T.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1,curveSegments:8}).translate(0,0,-.045)
 const loop=(turn,at)=>turn(new T.TorusGeometry(.27,.035,6,18).scale(1,.62,1)).translate(...at)
 const plain=[stick().translate(0,0,.08),stick().rotateZ(PI/2).rotateX(PI/2).translate(0,.08,0)],red=[stick().rotateX(PI/2).rotateZ(PI/2).translate(-.08,0,0)]
 const strings=[];for(let i=0;i<4;i++){const u=(i-1.5)*.07;strings.push(loop(g=>g.rotateX(PI/4+u),[u,0,.03]),loop(g=>g.rotateY(PI/2).rotateX(-PI/4),[0,u,.03]))}
 return ()=>[{geometry:mergeGeometries(plain),material:wood},{geometry:mergeGeometries(red),material:dyed},{geometry:mergeGeometries(strings),material:twine}]
}

export function toyTank({scene,mat,paint,at:{x,y,z,a,pitch,roll,size}}){
 const green=mat(0x5f7d38,{roughness:.46}),dark=mat(0x2f3326,{roughness:.62}),grey=mat(0x8b8f86,{roughness:.5})
 // Dried mud climbs up the plastic, higher on some spots than on others.
 for(const m of [green,dark,grey]){
   m.onBeforeCompile=s=>{
     s.vertexShader='varying vec3 onTank;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nonTank=position;')
     s.fragmentShader='varying vec3 onTank;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float splat=sin(onTank.x*3.1+sin(onTank.z*2.3)*1.7)*.35+sin(onTank.z*4.7+onTank.x*2.)*.2+sin(onTank.x*11.+onTank.y*9.)*sin(onTank.z*13.)*.16;
     float caked=smoothstep(.12,-.12,onTank.y-1.15-splat);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.15,.07)*(.85+.3*splat),caked*.92);`)
   }
   m.customProgramCacheKey=()=>'toy tank'
 }
 const parts=new Map(),put=(m,g)=>{const flat=g.index?g.toNonIndexed():g;for(const k of Object.keys(flat.attributes))if(!['position','normal','uv'].includes(k))flat.deleteAttribute(k);parts.get(m)?.push(flat)??parts.set(m,[flat])}
 const block=(m,w,h,d,X,Y,Z,r=.08)=>put(m,new RoundedBoxGeometry(w,h,d,2,r).translate(X,Y,Z))
 // `points` as [z, y], drawn out across the tank and rounded off.
 const slab=(m,points,wide,X=0,b=.07)=>{const s=new T.Shape(points.map(p=>new T.Vector2(...p)));put(m,new T.ExtrudeGeometry(s,{depth:wide-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3}).translate(0,0,-wide/2+b).rotateY(-PI/2).translate(X,0,0))}
 // Hull: sloped nose at +z, flat deck, engine grilles at the back.
 slab(green,[[-3.5,.75],[2.7,.62],[3.75,1.3],[2.35,2.05],[-3.3,2.05],[-3.75,1.5]],2.7)
 for(const s of [-1,1])slab(green,[[-3.75,1.82],[3.5,1.82],[3.72,1.6],[3.8,1.68],[3.55,1.98],[-3.75,1.98]],1.15,s*1.85,.04)
 for(let i=0;i<6;i++)block(dark,1.9,.1,.12,0,2.1,-3.05+i*.24,.03)
 for(const s of [-1,1]){block(green,.7,.42,1.5,s*1.9,2.2,-2.6,.1);block(green,.7,.42,1.1,s*1.9,2.2,-.9,.1);put(grey,new T.CylinderGeometry(.17,.2,.24,16).rotateX(PI/2-.3).translate(s*1.05,1.98,2.75));put(grey,new T.CylinderGeometry(.13,.13,1,12).rotateX(PI/2).translate(s*.9,1.5,-3.95))}
 // Tracks: links round a drive wheel, an idler and five road wheels.
 const R=.78,A=2.95,run=[],around=2*PI*R+4*A,N=64
 for(let i=0;i<N;i++){
   let d=i/N*around
   if(d<2*A)run.push([-A+d,2*R+.02,0]);else if((d-=2*A)<PI*R){const q=d/R;run.push([A+R*sin(q),R+R*cos(q)+.02,q])}else if((d-=PI*R)<2*A)run.push([A-d,.02,PI]);else{const q=(d-2*A)/R+PI;run.push([-A+R*sin(q),R+R*cos(q)+.02,q])}
 }
 for(const s of [-1,1]){
   const X=s*1.88
   for(const [Z,Y,q] of run){
     put(dark,new T.BoxGeometry(1.02,.13,.25).rotateX(q).translate(X,Y+.12,Z))
     put(dark,new T.BoxGeometry(.9,.1,.09).translate(0,.09,0).rotateX(q).translate(X,Y+.12,Z))
   }
   for(let i=0;i<7;i++){
     const end=i===0||i===6,Z=-A+i*A/3,r=end?.62:.52,Y=end?R+.12:r+.24
     for(const e of [-1,1]){put(green,new T.CylinderGeometry(r,r,.3,28).rotateZ(PI/2).translate(X+e*.27,Y,Z));put(dark,new T.TorusGeometry(r,.07,8,28).rotateY(PI/2).translate(X+e*.42,Y,Z))}
     put(grey,new T.CylinderGeometry(.16,.2,.98,10).rotateZ(PI/2).translate(X,Y,Z))
     for(let k=0;k<6;k++){const q=k*PI/3;put(dark,new T.CylinderGeometry(.075,.075,.02,8).rotateZ(PI/2).translate(X+s*.43,Y+sin(q)*r*.62,Z+cos(q)*r*.62))}
   }
 }
 // Turret, turned a little aside, with mantlet, barrel, hatch and stowage bin.
 const top=[],real=put
 const turret=(m,g)=>top.push([m,g])
 {
   const plan=new T.Shape([[-1.15,-1.5],[1.15,-1.5],[1.5,-.5],[1.35,.75],[.75,1.5],[-.75,1.5],[-1.35,.75],[-1.5,-.5]].map(p=>new T.Vector2(...p)))
   const g=new T.ExtrudeGeometry(plan,{depth:.55,bevelEnabled:true,bevelSize:.2,bevelThickness:.28,bevelSegments:4}).rotateX(PI/2).scale(1,1,-1).translate(0,.86,0),p=g.attributes.position
   // Mirroring turns the faces inside out; turn them back.
   for(let i=0;i<p.count;i+=3)for(let k=0;k<3;k++){const v=p.array[i*3+3+k];p.array[i*3+3+k]=p.array[i*3+6+k];p.array[i*3+6+k]=v}
   for(let i=0;i<p.count;i++)if(p.getY(i)>.5){p.setX(i,p.getX(i)*.86);p.setZ(i,p.getZ(i)*.88)}
   g.computeVertexNormals();turret(green,g)
   turret(green,new RoundedBoxGeometry(1.1,.72,.5,3,.18).translate(0,.62,1.68))
   turret(green,new T.CylinderGeometry(.15,.19,3.3,18).rotateX(PI/2).translate(0,.66,3.4));turret(green,new T.CylinderGeometry(.235,.235,.52,18).rotateX(PI/2).translate(0,.66,5.05));turret(dark,new T.CylinderGeometry(.12,.12,.03,14).rotateX(PI/2).translate(0,.66,5.32))
   turret(green,new T.CylinderGeometry(.52,.56,.26,24).translate(-.5,1.24,-.35));turret(green,new T.CylinderGeometry(.44,.44,.1,24).translate(-.5,1.41,-.35));turret(grey,new T.TorusGeometry(.14,.035,6,14).translate(-.5,1.5,-.35))
   turret(green,new RoundedBoxGeometry(1.7,.5,.55,2,.08).translate(0,.62,-1.95));turret(grey,new T.CylinderGeometry(.022,.03,2.6,8).translate(.95,2.3,-1))
 }
 for(const [m,g] of top)real(m,g.rotateY(-.42).translate(0,2.02,.1))
 const group=new T.Group();group.position.set(x,y,z);group.rotation.set(pitch,a,roll,'YXZ');group.scale.setScalar(size);scene.add(group)
 for(const [m,list] of parts){const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=true;group.add(o)}
 // Stickers a child put on, not quite straight.
 const number=paint(256,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#f2ead6';c.font='900 112px "Arial Black",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('07',w/2,h/2+6,w-10)})
 const label=mat(0xffffff,{map:number,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 for(const s of [-1,1]){const o=new T.Mesh(new T.PlaneGeometry(1.1,.55),label),hold=new T.Group();hold.rotation.y=-.42;hold.position.set(0,2.02,.1);o.position.set(s*1.62,.52,-.15);o.rotation.set(0,s*PI/2,.05);hold.add(o);group.add(hold)}
 return group
}
