import {palette,glint,KIT} from './tuning.js'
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
import {buildTallOrder} from './tallorder.js'
import {buildSkitter} from './skitter.js'
import {buildComet} from './claycomet.js'
import {buildCragjack} from './cragjack.js'
import {buildBaron} from './dustbaron.js'
import {buildFernowl} from './fernowl.js'
import {buildApex} from './apex.js'
import {buildHayBale} from './haybale.js'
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
// `body` is set for the Mud Newt and the Rock Toad, whose parts sit elsewhere.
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
   // On the Mud Newt the bar bolts to the windshield frame, clear of its lamps. On
   // the Rock Toad it stands on the roof rack, and the spots on the stinger.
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
  // Load bed behind the Mud Newt's rear bench, or the Rock Toad's roof cases.
  if(body&&type==='cargo'){g.scale.z=.64;g.position.z=thistlejack?.99:.4}
  // Both bumpers sit higher and closer in than on other trucks. The Rock Toad's rear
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
 rig.paint.clearcoatRoughness=[glossy?.078:.115,.62,.025][pick.finish];glint(rig.paint,pick)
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

// The Hay Bale, our own classic pickup, drawn in the same millimeter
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
const builders={thistlejack:buildThistlejack,brackenback:buildBrackenback,furrowby:buildHayBale}
const presets=new Map()
export function buildVehicle(scene,config,color=config.color){
 if(config.body==='racer')return buildApex(scene,config)
 if(config.body==='crumpet')return buildCrumpet(scene,config)
 if(config.body==='whirligust')return buildWhirligust(scene,config)
 if(config.body==='atv')return buildTussock(scene,config)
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
 const whip=model.body==='furrowby'?rcAntenna(p,-27.8*model.mm,27*model.mm,74*model.mm,paint):model.body==='thistlejack'?rcAntenna(p,-27.6*model.mm,model.offset+50*model.mm,74.6*model.mm,paint):rcAntenna(p,27.2*model.mm,model.offset+41*model.mm,-37*model.mm,paint)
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
