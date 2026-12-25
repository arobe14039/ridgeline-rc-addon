import {palette} from './tuning.js'
import {summit,cj5} from './models.js'
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {steerAngle} from './physics.js'
import {hasDriveline,fitDriveline,moveDriveline} from './driveline.js'
import {buildMidget} from './midget.js'
import {buildGymkhana} from './gymkhana.js'
const {PI,sin,cos}=Math, tau=2*PI,V=T.Vector3
export function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// Clear coat, chrome and glass reflect the environment of the current course.
export function mat(color,metalness=.1,roughness=.42,opts={}){
 return new T.MeshStandardMaterial({color,metalness,roughness,...opts})
}
const trim=mat(0x151619,.25,.37),seal=mat(0x090a0c,0,.71),steel=mat(0x929599,.85,.26),
 alloy=mat(0x34383b,.75,.29),bronze=mat(0xae8050,.77,.31),red=mat(0xce230c,.4,.25),
 glass=mat(0x273846,.71,.065),led=new T.MeshBasicMaterial({color:0xfff8da})
const tread=mat(0x242225,0,.87),rubber=mat(0x141416,0,.68)
export const group=(parent,x=0,y=0,z=0)=>{
 const p=new T.Group();p.position.set(x,y,z);parent.add(p);return p
}
export function mesh(p,g,m,x=0,y=0,z=0){
 const a=new T.Mesh(g,m);a.position.set(x,y,z);p.add(a)
 a.receiveShadow=true;a.castShadow=m!==lensGlass
 return a
}
export function box(p,m,x,y,z,w,h,d,r=0){
 return mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
export function disc(p,m,x,y,z,r,d,n=32){
 const a=mesh(p,new T.CylinderGeometry(r,r,d,n),m,x,y,z)
 a.rotation.x=PI/2;return a
}
export function ring(p,m,x,y,z,r,t,n=48){
 return mesh(p,new T.TorusGeometry(r,t,6,n),m,x,y,z)
}
// Bake rigid parts once per material. Articulated subassemblies stay independent.
export function bake(p){
 const parts=new Map()
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert()
 p.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 if(!parts.has(o.material))parts.set(o.material,[])
 parts.get(o.material).push(g)
 })
 p.clear()
 for(const [m,geos] of parts)mesh(p,mergeGeometries(geos),m)
 return p
}
const lettering=mat(0xffffff,.02,.77,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
 c.translate(512,512);c.fillStyle='#c0b9aa';c.font='900 47px sans-serif';c.textAlign='center'
 for(const label of ['R I D G E L I N E','M / T   4 X 4']){
  for(let i=0;i<label.length;i++){
   c.save();c.rotate((i-(label.length-1)/2)*.102);c.fillText(label[i],0,-341);c.restore()
  }
  c.rotate(PI)
 }
})})
const wheelCache=new Map()
function wheel(p,model){
 // Local +Z points outward until the wheel is attached to its hub.
 let w=wheelCache.get(model.id)
 if(!w&&model.body==="k10"){w=magWheel();w.scale.setScalar(model.mm);wheelCache.set(model.id,w)}
 if(!w&&model.body==="jeep"){w=steelWheel(model);wheelCache.set(model.id,w)}
 if(!w){
 w=new T.Group()
 const profile=[[.212,-.15],[.25,-.19],[.33,-.19],[.39,-.165],[.402,-.123],[.404,.123],[.39,.165],[.335,.19],[.29,.194],[.245,.19],[.219,.16],[.212,-.15]]
 mesh(w,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64),rubber).rotation.x=PI/2
 for(let i=0;i<32;i++){
  const a=i*tau/32
  for(const s of [-1,1]){
   const lug=group(w);lug.rotation.z=a+s*.022
   box(lug,tread,0,.418,s*.122,.057,.041,.116).rotation.y=s*.31
   box(lug,rubber,0,.417,s*.043,.06,.043,.077).rotation.y=-s*.49
   box(lug,tread,0,.379,s*.176,.043,.061,.024).rotation.x=-s*.39
  }
 }
 disc(w,seal,0,0,0,.231,.265,48)
 ring(w,trim,0,0,.154,.21,.026)
 ring(w,bronze,0,0,.181,.207,.016)
 for(const r of [.255,.341,.35])ring(w,tread,0,0,.19,r,.004)
 mesh(w,new T.PlaneGeometry(.865,.865),lettering,0,0,.198).castShadow=false
 for(let i=0;i<24;i++){
  const a=i*tau/24
  disc(w,steel,.207*sin(a),.207*cos(a),.199,.008,.009,6)
  if(i%3===0){
   const spoke=group(w);spoke.rotation.z=a
   box(spoke,alloy,0,.118,.153,.047,.156,.04,.009).rotation.z=.12
   disc(spoke,steel,0,.066,.197,.012,.017,6)
  }
 }
 disc(w,alloy,0,0,.171,.086,.038)
 disc(w,trim,0,0,.198,.043,.046,12)
 ring(w,bronze,0,0,.22,.037,.004)
 bake(w)
 w.scale.set(model.radius/.44,model.radius/.44,model.width/.38)
 wheelCache.set(model.id,w)
 }
 const copy=w.clone();p.add(copy);return copy
}
function plaque(p,x,y,z,w,h,text,bg,fg){
 const map=texture(768,160,(c,W,H)=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font='900 115px sans-serif'
 c.textAlign='center';c.fillText(text,W/2,121,W-50)
 })
 return mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.12,.38,{map}),x,y,z)
}
const doorArt=mat(0xffffff,0,.55,{transparent:true,depthWrite:false,map:texture(1024,640,(c,w,h)=>{
 let seed=32
 const rand=()=> (seed=48271*seed%2147483647)/2147483647
 c.fillStyle='#2a2925'
 c.beginPath();c.moveTo(0,485)
 for(let i=0;i<=w;i+=4)c.lineTo(i,397+42*sin(i*.021)+39*cos(i*.013)-162*Math.exp(-((i-600)**2)/14000)+rand()*21)
 c.lineTo(w,540);c.lineTo(0,540);c.fill()
 c.fillRect(0,551,w,14)
 c.font='italic 900 74px sans-serif';c.fillStyle='#ffdf97';c.fillText('S U M M I T',183,509)
 c.font='900 58px sans-serif';c.fillStyle='#2a2925';c.fillText('01',736,183)
 c.fillRect(732,204,87,7)
 for(let i=0;i<17000;i++){
  const x=rand()*w,y=rand()**2*490
  c.fillStyle=i%2?'#72402955':'#efc48b66'
  c.fillRect(x,h-y,rand()**4*9+1,rand()*5)
 }
})})
const liner=mat(0x101014,0,.9)
function expedition(b,model,paint,lamp){
 const part=(...a)=>box(b,...a)
 // A high floor on the ladder frame leaves room for the drivetrain, and the
 // raised shoulders leave open pockets over the tires.
 part(seal,0,.13,0,.66,.08,2.68,.02)
 part(seal,0,.13,0,1.38,.08,.9,.02)
 part(paint,0,.404,0,1.5,.142,2.94,.054)
 part(paint,0,.48,-1.07,1.21,.085,.74,.04)
 part(paint,0,.71,.34,1.39,.56,2.11,.08)
 part(trim,0,1.003,.345,1.485,.105,2.19,.051)
 part(paint,0,1.033,.345,1.462,.081,2.17,.038)
 for(const s of [-1,1]){
  const panel=group(b,s*.717,.715,.35);panel.rotation.order="YXZ";panel.rotation.y=s*PI/2;panel.rotation.x=-.102
  for(const [z,w] of [[-.668,.664],[.027,.615],[.707,.54]]){
   box(panel,seal,-s*z,0,0,w,.459,.036,.017)
   box(panel,glass,-s*z,0,.013,w-.042,.407,.032,.015)
  }
  const graphic=mesh(b,new T.PlaneGeometry(.786,.49),doorArt,s*.748,.073,0)
  graphic.rotation.y=s*PI/2
  part(paint,s*.695,.092,0,.1,.55,.91,.042)
  for(const z of [-.44,.44])part(liner,s*.6,.05,z,.2,.36,.024,.008)
  part(trim,s*.747,.458,0,.028,.027,2.78)
  part(alloy,s*.77,-.163,0,.187,.062,.851,.023)
  for(let j=0;j<6;j++)part(steel,s*.805,-.131,j*.12-.30,.089,.006,.014)
  for(const z of [-.382,.316]){
   part(trim,s*.748,.093,z,.009,.48,.009)
   part(trim,s*.758,.293,z-.095,.041,.047,.153,.014)
   for(const y of [-.041,.19])part(alloy,s*.758,y,z,.034,.052,.046,.008)
  }
  part(trim,s*.79,.558,-.606,.215,.034,.058,.012)
  part(trim,s*.898,.617,-.615,.145,.205,.078,.037)
  part(steel,s*.898,.62,-.577,.118,.164,.013,.006)
  for(const z of [-model.wheelbase/2,model.wheelbase/2]){
   part(liner,s*.335,.23,z,.026,.28,.96,.012)
   const f=group(b,s*.723,0,z);f.rotation.y=s*PI/2
   const path=[[-.545,-.11],[-.526,.128],[-.365,.346],[-.273,.398],[.273,.398],[.365,.346],[.526,.128],[.545,-.11]]
   for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[X,Y]=path[i]
    box(f,trim,(x+X)/2,(y+Y)/2,.039,Math.hypot(X-x,Y-y)+.034,.078,.274,.022).rotation.z=Math.atan2(Y-y,X-x)
    disc(f,steel,(x+X)/2,(y+Y)/2,.179,.011,.009,6)
   }
  }
  part(trim,s*.596,1.147,.346,.055,.081,1.924,.023)
  for(const z of [-.49,.31,1.16])part(alloy,s*.587,1.102,z,.089,.104,.081,.012)
  part(trim,s*.59,.478,-1.053,.135,.028,.344,.012)
  for(let i=0;i<7;i++)part(alloy,s*.59,.495,-1.19+i*.044,.116,.014,.012)
 }
 for(let i=0;i<11;i++)part(alloy,0,1.121,-.52+i*.17,1.194,.049,.08,.013)
 for(const z of [-.602,1.285])part(trim,0,1.155,z,1.236,.066,.062,.023)
 for(const s of [-1,1]){
  const face=group(b,0,0,s*1.414);face.rotation.y=s<0?PI:0
  box(face,seal,0,.704,s<0?-.651:.002,1.298,.466,.042,.019).rotation.x=s<0?-.19:-.066
  box(face,glass,0,.705,s<0?-.635:.016,1.235,.413,.036,.016).rotation.x=s<0?-.19:-.066
  box(face,paint,0,.095,.009,1.452,.517,.101,.039)
  box(face,trim,0,-.155,.086,1.62,.172,.203,.047)
  box(face,alloy,0,-.129,.183,1.453,.073,.024,.009)
  for(const side of [-1,1]){
   box(face,seal,side*.427,-.146,.213,.13,.105,.058,.016)
   ring(face,red,side*.427,-.199,.249,.05,.014,20)
   for(let j=0;j<2;j++)disc(face,steel,side*(.592+j*.089),-.127,.2,.013,.016,6)
  }
 }
 // Grille, projector headlights and roof light bar
 part(seal,0,.166,-1.473,.922,.353,.035,.017)
 for(let i=0;i<8;i++)part(alloy,0,.02+i*.041,-1.497,.882,.017,.026,.006)
 plaque(b,0,.184,-1.518,.45,.072,'S U M M I T','#121416','#e9e9df').rotation.y=PI
 part(trim,0,1.166,-.663,1.17,.126,.087,.021)
 for(let i=0;i<20;i++)part(led,-.532+i*.056,1.163,-.709,.041,.069,.009)
 for(const s of [-1,1]){
  const x=s*.589
  disc(b,trim,x,.187,-1.48,.128,.06)
  ring(b,led,x,.187,-1.517,.096,.012)
  disc(b,steel,x,.187,-1.512,.063,.02)
  part(led,x,.187,-1.527,.147,.022,.009)
  part(trim,x,.16,1.487,.175,.414,.064,.029)
  for(const y of [.045,.266]){
   disc(b,red,x,y,1.522,.074,.026)
   ring(b,lamp,x,y,1.541,.053,.013)
   disc(b,lamp,x,y,1.542,.024,.009)
  }
  part(led,x,.157,1.526,.109,.034,.014)
  part(trim,s*.493,.203,1.478,.011,.612,.018)
 }
 for(const s of [-1,1]){
  part(trim,s*.345,.541,-.828,.487,.018,.018,.008).rotation.z=.08
  part(trim,s*.325,.515,-.839,.299,.019,.028,.006).rotation.z=.22
 }
 part(lamp,0,.94,1.437,.414,.035,.023,.009)
 part(trim,0,.439,1.505,.25,.33,.212,.044)
 wheel(b,model).position.set(0,.407,1.665)
 part(trim,0,-.134,1.637,.493,.143,.042,.019)
 plaque(b,0,-.133,1.661,.432,.099,'R D G  •  01','#151619','#ffda88')
}
const contactMap=texture(128,128,c=>{
 const gradient=c.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'#160e09ef');gradient.addColorStop(.43,'#21130fc2');gradient.addColorStop(1,'#21130f00')
 c.fillStyle=gradient;c.fillRect(0,0,128,128)
})
// Conform the contact shadow to the same triangle surface as the tires.
export function contactShadows(scene,car,height){
 const g=new T.PlaneGeometry(.84,1.04,8,8).rotateX(-PI/2)
 const points=car.wheels.map(()=>mesh(scene,g.clone(),new T.MeshBasicMaterial({
  map:contactMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
 })))
 for(const a of points)a.castShadow=false
 const v=new V()
 return ()=>{
  car.wheels.forEach(({mount},i)=>{
   mount.getWorldPosition(v)
   const a=points[i],h=height(v.x,v.z)
   a.material.opacity=Math.max(0,1-Math.max(0,v.y-h-car.model.radius)*3)*.93
   const pos=a.geometry.attributes.position
   a.position.set(v.x,h,v.z)
   for(let j=0;j<pos.count;j++)pos.setY(j,height(v.x+pos.getX(j),v.z+pos.getZ(j))-h+.012)
   pos.needsUpdate=true
  })
 }
}
// 1976 short-wheelbase CJ. Build the shell in inches, then bake into world units.
const ivory=mat(0xbcb9a7,.52,.26),chrome=mat(0xbabdc1,.94,.17)
const vinyl=mat(0x292522,.04,.59),piping=mat(0x49403a,.07,.53)
const amber=mat(0xe66b0b,.24,.19,{emissive:0x612800})
// Molded relief follows the sidewall rather than a flat billboard.
const tireEmboss=texture(1024,1024,c=>{
 c.translate(512,512)
 c.textAlign='center'
 for(const label of ['A L L   T E R R A I N','7 . 5 0   –   1 5']){
  c.font='900 37px sans-serif'
  for(let j=0;j<label.length;j++){
   c.save();c.rotate((j-(label.length-1)/2)*.069)
   c.fillStyle='#090809';c.fillText(label[j],1,-386)
   c.fillStyle='#555252';c.fillText(label[j],0,-390)
   c.restore()
  }
  c.rotate(PI)
 }
 for(let i=0;i<88;i++){
  if(Math.abs(Math.cos(i*tau/88))<.63){
    c.fillStyle='#393634';c.fillRect(-2,-419,4,27)
  }
  c.rotate(tau/88)
 }
})
const sideRubber=mat(0xffffff,0,.82,{map:tireEmboss,alphaTest:.22})
export const lensGlass=new T.MeshPhysicalMaterial({
 color:0x698185,roughness:.08,metalness:.21,transparent:true,opacity:.24,depthWrite:false,
 clearcoat:1,clearcoatRoughness:.046,side:T.DoubleSide
})
// A pair of soft horizon reflections, strongest at grazing angles.
lensGlass.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   float horizon=smoothstep(-.12,.15,reflected.y);
   float band=exp(-abs(reflected.y-.08)*10.);
   outgoingLight=mix(outgoingLight,vec3(.115,.184,.24),horizon*.5)+vec3(.28,.225,.176)*band;
   diffuseColor.a=.14+.16*horizon+.16*band+.44*fresnel;
   #include <opaque_fragment>
 `)
}

export function tube(p,m,r,pts){
 const path=new T.CatmullRomCurve3(pts.map(v=>new V(...v)))
 return mesh(p,new T.TubeGeometry(path,pts.length===2?1:pts.length*5,r,12,false),m)
}
// Visual-only RC whip: keep it articulated and outside the contact shell.
export function rcAntenna(parent,x,y,z,tip){
 const whip=group(parent,x,y,z)
 tube(whip,steel,.034,[[0,0,0],[0,.095,0]])
 tube(whip,seal,.012,[[0,.05,0],[0,.6,.045],[0,1.04,.16]])
 mesh(whip,new T.SphereGeometry(.042,16,12),tip,0,1.04,.16)
 return whip
}
export function panel(p,m,path,depth,bevel=.16){
 return mesh(p,new T.ExtrudeGeometry(path,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:18}),m)
}
function steelWheel(model){
 const w=new T.Group()
 function lathe(m,profile){
   mesh(w,new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),80),m).rotation.x=PI/2
 }
 lathe(rubber,[[7.35,-2.7],[8,-3.18],[10,-3.65],[11.5,-3.75],[12.95,-3.28],[13.65,-2.68],[13.72,2.68],[12.95,3.28],[11.5,3.75],[10,3.65],[8,3.18],[7.35,2.7],[7.35,-2.7]])
 for(let i=0;i<56;i++){
   const t=group(w);t.rotation.z=i*tau/56
   for(const s of [-1,1]){
    box(t,tread,0,13.78,s*2.11,1.17,.41,1.41).rotation.y=s*.23
    box(t,tread,.13,13.29,s*3,1.05,.49,.82).rotation.x=-s*.76
    box(t,tread,0,13.76,s*.66,1.13,.46,1.05).rotation.y=-s*.13
    box(t,rubber,0,13.37,s*2.99,1.22,.35,.85).rotation.x=-s*.68
   }
 }
 mesh(w,new T.PlaneGeometry(28,28),sideRubber,0,0,3.77)
 for(const r of [9.9,10.18,11.93,12.12])ring(w,tread,0,0,r>11?3.71:3.64,r,.082,72)
 lathe(ivory,[[0,-2.7],[7.4,-2.7],[7.64,2.95],[7.25,3.13],[6.85,2.76],[6.6,1.29],[6.05,.82],[5.7,.9],[4.57,2.39],[3.68,2.68],[2.1,2.44],[0,2.44]])
 ring(w,ivory,0,0,3.02,7.43,.22,72)
 ring(w,steel,0,0,2.52,3.98,.12)
 ring(w,seal,0,0,1.22,6.18,.153)
 ring(w,chrome,0,0,3.12,7.3,.098)
 disc(w,seal,0,6.51,2.16,.21,2.02)
 disc(w,steel,0,6.51,3.25,.23,.38,8)
 for(let i=0;i<5;i++){
  const a=group(w);a.rotation.z=i*tau/5
  disc(a,alloy,0,2.74,2.52,.55,.23,16)
  disc(a,chrome,0,2.74,2.85,.39,.64,6)
  const vent=disc(a,seal,0,-5.76,1.28,.67,.24)
  vent.scale.x=2.15;vent.rotation.x=PI/2+.54
 }
 disc(w,chrome,0,0,2.94,1.94,1.22)
 disc(w,trim,0,0,3.61,1.55,.46)
 ring(w,steel,0,0,3.86,1.27,.12)
 disc(w,red,0,0,3.9,.75,.12)
 bake(w)
 w.scale.set(model.radius/14,model.radius/14,model.width/7.5)
 return w
}
// Crown and fold the outer edge of the front wing along a curved stamping.
function pressedWing(p,s,paint){
 const path=new T.CatmullRomCurve3([
  [-62.2,12.75,32.12],[-62.1,15.6,32.75],[-61.3,17.6,33.24],
  [-58.6,18.4,33.74],[-49,18.65,34],[-38,18.57,34],
  [-32,18.34,33.95],[-28,17.3,33.5],[-25,14.2,32.95],
  [-22.6,8.3,31.7],[-20,3.4,30.2]
 ].map(v=>new V(...v)))
 const v=[],uv=[],idx=[],lip=[]
 const cross=[[0,0],[.28,.04],[.59,0],[.8,-.09],[.9,-.21],[.969,-.54],
  [.997,-.95],[1,-1.5],[1,-2.15],[.985,-2.4],[.946,-2.55]]
 const stride=cross.length
 for(let j=0;j<=80;j++){
  const t=j/80,point=path.getPoint(t),dir=path.getTangent(t)
  const norm=Math.hypot(dir.x,dir.y)
  for(let i=0;i<stride;i++){
   const [u,h]=cross[i]
   const x=s*(17+(point.z-17)*u),y=point.y+h*dir.x/norm,z=point.x-h*dir.y/norm
   if(i===stride-1&&j%4===0)lip.push([x,y,z])
   v.push(x,y,z);uv.push(t,u)
   const k=j*stride+i
   if(j<80&&i<stride-1)idx.push(k,k+stride,k+1,k+1,k+stride,k+stride+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(s<0)idx.reverse()
 g.setIndex(idx);g.computeVertexNormals()
 mesh(p,g,paint);tube(p,paint,.17,lip)
}
function enamel(paint){
 // Fine variations in gloss and deposits are fixed in body space after batching.
 paint.side=T.DoubleSide
 paint.roughness=.205;paint.clearcoatRoughness=.078
 paint.color.setHex(0xa6190b)
 paint.metalness=.19
 paint.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 panelPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n panelPoint=position;')
   shader.fragmentShader=`
    varying vec3 panelPoint;
    float fleck(vec2 a){
     vec3 u=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
     u+=dot(u,u.yzx+33.33);
     return fract((u.x+u.y)*u.z);
    }
    float grain(vec2 a){
     vec2 q=floor(a),t=smoothstep(0.,1.,fract(a));
     return mix(mix(fleck(q),fleck(q+vec2(1,0)),t.x),mix(fleck(q+vec2(0,1)),fleck(q+1.),t.x),t.y);
    }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 st=panelPoint.zy+panelPoint.x*vec2(.74,.22);
    float mist=grain(st*14.)*.42+grain(st*61.)*.34+grain(st*210.)*.24;
    float low=1.-smoothstep(.06,.48,panelPoint.y+.17*(mist-.5));
    float grit=grain(st*175.);
    float dust=low*(.065+.26*mist+.45*smoothstep(.79,.96,grit));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.222,.104),dust);
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor+=.57*dust+.046*grit;
   `).replace('#include <clearcoat_normal_fragment_begin>',`
    #include <clearcoat_normal_fragment_begin>
    clearcoatNormal=normalize(clearcoatNormal+.012*vec3(mist-.5,grit-.5,0.));
   `)
 }
}
function jeep(b,model,paint,lamp){
 enamel(paint)
 const u=model.wheelbase/83.5
 const p=group(b);p.scale.setScalar(u)
 const part=(...args)=>box(p,...args)
 const rod=(m,r,...pts)=>tube(p,m,r,pts)
 const side=(s,x,y,z)=>{const a=group(p,s*x,y,z);a.rotation.y=s*PI/2;return a}
 // Frame, stamped floor, rear deck and rounded quarter panels.
 // The ladder frame belongs to the drivetrain in driveline.js. The floor opens
 // over the gearbox under a raised tunnel between the seats.
 for(const s of [-1,1])part(paint,s*17.75,5.8,2,21.5,1,41,.43)
 const tunnel=new T.Shape()
 tunnel.moveTo(-7.9,5.4);tunnel.lineTo(-6.3,9.6);tunnel.quadraticCurveTo(-5.9,10.4,-5,10.4)
 tunnel.lineTo(5,10.4);tunnel.quadraticCurveTo(5.9,10.4,6.3,9.6);tunnel.lineTo(7.9,5.4);tunnel.lineTo(6.9,5.4)
 tunnel.lineTo(5.6,9.4);tunnel.lineTo(-5.6,9.4);tunnel.lineTo(-6.9,5.4);tunnel.closePath()
 panel(p,paint,tunnel,40,.12).position.z=-18.2
 part(paint,0,7,43,36,2,43,.6)
 part(paint,0,14.6,64,56,21.4,2.2,.93)
 for(const s of [-1,1]){
  const wall=new T.Shape()
  wall.moveTo(-26,3);wall.lineTo(-26,25.45);wall.lineTo(-7,25.45)
  wall.bezierCurveTo(-3,23,-9,10,-1,9)
  wall.lineTo(7,9);wall.bezierCurveTo(14,9,14,25.45,21,25.45)
  wall.lineTo(61,25.45);wall.quadraticCurveTo(65,25.45,65,21);wall.lineTo(65,3)
  wall.lineTo(59,3);wall.bezierCurveTo(57,24,26.5,24,24.5,3);wall.closePath()
  const q=panel(p,paint,wall,1,.32)
  q.rotation.y=-PI/2;q.position.x=s*29+.5
  part(paint,s*23.1,21.79,42.5,11.8,4.1,41,.84)
  const arch=new T.Shape()
  arch.moveTo(23,19);arch.lineTo(61,19);arch.lineTo(61,1)
  arch.bezierCurveTo(56,24.5,27,24.5,23,1)
  const liner=panel(p,seal,arch,10,.09)
  liner.rotation.y=-PI/2;liner.position.x=s>0?28.65:-18.65
  part(trim,s*17.65,13.2,42,.6,16,41)
  part(paint,s*24,14.7,21.87,11,18,1,.42)
  part(paint,s*27.25,14.7,62.03,5.1,21.6,6.28,2.54)
  rod(paint,.39,[s*29.68,25.54,-7],[s*29.68,23.2,-5.24],[s*29.68,12.4,-4.7],[s*29.68,9.4,-1],[s*29.68,9.4,7],[s*29.68,10.4,10.65],[s*29.68,22.6,16.85],[s*29.68,25.6,21])
  rod(paint,.41,[s*29.65,3.78,-19],[s*29.65,3.78,24])
  part(trim,s*29.85,3.28,3,.48,.44,41,.2)
  for(const z of [-17,-2,14,22])disc(side(s,29.97,4.65,z),steel,0,0,0,.2,.19,6)
  rod(paint,.48,[s*29.27,3,24.5],[s*29.27,12,28.3],[s*29.27,17.29,36],[s*29.27,18.4,42],[s*29.27,17.23,48],[s*29.27,12,55],[s*29.27,3,59])
  rod(paint,.56,[s*29,25.4,20],[s*29,25.4,60],[s*28,25.4,64],[s*24,25.4,65])
  for(let z=22;z<62;z+=7)disc(side(s,29.68,23.8,z),chrome,0,0,0,.27,.24)
  for(const z of [27,53]){
    part(trim,s*29.9,21.1,z,1,1.6,3,.38)
    disc(side(s,30.44,21.1,z),steel,0,0,0,.39,.2)
  }
  for(const y of [11,22]){
   part(paint,s*29.96,y,-8,.46,2.46,4,.2)
   rod(steel,.4,[s*30.3,y-1.52,-6],[s*30.3,y+1.52,-6])
   for(const k of [-1,1])disc(side(s,30.26,y+k*.68,-9),steel,0,0,0,.19,.3,6)
  }
 }
 // Tapered rolled hood with an arched crown.
 const verts=[],uv=[],indices=[]
 const rows=32,cols=108
 for(let j=0;j<=rows;j++){
  const t=j/rows,w=19.7+6.75*t,z=-62.14+t*46.94
  for(let i=0;i<=cols;i++){
   const a=PI*(i/cols-.5),x=w*Math.sign(a)*Math.abs(sin(a))**.62
   verts.push(x,20.3+t*1.9+6.65*cos(a)**.625,z);uv.push(i/cols,t)
   const k=j*(cols+1)+i
   if(i<cols&&j<rows)indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
  }
 }
 const hood=new T.BufferGeometry()
 hood.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 hood.setAttribute('uv',new T.Float32BufferAttribute(uv,2));hood.setIndex(indices);hood.computeVertexNormals()
 mesh(p,hood,paint)
 for(const s of [-1,1])part(seal,s*16,14.4,-39,.8,13.6,43,.3)
 part(seal,0,14,-20.6,33,13,.8,.3)
 part(paint,0,16,-14.9,54,23.9,11,2)
 // Crown the cowl and ease the transition to the door posts.
 const cowl=new T.Shape()
 cowl.moveTo(-29.2,21);cowl.bezierCurveTo(-29.2,28.7,-27,28.65,-19,28.7)
 cowl.quadraticCurveTo(0,29.2,19,28.7);cowl.bezierCurveTo(27,28.65,29.2,28.7,29.2,21)
 cowl.lineTo(29.2,15);cowl.lineTo(-29.2,15);cowl.closePath()
 panel(p,paint,cowl,6.15,.48).position.z=-14.8
 rod(seal,.12,[-26,23,-15.4],[-25,26.4,-15.4],[-20,28,-15.4],[0,28.96,-15.4],[20,28,-15.4],[25,26.4,-15.4],[26,23,-15.4])
 for(const s of [-1,1]){
  part(paint,s*28.8,25,-10,2.22,6.3,4.1,1.02)
  part(alloy,s*29.98,24.43,-9,.36,5.95,2.54,.17)
  for(const y of [22.25,24.3,26.44])disc(side(s,30.24,y,-9),chrome,0,0,0,.24,.15,6)
 }
 for(const x of [-11,11]){
  part(trim,x,28.52,-22,2.64,.84,2,.36)
  part(trim,x,28.78,-28,1.75,.69,1.31,.33)
 }
 part(trim,0,25.8,-9.1,53,3.1,2.8,1.2)
 for(let i=-9;i<=9;i++)part(trim,i*.99,29.26,-13,.42,.24,3.36,.09)
 for(const s of [-1,1]){
  const strip=side(s,22.96,20.93,-38.4)
  strip.rotation.y+=s*.145
  strip.rotation.order="YXZ";strip.rotation.z=-s*.041
  box(strip,paint,0,0,0,47.4,1.8,.94,.46)
  box(strip,seal,0,-.89,0,46.6,.15,.71)
  box(strip,paint,0,-2.43,-.42,46.62,3.87,1.14,.32)
  // Rolled front fenders and aprons.
  pressedWing(p,s,paint)
  part(paint,s*23.25,10,-20.7,9,14,5.4,1.9)
  const latch=side(s,23.93,21.4,-34)
  box(latch,alloy,0,-1,0,2.3,1.25,.55,.19)
  box(latch,chrome,0,.46,.49,.68,3.2,.61,.3)
  box(latch,chrome,0,2,.51,1.9,.58,.76,.28)
  for(const x of [-.77,.77])disc(latch,chrome,x,-1,.34,.23,.29,8)
  const marker=side(s,33.9,17.06,-55)
  box(marker,steel,0,0,0,3.97,1.71,.31,.15)
  box(marker,amber,0,0,.18,3.61,1.44,.42,.21)
  for(let j=-6;j<=6;j++)box(marker,amber,j*.245,0,.43,.093,1.18,.09)
  const label=side(s,29.91,16.3,-14.2)
  const logo=texture(512,212,c=>{
   c.fillStyle='#e7d6b9';c.font='900 180px Arial';c.textAlign='center';c.fillText('Jeep',256,161,492)
  })
  mesh(label,new T.PlaneGeometry(8.3,3.55),mat(0xffffff,.36,.42,{map:logo,alphaTest:.4}))
 }
 // Stamped seven-slot grille with recessed radiator and sealed beams.
 const grille=new T.Shape()
 grille.moveTo(-19,3);grille.lineTo(-19.6,20.4);grille.quadraticCurveTo(-19.6,25,-15,25.7)
 grille.quadraticCurveTo(0,28,15,25.7);grille.quadraticCurveTo(19.6,25,19.6,20.4);grille.lineTo(19,3);grille.closePath()
 for(let i=-3;i<=3;i++){
  const hole=new T.Path(),x=i*2.91
  hole.absarc(x,7,1.04,PI,2*PI,false);hole.absarc(x,22.2,1.04,0,PI,false);hole.closePath()
  grille.holes.push(hole)
  part(seal,x,14.6,-62.04,1.61,15.46,.12,.055)
  for(const y of [7,22.2])disc(p,seal,x,y,-62.04,.81,.12)
 }
 const face=panel(p,paint,grille,1,.25)
 face.position.z=-62.15
 const edge=[]
 for(let i=-20;i<=20;i++){
   const angle=i*PI/40
   edge.push([19.7*Math.sign(angle)*Math.abs(sin(angle))**.62,20.3+6.65*cos(angle)**.625,-62.23])
 }
 tube(p,seal,.117,edge)
 for(let i=-3;i<=3;i++){
   const x=i*2.91
   for(const s of [-1,1])rod(paint,.102,[x+s*1.06,7,-62.45],[x+s*1.06,22.2,-62.45])
 }
 part(seal,0,14,-60.4,32,21,.6)
 for(let i=0;i<29;i++)part(trim,0,6.2+i*.59,-60.83,21,.15,.2)
 for(const s of [-1,1]){
  const x=s*14.52
  disc(p,seal,x,19.45,-62.55,4.53,.83,64)
  ring(p,chrome,x,19.45,-63.06,3.91,.56,64)
  disc(p,steel,x,19.45,-63.07,3.51,.61,64)
  const light=mesh(p,new T.SphereGeometry(3.39,40,20),mat(0xfff3cc,.27,.17,{emissive:0x76664b}),x,19.45,-63.28)
  light.scale.z=.223
  for(let j=0;j<3;j++){
   const a=j*2*PI/3+.5
   disc(p,seal,x+4.18*cos(a),19.45+4.18*sin(a),-63.57,.158,.18,8)
  }
  for(const r of [2.45,2.63,3.08])ring(p,chrome,x,19.45,-63.75,r,.04)
  disc(p,led,x,19.45,-64.06,.89,.07)
  for(let i=-6;i<=6;i++){
   const r=Math.sqrt(11.55-i*i*.23)
   part(steel,x+i*.48,19.45,-63.3-r*.215,.052,1.56*r,.056)
  }
  ring(p,chrome,x,10.66,-62.64,2.41,.31)
  disc(p,amber,x,10.66,-62.96,2.24,.7,48)
  ring(p,amber,x,10.66,-63.4,1.8,.12)
 }
 // Stock straight steel bumper and rear crossmember.
 for(const s of [-1,1]){
  part(alloy,0,2.55,s*68.8,54,4.23,.56,.24)
  for(const k of [-1,1])part(alloy,0,2.55+k*2.04,s*68.13,54,.38,1.91,.17)
  for(const k of [-1,1]){
   part(trim,k*14,3.4,s*65,4.61,.94,7,.27)
   part(steel,k*14,3.82,s*65.3,3.2,.23,4,.1)
   for(const x of [-1,1])rod(alloy,.69,[k*14+x,4.04,s*66],[k*14+x,5.41,s*65],[k*14+x,5.36,s*63.3],[k*14+x,3.96,s*63.3])
  }
  for(const x of [-16,-12,12,16])disc(p,steel,x,2.55,s*69.24,.57,.44,6)
 }
 // Fold-down windshield, pivots, gasket, twin external wipers.
 const wind=group(p,0,27.4,-11)
 wind.rotation.x=.183
 box(wind,paint,0,1,0,55,4.1,2,1)
 box(wind,paint,0,22,0,54,2,1.8,.85)
 const pane=mesh(wind,new T.PlaneGeometry(50.7,18.6),lensGlass,0,12,0)
 pane.castShadow=false
 for(const s of [-1,1]){
  box(wind,paint,s*26,11,0,2.25,22.4,1.85,.78)
  box(wind,seal,s*24.78,12,0,.63,19,.96,.29)
  box(wind,seal,0,12+9*s,0,50.5,.64,.94,.31)
  tube(wind,alloy,.23,[[s*11,1,-1.2],[s*13,5,-1.63],[s*14,6,-1.62]])
  box(wind,trim,s*14,5.95,-1.72,16,.52,.51,.18).rotation.z=.09
  disc(side(s,27.26,28,-11),alloy,0,0,0,1.1,2)
  rod(chrome,.3,[s*27,29,-11],[s*33,32,-11],[s*34,37,-11])
  disc(p,trim,s*34,37,-11,2.78,.89)
  ring(p,chrome,s*34,37,-11.39,2.65,.19)
  disc(p,chrome,s*34,37,-10.47,2.47,.28)
 }
 box(wind,trim,0,20,2,8,2.6,1,.45)
 // Vinyl bucket seats with stitched pleats, dash and three-spoke wheel.
 for(const s of [-1,1]){
  const seat=group(p,s*13.5,0,8)
  box(seat,trim,0,9,0,15,5,13,.77)
  box(seat,vinyl,0,13,0,19.95,5,18,2.38)
  box(seat,trim,-s*9.9,12.4,5,1.33,6.1,1.94,.58).rotation.z=-s*.26
  box(seat,red,-s*9.15,15.41,5,1.32,.65,1.88,.24)
  const back=group(seat,0,14,7.24);back.rotation.x=.156
  box(back,vinyl,0,8.3,0,20,19,4.9,2.28)
  rodPocket(back)
  function rodPocket(back){
   box(back,vinyl,0,5.3,2.41,14.5,7.95,.52,.25)
   tube(back,piping,.093,[[-7.22,9.22,2.75],[0,9,2.88],[7.22,9.22,2.75]])
   tube(back,piping,.092,[[-9.04,1,1.82],[-9.04,14.78,1.82],[-7.92,16.9,1.82],[0,17.13,1.82],[7.92,16.9,1.82],[9.04,14.78,1.82],[9.04,1,1.82]])
  }
  for(let i=-3;i<=3;i++){
   box(back,vinyl,i*1.98,8.2,-2.24,1.96,14.9,1.1,.52)
   box(seat,vinyl,i*1.98,15.4,-1,1.96,1.14,13.5,.54)
  }
  for(const k of [-1,1]){
   box(back,vinyl,k*8.03,8.5,-1.78,3.64,16.4,3.85,1.74)
   tube(back,piping,.092,[[k*9.34,.86,-1],[k*9.72,15,-1],[k*8.14,17.18,-1],[0,17.6,-1]])
  }
 }
 part(vinyl,0,15,43,33,4,14,1.84)
 part(vinyl,0,21.5,50.4,33,15,4.3,2)
 rod(piping,.104,[-15.85,15,51.4],[-15.65,26.5,51.4],[-14,28.5,51.4],[0,28.6,51.4],[14,28.5,51.4],[15.65,26.5,51.4],[15.85,15,51.4])
 for(const s of [-1,1]){
   rod(trim,.48,[s*13,9,54.5],[s*13,18,53],[s*13,19,52])
   for(const y of [15.5,18])disc(p,steel,s*13,y,53.6,.28,.42,6)
 }
 for(let i=-6;i<=6;i++)part(vinyl,i*2.01,21,48.25,2,11,.9,.41)
 part(paint,0,18,-8.2,51,16,1.52,.49)
 const dial=texture(256,256,c=>{
  c.translate(128,128);c.fillStyle='#111';c.fillRect(-128,-128,256,256)
  c.fillStyle='ivory';c.rotate(-2.4)
  for(let i=0;i<49;i++){c.fillRect(-2,-113,4,i%4?9:22);c.rotate(.1)}
  c.rotate(2.45);c.fillStyle='#ff7722';c.fillRect(-2,-85,5,100)
 })
 for(const [x,r] of [[0,4.2],[-7,1.45],[7,1.45]]){
  ring(p,chrome,x,19,-7.18,r,.24)
  disc(p,mat(0xffffff,0,.72,{map:dial}),x,19,-7.1,r,.36)
 }
 for(const x of [-21,-18,-9,7,10])disc(p,trim,x,13.5,-6.66,.74,1.73)
 part(trim,17,19,-7.23,12,6,.47,.21);part(steel,17,20,-6.91,1.24,.65,.31)
 rod(trim,1,[-13,16,-8],[-13,23.5,1])
 const column=group(b,-13*u,23.5*u,u)
 column.scale.setScalar(u);column.rotation.x=-.69
 const steering=group(column);steering.name='handwheel' 
 ring(steering,seal,0,0,0,7.58,.5,56)
 disc(steering,trim,0,0,0,1.9,1.9)
 for(let i=0;i<3;i++){
   const spoke=group(steering);spoke.rotation.z=i*tau/3+PI
   box(spoke,alloy,0,4,0,1.12,6.7,.48,.23)
 }
 bake(steering)
 column.removeFromParent()
 for(const x of [-2,2]){
  const h=x<0?20:16
  rod(steel,.25,[x,10,-1],[x,h,4])
  disc(p,seal,x,10.9,-1,1.2,1.1).rotation.x=0
  mesh(p,new T.SphereGeometry(1.09,18,12),trim,x,h,4)
 }
 // Single main hoop with rear stays.
 rod(trim,1.04,[-26,23,23],[-26,44,23],[-25.6,47,23],[-23,49.4,23],[-20,49.9,23],[20,49.9,23],[23,49.4,23],[25.6,47,23],[26,44,23],[26,23,23])
 for(const s of [-1,1]){
  rod(trim,.95,[s*26,42,23],[s*26,24,57])
  part(trim,s*26,24.22,57,4.1,.57,5,.2)
  for(const z of [23,56]){
   part(alloy,s*26,24.35,z,4.33,.28,5.62,.135)
   for(const k of [-1,1])disc(p,steel,s*26+k*1.48,24.59,z+1.8,.25,.28,6).rotation.x=0
  }
  for(const x of [19.6,22,24.4])part(paint,x*s,23.99,40,.87,.41,28,.2)
  for(let j=0;j<4;j++)part(trim,s*25.97,42+j*.5,23,2.22,.36,1.9,.17)
  part(trim,s*24,14,65.5,6.6,7.5,1.5,.68)
  part(red,s*24,14,66.49,5.95,6.77,1.3,.62)
  for(const k of [-1,1])for(const l of [-1,1])disc(p,chrome,s*24+k*2.32,14+l*2.73,67.17,.155,.16,8)
  for(let k=0;k<9;k++)part(red,s*24+(k-4)*.54,14.98,67.27,.089,3.4,.101,.044)
  for(let j=0;j<5;j++)part(lamp,s*24,13.55+j*.69,67.17,4.98,.29,.2,.092)
  part(led,s*24,11.91,67.16,4.73,1.21,.37,.17)
  rod(steel,.24,[s*18,24,65.2],[s*18,22,67.25],[s*17,16,67.1],[s*16,20,65.54])
  part(trim,s*16,5.84,65,4,1.58,2,.61)
 }
 part(seal,0,15,65.21,37.5,20.8,.65,.31)
 part(paint,0,15,65.42,36.6,19.97,1,.48)
 for(const y of [7.2,22.75])part(paint,0,y,65.99,33,.82,.86,.4)
 for(const x of [-14,14])part(paint,x,14.9,65.94,.95,15,.85,.39)
 for(const x of [-1,1]){
  part(alloy,x*11.4,6.1,66.31,4.26,2.2,.6,.29)
  rod(steel,.47,[x*9,5.71,66.74],[x*13.8,5.71,66.74])
  for(const offset of [-1,1])disc(p,steel,x*11.4+offset,6.74,66.67,.18,.21,6)
 }
 const gas=side(-1,30,18,56)
 disc(gas,trim,0,0,0,2.69,.51);ring(gas,steel,0,0,.29,2.51,.15)
 disc(gas,chrome,0,0,.53,1.62,.63)
 box(gas,steel,0,0,.99,2.64,.55,.37,.18)
 part(trim,0,16,66.3,11,11,3,.84)
 const spare=wheel(p,model);spare.scale.multiplyScalar(1/u);spare.position.set(0,16,70.8)
 rod(alloy,1.09,[17,1,58],[18,.3,64],[20,-.03,70])
 disc(p,seal,20,-.03,70.05,.87,.16)
 ring(p,steel,20,-.03,70.18,.94,.12)
 part(steel,-21,6.42,69.72,12.3,5.61,.38,.18)
 plaque(p,-21,6.45,69.95,11.9,5.12,'CJ • 76','#273845','#ffedae')
 return column
}

// Reuse one chassis per vehicle. Only the changed material or accessory is cloned.
const accessories=new Map()
const coatings=[null,mat(0x262c35,.65,.28),mat(0xdcb16a,.73,.29),chrome]
function accessory(parent,type,level,jeep){
 if(!level)return
 const key=[type,level,jeep].join(':')
 if(!accessories.has(key)){
  const g=new T.Group(),width=jeep?.65:.81
  const bar=(m,r,...points)=>tube(g,m,r,points)
  const part=(...args)=>box(g,...args)
  if(type==='front'||type==='rear'){
   const sign=type==='front'?-1:1,z=sign*1.64
   part(alloy,0,-.114,z,width*2,.149,.136,.024)
   part(trim,0,-.155,z+sign*.055,.79,.144,.08,.018)
   for(const s of [-1,1]){
    for(let i=0;i<3;i++)disc(g,steel,s*(width-.07-i*.059),-.111,z+sign*.072,.012,.02,6)
    ring(g,red,s*.455,-.167,z+sign*.109,.052,.014)
   }
   if(level===1){
    const y=sign<0?.36:.02
    bar(trim,.034,[-width*.76,-.08,z],[-width*.65,y,z],[-.29,y+.026,z],[.29,y+.026,z],[width*.65,y,z],[width*.76,-.08,z])
    if(sign<0)for(const s of [-1,1])part(alloy,s*.24,.14,z,.029,.46,.046)
   }else if(sign<0){
    part(trim,0,.006,z,.48,.156,.165,.023)
    for(let i=-8;i<=8;i++)disc(g,steel,i*.014,.028,z-.04,.065,.01,16).rotation.z=PI/2
    part(red,.209,.04,z-.029,.122,.08,.12,.012)
    part(steel,0,-.068,z-.104,.26,.062,.052,.016)
    ring(g,red,.065,-.111,z-.14,.038,.012)
   }else{
    part(steel,0,-.211,z+.116,.078,.068,.21)
    mesh(g,new T.SphereGeometry(.043,16,12),chrome,0,-.167,z+.195)
   }
  }
  if(type==='rails')for(const s of [-1,1]){
   const x=s*(width+.09)
   bar(alloy,.031,[s*.46,-.13,-.4],[x,-.13,-.39],[x,-.13,.34],[s*.46,-.13,.4])
   if(level===2){
    part(trim,x,-.113,0,.19,.058,.804,.021)
    for(let i=-6;i<=6;i++)part(steel,x,-.081,i*.053,.134,.008,.022)
   }
  }
  if(type==='lights'){
   const y=jeep?.084:.143,z=-1.59
   part(trim,0,y-.09,z,.64,.051,.093,.014)
   if(level===1)for(const s of [-1,1]){
    disc(g,trim,s*.184,y,z,.117,.097)
    disc(g,led,s*.184,y,z-.055,.089,.023)
    ring(g,chrome,s*.184,y,z-.07,.093,.008)
   }
   if(level===2){
    part(trim,0,y,z,.857,.154,.095,.023)
    for(let j=0;j<2;j++)for(let i=-7;i<=7;i++)part(led,i*.053,y+j*.053-.026,z-.05,.039,.037,.011)
   }
  }
  if(type==='cargo'){
   const y=jeep?.53:1.37,z=jeep?.893:.4
   if(jeep)part(alloy,0,.393,z,1.14,.06,.632,.026)
   part(trim,0,y,z,.973,.237,.54,.045)
   part(alloy,0,y+.125,z,.991,.047,.561,.018)
   for(const x of [-.32,.32])part(steel,x,y+.078,z+.274,.073,.114,.014,.006)
   if(level===2){
    part(red,-.268,y+.254,z,.41,.203,.494,.04)
    part(alloy,.22,y+.254,z,.462,.211,.507,.046)
    for(const x of [-.31,.32])part(bronze,x,y+.254,z,.041,.233,.518,.014)
   }
  }
  if(type==='skid')skidPlate(g,level)
  if(type==='ballast'){
   disc(g,bronze,0,0,.234,.067+.017*level,.059,12)
   disc(g,trim,0,0,.271,.045,.029,8)
  }
  if(type==='rim'){
   ring(g,level===2?bronze:chrome,0,0,.205,.216,.013)
   for(let i=0;i<12;i++){
    const a=i*tau/12
    if(level===2)disc(g,steel,.216*sin(a),.216*cos(a),.222,.009,.016,6)
    else box(g,alloy,.133*sin(a),.133*cos(a),.209,.022,.138,.019).rotation.z=-a
   }
  }
  accessories.set(key,bake(g))
 }
 const copy=accessories.get(key).clone();parent.add(copy)
 return copy
}
// Slotted belly plate: protects the gearbox and still shows it.
function skidPlate(g,level){
 const w=.31,l=level===1?.36:.52,plate=new T.Shape()
 plate.moveTo(-w,-l);plate.lineTo(w,-l);plate.lineTo(w,l);plate.lineTo(-w,l);plate.closePath()
 for(const x of [-.2,-.067,.067,.2])for(const z of level===1?[-.17,.17]:[-.33,0,.33]){
  const slot=new T.Path()
  slot.absarc(x,z+.08,.032,0,PI,false);slot.absarc(x,z-.08,.032,PI,tau,false);slot.closePath()
  plate.holes.push(slot)
 }
 const m=level===1?steel:alloy,y=-.262-level*.025
 panel(g,m,plate,.018,.004).rotation.x=-PI/2
 g.children.at(-1).position.y=y
 for(const s of [-1,1]){
  box(g,m,0,y+.052,s*(l+.055),w*2,.016,.17,.004).rotation.x=-s*.62
  for(const z of [-l*.7,l*.7]){box(g,m,s*(w-.02),y+.09,z,.03,.17,.09,.006);disc(g,steel,s*(w-.02),y-.004,z,.017,.012,6).rotation.x=0}
 }
}
export function fitVehicle(rig,model){
 if(rig.fit)return rig.fit(model)
 const {pick,base}=model
 if(!pick)return
 rig.model=model
 rig.paint.color.setHex(palette[pick.paint]??rig.factory)
 rig.paint.roughness=[base.body==='jeep'?.205:.29,.68,.145][pick.finish]
 rig.paint.clearcoat=[1,.12,1][pick.finish]
 rig.paint.clearcoatRoughness=[base.body==='jeep'?.078:.115,.62,.025][pick.finish]
 rig.cabin.color.setHex([rig.cabinStock,0xa5683e,0x778897][pick.trim])
 rig.tint.color.setHex([rig.tintStock,0x18191b,0x2281bd][pick.glass])
 rig.extras.clear()
 for(const key of ['front','rear','rails','lights','cargo','skid'])accessory(rig.extras,key,pick[key],base.body==='jeep')
 if(hasDriveline(base))fitDriveline(rig,model)
 rig.wheels.forEach(({mount,tire,parts},i)=>{
  const [x,z]=model.corners[i]
  mount.position.set(x,mount.position.y,z)
  parts.clear()
  const stock=tire.children[0]
  stock.visible=!pick.tire
  const shape=pick.tire===1?summit:pick.tire===2?cj5:base
  const rolling=stock.visible?stock:wheel(parts,shape)
  rolling.rotation.y=Math.sign(x)*PI/2
  rolling.scale.copy(rig.wheelScale[shape.id]).multiply(new V(model.radius/shape.radius,model.radius/shape.radius,model.width/shape.width))
  rolling.children.forEach(o=>{
    o.userData.factoryMaterial??=o.material
    const m=o.userData.factoryMaterial
    o.material=[ivory,alloy,bronze,chrome].includes(m)?coatings[pick.wheel]||m:m
  })
  for(const part of ['rim','ballast']){
   const rim=accessory(parts,part,pick[part],base.body==='jeep')
   if(!rim)continue
   rim.rotation.y=rolling.rotation.y
   rim.scale.set(model.radius/.44,model.radius/.44,model.width/.38)
  }
 })
}

// SCX30 K10, drawn in the same millimeter coordinate system as its shell.
function magWheel(){
 const w=new T.Group()
 mesh(w,new T.LatheGeometry([[7,-6],[10,-8],[14,-7.9],[17,-6.8],[17.8,-5],[17.8,5],[17,6.8],[14,7.9],[10,8],[7,6],[7,-6]].map(p=>new T.Vector2(...p)),64),rubber).rotation.x=PI/2
 for(let i=0;i<30;i++){
   const row=group(w);row.rotation.z=i*tau/30
   for(const s of [-1,1]){
     const long=(i+(s+1)/2)%2
     box(row,tread,s*.6,18.1,s*(long?2.2:3.1),2.45,1.8,long?5.8:3.8,.24).rotation.y=-s*.41
     box(row,tread,0,17.4,s*6,2.9,1.5,3.2,.28).rotation.x=s*.42
     box(row,rubber,0,15.6,s*7.55,2.1,long?3.7:2,.86,.19)
   }
 }
 for(const r of [8.7,9.15,13.3])ring(w,rubber,0,0,7.94,r,.17)
 disc(w,alloy,0,0,0,7.95,13,48)
 disc(w,chrome,0,0,6.58,7.72,.5,64)
 ring(w,chrome,0,0,7.25,7.53,.59)
 ring(w,steel,0,0,6.97,6.81,.19)
 for(let i=0;i<5;i++){
   const spoke=group(w);spoke.rotation.z=i*tau/5
   box(spoke,seal,0,5.3,6.89,4.45,2.3,.45,.22)
   ring(spoke,chrome,0,5.3,7.09,1.12,.13,24).scale.x=1.96
 }
 for(let i=0;i<6;i++)disc(w,steel,3*cos(i*PI/3),3*sin(i*PI/3),7.3,.51,1.2,6)
 disc(w,chrome,0,0,7.4,2.38,1.8)
 disc(w,seal,0,0,8.32,1.86,.3,6)
 return bake(w)
}
function pickup(b,model,paint,lamp){
 const p=group(b);p.scale.setScalar(model.mm)
 const amber=mat(0xee6818,.3,.22),bright=mat(0xe7ebf0,.72,.19),liner=mat(0x1c2127,.12,.71)
 const rod=(m,r,...points)=>tube(p,m,r,points)
 // Sweep the shoulder, crease, sill and rolled lips along the two cutouts.
 for(const s of [-1,1]){
   const rows=[],lip=[]
   for(let j=0;j<=312;j++){
     const z=-74+j*.5,d=Math.abs(Math.abs(z)-49.5)
     const bottom=31+17*Math.sqrt(Math.max(0,1-(d/18.4)**2))
     const flare=Math.max(0,1-d/21)
     const f=(x,y)=>[s*x,y,z]
     rows.push([f(27,bottom),f(29.5+flare,bottom),f(30.2+flare,bottom+.65),
       f(30.6+flare,Math.max(bottom+1,39)),f(30.15,Math.max(bottom+1.3,40)),
       f(30.65,51.5),f(30.85,52),f(30.4,52.7),f(29,54.4),f(28.7,56),f(26.9,56),f(26.9,bottom)])
     if(d<19)lip.push(f(30.26+flare,bottom+.38))
   }
   const pos=[],uv=[],indices=[]
   rows.forEach((row,i)=>row.forEach((v,j)=>{
     pos.push(...v);uv.push(i/312,j/11)
     const k=i*12+j
     if(i&&j)indices.push(...(s>0?[k-13,k-12,k,k-13,k,k-1]:[k-13,k,k-12,k-13,k-1,k]))
   }))
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(indices);g.computeVertexNormals();mesh(p,g,paint)
   for(const end of [-1,1])tube(p,paint,.5,lip.filter(v=>v[2]*end>0))
   for(const z of [-25,9.5,13])rod(trim,.13,[s*30,31,z],[s*30.45,42,z],[s*30.9,52,z],[s*29,55,z])
   const side=group(p,s*30.72,0,0);side.rotation.y=s*PI/2
   box(side,chrome,-s*3,52.4,.2,6.6,1.05,.72,.3)
   box(side,seal,-s*3,52.45,.59,4.9,.46,.15)
   plaque(side,s*20,51.8,.33,10,2.05,'SCX30','#252c32','#eeeeee')
   plaque(side,s*32,47,.29,5.5,1.8,'V8','#c1c6cc','#19222a')
   for(const z of [-69,77]){
     box(side,chrome,-s*z,46,0,5.3,2.7,.53,.25)
     box(side,z<0?amber:red,-s*z,46,.34,4.7,2.05,.35,.16)
   }
   rod(chrome,.55,[s*28,55,-18],[s*34,58,-20])
   box(p,chrome,s*34,59,-20,5.5,3.5,1.8,.65)
   box(p,steel,s*34,59,-19,4.9,2.9,.2)
 }
 // Hood crown, cowl and narrow vent windows on a tapered cab.
 box(p,paint,0,52,-47,58,7.7,54,1.45)
 box(p,paint,0,55.4,-46,31,1.55,53,.73)
 box(p,paint,0,43,-7,55,23,38,1.6)
 box(p,paint,0,64,10,53,19,3,1.25)
 box(p,paint,0,73.34,-3,49.6,3.32,28,1.65)
 box(p,glass,0,64.35,-20.5,48,21,1.3,.6).rotation.x=.586
 box(p,seal,0,64.5,11.54,45.5,14.4,.74,.36)
 box(p,glass,0,64.5,11.93,44.4,13.45,.46,.22)
 for(const s of [-1,1]){
   const side=group(p,s*27,55,0);side.rotation.z=s*.181
   const path=new T.Shape()
   path.moveTo(26,0);path.lineTo(15,16);path.quadraticCurveTo(14,17,12,17)
   path.lineTo(-6,17);path.quadraticCurveTo(-8,17,-8,15);path.lineTo(-8,0);path.closePath()
   panel(side,glass,path,.6,.18).rotation.y=PI/2
   rod(paint,1.4,[s*27.6,55,-26.5],[s*24,72.4,-15.7])
   rod(paint,1.65,[s*27.6,55,9],[s*23.6,72.4,8.3])
   rod(chrome,.29,[s*27.85,55,-18],[s*25.5,67,-15.2])
   rod(bright,.19,[s*27.9,55,-25],[s*27.9,55,8])
   rod(trim,.4,[s*23,56,-26],[s*4,56.3,-25])
 }
 box(p,liner,0,47.4,-47,55,1.4,52,.5)
 // Bed liner with raised wheel tubs and twin tubular sport bars.
 box(p,liner,0,42,47,55,3,68,.8)
 for(let x=-24;x<=24;x+=2)box(p,trim,x,43.6,47,1,.82,67,.4)
 box(p,liner,0,49,13,55,13,2,.65)
 for(const s of [-1,1]){
   box(p,liner,s*26.6,49,47,1.4,13,68,.48)
   box(p,liner,s*22,45,49.5,12,10,34,3)
   rod(chrome,1.35,[s*21,74,17],[s*25.5,56,44])
   box(p,chrome,s*26,56,44,5.5,1,6,.45)
 }
 for(const z of [15,18.3])rod(chrome,1.27,[-23,55,z],[-22,71,z],[-21,73,z],[-18,73.7,z],[0,73.7,z],[18,73.7,z],[21,73,z],[22,71,z],[23,55,z])
 box(p,paint,0,44.6,81,59,22,3,1)
 box(p,paint,0,45,82.5,53,15,1.25,.6)
 box(p,paint,0,54.3,82.45,54,1.55,1,.48)
 // Raised, body-colored tailgate lettering.
 const glyphs={C:[7,4,4,4,7],H:[5,5,7,5,5],E:[7,4,7,4,7],V:[5,5,5,5,2],R:[6,5,6,5,5],O:[7,5,5,5,7],L:[4,4,4,4,7],T:[7,2,2,2,2]}
 Array.from('CHEVROLET').forEach((letter,i)=>glyphs[letter].forEach((bits,j)=>{
   for(let k=0;k<3;k++)if(bits&(4>>k))box(p,paint,4.82*(i-4)+1.12*(k-1),44.7+1.35*(2-j),83.19,1.12,1.35,.42,.055)
 }))
 box(p,bright,0,43,-73.4,59.7,16.7,2.4,1)
 box(p,trim,0,43,-74.65,56.8,14.5,.7,.33)
 for(let i=-4;i<=4;i++)box(p,steel,0,43+i*1.34,-75.11,41,.35,.4)
 box(p,bright,0,43,-75.45,45,4.2,1,.4)
 plaque(p,0,43,-76,28,3.78,'C H E V R O L E T','#ced1d5','#222329').rotation.y=PI
 box(p,paint,0,52,-74,58,4.8,1.7,.8)
 box(p,chrome,0,52,-75,6.8,2.25,.65,.25)
 box(p,chrome,0,52,-75,3.1,3.4,.7,.25)
 const blue=mat(0x146db4)
 box(p,blue,0,52,-75.4,6,1.5,.3)
 box(p,blue,0,52,-75.4,2.5,2.7,.3)
 for(const s of [-1,1]){
   const x=s*23
   box(p,chrome,x,43,-75,11,14.3,1.3,.56)
   ring(p,steel,x,44,-75.9,4.68,.74)
   disc(p,led,x,44,-76,4,.6)
   for(let k=-3;k<=3;k++)box(p,bright,x+k,44,-76.34,.14,2*Math.sqrt(16-k*k),.09)
   box(p,amber,x,37.6,-75.76,7,1.5,.65,.3)
   box(p,chrome,s*28.1,44,82.7,3.9,15,1.9,.89)
   box(p,lamp,s*28.1,43,83.62,3.05,10.8,.92,.42)
   box(p,bright,s*28.1,49.5,83.61,3,2,.65,.3)
   for(const y of [39,46.8])box(p,red,s*28.1,y,84.12,3.08,.4,.16)
 }
 for(const z of [-74.5,82.4])box(p,bright,0,33,z,62,5.1,4,1.15)
 box(p,trim,0,30.8,83,6.2,3.6,2.4,.5)
 box(p,seal,0,31,84.25,3.4,2.5,.5)
}
const builders={expedition,jeep,k10:pickup}
const presets=new Map()
function jeepLeaf(parent,x,z){
 const anchor=-.205,half=.43,geometry=new T.BufferGeometry(),positions=[],indices=[]
 for(let layer=0;layer<3;layer++)for(let j=0;j<=24;j++){
  for(let k=0;k<4;k++)positions.push(0,0,0)
  const n=(layer*25+j)*4
  if(j<24)for(let k=0;k<4;k++){
   const next=(k+1)%4
   indices.push(n+k,n+4+k,n+next,n+next,n+4+k,n+4+next)
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices)
 const leaf=mesh(parent,geometry,trim)
 const hardware=group(parent)
 for(const end of [-1,1]){
  // Hanger plates connect the spring eye directly to the longitudinal frame.
  for(const side of [-1,1])box(hardware,alloy,x+side*.038,-.17,z+end*half,.018,.13,.075,.008)
  const eye=ring(hardware,steel,x,anchor,z+end*half,.026,.008,16);eye.rotation.y=PI/2
  const bolt=disc(hardware,steel,x,anchor,z+end*half,.011,.10,8);bolt.rotation.set(0,0,PI/2)
 }
 bake(hardware)
 const clampParts=group(parent,x,0,z)
 box(clampParts,alloy,0,-.105,0,.12,.023,.14)
 for(const end of [-1,1])for(const side of [-1,1]){
  box(clampParts,steel,side*.047,-.045,end*.051,.012,.14,.012)
  box(clampParts,steel,side*.047,-.12,end*.051,.025,.012,.025)
 }
 bake(clampParts)
 function update(hub,tilt=0){
  const a=geometry.attributes.position
  for(let layer=0;layer<3;layer++)for(let j=0;j<=24;j++){
   const t=(j/12-1)*(1-layer*.18),y=anchor+(hub-.084-anchor)*(1-t*t)-layer*.014
   for(let k=0;k<4;k++)a.setXYZ((layer*25+j)*4+k,x+(k<2?-.027:.027),y+(k%3===0?-.006:.006),z+t*half)
  }
  a.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()
  clampParts.position.y=hub;clampParts.rotation.z=tilt
 }
 update(-.19)
 return {update,leaf,anchor,x,z,half}
}
export function buildVehicle(scene,config,color=config.color){
 if(config.body==='racer')return apex(scene,config)
 if(config.body==='midget')return buildMidget(scene,config)
 if(config.body==='gymkhana')return buildGymkhana(scene,config)
 const model=config.base??config
 const p=group(scene),wheels=[]
 const key=model.id+':'+color
 if(!presets.has(key)){
  const body=new T.Group()
  const paint=new T.MeshPhysicalMaterial({color,clearcoat:1,clearcoatRoughness:.06,roughness:.36,metalness:.24})
  const lamp=new T.MeshBasicMaterial({color:0xff351a})
  const controls=builders[model.body](body,model,paint,lamp)
    bake(body)
  if(controls)body.add(controls)
  presets.set(key,{body,lamp,paint})
 }
 const preset=presets.get(key),b=preset.body.clone()
 const lamp=preset.lamp.clone(),paint=preset.paint.clone()
 paint.onBeforeCompile=preset.paint.onBeforeCompile
 const cabinBase=model.body==='jeep'?vinyl:trim,glassBase=model.body==='jeep'?lensGlass:glass
 const cabin=cabinBase.clone(),tint=glassBase.clone()
 tint.onBeforeCompile=glassBase.onBeforeCompile
 b.traverse(o=>{
  if(o.material===cabinBase)o.material=cabin
  if(o.material===glassBase)o.material=tint
  if(o.material===preset.paint)o.material=paint
  if(o.material===preset.lamp)o.material=lamp
 })
 p.add(b);b.position.y=model.offset
 const whip=model.body==='k10'?rcAntenna(p,-27.8*model.mm,27*model.mm,74*model.mm,paint):rcAntenna(p,model.body==='jeep'?-.60:-.669,model.offset+(model.body==='jeep'?.57:.52),model.body==='jeep'?1.34:1.43,paint)
 for(const [x,z] of model.corners){
  const mount=group(p,x,0,z),tire=group(mount)
  wheel(tire,model).rotation.y=Math.sign(x)*PI/2
  const leaf=model.body==='jeep'?jeepLeaf(p,x*.56,z):null
  wheels.push({mount,tire,leaf,parts:group(tire)})
 }
 const rig={model,p,b,wheels,lamp,paint,cabin,tint,whip,cabinStock:cabin.color.getHex(),tintStock:tint.color.getHex(),extras:group(p),factory:paint.color.getHex(),
  wheelScale:{'scx30-k10':new V().setScalar(model.mm??1),[summit.id]:new V(1,1,1),[cj5.id]:new V(cj5.radius/14,cj5.radius/14,cj5.width/7.5)},
  handwheel:b.getObjectByName('handwheel')}
 fitVehicle(rig,config)
 return rig
}
const rolled=[0,0]
export function pose(car,position,rotation,steer,spin,lengths,blend=1){
 if(car.whip)car.whip.rotation.z=steer*.42+.034*sin(performance.now()*.014)
 if(car.handwheel)car.handwheel.rotation.z=steer*8
 car.p.position.lerp(position,blend)
 car.p.quaternion.slerp(rotation,blend)
 rolled[0]=rolled[1]=0
 car.wheels.forEach(({mount,tire},i)=>{
   const hub=mount.position
   hub.y+=(-lengths[i]-hub.y)*blend
   mount.rotation.y=steerAngle(steer,hub.x,hub.z,car.model)
   const angle=Array.isArray(spin)?spin[i]:spin
   const turn=Math.atan2(sin(angle-tire.rotation.x),cos(angle-tire.rotation.x))*blend
   tire.rotation.x+=turn
   rolled[i%2]+=turn/2
 })
 if(!car.driveline)return
 moveDriveline(car.driveline,car.wheels,steer,rolled)
 // Leaf springs follow the axle at their own perches, not at the wheels.
 car.wheels.forEach(({mount,leaf},i)=>{
   if(!leaf)return
   const across=car.wheels[(i+2)%4].mount.position,hub=mount.position
   const share=(leaf.x-hub.x)/(across.x-hub.x)
   leaf.update(hub.y+(across.y-hub.y)*share,mount.rotation.z)
 })
}

// Apex 27. Loft transverse sections through the wheel arches, hood and fastback.
function apex(scene,model){
 const p=group(scene),body=group(p),wheels=[]
 const paint=new T.MeshPhysicalMaterial({color:model.color,metalness:.38,roughness:.27,clearcoat:1,clearcoatRoughness:.04})
 const lamp=new T.MeshBasicMaterial({color:0xff240d}),rim=mat(0xede6cb,.68,.22),tint=glass.clone()
 const cream=mat(0xfff2d5),accent=mat(0xff5016),ink=mat(0x0c1c32)
 const badge=mat(0xffffff,.05,.38,{map:texture(512,256,c=>{
   c.fillStyle='#0c1c32';c.fillRect(0,0,512,256)
   c.fillStyle='#ff521c';c.fillRect(0,0,52,256)
   c.fillStyle='#fff3db';c.font='italic 1000 250px sans-serif';c.textAlign='center';c.fillText('27',273,217)
 })})
 function skin(material,rows){
   const g=new T.BufferGeometry(),xyz=[],uv=[],ix=[],n=rows[0].length
   rows.forEach((row,i)=>row.forEach(([x,y,z],j)=>{
     xyz.push(x,y,z);uv.push(j/(n-1),i/(rows.length-1))
     const k=i*n+j
     if(i&&j)ix.push(k-n-1,k-1,k,k-n-1,k,k-n)
   }))
   g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   material.side=T.DoubleSide;mesh(body,g,material)
 }
 const sections=[],stripe=[],edge=[]
 for(let i=0;i<=128;i++){
   const z=(i-64)*1.13/64,u=Math.abs(z),d=Math.abs(u-.73)
   const arch=d<.277?-.077+Math.sqrt(.277**2-d*d):-.153
   const w=.566+.04*Math.exp(-d*d*20)-.068*Math.max(0,u-.94)/.19
   const y=.222+.036*z-.088*Math.max(0,-z-.8)/.33
   const h=Math.max(y,arch+.04)
   const row=[[w,arch,z],[w+.006,h-.044,z],[w-.018,h-.012,z],[w-.08,h,z],[.34,y+.01,z],[.19,y+.018,z]]
   sections.push([...row.map(([x,y,z])=>[-x,y,z]),[0,y+.018,z],...row.reverse()])
   stripe.push([[-.115,y+.021,z],[.046,y+.021,z]])
   edge.push([[.069,y+.021,z],[.115,y+.021,z]])
 }
 skin(paint,sections);skin(cream,stripe);skin(accent,edge)
 const roof=[[-.54,.44,.205],[-.44,.425,.294],[-.16,.37,.471],[-.075,.365,.497],[.28,.356,.496],[.39,.36,.47],[.79,.46,.25]]
 skin(tint,roof.map(([z,w,h])=>[[-w,.198,z],[-w+.029,h-.05,z],[-w+.055,h-.013,z],[0,h,z],[w-.055,h-.013,z],[w-.029,h-.05,z],[w,.198,z]]))
 box(body,paint,0,.491,.104,.681,.037,.475,.018)
 box(body,cream,-.034,.511,.104,.16,.007,.445)
 box(body,accent,.092,.511,.104,.045,.007,.445)
 box(body,ink,0,-.099,0,.91,.107,2.27,.035)
 box(body,paint,0,-.022,-1.106,1.05,.276,.134,.062)
 box(body,paint,0,.038,1.097,1.07,.425,.136,.06)
 box(body,ink,0,.079,1.156,.966,.173,.028,.012)
 box(body,ink,0,-.033,-1.174,.57,.133,.02,.01)
 box(body,trim,0,-.142,-1.09,1.13,.04,.25,.016)
 box(body,accent,0,-.136,-1.214,.83,.017,.015)
 for(let j=-5;j<=5;j++)box(body,alloy,j*.046,-.03,-1.186,.009,.113,.012)
 for(const s of [-1,1]){
   const x=s*.574
   tube(body,paint,.022,roof.map(([z,w,h])=>[s*(w-.042),h-.011,z]))
   tube(body,ink,.021,[[s*.405,.22,.192],[s*.32,.482,.184]])
   box(body,ink,x,-.126,0,.073,.078,.91,.026)
   box(body,accent,x*1.07,-.128,0,.01,.027,.84)
   mesh(body,new T.PlaneGeometry(.49,.245),badge,s*.58,.028,0).rotation.y=s*PI/2
   box(body,ink,s*.458,.296,-.301,.168,.063,.092,.03)
   box(body,steel,s*.48,.296,-.254,.107,.038,.01)
   box(body,ink,s*.394,.028,-1.162,.196,.09,.029,.014)
   box(body,led,s*.394,.044,-1.178,.164,.027,.009)
   for(let j=0;j<2;j++){
     disc(body,seal,s*(.294+.122*j),.082,1.178,.059,.026)
     ring(body,lamp,s*(.294+.122*j),.082,1.192,.04,.009)
   }
   disc(body,steel,s*.33,-.101,1.173,.047,.107)
   disc(body,seal,s*.33,-.101,1.229,.036,.006)
   box(body,ink,s*.324,.337,1.014,.035,.218,.088).rotation.x=.29
   box(body,accent,s*.601,.438,1.059,.025,.109,.246,.01)
   for(let j=0;j<4;j++)box(body,ink,s*.27,.215+j*.005,-.831+.052*j,.155,.02,.022)
 }
 box(body,ink,0,.442,1.045,1.205,.045,.212,.016).rotation.x=-.12
 box(body,cream,0,.469,1.14,1.18,.013,.02)
 bake(body)
 const whip=rcAntenna(p,.226,.26,.838,accent)
 for(const [x,z] of model.corners){
   const mount=group(p,x,-.1,z),tire=group(mount),s=Math.sign(x)
   const discX=(m,offset,r,d)=>{const a=disc(tire,m,s*offset,0,0,r,d,48);a.rotation.set(0,0,PI/2)}
   discX(rubber,0,.219,.163)
   for(const dx of [-.068,.068])ring(tire,tread,dx,0,0,.197,.026).rotation.y=PI/2
   discX(ink,.084,.158,.013)
   ring(tire,rim,s*.093,0,0,.145,.009).rotation.y=PI/2
   for(let j=0;j<8;j++){
     const a=j*PI/4
     box(tire,rim,s*.093,.085*cos(a),.085*sin(a),.018,.125,.025,.006).rotation.x=a+.16
   }
   discX(rim,.099,.05,.017);discX(accent,.111,.026,.012)
   bake(tire);wheels.push({mount,tire})
 }
 const rig={p,wheels,lamp,whip,fit(m){
   rig.model=m
   const k=m.pick
   paint.color.setHex(palette[k.paint]??m.color)
   paint.roughness=[.21,.69,.105][k.finish];paint.clearcoat=k.finish===1?.08:1
   rim.color.setHex([0xede6cb,0x454751,0xb99357,0xf6ffff][k.wheel])
   tint.color.setHex([0x233844,0x101116,0x2281bd][k.glass])
   wheels.forEach(({mount,tire},i)=>{
     const [x,z]=m.corners[i];mount.position.set(x,-.1,z)
     tire.scale.set(m.width/.183,m.radius/.223,m.radius/.223)
   })
 }}
 rig.fit(model)
 return rig
}
