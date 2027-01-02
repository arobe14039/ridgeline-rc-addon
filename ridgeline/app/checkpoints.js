// The next checkpoint of a timed run: two green flags with a thin line between them on
// the ground, and a tag at the edge of the screen that points the way when they are out
// of sight. On a lap the ones after it wait in orange, as in an offroad trial, whose
// flags are in gates.js.
import * as T from './node_modules/three/build/three.module.js'
import {flags,paintPost,TARGET,WAITING} from './gates.js'
import {bend} from './debris.js'
import {LAP_FLAGS} from './passing.js'
import {distanceText} from './units.js'
const {PI,sin,min,max,hypot,atan2,abs}=Math
const GREEN=0x5cf08a
// Which gate comes next, and the one after it, or -1. Laps go round; a run from
// start to finish ends. Before the start of a run its first gate is next.
export function ahead(event,lap){
 const n=event.gates.length,round=!event.offroad&&!event.ring&&!event.once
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
// On a lap the flags are larger than in a trial: the lane is wide and the pace high.
const SIZE=LAP_FLAGS,PIECES=24,WIDE=.16
export function createCheckpoints(){
 const root=new T.Group(),tag=document.getElementById('checkpoint'),v=new T.Vector3()
 // A thin line across the lane, from flag to flag.
 const line=new T.Mesh(new T.PlaneGeometry(1,1,PIECES,1),new T.MeshBasicMaterial({color:GREEN,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}))
 line.frustumCulled=false;root.add(line)
 let event=null,ground=null,pop=0,next=null,after=null,gone=null,at=-1
 // The flags of gate i. A trial has its own, and a lap's start has its line.
 function pair(i,material){
   if(event.offroad||i<(event.once?0:1))return null
   const g=event.gates[i],level=g.y===undefined?2:g.y+1,list=flags(g,(x,z,side)=>g.posts?.[side]??ground(x,z,level),SIZE)
   for(const p of list){paintPost(p,material);root.add(p.post)}
   return {i,list}
 }
 const drop=set=>{for(const p of set?.list??[])p.post.removeFromParent();return null}
 function lay(i){
   line.visible=i>=0
   if(i<0)return
   const g=event.gates[i],offroad=event.offroad,level=g.y===undefined?2:g.y+1,p=line.geometry.attributes.position,n=PIECES+1
   // Between the curbs of the mega ramp it follows the hollow lane.
   const half=g.posts?g.half-.7:g.half
   for(let k=0;k<p.count;k++){
     const s=((k%n)/PIECES-.5)*half*2,t=(k<n?.5:-.5)*WIDE,x=g.x-g.dz*s+g.dx*t,z=g.z+g.dx*s+g.dz*t
     p.setXYZ(k,x,(g.posts?max(g.y,ground(x,z,level)):offroad?g.y:ground(x,z,level))+.04,z)
   }
   p.needsUpdate=true
 }
 function hide(){next=drop(next);after=drop(after);gone=drop(gone);at=-1;line.visible=false;pop=0;if(tag)tag.hidden=true}
 hide()
 return {
   samples:()=>[new T.Mesh(line.geometry,line.material),...flags({x:0,z:0,dx:1,dz:0,half:1},()=>0).flatMap((p,i)=>{paintPost(p,i?TARGET:WAITING);return p.flag})],
   show(scene,height){hide();event=null;root.removeFromParent();ground=height;scene.add(root)},
   hide(){hide();event=null},
   bend(movers,dt){for(const set of [next,after])for(const p of set?.list??[])bend(p,movers,dt,false,p.lean.quaternion)},
   update(e,lap,car,cam,dt,width,height){
     if(e!==event){hide();event=e}
     const [i,j]=ahead(e,lap)
     if(!e.ring&&i!==at){
       drop(gone);gone=lap.passed?next:drop(next);pop=.45
       drop(after);next=pair(i,TARGET);after=pair(j,WAITING);lay(i);at=i
     }
     lap.passed=false
     // The flags just passed jump for joy, then they are gone.
     if(gone){
       pop=max(0,pop-dt);const k=pop/.45
       for(const p of gone.list)p.lean.scale.setScalar(max(.001,min(1,k*2.5)*(1+.5*sin(k*PI))))
       if(!pop)gone=drop(gone)
     }
     // The tag on the screen.
     if(!tag)return
     const g=i<0?null:e.gates[i]
     tag.hidden=!g;if(!g)return
     const y=g.y??ground(g.x,g.z,2),far=hypot(g.x-car.p.x,y-car.p.y,g.z-car.p.z)
     cam.updateMatrixWorld();v.set(g.x,y,g.z).applyMatrix4(cam.matrixWorldInverse)
     const behind=v.z>-.3;v.applyMatrix4(cam.projectionMatrix)
     // Low screens have the wheel and the pedals at the sides, so it stays above them.
     const side=min(70,width*.09),spot=edge(v.x,v.y,behind,width,height,{l:side,r:side,t:min(190,height*.3),b:height*(height<480?.52:.37)})
     tag.classList.toggle('out',spot.out);tag.classList.toggle('missed',!!lap.missed)
     // In plain sight the flags or the ring say it all.
     tag.classList.toggle('near',!spot.out)
     tag.style.transform='translate('+spot.x.toFixed(1)+'px,'+spot.y.toFixed(1)+'px)'
     tag.style.setProperty('--turn',(spot.out?spot.turn:PI).toFixed(2)+'rad')
     const text=distanceText(far)
     if(tag.lastElementChild.textContent!==text)tag.lastElementChild.textContent=text
   }
 }
}
