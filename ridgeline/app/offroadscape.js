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
 const steel=mat(0xf3ecdc,{roughness:.16,side:T.DoubleSide}),rim=mat(0x2a5fa8,{roughness:.2})
 const chrome=mat(0xe9edf0,{metalness:1,roughness:.07}),black=mat(0x1f4a50,{metalness:.1,roughness:.2}),knob=mat(0xf0dfba,{roughness:.3}),mark=mat(0xc24a35,{roughness:.5}),alloy=mat(0xa4a7a8,{metalness:.85,roughness:.42})
 const iron=mat(0x4d5160,{metalness:.35,roughness:.5})
 // Sack.
 const g=new T.PlaneGeometry(sack.w,sack.d,sackCols,sackRows)
 g.setAttribute('position',new T.BufferAttribute(sackData,3));g.computeVertexNormals()
 {const q=g.attributes.position,rgb=new Float32Array(q.count*3),berry=new T.Color(0x93304a),deep=new T.Color(0x74243c),cream=new T.Color(0xeddcb4),gold=new T.Color(0xd99a3c)
   for(let i=0;i<q.count;i++){const u=Math.abs(q.getX(i)-sack.x),e=Math.min(sack.w/2-u,sack.d/2-Math.abs(q.getZ(i)-sack.z)),k=e<.3?berry:e<.8?cream:e<1.3?berry:u>10.2&&u<11.3||u>12.7&&u<13.8?cream:u>=11.3&&u<=12.7?gold:u<7.6&&u>6.8?cream:u<6.8?berry:deep;k.toArray(rgb,i*3)}
   g.setAttribute('color',new T.BufferAttribute(rgb,3))}
 const cloth=new T.Mesh(g,photo(mat(0xffffff,{roughness:1,vertexColors:true}),{map:tile('sack'),scale:.16,depth:.16}))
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
 add(new T.ExtrudeGeometry(edge,{depth:.035,bevelEnabled:true,bevelSize:.05,bevelThickness:.025,bevelSegments:2,curveSegments:8}).rotateX(PI/2),rim,basin.x,.06,basin.z)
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
   const gold=mat(0xe0ad52,{metalness:1,roughness:.2}),china=mat(0xf8f0de,{roughness:.18}),turn=(m,P,X,Y,Z,rx=0,ry=0,rz=0,n=40)=>add(new T.LatheGeometry(new T.SplineCurve(P.map(p=>new T.Vector2(...p))).getPoints(P.length*5),n),m,X,Y,Z,rx,ry,rz)
   turn(gold,[[1.42,0],[1.45,.16],[1.3,.32],[1.05,.42],[.84,.7],[.74,1.3],[.78,2.1],[.98,2.5],[1.0,2.8],[.8,3.05],[.56,3.3],[.5,3.7],[.62,3.86],[.62,3.98],[.46,4.1],[0,4.12]],x,0,z)
   add(new T.TubeGeometry(new T.CatmullRomCurve3(neck),64,.43,22),gold,0,0,0)
   for(const y of [5.2,8.5])ring(gold,x,y,z,.47,.09)
   turn(gold,[[.5,0],[.6,.06],[.62,.5],[.52,.7],[.5,1.15],[.44,1.3],[0,1.32]],x,9.08,z+6.2);add(new T.CylinderGeometry(.42,.42,.05,24),black,x,9.09,z+6.2)
   for(const s of [-1,1]){add(new T.CylinderGeometry(.26,.32,1.0,20),gold,x+s*1.1,2.2,z,0,0,-s*PI/2);turn(gold,[[.3,0],[.42,.1],[.42,.34],[.2,.5],[0,.52]],x+s*1.55,2.2,z,0,0,-s*PI/2)
    for(let i=0;i<4;i++){const q=i*PI/2+.5;add(new T.CylinderGeometry(.1,.13,.95,14),gold,x+s*1.86,2.2+.5*cos(q),z+.5*sin(q),q,0,0);add(new T.SphereGeometry(.2,20,14),china,x+s*1.86,2.2+1.05*cos(q),z+1.05*sin(q))}
    add(new T.SphereGeometry(.24,20,14),china,x+s*2.0,2.2,z)}
 }
 // Gas hob: enamelled plate, burners, then cast-iron grates over them.
 shade(hob.x,hob.z,hob.w+3,hob.d+3)
 box(black,hob.x,hob.y/2,hob.z+hob.apron/2,hob.w,hob.y,hob.d+hob.apron,.09)
 const brassy=mat(0xd9a84e,{metalness:1,roughness:.28});{const z0=hob.z-hob.d/2,z1=hob.z+hob.d/2+hob.apron,x0=hob.x-hob.w/2,x1=hob.x+hob.w/2;for(const z of [z0,z1])box(brassy,hob.x,hob.y*.5,z,hob.w+.16,hob.y-.12,.16,.07);for(const x of [x0,x1])box(brassy,x,hob.y*.5,(z0+z1)/2,.16,hob.y-.12,z1-z0,.07)}
 for(const [x,z,r] of burners){
   add(new T.CylinderGeometry(r*.94,r*1.06,.16,40),alloy,x,hob.y+.06,z)
   {const h=hob.top-.16-hob.y-.13,n=Math.round(r*17),P=[[r*.95,0],[r*.95,h*.62],[r*.9,h*.8],[r*.72,h],[0,h]];add(new T.LatheGeometry(P.map(p=>new T.Vector2(...p)),48),iron,x,hob.y+.13,z)
    for(let i=0;i<n;i++){const a=i*2*PI/n;add(new T.BoxGeometry(.05,h*.5,.05),brassy,x+r*.955*cos(a),hob.y+.13+h*.3,z+r*.955*sin(a),0,-a,0)}
    add(new T.TorusGeometry(r*1.02,.05,10,56),brassy,x,hob.y+.14,z,PI/2);add(new T.CylinderGeometry(r*.3,r*.34,.03,32),brassy,x,hob.top-.15,z)}
 }
 for(const [x,z,w,d,y0,y1] of bars)box(iron,x,(y0+y1)/2,z,w,y1-y0,d,.07)
 for(const cx of hob.grates)for(const u of [-8.3,0,8.3])for(const v of [-10.5,0,10.5])box(iron,cx+u,(hob.y+hob.top)/2-.06,hob.z+v,.5,hob.top-hob.y-.1,.5,.08)
 for(const [x,z,r,h] of knobs){
   add(new T.CylinderGeometry(r*1.08,r*1.14,.1,32),alloy,x,hob.y+.05,z)
   {const P=[[r,0],[r,h*.12],[r*.9,h*.24],[r*.84,h*.84],[r*.76,h*.97],[r*.6,h-.1],[0,h-.1]],g=new T.LatheGeometry(P.map(p=>new T.Vector2(...p)),48),q=g.attributes.position;for(let i=0;i<q.count;i++){const X=q.getX(i),Z=q.getZ(i),y=q.getY(i),f=y>h*.2&&y<h*.9?1-.035*(.5+.5*cos(16*Math.atan2(Z,X))):1;q.setXYZ(i,X*f,y,Z*f)}g.computeVertexNormals();add(g,knob,x,hob.y+.05,z)
    for(let i=0;i<9;i++){const a=-PI/2+(i-4)*.52;add(new T.BoxGeometry(i%4?.16:.26,.012,.05),i===4?mark:knob,x+r*1.42*cos(a),hob.y+.006,z+r*1.42*sin(a),0,-a,0)}}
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
