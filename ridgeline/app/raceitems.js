// Race items in the browser: boxes, traps and everything that moves on the road,
// what they do to the cars on screen, and the button that uses them. The room
// server decides all of it, see items.js.
import * as T from 'three'
import {ITEMS,KINDS,LAST,OPEN,boxes} from './items.js'
import {createEffects} from './effects.js'
import {parcel,peel,marbles,strip,mouse,vacuum,band,shell,jet,pictures} from './itemmodels.js'
const {sin,cos,min,max,abs,hypot,exp,floor,random,PI}=Math,V=T.Vector3
const $=id=>document.getElementById(id)
const ease=(dt,k)=>1-exp(-dt*k)
const drops={peel,marbles},movers={mouse,vacuum,band}
const SCRAPS=90
// `me` and `name` say who is who, `height` finds the ground, `keyName` the button.
export function createRaceItems({send,sound,height,card,me,name,keyName}){
 const root=new T.Group(),fx=createEffects(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new V(),n=new V(),up=new V(0,1,0),size=new V()
 let state={gone:[],cars:{}},course=-1,spots=[],box=null,ready=false,clock=0,laid=new Map(),moving=new Map(),pools={},calls={}
 let held=null,openUntil=0,flip=0,shownAt=0,line='',lineUntil=0,hunter='',range=90
 root.name='race-items'

 // ---- Boxes ---------------------------------------------------------------------
 function crates(){
   if(box)return
   const {material,ready:shape,sticker,labels}=parcel(),many=(g,mat,count)=>{
     const o=new T.InstancedMesh(g,mat,count);o.count=0;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;root.add(o);return o
   }
   const spot=document.createElement('canvas');spot.width=spot.height=64
   const c=spot.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(10,8,6,.62)');g.addColorStop(1,'rgba(10,8,6,0)');c.fillStyle=g;c.fillRect(0,0,64,64)
   box={body:many(new T.BufferGeometry(),material,48),label:many(labels,sticker,48),
     // A soft patch below shows how high it floats, also without shadows.
     patch:many(new T.PlaneGeometry(1.7,1.7).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),48),
     scrap:many(new T.BoxGeometry(1,.06,.8),new T.MeshStandardMaterial({roughness:.8}),SCRAPS),bits:[]}
   box.label.castShadow=box.patch.castShadow=box.patch.receiveShadow=box.scrap.castShadow=false
   box.scrap.instanceColor=new T.InstancedBufferAttribute(new Float32Array(SCRAPS*3).fill(1),3)
   shape.then(g=>{box.body.geometry=g;ready=true}).catch(e=>console.error('Item scans unavailable',e))
 }
 function place(next){
   course=next
   spots=(boxes[course]??[]).map((b,i)=>({...b,y:b.y??height(b.x,b.z),turn:i*2.4,grown:1}))
 }
 function burst(p,colors,count,force=3.4,big=.26){
   for(let i=0;i<count&&box.bits.length<SCRAPS;i++)box.bits.push({p:new V(p.x+random()-.5,p.y+random()*.9,p.z+random()-.5),v:new V((random()-.5)*2*force,1.6+random()*force,(random()-.5)*2*force),
     r:[random()*6,random()*6,random()*6],w:(random()-.5)*16,s:big*(.4+random()),c:new T.Color(colors[i%colors.length]),left:.9+random()*.7})
 }
 function drawBoxes(dt,eye){
   const gone=new Set(state.gone)
   let count=0
   spots.forEach((b,i)=>{
     b.grown=gone.has(i)?0:min(1,b.grown+dt*3.2)
     if(!b.grown||!ready||hypot(b.x-eye.x,b.z-eye.z)>range)return
     // Comes back with a little overshoot.
     const g=b.grown,s=1.08*(g<1?g*(1+.9*(1-g)):1),y=b.y+.3+.08*sin(clock*2.1+b.turn)
     m.compose(v.set(b.x,y,b.z),q.setFromEuler(e.set(.07*sin(clock*1.3+b.turn),clock*.9+b.turn,.05,'YXZ')),size.setScalar(s))
     box.body.setMatrixAt(count,m);box.label.setMatrixAt(count,m)
     m.makeTranslation(b.x,b.y+.04,b.z);box.patch.setMatrixAt(count++,m)
   })
   for(const o of [box.body,box.label,box.patch]){o.count=count;o.visible=count>0;o.instanceMatrix.needsUpdate=true}
   for(let i=box.bits.length-1;i>=0;i--){
     const b=box.bits[i]
     b.v.y-=13*dt;b.p.addScaledVector(b.v,dt)
     const floor=height(b.p.x,b.p.z,b.p.y+1)+.03
     if(b.p.y<floor){b.p.y=floor;b.v.multiplyScalar(.35).setY(abs(b.v.y)*.3);b.w*=.4}
     b.r[0]+=b.w*dt;b.r[1]+=b.w*.7*dt
     if((b.left-=dt)<=0)box.bits.splice(i,1)
   }
   box.bits.forEach((b,i)=>{
     m.compose(b.p,q.setFromEuler(e.set(...b.r)),size.setScalar(b.s*min(1,b.left*4)))
     box.scrap.setMatrixAt(i,m);box.scrap.setColorAt(i,b.c)
   })
   box.scrap.count=box.bits.length;box.scrap.visible=box.bits.length>0
   if(box.bits.length){box.scrap.instanceMatrix.needsUpdate=true;box.scrap.instanceColor.needsUpdate=true}
 }

 // ---- Things on the road ----------------------------------------------------------
 const take=(kind,make)=>{const o=pools[kind]?.pop()??make(root);o.visible=true;return o}
 const give=(kind,o)=>{o.visible=false;(pools[kind]??=[]).push(o)}
 // Which way is up at this place, over about the size of the thing.
 function slope(x,z,y,a){
   const d=.6,f=(u,w)=>height(x+u,z+w,y+.8)
   n.set(f(-d,0)-f(d,0),2*d,f(0,-d)-f(0,d))
   if(n.y<max(abs(n.x),abs(n.z)))n.set(0,1,0)
   return q.setFromUnitVectors(up,n.normalize()).multiply(new T.Quaternion().setFromAxisAngle(up,a))
 }
 function lay([id,kind,x,y,z,a]){
   const ground=y??height(x,z)
   let o
   const c=cos(a),s=sin(a)
   // A post or a ledge beside the road must not lift one end of it.
   const under=(u,w)=>max(-.6,min(.6,height(x+u*c+w*s,z-u*s+w*c,ground+.8)-ground))
   if(kind==='tape'){o=strip(root,under);o.rotation.y=a}
   else if(kind==='marbles'){o=take(kind,marbles);o.rotation.set(0,a,0);o.settle(under)}
   else{o=take(kind,drops[kind]);o.quaternion.copy(slope(x,z,ground,a))}
   o.position.set(x,ground,z)
   laid.set(id,{o,kind,age:0,y:ground})
 }
 function lift(id){
   const d=laid.get(id);laid.delete(id)
   if(d.kind!=='tape')return give(d.kind,d.o)
   root.remove(d.o);d.o.children[0].geometry.dispose()
 }
 function drive(dt){
   for(const d of laid.values())if(d.age<.35){
     d.age+=dt
     const t=min(1,d.age/.35);d.o.scale.setScalar(.4+.6*t);d.o.position.y=d.y+1.5*t*(1-t)
   }
   for(const [id,k] of moving){
     const [,kind,x,y,z,a,prey]=k.row,o=k.o,ground=y??height(x,z)
     const go=k.fresh?1:ease(dt,16),was=v.copy(o.position)
     o.position.x+=(x+k.vx*k.age-o.position.x)*go;o.position.z+=(z+k.vz*k.age-o.position.z)*go;o.position.y+=(ground-o.position.y)*(k.fresh?1:ease(dt,20))
     k.age=min(.12,k.age+dt)
     if(kind==='band')o.rotation.y=a
     else o.quaternion.slerp(slope(o.position.x,o.position.z,ground,a),k.fresh?1:ease(dt,12))
     k.speed=was.distanceTo(o.position)/max(.001,dt);k.fresh=false
     o.move(dt,k.speed,prey>0)
   }
 }

 // ---- On the cars -------------------------------------------------------------------
 // How far a body reaches, without its antenna.
 const sizes=new WeakMap()
 function extent(rig){
   if(sizes.has(rig))return sizes.get(rig)
   const b=new T.Box3(),inverse=new T.Matrix4()
   rig.p.updateMatrixWorld(true);inverse.copy(rig.p.matrixWorld).invert()
   const thin=o=>{for(let p=o;p&&p!==rig.p;p=p.parent)if(p===rig.whip||p.userData.item)return true;return false}
   rig.p.traverse(o=>{
     if(!o.isMesh||o.isInstancedMesh||!o.visible||thin(o))return
     const at=o.geometry.attributes.position,step=max(1,floor(at.count/150))
     m.multiplyMatrices(inverse,o.matrixWorld)
     for(let i=0;i<at.count;i+=step)b.expandByPoint(v.fromBufferAttribute(at,i).applyMatrix4(m))
   })
   const s={long:max(-b.min.z,b.max.z),front:b.min.z,back:b.max.z,wide:max(-b.min.x,b.max.x),low:b.min.y,high:min(b.max.y,b.min.y+2)}
   sizes.set(rig,s);return s
 }
 function attach(rig,part,make){
   const parts=rig.items??={}
   if(!parts[part]){parts[part]=make(extent(rig));parts[part].userData.item=true}
   return parts[part]
 }
 // Before the car is posed, take off what the last frame added.
 function undress(rig){
   if(!rig.grown)return
   rig.p.position.sub(rig.grown.offset)
   if(rig.grown.hub)for(const {mount} of new Set(rig.wheels)){mount.position.y+=rig.grown.hub;mount.scale.setScalar(1)}
   rig.p.scale.setScalar(1);rig.grown=null
 }
 const powers=['lipo','nitro','pull','wrap','monster','held']
 function dress(rig,id,dt){
   const left=id===me()?fx.left:state.cars[id]?.fx??{},on=k=>(left[k]??0)>0,used=calls[id]>clock
   if(!rig.items&&!used&&!powers.some(on))return
   const s=extent(rig),grow=rig.grow??={monster:0,held:0,speed:0}
   // A spring, so tires pop up to size.
   grow.speed+=((on('monster')?1:0)-grow.monster)*150*dt-grow.speed*min(1,15*dt)
   grow.monster+=grow.speed*dt;grow.held+=((on('held')?1:0)-grow.held)*ease(dt,on('held')?9:14)
   if(abs(grow.monster)<.004&&!on('monster'))grow.monster=grow.speed=0
   const k=(1+(rig.ride?.45:.27)*grow.monster)*(1-.68*grow.held)
   if(grow.monster||grow.held>.01){
     const hub=!rig.ride&&rig.wheels&&grow.monster?.38*grow.monster*rig.model.radius:0
     rig.grown={hub,offset:new V(0,-s.low*(k-1)+hub*k*1.9,0).applyQuaternion(rig.p.quaternion)}
     // The wheels grow more than the body and carry it higher.
     if(hub)for(const {mount} of new Set(rig.wheels)){mount.position.y-=hub;mount.scale.setScalar(1+.38*grow.monster)}
     rig.p.scale.setScalar(k);rig.p.position.add(rig.grown.offset)
   }
   const boost=on('lipo')||on('nitro')
   if(boost||rig.items?.jets){
     const jets=attach(rig,'jets',s=>{const p=new T.Group();for(const x of [-.2,.2]){const j=jet(p);j.position.set(x*min(1,s.wide),0,0)}p.position.set(0,s.low+.42*(s.high-s.low),s.back-.06);rig.p.add(p);return p})
     jets.visible=boost
     if(boost)for(const j of jets.children){
       const u=j.material.uniforms
       u.time.value=clock+j.position.x;u.hot.value.setHex(on('nitro')?0xff8a2a:0x9fd4ff);u.tip.value.setHex(on('nitro')?0x3f6dff:0x2a5cff)
       j.scale.set(1.7,1.7,(on('nitro')?2.3:1.7)*(.85+.3*random()))
     }
   }
   const wear=(kind,show,make)=>{if(show||rig.items?.[kind])attach(rig,kind,make).visible=show}
   wear('wrap',on('wrap'),s=>shell(rig.p,{long:s.long+.12,wide:s.wide+.1,low:s.low+.12,high:s.high+.1}))
   wear('lipo',on('lipo'),s=>{const o=pictures.lipo(rig.p);o.position.set(0,s.high-.04,.15);o.rotation.y=PI/2;o.scale.setScalar(.72);return o})
   wear('magnet',on('pull'),s=>{const o=pictures.magnet(rig.p);o.position.set(0,s.low+.45,s.front-.62);o.rotation.x=PI/2;o.scale.setScalar(.95);return o})
   wear('radio',!!used,s=>{const o=pictures.jammer(rig.p);o.position.set(0,s.high-.05,.1);o.scale.setScalar(.8);return o})
 }

 // ---- News from the server -------------------------------------------------------------
 const whose=id=>id===me()?'Your':name(id)+'’s'
 function tell(text,tone='',seconds=2.3){
   line=text;lineUntil=clock+seconds
   const el=$('raceNews');el.textContent=text;el.dataset.tone=tone;el.hidden=false
 }
 const where=id=>id===me()?own:peers.get(id)?.p.position
 let own=null,peers=new Map(),eyes=null
 // Loudness and side for something at p, as the camera hears it.
 function play(clip,p,power=1){
   if(!p||!own)return sound.item?.(clip,power,0)
   const d=p.distanceTo(own),c=eyes?.matrixWorld.elements,x=p.x-(eyes?.position.x??0),z=p.z-(eyes?.position.z??0)
   if(d<75)sound.item?.(clip,power/(1+d*.11),c?.75*(x*c[0]+z*c[2])/max(1,hypot(x,z)):0)
 }
 function event([what,a,b,c]){
   const mine=a===me()
   if(what==='box'){
     const s=spots[b];if(!s)return
     s.grown=0;burst(s,[0xb98d5e,0xa67b4d,0xc9a173,0xefece3],14);play('box',v.set(s.x,s.y,s.z),mine?1:.8)
   }else if(what==='use'){
     play(b,where(a));if(b==='jammer')calls[a]=clock+LAST.jam
   }else if(what==='hit'){
     const p=where(a);play(b==='vacuum'?'gulp':b==='marbles'?'marbles':b==='jammer'?'static':'hit',p)
     if(b==='peel'||b==='mouse')play('slip',p,.8)
     if(mine)tell(c===me()?'You ran into your own '+ITEMS[b].name:name(c)+'’s '+ITEMS[b].name+' got you','bad')
     else if(c===me())tell(whose(c)+' '+ITEMS[b].name+' got '+name(a),'good')
   }else if(what==='block'){
     const p=where(a);if(p)burst(v.copy(p),[0xf4fbff,0xdfeef4],16,3.8,.2)
     play('pop',p)
     if(mine)tell('Bubble Wrap took the hit','good');else if(c===me())tell(name(a)+'’s Bubble Wrap blocked it')
   }else if(what==='steal'){
     play('magnet',where(a))
     if(mine)tell('You took '+name(c)+'’s '+ITEMS[b].name,'good');else if(c===me())tell(name(a)+' took your '+ITEMS[b].name,'bad')
   }else if(what==='deny'){
     if(mine){tell(held==='magnet'?'Nobody close enough ahead':'Nobody ahead of you');sound.item?.('deny',.7,0)}
   }else if(what==='bounce'){const k=moving.get(a);if(k)play('twang',k.o.position,.7)}
   else if(what==='snag'){const k=moving.get(a);if(k)play('hit',k.o.position,.5)}
 }
 function receive(packet){
   if(packet.gone)state.gone=packet.gone
   if(packet.cars){
     const mine=packet.cars[me()]
     // The box is being opened: shuffle through the pictures first.
     if(mine?.item&&mine.wait>OPEN*.6&&!state.cars[me()]?.item)openUntil=clock+mine.wait/1000
     state.cars=packet.cars
     for(const c of Object.values(state.cars))for(const k in c.fx)c.fx[k]/=1000
     fx.set(Object.fromEntries(Object.entries(mine?.fx??{}).map(([k,t])=>[k,t*1000])))
   }
   for(const row of packet.news??[])event(row)
   if(packet.drops){
     const now=new Set(packet.drops.map(d=>d[0]))
     for(const id of [...laid.keys()])if(!now.has(id))lift(id)
     for(const d of packet.drops)if(!laid.has(d[0]))lay(d)
   }
   if(packet.movers){
     const now=new Set(packet.movers.map(d=>d[0]))
     for(const [id,k] of moving)if(!now.has(id)){moving.delete(id);give(k.row[1],k.o)}
     for(const row of packet.movers){
       const k=moving.get(row[0]),at=performance.now()
       if(!k){const o=take(row[1],movers[row[1]]);moving.set(row[0],{o,row,at,vx:0,vz:0,age:0,fresh:true,speed:0});continue}
       const t=max(.015,(at-k.at)/1000)
       // Packets bunch up, so a single gap says little about the speed.
       k.vx+=((row[2]-k.row[2])/t-k.vx)*.35;k.vz+=((row[4]-k.row[4])/t-k.vz)*.35
       Object.assign(k,{row,at,age:0})
     }
   }
 }
 function clear(){
   for(const id of [...laid.keys()])lift(id)
   for(const [id,k] of moving){moving.delete(id);give(k.row[1],k.o)}
   state={gone:[],cars:{}};fx.clear();calls={};held=null;openUntil=0;hunter='';lineUntil=0;line=''
   if(box)box.bits.length=0
   $('raceNews').hidden=$('raceItem').hidden=true;sound.chase?.(0,0)
 }

 // ---- The button ------------------------------------------------------------------------
 const button=$('raceItem'),picture=$('itemPicture'),pips=$('itemUses'),label=$('itemName')
 let shown=null
 function draw(show){
   const mine=state.cars[me()],item=show?mine?.item??null:null,opening=item&&clock<openUntil
   button.hidden=!show
   if(!show){$('raceNews').hidden=true;return}
   const kind=opening?KINDS[floor(clock*13)%KINDS.length]:item
   if(kind!==shown){
     shown=kind;picture.hidden=!kind
     if(kind)picture.src=card('item-'+kind)
     if(opening)sound.item?.('tick',.35,0)
   }
   if(item&&!opening&&held!==item){
     held=item;shownAt=clock;sound.item?.('ready',.6,0)
     label.replaceChildren(Object.assign(document.createElement('b'),{textContent:ITEMS[item].name}),ITEMS[item].note)
     button.setAttribute('aria-label','Use '+ITEMS[item].name)
   }else if(!item&&held){held=null;button.setAttribute('aria-label','No item')}
   button.classList.toggle('full',!!item&&!opening);button.classList.toggle('opening',!!opening)
   button.disabled=!item||opening
   label.hidden=!(item&&!opening&&clock-shownAt<4)
   const uses=item&&!opening?mine.uses??1:0
   if(pips.childElementCount!==(uses>1?uses:0))pips.replaceChildren(...Array.from({length:uses>1?uses:0},()=>document.createElement('i')))
   if($('itemKey').textContent!==keyName())$('itemKey').textContent=keyName()
   // Something is after this car.
   let next=''
   for(const {row,o} of moving.values())if(row[6]===-me()&&own&&o.position.distanceTo(own)<75)next=ITEMS[row[1]].name+' is coming for you'
   if(next&&next!==hunter)sound.item?.('warn',.8,0)
   hunter=next
   const el=$('raceNews')
   if(clock<lineUntil)return
   if(el.textContent!==next){el.textContent=next;el.dataset.tone='bad'}
   el.hidden=!next
 }
 function use(){
   if(!held||clock<openUntil)return false
   send({use:true});button.classList.remove('press');void button.offsetWidth;button.classList.add('press')
   return true
 }
 button.onclick=use
 return {receive,clear,use,undress,dress,effects:fx,
   get holding(){return !!held},
   // Where a magnet pulls to.
   get aim(){const to=state.cars[me()]?.to;return to?peers.get(to)?.proxy?.p??null:null},
   monster:id=>(state.cars[id]?.fx?.monster??0)>0,
   // How much further back the camera should be, and how much wider.
   back(rig){return 1+.3*max(0,rig.grow?.monster??0)},
   rush:()=>fx.on('lipo')||fx.on('nitro')||fx.on('pull')?1:0,
   // Shows everything once out of sight, so that the first use never stutters.
   warm(gl,cam,scene){
     crates();sound.item?.('tick',0,0)
     for(const [kind,make] of Object.entries({...drops,...movers}))if(!pools[kind])give(kind,make(root))
     if(!pools.warm){pools.warm=[]
       const o=new T.Group();root.add(o)
       for(const kind of ['lipo','magnet','jammer'])pictures[kind](o)
       shell(o,{long:1.5,wide:.8,low:0,high:1});jet(o)
       if(scene!==root.parent)scene.add(root)
       gl.compileAsync(root,cam,scene).catch(()=>{}).then(()=>root.remove(o))
     }
   },
   // Once a frame, after the cars are in place.
   update({dt,scene,index,cam,sim,others,on,show,near=90}){
     clock+=dt;range=near
     own=sim.p;peers=others;eyes=cam
     root.visible=on
     if(!on){if(!button.hidden)draw(false);return}
     crates()
     if(root.parent!==scene)scene.add(root)
     if(course!==index)place(index)
     for(const c of Object.values(state.cars))for(const k in c.fx)c.fx[k]=max(0,c.fx[k]-dt)
     drawBoxes(dt,cam.position);drive(dt)
     let humming=0,ticking=0
     for(const {o,row} of moving.values()){
       const near=1/(1+(o.position.distanceTo(own)*.09)**2)
       if(row[1]==='vacuum')humming=max(humming,near);else if(row[1]==='mouse')ticking=max(ticking,near)
     }
     sound.chase?.(humming,ticking)
     draw(show)
   },
   reset(){course=-1}}
}
