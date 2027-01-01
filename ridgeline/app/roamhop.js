// The Victory Hop in the browser: the tape measure, a pin with a flag at everybody's longest jump, the felt target, and what this
// player jumps. Everybody measures themselves; the marks travel with the names (server.cjs). From ridgeline-unreal, Roam/RidgeHop.cpp.
import * as T from 'three'
import {roamModel,roamShape} from './roammodels.js'
import {HOP,KINDS,RIDES,createTry,jumpOf,stopOf,further,nearer,spread,table} from './roamhoprules.js'
import {filled,solidThing,roomPart} from './roamsolid.js'
import {addPart} from './roomparts.js'
import {holdOut} from './moverparts.js'
const {hypot,max,min,ceil,PI}=Math,NEWS=3.5,FAR=170
// `o`: sim, me, course, scene, cam, height, kept, keep, marks(): by driver, name(id), tint(id), kind(): of the vehicle driven,
// free(): driving on the ground with nothing else on, length(metres) as text, say, play, send, teleport, done(id), finish().
export function createHop(o){
 const root=new T.Group(),pins=new Map(),spot=new T.Vector3(),was=new T.Vector3()
 let built=null,off=null,t=createTry(),ask=0,near=false,far=0,age=99,news=null,told=false,rows=[],known=new Map(),look=0,clock=0
 root.name='roam hop'
 const mine=()=>o.kept.hop??=[[0,0],[0,0],[0,0]]
 // The tea towel comes with the room: without it there is no contest.
 const there=()=>o.course()===1&&o.height(112,HOP.z,12)>.4
 function build(){
   const tape=roamModel('HopTape'),target=roamModel('HopTarget');tape.position.set(HOP.lip,0,-44.9);tape.rotation.y=PI;target.position.set(HOP.goal[0],0,HOP.goal[1]);root.add(tape,target)
   const g=roamShape('HopTape'),pin=roamShape('HopPin')
   const still=solidThing(filled(g.attributes.position.array,g.index.array,{put:([x,y,z])=>[-x,y,-z]}),{x:HOP.lip,y:0,z:-44.9,lean:0})
   off=addPart(roomPart([still],holdOut));built={map:filled(pin.attributes.position.array,pin.index.array,{step:.1})}
 }
 // Head and flag in the player's color, the needle stays steel.
 function pinOf(key,id){
   let p=pins.get(key);if(p)return p
   const mesh=roamModel('HopPin'),g=mesh.geometry=mesh.geometry.clone(),P=g.attributes.position,C=g.attributes.paint=g.attributes.paint.clone(),c=new T.Color(o.tint(id))
   for(let i=0;i<P.count;i++)if(P.getY(i)>1.75)C.setXYZ(i,Math.sqrt(c.r),Math.sqrt(c.g),Math.sqrt(c.b)) // drawn as its square
   p={mesh,at:null,off:null};root.add(mesh);pins.set(key,p);return p
 }
 const drop=(key,p)=>{p.off?.();p.mesh.removeFromParent();p.mesh.geometry.dispose();pins.delete(key)}
 function stand(){
   const list=[...rows].sort((a,b)=>a.jump-b.jump||a.kind-b.kind||a.id-b.id),along=spread(list.map(r=>r.jump/100)),used=new Set()
   list.forEach((r,i)=>{
     const key=r.kind+':'+r.id,x=HOP.lip-along[i];used.add(key);const p=pinOf(key,r.id)
     if(p.at!==null&&Math.abs(p.at-x)<.01)return
     // Solid, so it never moves into somebody.
     if(p.at!==null&&[o.sim().p,...o.bodies()].some(b=>hypot(b.x-x,b.y,b.z-HOP.pins)<5))return
     p.off?.();p.at=x;p.mesh.position.set(x,0,HOP.pins);p.off=addPart(roomPart([solidThing(built.map,{x,y:0,z:HOP.pins,lean:0})],holdOut))
   })
   for(const [key,p] of pins)if(!used.has(key))drop(key,p)
 }
 // Everybody's marks. Who has just taken the lead is told to those who have jumped themselves.
 function collect(){
   const me=o.me(),all=o.marks(),best=[0,1,2].map(k=>max(0,...rows.filter(r=>r.kind===k).map(r=>r.jump)));let lead=null
   rows=[]
   const add=(id,l)=>l.forEach(([jump,stop],kind)=>{if(jump)rows.push({id,kind,jump,stop})})
   add(me,mine());if(JSON.stringify(all[me]??[[0,0],[0,0],[0,0]])!==JSON.stringify(mine()))o.send({do:'hop',marks:mine()})
   for(const [n,l] of Object.entries(all)){
     const id=+n;if(id===me)continue
     // A mark that somebody brings along is no news. One made here is.
     const before=known.get(id);l.forEach(([jump],k)=>{if(before&&jump>before[k]&&jump>best[k]){lead={id,kind:k,jump};best[k]=jump}})
     known.set(id,l.map(r=>r[0]));add(id,l)
   }
   for(const id of o.ids())if(id!==me&&!known.has(id))known.set(id,[0,0,0])
   for(const id of known.keys())if(!o.ids().includes(id))known.delete(id)
   if(lead&&mine().some(r=>r[0])&&o.free())o.say(o.name(lead.id)+' jumped '+o.length(lead.jump/100)+' at the Victory Hop, the longest here in a '+RIDES[lead.kind],'',4)
 }
 const tell=(title,line,good)=>{news={title,line,good};age=0}
 function measure(dt){
   const s=o.sim(),p=s.p;age+=dt;ask=max(0,ask-dt)
   near=o.free()&&p.x>38&&p.x<195&&p.z>-60&&p.z<-15&&p.y>-2&&p.y<25
   if(!near){t.drop();ask=0;age=99;was.copy(p);return}
   const speed=s.v.length()
   // Set down somewhere else: that was no driving.
   if(was.distanceTo(p)>3+3*speed*dt){t.drop();ask=0}
   was.copy(p);const along=HOP.lip-p.x;let touch=along
   for(const w of s.wheels)if(w.load>0)touch=min(touch,HOP.lip-spot.set(w.x,0,w.z).applyQuaternion(s.q).add(p).x)
   far=along
   if(!told&&t.stage==='ramp'){told=true;if(!mine().some(r=>r[0]))o.say('The Victory Hop: jump far, then stop on the golden field','',5)}
   const came=t.step({along,across:p.z-HOP.z,touch,speed,way:-s.v.x,gap:hypot(p.x-HOP.goal[0],p.z-HOP.goal[1]),air:!s.wheels.some(w=>w.load>0)},dt);if(!came)return
   const kind=o.kind(),own=mine()[kind]
   if(came==='lands'){
     const n=jumpOf(t.jump),best=further(n,own[0]);if(best){own[0]=n;o.keep();look=0;o.play('done',.7)}
     tell(o.length(t.jump),'',best);return
   }
   ask=HOP.again
   if(came==='misses')tell('Beside the towel','That one does not count',false)
   // What was jumped stays on the screen, and how the stop went below it.
   else if(came!=='stops')tell(news.title,came==='late'?'Too late for the target':'Not on the target',news.good)
   else{
     const n=stopOf(t.gap),best=nearer(n,own[1]);if(best){own[1]=n;o.keep();look=0;o.play('done',.7)}
     tell(news.title,o.length(t.gap)+' from the middle'+(best?', your best stop':''),best||news.good)
     if(t.gap<=HOP.gold&&!o.done('hop'))o.finish()
   }
 }
 return {there,
   // Its place in the list of the Kitchen's jobs.
   job:{id:'hop',name:'The Victory Hop',what:'Jump far, stop on the gold',start:HOP.runUp,sign:[110,4.8,-36.9]},
   get asks(){return ask>0},get ask(){return ask},
   press(yes){ask=0;if(!yes)return;t.drop();age=99;const {x,y,z,a}=HOP.runUp;o.teleport({x,y,z:z+(o.ids().indexOf(o.me())%3-1)*3.3,a})},
   // {title, line, good}: the length while it grows, and how it went.
   get news(){
     if(!near)return null
     if(t.stage==='air'&&far>HOP.least)return {title:o.length(far),line:'In the air',good:false}
     if(t.stage==='rolls')return {...news,line:'Stop on the gold! '+ceil(t.left)}
     return age<NEWS?news:null
   },
   // The board for whoever is near: {head} or [name, color, jump, stop, mine, lead, near].
   get board(){
     if(!near||!rows.length)return null
     return table(rows,o.kind(),o.me(),ask>0?3:6).map(r=>'head' in r?{head:KINDS[r.head]}:[o.name(r.id),o.tint(r.id),o.length(r.jump/100),r.stop?o.length((r.stop-1)/100):'none',r.id===o.me(),r.lead,r.near])
   },
   update(dt){
     if(o.course()!==1){if(root.parent)root.removeFromParent();near=false;return}
     if((clock-=dt)<=0){clock=1;if(!built&&roamShape('HopPin')&&there())build()}
     if(!built)return
     if(root.parent!==o.scene())o.scene().add(root)
     root.visible=hypot(o.cam.position.x-90,o.cam.position.z-HOP.z)<FAR
     measure(dt);if((look-=dt)<=0){look=.5;collect();stand()}
   },
   clear(){t.drop();ask=0;near=told=false;age=99;rows=[];known.clear();for(const [k,p] of pins)drop(k,p);root.removeFromParent()}}
}
