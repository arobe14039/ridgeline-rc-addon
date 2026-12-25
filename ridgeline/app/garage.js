import * as T from 'three'
import {light} from './lighting.js'
import {buildVehicle,fitVehicle,pose} from './vehicle.js'
import {hasDriveline} from './driveline.js'
import {clean,tune,slots,options,stats as metric,palette} from './tuning.js'
import {localStats} from './units.js'

const $=id=>document.getElementById(id)
const stats=model=>localStats(metric(model))
// Vehicles with an underside worth a look.
const hasUnderside=base=>hasDriveline(base)||base.body==='atv'
export function createGarage(gl,resize,apply){
 const root=$('garage'),stage=$('gstage')
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.1,60)
 // The turntable disappears when the camera drops below it.
 const stand=new T.Group();scene.add(stand)
 const floor=new T.Mesh(new T.CylinderGeometry(2.62,2.64,.14,96),new T.MeshStandardMaterial({color:0x252f3a,roughness:.32,metalness:.35}))
 floor.position.y=-.071;floor.receiveShadow=true;stand.add(floor)
 for(const [radius,color] of [[2.48,0xff7028],[2.35,0x4e5865],[2,0x444f58]]){
   const ring=new T.Mesh(new T.RingGeometry(radius-.012,radius,128),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
   ring.rotation.x=-Math.PI/2;ring.position.y=.002;stand.add(ring)
 }
 scene.environmentIntensity=.9
 scene.userData.studio={sky:0x2a3a4c,ground:0x10151b,ambient:.8,panels:[[2.4,.85,3,9,0xfff3e2,13],[-.9,.5,2,8,0xa9d2ff,11],[.5,1.4,7,3,0xffffff,7],[-2.6,.25,9,1,0xffa56a,6]]}
 scene.add(new T.HemisphereLight(0xf7fbff,0x9baabd,.4))
 for(const [x,y,z,c,i] of [[4,6,-4,0xfff2d8,2.55],[-4,2,3,0x85bfff,3.1],[1,2,4,0xffac6b,1.28]]){
   const light=new T.DirectionalLight(c,i)
   light.position.set(x,y,z);scene.add(light)
   if(y===6){
     light.castShadow=true;light.shadow.mapSize.set(1024,1024)
     Object.assign(light.shadow.camera,{left:-3,right:3,bottom:-3,top:3,far:17})
     light.shadow.normalBias=.008
   }
 }
 // Work lights for the undercarriage, off while the turntable is in the way.
 const pit=[[2,-4,-2.5,0xfff2de,2.6],[-3,-3,2.5,0xb9d8ff,1.7]].map(([x,y,z,c,i])=>{
   const light=new T.DirectionalLight(c,i)
   light.position.set(x,y,z);light.visible=false;scene.add(light);return light
 })
 // Soft studio contact shadows under the chassis and individual tires.
 const shadeCanvas=document.createElement('canvas')
 shadeCanvas.width=shadeCanvas.height=128
 const ctx=shadeCanvas.getContext('2d'),falloff=ctx.createRadialGradient(64,64,0,64,64,64)
 falloff.addColorStop(0,'#000e');falloff.addColorStop(.42,'#0009');falloff.addColorStop(1,'#0000')
 ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false})
 const shadows=Array.from({length:5},(_,i)=>{
   const o=new T.Mesh(new T.PlaneGeometry(i?.91:2.65,i?.96:4.72),shade)
   o.rotation.x=-Math.PI/2;o.position.y=.005;stand.add(o);return o
 })
 const rigs=new Map()
 let base,draft,saved,active=0,rig,angle=2.28,pitch=.29,zoom=1,drag=null,dirty=false
 const buttons=[]
 const raceOptions={3:['Sport','Soft slick','Drift compound'],4:['Standard','Tall profile','Wide slick'],5:['Factory','Forged alloy','Steel'],6:['Standard','Wide stance','Narrow'],7:['Sport','Torque','Brushless'],11:['Sport','Strong','Coast'],13:['Stock','Raised','Lowered']}
 const bikeOptions={3:['Knobby','Soft terrain','Hard terrain'],4:['Standard','Tall profile','Wide'],5:['Factory','Light alloy','Heavy duty'],7:['Stock','Torque pipe','Race pipe'],13:['Stock','Raised','Lowered']}
 const choices=i=>base.bike&&bikeOptions[i]||base.road&&raceOptions[i]||options[i]
 let group=''
 slots.forEach(([key,name,category],i)=>{
   if(group!==category){
     group=category
     const label=document.createElement('small')
     label.textContent=group.toUpperCase()
     $('glist').append(label)
   }
   const b=document.createElement('button')
   b.innerHTML=name+'<span></span>'
   b.onclick=()=>select(i)
   buttons.push(b);$('glist').append(b)
 })
 function select(i){
   if(i!==active){
    if([17,22].includes(i))angle=.64
    if([16,19].includes(i))angle=2.65
    if([2,3,4,5,6,13,14,15,18,24,25].includes(i))angle=1.97
    if(i===23)angle=2.48
    pitch=i===23?.052:i===22?.53:.29
    // Axles, motor, gearing and skid plates are best seen from below.
    if([6,7,8,23].includes(i)&&hasUnderside(base)){pitch=-.82;angle=2.05}
   }
   active=i
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   buttons[i].scrollIntoView({block:'nearest'})
   $('gpart').textContent=slots[i][1].toUpperCase()
   $('gdesc').textContent=slots[i][4]
   $('gchoices').replaceChildren()
   choices(i).forEach((name,k)=>{
     const b=document.createElement('button')
     if(i===0)b.innerHTML='<b style="background:#'+(palette[k]??base.color).toString(16).padStart(6,'0')+'"></b>'
     b.append(name)
     b.onclick=()=>{draft[active]=k;update()}
     $('gchoices').append(b)
   })
   $('goptions').scrollTop=0
   update()
 }
 function update(){
   const model=tune(base,draft)
   buttons.forEach((b,i)=>b.firstElementChild.textContent=choices(i)[draft[i]])
   Array.from($('gchoices').children).forEach((b,i)=>b.setAttribute('aria-pressed',draft[active]===i))
   const initial=stats(saved),values=stats(model)
   const wanted=['','','','Traction','Clearance','Wheel inertia','Track width','Top speed · 4H','Top speed · 4L','Top speed · 4H','Throttle ramp','Drag brake','Steering lock','Clearance','Spring rate','Damping','Weight','Weight','Weight','Lamp power','','','Weight','Clearance','Roll inertia','Insert stiffness'][active],preferred=wanted in initial?wanted:base.bike&&wanted?.startsWith('Top speed')?'Top speed · 4H':''
   if(preferred)Array.from($('gchoices').children).forEach((button,k)=>{
     const variant=draft.slice();variant[active]=k
     const result=stats(tune(base,variant))
     const changes=[]
     for(const label of Object.keys(result)){
       const [v,unit,places]=result[label]
       const delta=+(v-values[label][0]).toFixed(places)
       if(delta)changes.push(label+' '+(delta>0?'+':'')+delta+' '+unit)
     }
     button.title=changes.join(' · ')||'Currently fitted'
     const tag=button.querySelector('span')||document.createElement('span')
     const [v,unit,places]=result[preferred]
     tag.textContent=(base.bike?preferred.replace(' · 4H',''):preferred)+'  '+v.toFixed(places)+' '+unit
     button.append(tag)
   })
   model.corners.forEach(([x,z],i)=>shadows[i+1].position.set(x,.006,z))
   const priority=k=>k===preferred?3:k.startsWith('Top speed')?2:Number(initial[k][0]!==values[k][0])
   const order=Object.keys(values).sort((a,b)=>priority(b)-priority(a))
   $('gvalues').innerHTML=order.map(label=>{
     const [v,unit,places,cap,direction=1]=values[label]
     const delta=+(v-initial[label][0]).toFixed(places)
     const badge=delta?'<span style="color:'+(delta*direction>0?'#74e9b2':'#ff9878')+'">'+(delta>0?'+':'')+delta+'</span>':''
     return '<div class="gstat"><div>'+(base.bike?label.replace(' · 4H',''):label)+'<b>'+v.toFixed(places)+' '+unit+' '+badge+'</b></div><i style="--v:'+Math.min(100,v/cap*100)+'%"></i></div>'
   }).join('')
   $('gstats').scrollTop=0
   const count=draft.filter((v,i)=>v!==saved.settings[i]).length
   $('gstatus').textContent=count?count+' UNSAVED '+(count===1?'CHANGE':'CHANGES'):'SAVED BUILD'
   fitVehicle(rig,model)
   const ride=model.droop-9.81/(model.spring*4)
   pose(rig,new T.Vector3(0,ride+model.radius,0),new T.Quaternion(),0,0,Array(4).fill(ride))
   dirty=true
 }
 function open(model){
   if(!root.hidden)return
   light(gl,scene)
   base=model.base;saved=model;draft=model.settings.slice()
   if(rig)rig.p.visible=false
   // A bike throws a narrow shadow under the body and small ones at its two tires.
   shadows.forEach((o,i)=>o.scale.set(base.bike?i?.5:.34:1,base.bike?i?.7:.6:1,1))
   if(!rigs.has(base.id))rigs.set(base.id,buildVehicle(scene,model))
   rig=rigs.get(base.id);rig.p.visible=true
   // The Subaru's race livery covers the body, so there is no paint to choose.
   const race=base.road,wrapped=base.body==='gymkhana'
   // The quad has its own bumper, racks and lights. The truck accessories do not fit it.
   const quad=base.body==='atv'
   buttons.forEach((b,i)=>b.hidden=quad&&i>15&&i<24||race&&[16,17,18,19,20,22,23].includes(i)&&!(i===20&&base.body==='midget')||wrapped&&!i||base.bike&&[6,9,10,11,21,24].includes(i))
   for(const label of $('glist').querySelectorAll('small'))label.hidden=(race||quad)&&label.textContent==='ARMOR'||quad&&label.textContent==='BODY'
   $('ghelp').textContent='DRAG TO ORBIT'+(hasUnderside(base)?' · DRAG UP TO LOOK UNDERNEATH':'')+' · SCROLL TO ZOOM'
   $('gname').textContent=quad?'POLARIS SPORTSMAN 570':base.body==='midget'?'1972 MG MIDGET':base.body==='gymkhana'?'GYMKHANA SUBARU STI':base.bike?'1987 KAWASAKI KDX200':race?'APEX 27':base.body==='jeep'?'SCX30 JEEP CJ-7':base.body==='k10'?'SCX30 CHEVROLET K10':'SUMMIT 01'
   document.body.classList.add('editing');root.hidden=false
   stage.append(gl.domElement)
   zoom=base.body==='racer'?.78:base.body==='midget'?.88:base.body==='gymkhana'?.94:quad?.82:base.bike?.72:1;pitch=.29;angle=2.28
   select(wrapped?1:0)
 }
 function close(save){
   if(root.hidden)return
   drag=null;root.hidden=true
   document.body.classList.remove('editing')
   document.body.append(gl.domElement)
   gl.setClearColor(0,1);resize()
   if(save)apply(draft)
 }
 $('greset').onclick=()=>{draft=clean([]);select(active)}
 $('gcancel').onclick=()=>close(false)
 $('gsave').onclick=()=>close(true)
 function orbit(x,y){
   angle+=x;pitch=T.MathUtils.clamp(pitch+y,hasUnderside(base)?-.95:.045,1.22);dirty=true
 }
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 stage.onpointermove=e=>{
  if(!drag)return
  orbit((drag[0]-e.clientX)*.009,(e.clientY-drag[1])*.007)
  drag=[e.clientX,e.clientY]
 }
 stage.onlostpointercapture=()=>drag=null
 stage.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.62,1.32);dirty=true}
 new ResizeObserver(()=>dirty=true).observe(stage)
 function render(){
  if(!dirty)return
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  dirty=false
  const size=gl.getSize(new T.Vector2())
  if(size.x!==w||size.y!==h)gl.setSize(w,h,false)
  gl.setClearColor(0,0)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  const d=Math.max(5.32,7.3/cam.aspect)*zoom*(pitch<0?1+Math.max(-.06,pitch*.4):1)
  const under=Math.min(1,Math.max(0,-pitch*3))
  const target=base.bike?.7:base.road?.55:base.body==='atv'?.66:.87-.08*under
  cam.position.set(d*Math.sin(angle)*Math.cos(pitch),target+d*Math.sin(pitch),d*Math.cos(angle)*Math.cos(pitch))
  cam.lookAt(0,target,0)
  const below=cam.position.y<.02
  stand.visible=!below
  for(const light of pit)light.visible=below
  const exposure=gl.toneMappingExposure
  gl.toneMappingExposure=1.1;gl.render(scene,cam);gl.toneMappingExposure=exposure
 }
 function navigate(row,choice){
   if(row){
     let next=active
     do{next=(next+row+slots.length)%slots.length}while(buttons[next].hidden)
     select(next)
   }
   if(choice){
    const n=options[active].length
    draft[active]=(draft[active]+choice+n)%n
    update()
    $('gchoices').children[draft[active]].scrollIntoView({block:'nearest'})
   }
 }
 function pad(hit,axes,dt){
   $('ghelp').textContent='D-PAD PARTS · LS STATS · RS ORBIT · A APPLY · B CANCEL · Y RESET'
   if(hit(1)||hit(9))return close(false)
   if(hit(0))return close(true)
   if(hit(3))$('greset').click()
   if(Math.abs(axes[1])>.2)$('gstats').scrollTop+=axes[1]*dt*550
   navigate(+hit(13)-hit(12),+hit(15)-hit(14))
   const x=axes[2]||0,y=axes[3]||0
   if(Math.abs(x)+Math.abs(y)>.16)orbit(x*dt*2,y*dt)
 }
 function key(k){
   if(k==='escape')close(false)
   if(k==='enter')close(true)
   navigate(+(k==='arrowdown')-(k==='arrowup'),+(k==='arrowright')-(k==='arrowleft'))
 }
 return {get openNow(){return !root.hidden},open,render,key,pad}
}
