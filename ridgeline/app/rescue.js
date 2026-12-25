import {sling} from './flight.js'
import * as T from './node_modules/three/build/three.module.js'
import {anchors} from './shared.js'
import {overlap,strike} from './props.js'
const {abs,max,min,hypot}=Math
const V=T.Vector3,$=id=>document.getElementById(id)

// Intersect a vertical tire probe with the oriented box or pencil cylinder.
// Tall, loose objects are pushed by the truck instead of acting as walls.
function topAt(o,x,z){
 const {shape:s,mesh,inv,up}=o
 const p=mesh.position
 if(abs(x-p.x)>o.range||abs(z-p.z)>o.range)return -Infinity
 const a=o.local.set(x-p.x,0,z-p.z).applyQuaternion(inv)
 let low=-Infinity,high=Infinity
 function axis(u,v,h){
   if(abs(v)<1e-6)return abs(u)<=h
   const t=-u/v,d=h/abs(v)
   low=max(low,t-d);high=min(high,t+d)
   return high>=low
 }
 if(!axis(a.y,up.y,s.h))return -Infinity
 if(s.kind==='book'){
   if(!axis(a.x,up.x,s.w)||!axis(a.z,up.z,s.d))return -Infinity
 }else{
   const b=up.x**2+up.z**2,c=a.x*up.x+a.z*up.z,d=a.x**2+a.z**2-s.r**2
   if(b<1e-6){if(d>0)return -Infinity}
   else{
     const disc=c*c-b*d
     if(disc<0)return -Infinity
     high=min(high,(-c+Math.sqrt(disc))/b)
     if(high<max(low,(-c-Math.sqrt(disc))/b))return -Infinity
   }
 }
 return p.y+high
}

// stages[course] supplies {items, loose, height, solid} and, for the
// kitchen bridge, {bridge, deflect}.
export function createRescue(stages,send){
 let live=false,links=[],requests=[],me,own,last=0,rate=0,held=0,expiry=0
 let nearby=[],bridge=[0,0],bend=0,lean=0
 const sets=[]
 const prepare=s=>s?s.items.map((shape,i)=>{
   const mesh=s.loose[i]
   return {shape,mesh,initial:mesh.position.clone(),rotation:mesh.quaternion.clone(),
    p:mesh.position.clone(),q:mesh.quaternion.clone(),inv:new T.Quaternion(),up:new V(),local:new V(),
    range:shape.w?hypot(shape.w,shape.d):shape.h+shape.r,vx:0,vz:0,touch:0,
    solid:shape.kind==='pencil'?null:{id:'toy'+i,p:mesh.position,q:mesh.quaternion,shape:[shape.kind==='fruit'?['sphere',[shape.r],[0,0,0]]:
      shape.kind==='can'?['cylinder',[shape.h,shape.r],[0,0,0]]:['box',[shape.w,shape.h,shape.d],[0,0,0]]]}}
 }):[]
 const cube=s=>s.kind==='book'&&s.h>.5
 let stage=null,loose=[]
 const post=new T.CylinderGeometry(.082,.125,.7,12),eye=new T.TorusGeometry(.19,.058,8,24)
 const steel=new T.MeshStandardMaterial({color:0x333943,metalness:.48})
 const orange=new T.MeshStandardMaterial({color:0xff740e,emissive:0x8e3003})
 const cable=new T.CylinderGeometry(.033,.033,1,7),vertical=new V(0,1,0)
 const magnets=[],puck=new T.CylinderGeometry(.33,.33,.21,32)
 const active=new T.MeshStandardMaterial({color:0x20ffca,emissive:0x00ab87})
 const lines=[],posts=new T.Group()
 const f=new V(),arm=new V(),torque=new V()
 function course(scene,index,height){
   clear()
   stage=stages[index]||null;loose=sets[index]??=prepare(stage)
   posts.clear();scene.add(posts)
   for(const [x,z] of anchors[index]){
     const y=height(x,z)
     const pin=new T.Mesh(post,steel),ring=new T.Mesh(eye,orange)
     pin.position.set(x,y+.35,z);ring.position.set(x,y+.8,z)
     posts.add(pin,ring)
   }
 }
 function clear(){
   links=[];requests=[];own=null;held=rate=0;live=false;nearby=[]
   bridge=[0,0];bend=lean=0;stage?.bridge?.(0,0)
   for(const o of loose){o.mesh.position.copy(o.initial);o.mesh.quaternion.copy(o.rotation)}
   for(const l of [...lines,...magnets])l.visible=false
   $('cableStatus').textContent=''
   $('reel').hidden=true
   $('rescueLabel').textContent='Rescue'
 }
 function notify(msg){
   $('cableStatus').textContent=msg
   expiry=performance.now()+3600
 }
 function receive(msg,id){
   me=id
   if(msg.full&&!msg.objects.length&&live)clear()
   bridge=msg.bridge
   for(const [i,...a] of msg.objects){
     const o=loose[i]
     o.p.fromArray(a);o.q.fromArray(a,3).normalize()
     if(!live||o.p.distanceToSquared(o.mesh.position)>16){
       o.mesh.position.copy(o.p);o.mesh.quaternion.copy(o.q)
     }
     live=true
   }
   links=msg.links;requests=msg.requests
   own=links.find(l=>l[0]===me||l[1]===me)
   const incoming=requests.some(r=>r[1]===me)
   $('rescueLabel').textContent=own?.[2]===-2&&own[0]===me?(own[14]?'Magnet ON':'Magnet OFF'):incoming?'Accept tow?':own?'Detach':'Rescue'
   $('reel').hidden=own?.[0]!==me
   if(!own)held=rate=0
 }
 function menu(container,sim,states,index,isHost,compact=false){
   const group=document.createElement('div')
   group.id='tools'
   group.innerHTML='<small>Winch and tow</small>'
   function option(text,action,target){
     const b=document.createElement('button')
     b.textContent=text
     b.onclick=()=>{send({action,target});$('panel').close()}
     group.append(b)
   }
   if(sim.model.body==='heli'){
     group.innerHTML='<small>Magnetic hoist</small>'
     option(own?.[14]?'Switch magnet off':'Switch magnet on','magnet')
     if(index&&index!==3&&isHost&&!compact)option('Reset loose props','reset')
     container.append(group)
     return
   }
   const pending=requests.find(r=>r.includes(me))
   if(own)option('Detach line','release')
   else if(pending){
     if(pending[1]===me)option('Accept tow from '+pending[0],'accept',pending[0])
     option(pending[1]===me?'Decline tow':'Cancel request','release')
   }else{
     const list=anchors[index].map(([x,z],i)=>({i,x,z,d:hypot(x-sim.p.x,z-sim.p.z)}))
     for(const {x,z,d,i} of list.filter(o=>o.d<32).sort((a,b)=>a.d-b.d).slice(0,3)){
       const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(x-sim.p.x,sim.p.z-z)*4/Math.PI)+8)%8]
       option('Anchor '+dir+' · '+d.toFixed(1)+' m','anchor',i)
     }
     for(const state of states){const [id,x,z]=state;if(state[18]!==2&&state[18]!==5&&id!==me&&hypot(x-sim.p.x,z-sim.p.z)<32)option('Tow driver '+id,'ask',id)}
     if(!group.querySelector('button'))group.append('Move closer to an orange anchor or another driver.')
   }
   option('Right truck','right')
   if(index&&index!==3&&isHost&&!compact)option('Reset loose props','reset')
   container.append(group)
 }
 function release(){
   if(own||requests.some(r=>r.includes(me)))send({action:'release'})
   own=null;held=rate=0
 }
 function update(scene,sim,dt,input){
   const t=1-Math.exp(-30*dt)
   if(live){
     nearby=[]
     bend+=(bridge[0]-bend)*t;lean+=(bridge[1]-lean)*t
     stage.bridge?.(bend,lean)
     for(const o of loose){
       const {mesh,p,q,shape}=o
       mesh.position.lerp(p,t);mesh.quaternion.slerp(q,t)
       if(shape.kind==='fruit'||cube(shape)||mesh.position.distanceToSquared(sim.p)>(o.range+5)**2)continue
       o.inv.copy(mesh.quaternion).invert()
       o.up.set(0,1,0).applyQuaternion(o.inv)
       if(shape.kind!=='can'||abs(o.up.y)<.3)nearby.push(o)
     }
   }
   const now=performance.now()
   if(own?.[0]===me){
     const command=held||input
     if(command!==rate||command&&now-last>160){
       last=now;rate=command;send({action:'reel',rate})
     }
   }
   if(now>expiry)$('cableStatus').textContent=own?((own[2]===-2?'MAGNET':own[1]?'TOW':'WINCH')+'  ·  '+own[3].toFixed(1)+' m  ·  '+(own[2]===-2?'T to detach':Math.round(own[10])+' N')):''
   if(own?.[2]===-2&&own[0]===me){
     const h=sim.p.y-sim.height(sim.p.x,sim.p.z)
     $('cableStatus').textContent=(own[1]?'LIFTING #'+own[1]:own[14]?'ARMED':'STANDBY')+' · '+own[3].toFixed(1)+' m line · '+h.toFixed(1)+' m altitude'
   }
   magnets.forEach(m=>m.visible=false)
   let count=0
   lines.forEach(l=>l.visible=false)
   let n=0
   for(const data of links){
     const a=new V().fromArray(data,4),b=new V().fromArray(data,7)
     if(data[2]===-2){
       const m=magnets[count++]??=new T.Mesh(puck,steel)
       if(m.parent!==scene)scene.add(m)
       m.visible=true;m.material=data[14]?active:steel
       m.position.copy(b)
       if(data[0]===me)a.copy(sim.p).y-=.74
       if(data[1]===me){b.copy(sim.p).y+=sim.model.roof??.86;m.position.copy(b)}
     }
     const sag=min(.85,max(0,data[3]-a.distanceTo(b))*.38)
     let prev=a
     for(let i=1;i<=10;i++){
       const line=lines[n]??=new T.Mesh(cable,orange)
       if(line.parent!==scene)scene.add(line)
       const u=i/10,end=a.clone().lerp(b,u)
       end.y-=4*u*(1-u)*sag
       line.visible=true;line.position.lerpVectors(prev,end,.5)
       line.scale.y=prev.distanceTo(end)
       line.quaternion.setFromUnitVectors(vertical,f.subVectors(end,prev).normalize())
       prev=end;n++
     }
   }
 }
 // Balls, cans and cubes are pushed by the room server, which answers a
 // moment later. Move them ahead of the bumper at once, and let their weight
 // slow the vehicle. One that is wedged stops it.
 function shove(rig,dt){
   let hard=0
   for(const o of loose){
     const {shape:s,mesh}=o,p=mesh.position
     if(s.kind==='pencil'||s.kind==='book'&&!cube(s))continue
     if(o.touch>0&&(o.touch-=dt)<=0)o.vx=o.vz=0
     if(p.distanceToSquared(rig.p)>(o.range+3)**2)continue
     if(s.kind==='can'&&abs(1-2*(mesh.quaternion.x**2+mesh.quaternion.z**2))<.8)continue
     const r=cube(s)?s.w*1.08:s.r,tall=s.h??s.r,hit=overlap(rig,p.x,p.z,r,p.y-tall,p.y+tall)
     if(!hit)continue
     o.touch=.4
     if(!live){
       rig.p.x+=hit.nx*hit.depth;rig.p.z+=hit.nz*hit.depth
       hard=max(hard,strike(rig,hit))
       continue
     }
     const bump=strike(rig,hit,s.mass,0,o.vx,o.vz),gain=bump*rig.model.mass/s.mass
     o.vx-=hit.nx*gain;o.vz-=hit.nz*gain
     hard=max(hard,bump)
     const lead=hypot(p.x-hit.nx*hit.depth-o.p.x,p.z-hit.nz*hit.depth-o.p.z)
     const give=lead>1.1?max(0,hit.depth-(lead-1.1)):hit.depth
     p.x-=hit.nx*give;p.z-=hit.nz*give
     const stuck=hit.depth-give
     if(stuck>0){
       rig.p.x+=hit.nx*stuck;rig.p.z+=hit.nz*stuck
       strike(rig,hit,s.mass*10,0)
     }
   }
   return hard
 }
 function pull(sim,dt){
   if(own?.[2]===-2&&own[1]===me){
     sling(sim,dt,own)
     return
   }
   if(!own||!own[10])return
   const follower=own[1]===me
   f.fromArray(own,11).multiplyScalar((follower?-1:1)*own[10]*dt/sim.model.mass)
   sim.v.add(f)
   arm.set(0,.04,(sim.model.halfLength??1.55)*(!follower&&own[1]?1:-1)).applyQuaternion(sim.q)
   torque.crossVectors(arm,f).multiplyScalar(.55).clampLength(0,dt*9)
   sim.omega.add(torque)
 }
 function height(x,z,y){
   if(!live)return stage.height(x,z,y)
   let h=stage.solid(x,z,y)
   if(stage.deflect&&abs(x)<1.91&&z< -3&&z> -19)h-=stage.deflect(x,z)
   for(const o of nearby)h=max(h,topAt(o,x,z))
   return h
 }
 for(const [id,sign] of [['in',-1],['out',1]]){
   const b=$('reel'+id)
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held=sign}
   b.onlostpointercapture=()=>held=0
 }
 return {course,clear,receive,menu,notify,release,update,pull,shove,height,
   get toys(){return loose.map(o=>o.solid).filter(Boolean)},
   magnet(){send({action:'magnet'})},
   get loaded(){return own?.[2]===-2&&!!own[1]},
   get length(){return own?.[3]||2.5},
   get live(){return live},get attached(){return !!own},get towed(){return own?.[1]===me}}
}
