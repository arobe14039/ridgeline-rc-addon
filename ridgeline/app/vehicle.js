import {palette,KIT} from './tuning.js'
import {summit,thistlejack,brackenback,classic} from './models.js'
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {steerAngle} from './physics.js'
import {hasDriveline,fitDriveline,moveDriveline} from './driveline.js'
import {buildCrumpet} from './crumpet.js'
import {buildThistlejack,bajaWheel,seatBlack,beadlock} from './thistlejack.js'
import {buildBrackenback,trailWheel,rimGray,smoke} from './brackenback.js'
import {buildWhirligust} from './whirligust.js'
import {buildTussock} from './tussock.js'
import {buildNettlewasp} from './nettlewasp.js'
import {buildTallOrder} from './tallorder.js'
import {buildSkitter} from './skitter.js'
import {buildComet} from './claycomet.js'
import {buildCragjack} from './cragjack.js'
import {buildBaron} from './dustbaron.js'
import {buildFernowl} from './fernowl.js'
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
 if(!w&&model.body==="furrowby"){w=magWheel();w.scale.setScalar(model.mm);wheelCache.set(model.id,w)}
 if(!w&&model.body==="thistlejack"){w=bajaWheel();w.scale.setScalar(model.mm);wheelCache.set(model.id,w)}
 if(!w&&model.body==="brackenback"){w=trailWheel();w.scale.setScalar(model.mm);wheelCache.set(model.id,w)}
 if(!w&&model===classic){w=steelWheel(model);wheelCache.set(model.id,w)}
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
const contactMap=texture(128,128,c=>{
 const gradient=c.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'#160e09ef');gradient.addColorStop(.43,'#21130fc2');gradient.addColorStop(1,'#21130f00')
 c.fillStyle=gradient;c.fillRect(0,0,128,128)
})
// Conform the contact shadow to the same triangle surface as the tires.
export function contactShadows(scene,car,height){
 const g=new T.PlaneGeometry(car.model.bike?.42:.84,1.04,8,8).rotateX(-PI/2)
 // A bike lists its two wheels twice.
 const wheels=[...new Set(car.wheels)],points=wheels.map(()=>mesh(scene,g.clone(),new T.MeshBasicMaterial({
  map:contactMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
 })))
 for(const a of points)a.castShadow=false
 const v=new V()
 // `size` is for a car that is drawn smaller or larger than it is.
 return (size=1)=>{
  wheels.forEach(({mount},i)=>{
   mount.getWorldPosition(v)
   const a=points[i],h=height(v.x,v.z)
   a.material.opacity=Math.max(0,1-Math.max(0,v.y-h-car.model.radius)*3)*.93
   const pos=a.geometry.attributes.position
   a.position.set(v.x,h,v.z);a.scale.set(size,1,size)
   for(let j=0;j<pos.count;j++)pos.setY(j,height(v.x+pos.getX(j),v.z+pos.getZ(j))-h+.012)
   pos.needsUpdate=true
  })
 }
}
// Narrow all-terrain tire on a pressed steel wheel, for the Trail runner option.
const ivory=mat(0xbcb9a7,.52,.26),chrome=mat(0xbabdc1,.94,.17)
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
// Reuse one chassis per vehicle. Only the changed material or accessory is cloned.
const accessories=new Map()
const coatings=[null,mat(0x262c35,.65,.28),mat(0xdcb16a,.73,.29),chrome]
// `body` is set for the Thistlejack and the Brackenback, whose parts sit elsewhere.
function accessory(parent,type,level,body){
 if(!level)return
 const key=[type,level,body].join(':')
 if(!accessories.has(key)){
  const thistlejack=body==='thistlejack',brackenback=body==='brackenback',g=new T.Group(),width=body?.65:.81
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
   // On the Thistlejack the bar bolts to the windshield frame, clear of its lamps. On
   // the Brackenback it stands on the roof rack, and the spots on the stinger.
   const roof=level===2,[y,z]=thistlejack?roof?[.955,-.03]:[.235,-1.42]:brackenback?roof?[.9,-.266]:[.375,-1.43]:[.143,-1.59]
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
   const y=thistlejack?.38:brackenback?.98:1.37,z=.4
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
  // Load bed behind the Thistlejack's rear bench, or the Brackenback's roof cases.
  if(body&&type==='cargo'){g.scale.z=.64;g.position.z=thistlejack?.99:.4}
  // Both bumpers sit higher and closer in than on other trucks. The Brackenback's rear
  // one stays below the spare wheel.
  const shift=thistlejack?{front:[.125,.13],rear:[.125,-.02]}[type]:brackenback?{front:[.13,.15],rear:[-.06,-.22]}[type]:null
  if(shift)for(const o of g.children){o.position.y+=shift[0];o.position.z+=shift[1]}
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
 const fit=['thistlejack','brackenback'].includes(base.body)?base.body:'',glossy=!!fit
 rig.paint.color.setHex(palette[pick.paint]??rig.factory)
 rig.paint.roughness=[glossy?.205:.29,.68,.145][pick.finish]
 rig.paint.clearcoat=[1,.12,1][pick.finish]
 rig.paint.clearcoatRoughness=[glossy?.078:.115,.62,.025][pick.finish]
 rig.cabin.color.setHex([rig.cabinStock,0xa5683e,0x778897][pick.trim])
 rig.tint.color.setHex([rig.tintStock,0x18191b,0x2281bd][pick.glass])
 rig.extras.clear()
 for(const key of ['front','rear','rails','lights','cargo','skid'])if(!(['front','rear'].includes(key)&&pick[key]>=KIT))accessory(rig.extras,key,pick[key],fit)
 if(hasDriveline(base))fitDriveline(rig,model)
 // Race wheels replace the whole wheel: see fitKit in racekit.js.
 const raced=pick.rim>=KIT,tread=raced?0:pick.tire
 rig.wheels.forEach(({mount,tire,parts},i)=>{
  const [x,z]=model.corners[i]
  mount.position.set(x,mount.position.y,z)
  parts.clear()
  const stock=tire.children[0]
  stock.visible=!tread
  const shape=tread===1?summit:tread===2?classic:base
  const rolling=stock.visible?stock:wheel(parts,shape)
  rolling.rotation.y=Math.sign(x)*PI/2
  // A race wheel stays on in place of these.
  if(rig.race?.now[1])stock.visible=false
  rolling.scale.copy(rig.wheelScale[shape.id]).multiply(new V(model.radius/shape.radius,model.radius/shape.radius,model.width/shape.width))
  rolling.children.forEach(o=>{
    o.userData.factoryMaterial??=o.material
    const m=o.userData.factoryMaterial
    o.material=[ivory,alloy,bronze,chrome,beadlock,rimGray].includes(m)?coatings[pick.wheel]||m:m
  })
  for(const part of ['rim','ballast']){
   if(raced)break
   const rim=accessory(parts,part,pick[part],fit)
   if(!rim)continue
   rim.rotation.y=rolling.rotation.y
   rim.scale.set(model.radius/.44,model.radius/.44,model.width/.38)
  }
 })
}

// The Furrowby, our own farm pickup with a narrow bed between round rear fenders, drawn in the same millimeter
// coordinate system as its shell.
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
const liner=mat(0x101014,0,.9)
function pickup(b,model,paint,lamp){
 const p=group(b);p.scale.setScalar(model.mm)
 const amber=mat(0xee6818,.3,.22),bright=mat(0xe7ebf0,.72,.19),liner=mat(0x1c2127,.12,.71)
 const rod=(m,r,...points)=>tube(p,m,r,points)
 const brown=mat(0x4a2c1c,.05,.38)
 // Behind the cab the bed is narrow, and a round fender swells out over the wheel.
 const waist=z=>z<14.2?0:4.8*Math.min(1,Math.max(0,(Math.abs(z-49.5)-17)/7))**1.6
 // Sweep the rounded shoulder, sill and rolled lips along the two cutouts.
 for(const s of [-1,1]){
   const rows=[],lip=[]
   for(let j=0;j<=312;j++){
     const z=-74+j*.5,d=Math.abs(Math.abs(z)-49.5)
     const bottom=31+17*Math.sqrt(Math.max(0,1-(d/18.4)**2))
     const flare=Math.max(0,1-d/21)
     const drop=z<14.2?0:7*Math.min(1,Math.max(0,1-waist(z)/4.8))
     const f=(x,y)=>[s*(x-waist(z)),y,z]
     rows.push([f(27,bottom),f(29.5+flare,bottom),f(30.2+flare,bottom+.65),
       f(30.9+flare,Math.max(bottom+1,38)),f(31.2+flare*.7,Math.max(bottom+1.3,43)),
       f(31+flare*.4,49.4-drop*.1),f(30.2-drop*.12,52.6-drop*.12),f(28.8-drop*.3,54.6),f(28-drop*.2,55.6),f(27.4-drop*.1,56),f(26.4,56),f(26.4,bottom)])
     if(d<19)lip.push(f(30.5+flare,bottom+.38))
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
   for(const z of [-25,9.5])rod(trim,.13,[s*30.4,31,z],[s*31.2,42,z],[s*31.05,49.4,z],[s*29,55,z])
   // Running board from the door to the rear fender, with ribs.
   box(p,trim,s*28,32.2,3,8,1.6,50,.6);for(let i=0;i<9;i++)box(p,steel,s*29,33.1,-19+i*5.4,5,.3,1.2,.1)
   const side=group(p,s*31.1,0,0);side.rotation.y=s*PI/2
   box(side,chrome,-s*3,50.4,.2,6.6,1.05,.72,.3)
   box(side,seal,-s*3,50.45,.59,4.9,.46,.15)
   plaque(side,s*20,47,.33,9,2.05,'4 X 4','#252c32','#eeeeee')
   box(side,amber,s*69,46,.2,4.2,1.8,.6,.3)
   rod(chrome,.55,[s*28,55,-18],[s*34,58,-20])
   box(p,chrome,s*34,59,-20,5.5,3.5,1.8,.65)
   box(p,steel,s*34,59,-19,4.9,2.9,.2)
 }
 // Hood crown, cowl and narrow vent windows on a tapered cab.
 box(p,paint,0,52,-47,58,7.7,54,1.45)
 box(p,paint,0,55.6,-46,14,2.2,53,1.05);box(p,chrome,0,56.9,-46,1.1,.7,50,.3)
 box(p,paint,0,43,-7,55,23,38,1.6)
 box(p,paint,0,64,10,53,19,3,1.25)
 box(p,brown,0,73.4,-2.6,50.4,3.6,28,1.75);box(p,brown,0,75,-2,42,1.8,22,.85)
 // Sun visor over the windshield.
 box(p,brown,0,73,-18.6,49,1,7,.45).rotation.x=-.2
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
 box(p,liner,0,42,47,46,3,68,.8)
 for(let x=-20;x<=20;x+=2)box(p,trim,x,43.6,47,1,.82,67,.4)
 box(p,liner,0,49,15.2,46,13,2,.65)
 for(const s of [-1,1]){
   box(p,liner,s*21.7,49,47,1.4,13,66,.48)
   box(p,liner,s*19,45,49.5,7,8,30,2.4)
   rod(chrome,1.35,[s*19,74,18],[s*20.4,45,46])
   box(p,chrome,s*20.4,44.6,46,4,1,6,.45)
 }
 rod(chrome,1.27,[-19.6,45,18.4],[-19.6,71,18.4],[-18.8,73,18.4],[-16.4,73.7,18.4],[0,73.7,18.4],[16.4,73.7,18.4],[18.8,73,18.4],[19.6,71,18.4],[19.6,45,18.4])
 box(p,paint,0,44.6,81,50,22,3,1)
 box(p,paint,0,45,82.5,43,14,1.25,.6)
 box(p,paint,0,54.3,82.45,44,1.55,1,.48)
 // Raised, body-colored tailgate lettering.
 const glyphs={F:[7,4,7,4,4],U:[5,5,5,5,7],R:[6,5,6,5,5],O:[7,5,5,5,7],W:[5,5,7,7,5],B:[6,5,6,5,6],Y:[5,5,2,2,2]}
 Array.from('FURROWBY').forEach((letter,i)=>glyphs[letter].forEach((bits,j)=>{
   for(let k=0;k<3;k++)if(bits&(4>>k))box(p,brown,4.6*(i-3.5)+1.12*(k-1),44.7+1.35*(2-j),83.19,1.12,1.35,.42,.055)
 }))
 // Front: a rounded painted face with a low wide mouth, and one tall lamp in
 // each corner under a body-colored frame.
 box(p,paint,0,44.4,-73,60.4,23,4.6,2.2);box(p,paint,0,49.6,-74.4,24,11,3.6,1.7)
 box(p,bright,0,38.4,-75,48,8,1.6,.78);box(p,trim,0,38.4,-75.6,46,6.4,.9,.43)
 for(const y of [36.9,39.9])box(p,bright,0,y,-76,45,1.1,.8,.35)
 for(const x of [-15,-7.5,0,7.5,15])box(p,bright,x,38.4,-75.9,.8,6,.7,.25)
 plaque(p,0,46,-76.4,17,2.6,'F U R R O W B Y','#23282d','#eef1ee').rotation.y=PI
 // Badge: a red barn in a chrome frame.
 for(const [m,k,z] of [[chrome,1,-76.2],[mat(0xb3271e),.76,-76.55]]){
   const barn=new T.Shape([[-2.5,-1.7],[2.5,-1.7],[2.5,.2],[1.7,1.3],[0,2],[-1.7,1.3],[-2.5,.2]].map(([x,y])=>new T.Vector2(x*k,y*k)))
   barn.closePath();panel(p,m,barn,.6,.12).position.set(0,51,z)
 }
 box(p,bright,0,50.35,-77,1.1,1.5,.2,.05)
 for(const s of [-1,1]){
   const x=s*22.2
   box(p,paint,x,47,-74.8,10,15.6,3.4,1.6)
   box(p,chrome,x,47,-76.1,7.6,13.2,1.2,.58);box(p,led,x,48.6,-76.5,6.2,8.6,.9,.42);box(p,amber,x,42.3,-76.5,6.2,2.4,.9,.42)
   for(let k=-2;k<=2;k++)box(p,bright,x+k*1.15,48.6,-76.98,.14,7.6,.09)
   // Round lamps stacked on the corners of the narrow bed.
   for(const [m,y] of [[lamp,49.4],[red,44.4],[amber,39.8]]){disc(p,chrome,s*22.7,y,82.8,2.2,.8,28);disc(p,m,s*22.7,y,83.2,1.75,.7,28)}
 }
 for(const z of [-74.5,82.4])box(p,bright,0,33,z,62,5.1,4,1.15)
 box(p,trim,0,30.8,83,6.2,3.6,2.4,.5)
 box(p,seal,0,31,84.25,3.4,2.5,.5)
}
const builders={thistlejack:buildThistlejack,brackenback:buildBrackenback,furrowby:pickup}
const presets=new Map()
export function buildVehicle(scene,config,color=config.color){
 if(config.body==='racer')return apex(scene,config)
 if(config.body==='crumpet')return buildCrumpet(scene,config)
 if(config.body==='whirligust')return buildWhirligust(scene,config)
 if(config.body==='atv')return buildTussock(scene,config)
 if(config.body==='nettlewasp')return buildNettlewasp(scene,config)
 if(config.body==='buggy')return buildSkitter(scene,config)
 if(config.body==='crag')return buildCragjack(scene,config)
 if(config.body==='desert')return buildBaron(scene,config)
 if(config.body==='sprint')return buildComet(scene,config)
 if(config.body==='formula')return buildFernowl(scene,config)
 if(config.body==='monster')return buildTallOrder(scene,config)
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
 const cabinBase=model.body==='thistlejack'?seatBlack:trim,glassBase=model.body==='thistlejack'?lensGlass:model.body==='brackenback'?smoke:glass
 const cabin=cabinBase.clone(),tint=glassBase.clone()
 tint.onBeforeCompile=glassBase.onBeforeCompile
 b.traverse(o=>{
  if(o.material===cabinBase)o.material=cabin
  if(o.material===glassBase)o.material=tint
  if(o.material===preset.paint)o.material=paint
  if(o.material===preset.lamp)o.material=lamp
 })
 p.add(b);b.position.y=model.offset
 const whip=model.body==='furrowby'?rcAntenna(p,-23*model.mm,27*model.mm,74*model.mm,paint):model.body==='thistlejack'?rcAntenna(p,-27.6*model.mm,model.offset+50*model.mm,74.6*model.mm,paint):rcAntenna(p,27.2*model.mm,model.offset+41*model.mm,-37*model.mm,paint)
 for(const [x,z] of model.corners){
  const mount=group(p,x,0,z),tire=group(mount)
  wheel(tire,model).rotation.y=Math.sign(x)*PI/2
  wheels.push({mount,tire,parts:group(tire)})
 }
 const rig={model,p,b,wheels,lamp,paint,cabin,tint,whip,cabinStock:cabin.color.getHex(),tintStock:tint.color.getHex(),extras:group(p),factory:paint.color.getHex(),
  wheelScale:{'furrowby':new V().setScalar(model.mm??1),[summit.id]:new V(1,1,1),[thistlejack.id]:new V().setScalar(thistlejack.mm),[brackenback.id]:new V().setScalar(brackenback.mm),[classic.id]:new V(classic.radius/14,classic.radius/14,classic.width/7.5)},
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
 if(car.ride)return car.ride(steer,spin,lengths,blend)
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
 car.linkage?.(steer)
 if(!car.driveline)return
 moveDriveline(car.driveline,car.wheels,steer,rolled)
}

// Apex 27. Loft transverse sections through the wheel arches, hood and fastback.
function apex(scene,model){
 const p=group(scene),body=group(p),wing=group(p),wheels=[]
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
   box(wing,ink,s*.324,.337,1.014,.035,.218,.088).rotation.x=.29
   box(wing,accent,s*.601,.438,1.059,.025,.109,.246,.01)
   for(let j=0;j<4;j++)box(body,ink,s*.27,.215+j*.005,-.831+.052*j,.155,.02,.022)
 }
 box(wing,ink,0,.442,1.045,1.205,.045,.212,.016).rotation.x=-.12
 box(wing,cream,0,.469,1.14,1.18,.013,.02)
 bake(body);bake(wing)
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
 const rig={p,wheels,lamp,whip,wing,fit(m){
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
