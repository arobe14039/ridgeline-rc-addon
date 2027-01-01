import {isLean} from './pictures.js'
import {sling} from './flight.js'
import {liftMagnet,REACH} from './helicopter.js'
import {createHoist,swing,carry} from './hoist.js'
import * as T from './node_modules/three/build/three.module.js'
import {anchors} from './shared.js'
import {bubbleSheets} from './tabletop.js'
import {overlap,strike} from './props.js'
import {lengthText} from './units.js'
import {createTwines} from './roamtwine.js'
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

// On the Kitchen's bubble wrap the twine lies on the bubbles, which are only drawn.
const wrapped=(X,Z)=>bubbleSheets.some(({x,z,w,d,a})=>{const u=X-x,v=Z-z,c=Math.cos(a),s=Math.sin(a);return abs(u*c-v*s)<w/2&&abs(u*s+v*c)<d/2})

// stages[course] supplies {items, loose, height, solid} and, for the
// kitchen bridge, {bridge, deflect}.
export function createRescue(stages,send,nameOf,solids){
 // `heard`: the server moves the toys. `alone`: in a trial they stay where they
 // belong for this driver, whatever others do to them.
 let live=false,heard=false,alone=false,links=[],requests=[],me,own,last=0,rate=0,held=0,expiry=0
 let nearby=[],bridge=[0,0],bend=0,lean=0
 let catching=false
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
 const post=new T.LatheGeometry([[0,-.35],[.2,-.35],[.212,-.335],[.205,-.315],[.15,-.3],[.125,-.27],[.095,-.25],...Array.from({length:isLean()?13:49},(_,i,k=isLean()?4:1)=>[.092+.014*Math.cos(i*k*Math.PI/4),-.24+i*k*.0095]),[.095,.23],[.135,.245],[.14,.27],[.135,.3],[.07,.33],[0,.34]].map(p=>new T.Vector2(...p)),isLean()?14:28),eye=new T.TorusGeometry(.19,.056,isLean()?7:16,isLean()?20:48)
 const steel=new T.MeshStandardMaterial({color:0x333943,metalness:.48})
 const orange=new T.MeshStandardMaterial({color:0xff740e,emissive:0x8e3003})
 const vertical=new V(0,1,0),twines=createTwines({height:(x,z,y,head)=>height(x,z,y,head)+(stage===stages[1]&&y>-2&&wrapped(x,z)?.2:0),top:topAt,posts:(x,z)=>solids?.(x,z)})
 const hoists=new Map(),wire=new T.CylinderGeometry(.021,.021,1,6)
 const braid=new T.MeshStandardMaterial({color:0xaeb4b8,metalness:.6,roughness:.4})
 const posts=new T.Group(),weight=[['cylinder',[.16,.33],[0,0,0]]]
 const f=new V(),arm=new V(),torque=new V()
 function course(scene,index,height){
   clear()
   stage=stages[index]||null;loose=sets[index]??=prepare(stage)
   for(const o of posts.children)o.dispose()
   posts.clear();scene.add(posts)
   // Two draws, however many anchors there are.
   const list=anchors[index],pins=new T.InstancedMesh(post,steel,list.length),rings=new T.InstancedMesh(eye,orange,list.length),at=new T.Matrix4()
   list.forEach(([x,z],i)=>{
     const y=height(x,z)
     pins.setMatrixAt(i,at.makeTranslation(x,y+.35,z));rings.setMatrixAt(i,at.makeTranslation(x,y+.8,z))
   })
   if(list.length)posts.add(pins,rings)
 }
 const tidy=()=>{for(const o of loose){o.mesh.position.copy(o.initial);o.mesh.quaternion.copy(o.rotation);o.vx=o.vz=o.touch=0}}
 function seclude(on){
   if(on===alone)return
   alone=on;live=heard&&!on;nearby=[]
   if(on){bend=lean=0;stage?.bridge?.(0,0);tidy()}
   else if(live)for(const o of loose){o.mesh.position.copy(o.p);o.mesh.quaternion.copy(o.q)}
 }
 function clear(){
   links=[];requests=[];own=null;held=rate=0;live=heard=false;nearby=[]
   bridge=[0,0];bend=lean=0;stage?.bridge?.(0,0)
   tidy()
   for(const pilot of hoists.keys())drop(pilot)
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
   if(msg.full&&!msg.objects.length&&heard)clear()
   bridge=msg.bridge
   for(const [i,...a] of msg.objects){
     const o=loose[i]
     o.p.fromArray(a);o.q.fromArray(a,3).normalize()
     if(!alone&&(!live||o.p.distanceToSquared(o.mesh.position)>16)){
       o.mesh.position.copy(o.p);o.mesh.quaternion.copy(o.q)
     }
     heard=true;live=!alone
   }
   links=msg.links;requests=msg.requests
   own=links.find(l=>l[0]===me||l[1]===me)
   const incoming=requests.some(r=>r[1]===me)
   $('rescueLabel').textContent=own?.[2]===-2&&own[0]===me?(own[14]?'Magnet ON':'Magnet OFF'):incoming?'Accept tow?':own?'Detach':'Rescue'
   $('reel').hidden=own?.[0]!==me
   if(!own)held=rate=0
 }
 function menu(container,sim,states,index){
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
     container.append(group)
     return
   }
   const pending=requests.find(r=>r.includes(me))
   if(own)option('Detach line','release')
   else if(pending){
     if(pending[1]===me)option('Accept tow from '+nameOf(pending[0]),'accept',pending[0])
     option(pending[1]===me?'Decline tow':'Cancel request','release')
   }else{
     const list=anchors[index].map(([x,z],i)=>({i,x,z,d:hypot(x-sim.p.x,z-sim.p.z)}))
     for(const {x,z,d,i} of list.filter(o=>o.d<32).sort((a,b)=>a.d-b.d).slice(0,3)){
       const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(x-sim.p.x,sim.p.z-z)*4/Math.PI)+8)%8]
       option('Anchor '+dir+' · '+lengthText(d),'anchor',i)
     }
     for(const state of states){const [id,x,z]=state;if(state[18]!==2&&state[18]!==5&&state[18]!==10&&state[18]!==12&&id!==me&&hypot(x-sim.p.x,z-sim.p.z)<32)option('Tow '+nameOf(id),'ask',id)}
     if(!group.querySelector('button'))group.append('Move closer to an orange anchor or another driver.')
   }
   option('Right truck','right')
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
   if(now>expiry){
     const pad=document.body.classList.contains('controller'),magnet=own?.[2]===-2
     // The keys of a tow line stand in the row of keys, as in the Unreal game.
     $('cableStatus').textContent=magnet?['MAGNET',lengthText(own[3]),pad?'RB to detach':!['touch','guest'].some(c=>document.body.classList.contains(c))&&'T to detach'].filter(Boolean).join('  ·  '):''
   }
   if(now>expiry&&own?.[2]===-2&&own[0]===me){
     const h=sim.p.y-sim.height(sim.p.x,sim.p.z)
     $('cableStatus').textContent=(own[1]?'LIFTING '+nameOf(own[1]).toUpperCase():catching?'LIFTING':own[14]?'ARMED':'STANDBY')+' · '+lengthText(own[3])+' line · '+lengthText(max(0,h))+' up'
   }
 }
 function drop(pilot){
   const h=hoists.get(pilot)
   h.cable.removeFromParent();h.cable.dispose();h.magnet.p.removeFromParent()
   hoists.delete(pilot)
 }
 // Cable and magnet of one helicopter. The heavy magnet swings on its own.
 // The light cable follows between the two ends, bowing in the wind and
 // going slack when the magnet rests on the ground.
 // Where the magnet touches: the roof rack, the Mud Newt's roll cage, the quad's rear rack and the bike's seat.
 const lids={thistlejack:[0,.92,.68],brackenback:[0,.87,.25],crumpet:[0,.62,.08],whirligust:[0,.62,.3],atv:[0,.67,.85],nettlewasp:[0,.38,.2],monster:[0,1.14,.08],buggy:[0,.2,.1],sprint:[0,.93,0],crag:[0,.87,.05],desert:[0,.98,.08],formula:[0,.42,.1]}
 const LINKS=14,GRAVITY=-9.81
 const place=new T.Matrix4(),size=new V(),turn=new T.Quaternion(),still=new V(),axis=new V()
 function hoist(scene,data,craft,load,dt,height){
   let h=hoists.get(data[0])
   if(!h){
     h={swing:createHoist(),magnet:liftMagnet(),cable:new T.InstancedMesh(wire,braid,LINKS),
      axis:new V(0,1,0),spin:new V(),nodes:Array.from({length:LINKS+1},()=>({p:new V(),old:new V()})),fresh:true}
     h.cable.frustumCulled=false;h.cable.castShadow=true
     hoists.set(data[0],h)
   }
   if(h.cable.parent!==scene)scene.add(h.cable,h.magnet.p)
   const {nodes,magnet}=h,s=h.swing,v=craft.v
   const top=new V(0,-.74,0).applyQuaternion(craft.q).add(craft.p)
   s.length+=((s.length?data[3]:0)-s.length)*(1-Math.exp(-dt*14))
   if(!s.length)s.length=data[3]
   const length=s.length
   if(load){
     const roof=new V(...lids[load.model.body]??[0,load.model.roof??.86,0]).applyQuaternion(load.q).add(load.p).sub(top)
     carry(s,v.toArray(),roof.toArray(),load.v.toArray(),dt)
     axis.set(0,1,0).applyQuaternion(load.q)
   }else{
     swing(s,v.toArray(),length,(x,y,z)=>height(top.x+x,top.z+z,top.y+y+.5)+.02-top.y,dt)
     if(s.grounded)axis.set(0,1,0)
     else axis.fromArray(s.r).multiplyScalar(-1).normalize()
   }
   // The magnet rocks on its shackle instead of tracking the cable exactly.
   for(let t=min(dt,.1);t>0;t-=1/120){
     const k=min(t,1/120),stiff=load||s.grounded?420:190
     h.spin.addScaledVector(f.subVectors(axis,h.axis),stiff*k).multiplyScalar(Math.exp(-k*(load||s.grounded?22:3.2)))
     h.axis.addScaledVector(h.spin,k).normalize()
   }
   magnet.power(data[14])
   const end=arm.fromArray(s.r).addScaledVector(h.axis,REACH)
   magnet.p.position.copy(top).add(end)
   magnet.p.quaternion.setFromUnitVectors(vertical,h.axis)
   const first=nodes[0],last=nodes[LINKS]
   if(h.fresh)nodes.forEach((n,i)=>{n.p.copy(end).multiplyScalar(i/LINKS);n.old.copy(n.p)})
   h.fresh=false
   // The rocking magnet leaves a little play that a taut cable never shows.
   const reach=end.length(),rest=(reach+(load?0:max(0,length-REACH-reach-.05)))/LINKS
   const steps=max(1,Math.round(min(dt,.05)*120)),k=min(dt,.05)/steps
   const slack=rest*LINKS-reach>.03
   for(let step=0;step<steps;step++){
     const damp=Math.exp(-k*2.4)
     for(let i=1;i<LINKS;i++){
       const {p,old}=nodes[i]
       f.subVectors(p,old).multiplyScalar(damp)
       old.copy(p);p.add(f)
       p.x-=(s.a[0]+v.x*.4)*k*k;p.z-=(s.a[2]+v.z*.4)*k*k
       p.y+=GRAVITY*k*k
     }
     for(let pass=0;pass<14;pass++){
       first.p.copy(still);last.p.copy(end)
       for(let i=0;i<LINKS;i++){
         const a=nodes[i],b=nodes[i+1]
         f.subVectors(b.p,a.p)
         const d=f.length()||1e-6,fix=(d-rest)/d
         const wa=i?1:0,wb=i+1<LINKS?1:0
         a.p.addScaledVector(f,fix*wa/(wa+wb));b.p.addScaledVector(f,-fix*wb/(wa+wb))
       }
     }
   }
   if(slack)for(let i=1;i<LINKS;i++){
     const p=nodes[i].p,floor=height(top.x+p.x,top.z+p.z,top.y+p.y+.5)+.025-top.y
     if(p.y<floor){p.y=floor;nodes[i].old.lerp(p,.6)}
   }
   for(let i=0;i<LINKS;i++){
     const a=nodes[i].p,b=nodes[i+1].p
     f.subVectors(b,a)
     const d=f.length()||1e-6
     turn.setFromUnitVectors(vertical,f.multiplyScalar(1/d))
     torque.addVectors(a,b).multiplyScalar(.5).add(top)
     h.cable.setMatrixAt(i,place.compose(torque,turn,size.set(1,d*1.02,1)))
   }
   h.cable.instanceMatrix.needsUpdate=true
 }
 // Draw after the vehicles have moved, so lines stay on their hooks.
 function draw(scene,sim,dt,others){
   const body=id=>id===me?sim:others.get(id)?.proxy
   for(const pilot of hoists.keys())if(!links.some(l=>l[2]===-2&&l[0]===pilot))drop(pilot)
   const lines=[]
   for(const data of links){
     if(data[2]===-2){
       const craft=body(data[0])
       if(craft)hoist(scene,data,craft,data[1]?body(data[1]):null,dt,sim.height)
       else if(hoists.has(data[0]))drop(data[0])
       continue
     }
     lines.push(data)
   }
   const cars=new Map();if(lines.length){cars.set(me,{p:sim.p,q:sim.q,model:sim.model});for(const [id,o] of others)if(o.proxy&&o.p.visible&&!o.fly)cars.set(id,{p:o.p.position,q:o.p.quaternion,model:o.model})
     for(const o of loose){o.inv.copy(o.mesh.quaternion).invert();o.up.set(0,1,0).applyQuaternion(o.inv)}}
   twines.draw(scene,lines,cars,live?loose:[],dt)
 }
 // Balls, cans and cubes are pushed by the room server, which answers a
 // moment later. Move them ahead of the bumper at once, and let their weight
 // slow the vehicle. One that is wedged stops it.
 function shove(rig,dt,list=loose,moves=live){
   let hard=0
   for(const o of list){
     const {shape:s,mesh}=o,p=mesh.position
     if(s.kind==='pencil'||s.kind==='book'&&!cube(s))continue
     if(o.touch>0&&(o.touch-=dt)<=0)o.vx=o.vz=0
     if(p.distanceToSquared(rig.p)>(o.range+3)**2)continue
     if(s.kind==='can'&&abs(1-2*(mesh.quaternion.x**2+mesh.quaternion.z**2))<.8)continue
     const r=cube(s)?s.w*1.08:s.r,tall=s.h??s.r,hit=overlap(rig,p.x,p.z,r,p.y-tall,p.y+tall)
     if(!hit)continue
     o.touch=.4
     if(!moves){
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
 // Does a toy of the room lie within `wide` and `long` of this place? Not one so
 // thin that a car stands on it.
 const across=new V(),half=new V()
 function near(x,z,wide,long){
   return loose.some(({shape:s,mesh,p})=>{
     if(s.kind==='pencil'||s.kind==='book'&&!cube(s))return false
     const at=live?p:mesh.position
     half.set(0,0,0)
     for(const [i,n] of [s.w??s.r,s.h??s.r,s.d??s.r].entries()){across.set(+!i,+(i===1),+(i===2)).applyQuaternion(mesh.quaternion);half.x+=abs(across.x)*n;half.z+=abs(across.z)*n}
     return abs(at.x-x)<wide+half.x&&abs(at.z-z)<long+half.z
   })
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
   arm.set(0,.04,(sim.model.halfLength??1.55)*(own[follower?15:14]?1:-1)).applyQuaternion(sim.q)
   torque.crossVectors(arm,f).multiplyScalar(.55).clampLength(0,dt*9)
   sim.omega.add(torque)
 }
 function height(x,z,y,head){
   if(!live)return stage.height(x,z,y,head)
   let h=stage.solid(x,z,y,head)
   // The bridge sags. The worktop below it does not.
   if(stage.deflect&&h>.05&&abs(x)<1.91&&z< -3&&z> -19)h-=stage.deflect(x,z)
   for(const o of nearby)h=max(h,topAt(o,x,z))
   return h
 }
 for(const [id,sign] of [['in',-1],['out',1]]){
   const b=$('reel'+id)
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held=sign}
   b.onlostpointercapture=()=>held=0
 }
 return {course,seclude,
   // For the tow line: what lies loose on this course, as [its number, where].
   // Whose line hangs on thing `k` of the Kitchen's jobs: 'me', 'other' or nothing.
   holds(k){const l=links.find(l=>l[2]===-10-k);return l?l[0]===me?'me':'other':''},
   get loose(){return live?loose.map((o,i)=>[i,o.mesh.position]):[]},forget(index){sets[index]=undefined},clear,receive,menu,notify,release,update,draw,pull,shove,near,height,
   // What loose objects can be hit by: server toys and swinging magnets.
   get toys(){return alone?[]:[...live?loose.map(o=>o.solid).filter(Boolean):[],...[...hoists].map(([id,{magnet:{p}}])=>({id:'magnet'+id,shape:weight,p:p.position,q:p.quaternion}))]},
   get hoists(){return hoists},
   // The face of the driver's own magnet while it is on and carries no vehicle, for debris.js; `has` is told what hangs on it.
   get face(){const h=own?.[2]===-2&&own[0]===me&&own[14]&&!own[1]&&hoists.get(me);return h?{p:new V(0,-REACH,0).applyQuaternion(h.magnet.p.quaternion).add(h.magnet.p.position)}:null},
   has(thing){catching=thing},
   magnet(){send({action:'magnet'})},reset(){send({action:'reset'})},
   get loaded(){return own?.[2]===-2&&!!own[1]},
   get length(){return own?.[3]||2.5},
   get live(){return live},get attached(){return !!own},get towed(){return own?.[1]===me}}
}
