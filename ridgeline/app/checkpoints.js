// The next checkpoint of a timed run, made hard to miss: an arch with a banner over
// the lane, a curtain of light with arrows in it, a band across the ground, and a
// tag on the screen that points the way when the checkpoint is out of sight. The
// one after it waits in blue. These are signs, not things: nothing here is solid.
import * as T from './node_modules/three/build/three.module.js'
import {posts} from './trials.js'
import {bend} from './debris.js'
import {distanceText} from './units.js'
const {PI,sin,min,max,hypot,atan2,abs}=Math
const GREEN=0x5cf08a,BLUE=0x46b4ff
// Which gate comes next, and the one after it, or -1. Laps go round; a run from
// start to finish ends. Before the start of a run its first gate is next.
export function ahead(event,lap){
 const n=event.gates.length,round=!event.offroad&&!event.ring
 if(lap.done)return [-1,-1]
 const next=lap.running?lap.next%n:event.ring?1:0
 if(!round&&lap.running&&lap.next>=n)return [-1,-1]
 const after=next+1<n?next+1:round?0:-1
 return [next,after]
}
// Where a tag goes on a screen of width by height: over the point while that is in
// view, or else at the edge on that side, with the angle its arrow turns. `x` and
// `y` run from -1 to 1 with up positive, `behind` when the point is behind the eye.
export function edge(x,y,behind,width,height,box){
 const px=(x+1)*width/2,py=(1-y)*height/2
 // A little above or below the picture is still straight on: no need to point.
 if(!behind&&px>box.l&&px<width-box.r&&abs(y)<1.6)return {x:px,y:min(height-box.b,max(box.t,py)),out:false,turn:0}
 // Behind the eye left and right swap. Straight behind is down.
 let dx=px-width/2,dy=py-height/2
 if(behind){dx=-dx;dy=max(abs(dy),height*.2)}
 const cx=(box.l+width-box.r)/2,cy=(box.t+height-box.b)/2,k=min((width-box.r-cx)/max(1,abs(dx)),(height-box.b-cy)/max(1,abs(dy)))
 return {x:cx+dx*k,y:cy+dy*k,out:true,turn:atan2(dx,-dy)}
}
function picture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'))
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function createCheckpoints(){
 const root=new T.Group(),tag=document.getElementById('checkpoint')
 const solid=(color,glow)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.45})
 const light=(props)=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,...props})
 // Poles in candy stripes: one geometry for the cream rings, one for the color.
 const rings=(odd)=>{
   const parts=[]
   for(let i=odd;i<8;i+=2)parts.push(new T.CylinderGeometry(.1,.1,.125,12,1,true).translate(0,(i+.5)/8,0))
   return parts
 }
 const join=parts=>{
   const out=new T.BufferGeometry(),pos=[],nor=[],index=[]
   for(const g of parts){const base=pos.length/3;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for(const i of g.index.array)index.push(base+i);g.dispose()}
   out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));out.setIndex(index)
   return out
 }
 const colored=join(rings(0)),cream=join(rings(1)),ball=new T.SphereGeometry(.24,18,14)
 // Arrows that run up the curtain, brightest at the ground.
 const wave=picture(256,256,c=>{
   c.clearRect(0,0,256,256);c.strokeStyle='#fff';c.lineWidth=22;c.lineJoin='round';c.lineCap='round'
   for(const y of [64,192])for(const x of [64,192]){c.beginPath();c.moveTo(x-38,y+20);c.lineTo(x,y-18);c.lineTo(x+38,y+20);c.stroke()}
 })
 wave.wrapS=wave.wrapT=T.RepeatWrapping
 const veil=new T.PlaneGeometry(1,1,1,6).translate(0,.5,0),fade=[]
 for(let i=0;i<veil.attributes.position.count;i++){const k=1-veil.attributes.position.getY(i);fade.push(1,1,1,.08+.92*k*k)}
 veil.setAttribute('color',new T.Float32BufferAttribute(fade,4))
 // Bands on the ground: chevrons along the way.
 const stripes=picture(512,64,c=>{
   c.fillStyle='#ffffff';c.globalAlpha=.4;c.fillRect(0,0,512,64);c.globalAlpha=1
   for(let x=0;x<512;x+=64){c.beginPath();c.moveTo(x+4,60);c.lineTo(x+32,28);c.lineTo(x+60,60);c.lineTo(x+60,36);c.lineTo(x+32,4);c.lineTo(x+4,36);c.fill()}
 })
 const shape=new T.Shape()
 for(const [i,[x,y]] of [[0,-.95],[.85,.05],[.36,.05],[.36,.95],[-.36,.95],[-.36,.05],[-.85,.05]].entries())i?shape.lineTo(x,y):shape.moveTo(x,y)
 const arrowShape=new T.ExtrudeGeometry(shape,{depth:.26,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}).translate(0,0,-.13)
 const banners=new Map()
 // One banner picture for each number, drawn when it is first needed.
 function banner(text){
   if(!banners.has(text)){
     if(banners.size>8){const [old]=banners.keys();banners.get(old).dispose();banners.delete(old)}
     banners.set(text,picture(1024,128,c=>{
       c.fillStyle='#173b34';c.fillRect(0,0,1024,128)
       c.fillStyle='#fff3d6';for(let x=0;x<1024;x+=64){c.fillRect(x,0,32,12);c.fillRect(x+32,116,32,12)}
       c.font='italic 800 84px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,512,67)
       const reach=c.measureText(text).width/2+70
       for(const s of [-1,1])for(let k=0;k<3;k++){const x=512+s*(reach+k*58);c.beginPath();c.moveTo(x-22,42);c.lineTo(x+22,42);c.lineTo(x,86);c.fill()}
     }))
   }
   return banners.get(text)
 }
 // One arch: `next` has everything, the others only the poles and the band.
 function arch(color,glow){
   const group=new T.Group(),paint=solid(color,glow),white=solid(0xfff1d8,glow*.45)
   const poles=[0,1].map(()=>{
     const post=new T.Group(),lean=new T.Group(),stick=new T.Group(),knob=new T.Mesh(ball,paint)
     stick.add(new T.Mesh(colored,paint),new T.Mesh(cream,white));lean.add(stick,knob);post.add(lean);group.add(post)
     return {post,lean,stick,knob,r:.12}
   })
   const curtain=new T.Mesh(veil,light({color,map:wave.clone(),vertexColors:true}))
   const band=new T.Mesh(new T.PlaneGeometry(1,1,12,1),light({color,map:stripes,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}))
   const cloth=new T.Mesh(new T.PlaneGeometry(1,1,16,1),new T.MeshBasicMaterial({side:T.DoubleSide}))
   const arrow=new T.Mesh(arrowShape,light({color,opacity:.95,depthTest:false,side:T.FrontSide}));arrow.renderOrder=5
   curtain.renderOrder=3;band.renderOrder=2
   for(const m of [curtain,band])m.frustumCulled=false
   group.add(curtain,band,cloth,arrow);group.visible=false;root.add(group)
   return {group,paint,white,poles,curtain,band,cloth,arrow,gate:-1,color}
 }
 const next=arch(GREEN,.7),after=arch(BLUE,.35),gone=arch(0xfff0a0,1.1),v=new T.Vector3()
 let event=null,ground=null,clock=0,pop=0
 function place(a,i){
   a.gate=i;a.group.visible=i>=0
   if(i<0)return
   const g=event.gates[i],n=event.gates.length,sides=posts(g),level=g.y===undefined?2:g.y+1,offroad=!!event.offroad
   const height=offroad?3.7:4.6,end=offroad?i===0||i===n-1:i===0
   a.height=height;a.feet=sides.map(([x,z])=>offroad?g.y:ground(x,z,level));a.mid=offroad?g.y:ground(g.x,g.z,level)
   a.poles.forEach((p,k)=>{
     const [x,z]=sides[k];p.post.position.set(x,a.feet[k],z);p.stick.scale.set(1,height,1);p.knob.position.y=height+.12
     Object.assign(p,{x,y:a.feet[k],z,h:height,lx:0,lz:0,vx:0,vz:0});p.lean.quaternion.identity()
     // The start and the finish have an arch of their own.
     p.post.visible=!end
   })
   // Local x runs from one pole to the other as the driver sees them.
   const turn=atan2(-g.dx,-g.dz),w=g.half*2,foot=min(...a.feet,a.mid)
   for(const m of [a.curtain,a.cloth,a.arrow]){m.position.set(g.x,foot,g.z);m.rotation.set(0,turn,0)}
   a.curtain.scale.set(w,offroad?2.6:3.4,1);a.curtain.material.map.repeat.set(max(1,Math.round(w/4)),1)
   a.cloth.visible=!end&&a!==after
   if(a.cloth.visible){
     a.cloth.material.map=banner(i===n-1&&!event.offroad?'LAST CHECKPOINT':'CHECKPOINT '+i);a.cloth.material.needsUpdate=true
     a.cloth.position.y=(a.feet[0]+a.feet[1])/2+height-.35;a.cloth.scale.set(w-.2,w/8.6,1)
   }
   a.top=max(...a.feet)+height+(end?.2:1.5);a.arrow.scale.setScalar(offroad?.62:1)
   // The band lies on the ground, whatever its shape.
   const at=a.band.geometry.attributes.position,deep=offroad?.9:1.5
   for(let k=0;k<at.count;k++){
     const u=(k%13)/12-.5,t=k<13?1:-1,s=u*w,x=g.x-g.dz*s+g.dx*t*deep/2,z=g.z+g.dx*s+g.dz*t*deep/2
     at.setXYZ(k,x,(offroad?g.y:ground(x,z,level))+.05,z)
   }
   at.needsUpdate=true;a.band.material.map.repeat.set(1,1)
 }
 const hide=()=>{for(const a of [next,after,gone]){a.gate=-1;a.group.visible=false}if(tag)tag.hidden=true;pop=0}
 return {
   samples:()=>[next,after,gone].flatMap(a=>[a.curtain,a.band,a.arrow,a.cloth,a.poles[0].knob].map(m=>new T.Mesh(m.geometry,m.material))),
   show(scene,height){hide();event=null;root.removeFromParent();ground=height;scene.add(root)},
   hide(){hide();event=null},
   get next(){return next.gate},
   bend(movers,dt){for(const a of [next,after])if(a.group.visible)for(const p of a.poles)if(p.post.visible)bend(p,movers,dt,false,p.lean.quaternion)},
   update(e,lap,car,cam,dt,width,height,quiet){
     clock+=dt
     if(e!==event){hide();event=e}
     const [i,j]=ahead(e,lap)
     if(e.ring)next.gate=i
     else{
       // Just passed: it flashes, swells and is gone.
       if(i!==next.gate){if(next.gate>=0&&lap.passed){place(gone,next.gate);pop=.5}place(next,i)}
       if(j!==after.gate)place(after,j)
     }
     lap.passed=false
     if(pop>0){
       pop=max(0,pop-dt);const k=1-pop/.5
       gone.group.visible=pop>0;gone.arrow.visible=gone.cloth.visible=false
       gone.curtain.scale.y=3.4*(1+k*1.4);gone.curtain.material.opacity=.8*(1-k);gone.band.material.opacity=1-k
       for(const p of gone.poles){p.stick.scale.set(1-k,gone.height*(1-k*.4),1-k);p.knob.scale.setScalar(1+k*1.6*(1-k))}
     }
     if(next.group.visible){
       const g=e.gates[i],near=hypot(g.x-car.p.x,g.z-car.p.z),beat=.5+.5*sin(clock*5)
       // Close by the way through must be clear to see.
       const veil=min(1,max(.12,(near-2)/9))
       next.curtain.material.opacity=(.42+.16*beat)*veil;next.curtain.material.map.offset.y=-(clock*.55)%1
       next.band.material.opacity=.75+.25*beat;next.paint.emissiveIntensity=.55+.45*beat
       next.arrow.position.y=next.top+.28*sin(clock*4);next.arrow.rotation.y=atan2(cam.position.x-g.x,cam.position.z-g.z)+.5*sin(clock*1.6)
       next.arrow.material.opacity=.95*min(1,max(0,(near-2.5)/4))
     }
     if(after.group.visible){after.curtain.visible=after.arrow.visible=false;after.band.material.opacity=.45}
     // The tag on the screen.
     if(!tag)return
     const g=i<0||quiet?null:e.gates[i]
     tag.hidden=!g;if(!g)return
     const y=e.ring?g.y??next.mid??0:next.top+.9,far=hypot(g.x-car.p.x,(e.ring?g.y:next.mid)-car.p.y,g.z-car.p.z)
     cam.updateMatrixWorld();v.set(g.x,y,g.z).applyMatrix4(cam.matrixWorldInverse)
     const behind=v.z>-.3;v.applyMatrix4(cam.projectionMatrix)
     // Low screens have the wheel and the pedals at the sides, so it stays above them.
     const side=min(70,width*.09),at=edge(v.x,v.y,behind,width,height,{l:side,r:side,t:min(190,height*.3),b:height*(height<480?.52:.3)})
     tag.classList.toggle('out',at.out);tag.classList.toggle('missed',!!lap.missed)
     // In plain sight and close: the arch says it all.
     tag.classList.toggle('near',!at.out&&far<(e.ring?16:34))
     tag.style.transform='translate('+at.x.toFixed(1)+'px,'+at.y.toFixed(1)+'px)'
     tag.style.setProperty('--turn',(at.out?at.turn:PI).toFixed(2)+'rad')
     const text=distanceText(far)
     if(tag.lastElementChild.textContent!==text)tag.lastElementChild.textContent=text
   }
 }
}
