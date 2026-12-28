// Draws the Kitchen's offroad end. Shapes under the tires come from offroad.js.
import * as T from './node_modules/three/build/three.module.js'
import {photo,grain} from './surface.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
import {items,scenery,sack,sackCols,sackRows,sackData,basin,basinAt,drain,hob,burners,bars,knobs,tap,offroadRegion,offroadPlaces} from './offroad.js'
const {PI,sin,cos,max}=Math
// Lean is a shear: see topAt in offroad.js.
function matrixOf(o){
 const {c,n,s}=o
 return new T.Matrix4().set(
  c*s[0],0,n*s[2],o.x,
  o.roll*s[0],s[1],o.tilt*s[2],o.y,
  -n*s[0],0,c*s[2],o.z,
  0,0,0,1)
}
// Outline of the sink, `d` in from the rim.
function outline(d){
 const w=basin.w/2-d,h=basin.d/2-d,r=max(.02,basin.corner-d),points=[]
 for(const [sx,sz,from] of [[1,1,0],[-1,1,PI/2],[-1,-1,PI],[1,-1,PI*1.5]])for(let i=0;i<=10;i++){
   const a=from+i*PI/20
   points.push([basin.x+sx*(w-r)+r*cos(a),basin.z+sz*(h-r)+r*sin(a)])
 }
 return points
}
export function dressOffroad({scene,image,loose,box,cylinder,add,mat,ring,shade}){
 const tile=name=>{const t=image('photo-'+name+'.webp');t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
 const steel=grain(mat(0x9fb0c0,{metalness:.86,roughness:.3,side:T.DoubleSide}),{scale:2.6,tone:.03,bump:.001,gloss:.16})
 steel.userData.plain=new T.Color(0x74869a)
 const chrome=mat(0xe9edf0,{metalness:1,roughness:.07}),black=mat(0x1f4a50,{metalness:.1,roughness:.2}),knob=mat(0xf0dfba,{roughness:.3}),mark=mat(0xc24a35,{roughness:.5}),alloy=mat(0xa4a7a8,{metalness:.85,roughness:.42})
 const iron=mat(0x4d5160,{metalness:.35,roughness:.5})
 // Sack.
 const g=new T.PlaneGeometry(sack.w,sack.d,sackCols,sackRows)
 g.setAttribute('position',new T.BufferAttribute(sackData,3));g.computeVertexNormals()
 const cloth=new T.Mesh(g,photo(mat(0xa08158,{roughness:1}),{map:tile('sack'),scale:.16,depth:.16}))
 cloth.position.y=.012;cloth.castShadow=cloth.receiveShadow=true;scene.add(cloth)
 // Sink: rings that follow the rim down the wall and in across the floor.
 const rings=[0,.04,.1,.18,.28,.38,.48,.58,.68,.78,.86,.93,1,1.5,3.3,6,9,12,14.6].map(d=>outline(d)),n=rings[0].length
 const pos=[],idx=[]
 rings.forEach(points=>points.forEach(([x,z])=>pos.push(x,basinAt(x,z),z)))
 for(let j=0;j+1<rings.length;j++)for(let i=0;i<n;i++){
   const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n)
 }
 const c=(rings.length-1)*n
 for(let i=1;i+1<n;i++)idx.push(c,c+i,c+i+1)
 const bowl=new T.BufferGeometry()
 bowl.setAttribute('position',new T.Float32BufferAttribute(pos,3));bowl.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 bowl.setIndex(idx);bowl.computeVertexNormals();add(bowl,steel,0,0,0)
 // Flange over the cut edge of the worktop.
 const edge=new T.Shape(),W=basin.w/2+.75,H=basin.d/2+.75
 for(const [i,[sx,sz,from]] of [[1,1,0],[-1,1,PI/2],[-1,-1,PI],[1,-1,PI*1.5]].entries())edge.absarc(sx*(W-1.6),sz*(H-1.6),1.6,from,from+PI/2,false)
 edge.holes.push(new T.Path(outline(.03).map(([x,z])=>new T.Vector2(x-basin.x,z-basin.z))))
 add(new T.ExtrudeGeometry(edge,{depth:.035,bevelEnabled:true,bevelSize:.05,bevelThickness:.025,bevelSegments:2,curveSegments:8}).rotateX(PI/2),steel,basin.x,.06,basin.z)
 const base=-basin.deep-.06
 cylinder(chrome,drain.x,base-.03,drain.z,1.34,.06)
 for(let r=0;r<3;r++)for(let i=0;i<(r?r*7:1);i++){const a=i*2*PI/(r*7||1);cylinder(black,drain.x+r*.42*cos(a),base+.004,drain.z+r*.42*sin(a),.11,.012,10)}
 // A little washing-up water left in the bottom.
 const pool=new T.Mesh(new T.ShapeGeometry(new T.Shape(outline(.985).map(([x,z])=>new T.Vector2(x,-z)))).rotateX(-PI/2),mat(0xb9d3d6,{transparent:true,opacity:.15,roughness:.03,metalness:0,depthWrite:false}))
 pool.position.y=basin.water;pool.receiveShadow=true;scene.add(pool)
 // Mixer tap.
 {
   const {x,z}=tap,neck=[[0,.8,0],[0,8.6,0],[0,11.4,.7],[0,12.6,3.1],[0,11.6,5.6],[0,9.7,6.2]].map(([a,b,d])=>new T.Vector3(x+a,b,z+d))
   shade(x,z,5,5)
   cylinder(chrome,x,.12,z,1.25,.24);cylinder(chrome,x,1.6,z,.86,3)
   ring(chrome,x,3.1,z,.8,.08)
   add(new T.TubeGeometry(new T.CatmullRomCurve3(neck),40,.44,18),chrome,0,0,0)
   add(new T.CylinderGeometry(.56,.52,.7,24),chrome,x,9.5,z+6.2);add(new T.CylinderGeometry(.4,.4,.05,20),black,x,9.14,z+6.2)
   add(new T.CylinderGeometry(.3,.36,.9,18),chrome,x+1.1,2.1,z,0,0,-PI/2)
   add(new T.CylinderGeometry(.13,.2,3,14),chrome,x+1.9,3.4,z,0,0,-.35)
 }
 // Gas hob: enamelled plate, burners, then cast-iron grates over them.
 shade(hob.x,hob.z,hob.w+3,hob.d+3)
 box(black,hob.x,hob.y/2,hob.z+hob.apron/2,hob.w,hob.y,hob.d+hob.apron,.09)
 for(const [x,z,r] of burners){
   add(new T.CylinderGeometry(r*.94,r*1.06,.16,40),alloy,x,hob.y+.06,z)
   add(new T.CylinderGeometry(r*.86,r*.94,hob.top-.16-hob.y-.13,40),iron,x,(hob.top-.16+hob.y+.13)/2,z)
 }
 for(const [x,z,w,d,y0,y1] of bars)box(iron,x,(y0+y1)/2,z,w,y1-y0,d,.07)
 for(const cx of hob.grates)for(const u of [-8.3,0,8.3])for(const v of [-10.5,0,10.5])box(iron,cx+u,(hob.y+hob.top)/2-.06,hob.z+v,.5,hob.top-hob.y-.1,.5,.08)
 for(const [x,z,r,h] of knobs){
   add(new T.CylinderGeometry(r*1.08,r*1.14,.1,32),alloy,x,hob.y+.05,z)
   add(new T.CylinderGeometry(r*.84,r,h-.1,32),knob,x,hob.y+h/2,z)
   box(mark,x,hob.y+h+.01,z-r*.42,.12,.03,r*.7)
 }
 // Scans, one mesh for each of the four sections.
 const scans=scanSet('kitchen'),filled=[]
 const all=[...items,...scenery]
 const baked=new T.Color(1,.84,.66)
 let k=0
 const list=all.map(o=>{
   // No two potatoes are quite the same shade.
   const t=/potato|onion|ginger/.test(o.id)?.8+.34*((k++*.618)%1):1
   return {id:o.id,matrix:matrixOf(o),tint:/bun|roll/.test(o.id)?baked:t===1?null:new T.Color(t,t*(.97+.05*((k*.37)%1)),t*.96),part:offroadPlaces.indexOf(offroadRegion(o.x,o.z))}
 })
 for(const part of offroadPlaces.keys()){
   const mesh=new T.Mesh(new T.BufferGeometry(),scans.material)
   mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh)
   filled.push(shapes=>{mesh.geometry=gather(shapes,list.filter(o=>o.part===part));mesh.visible=true;split(mesh,24)})
 }
 // Loose fruit, moved by debris.js. One instanced mesh for each kind.
 const kinds=[...new Set(loose.map(o=>o.kind))],one=new T.Vector3(1,1,1),m=new T.Matrix4(),drop=new T.Matrix4()
 const models=Object.fromEntries(kinds.map(kind=>{
   const specs=loose.filter(o=>o.kind===kind),mesh=new T.InstancedMesh(new T.BufferGeometry(),scans.material,specs.length);mesh.userData.loose=true
   mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
   filled.push(shapes=>{const {size}=specs[0];mesh.geometry=gather(shapes,[{id:kind,matrix:drop.makeTranslation(0,-size,0)}]);mesh.visible=true})
   return [kind,spec=>{const i=specs.indexOf(spec);return {spec,draw(p,q){mesh.setMatrixAt(i,m.compose(p,q,one));mesh.instanceMatrix.needsUpdate=true}}}]
 }))
 scans.ready.then(shapes=>filled.forEach(fill=>fill(shapes))).catch(e=>console.error('Scans unavailable',e))
 return models
}
