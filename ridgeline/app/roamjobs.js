// The Kitchen's jobs in the browser: draws The Spice Chest, The Weigh-In, Toast Launch and The Big Reveal, makes them solid, and says
// what there is to do. The room's server moves them (roamwork.js). From ridgeline-unreal, Roam/RidgeJobs.cpp and RidgeReveal.cpp.
import * as T from 'three'
import {roamModel,roamCrowd,roamShape,dressed} from './roammodels.js'
import {JOBS,LEAF,THIMBLE,SCALE,RECIPES,GOODS,items,TOAST,STAGES,slice,cordSwing,DOME,sled,sledWay,domeHigh,domeTip,SLED,FLAP,LEVER,SUGAR,BALL,handle,sledRing,turned} from './roamwork.js'
import {filled,solidThing,board,block,roomPart} from './roamsolid.js'
import {LANE,GATE,sugar,gates as gateStep,spotAt,inLane,onPlate,plateAt,gateAt,middle,SUGAR_REACH} from './roamgrater.js'
import {createFootball} from './roamfootball.js'
import {addPart} from './roomparts.js'
import {holdOut} from './moverparts.js'
import {chest,scale,fits,toast,dome,line,button} from './roamtask.js'
const {min,max,abs,hypot,sin,cos,tan,PI}=Math,DRAWN=240,CLOSE=34,CORD=.3,CORDS=104
const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),one=new T.Vector3(1,1,1),UP=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1),half=new T.Quaternion().setFromAxisAngle(UP,PI)
export function createJobs(o){
 const root=new T.Group(),areas={chest:[-107,-25,-168],weigh:[SCALE.x,SCALE.y,SCALE.z],toast:TOAST.napkin,reveal:[DOME.x,DOME.y,DOME.z],grater:middle},SHUT={high:[0,0,0],held:[false,false,false],taken:false,alone:true}
 // What the server says, and what is drawn, which follows it softly.
 let to={leaf:LEAF.up,drop:0,pull:[0,0],stage:0,recipe:0,on:0,taken:false,alone:true,gates:SHUT},at={leaf:LEAF.up,drop:0,pull:[0,0],high:[0,0,0],sunk:[0,0,0]},stageAt=-1e6,swung=99,heard=false,built=null,off=null,clock=0,told={},wasUp=false,tipped=0,quiet=0,look=0,hand=0,handV=0,goal=0,hungAt=''
 const fresh=items.map(({x,y,z})=>[x,y,z,0,0,0,1]),goods=GOODS.map((g,i)=>{const mesh=new T.Object3D(),p=new T.Vector3(...fresh[i].slice(0,3));mesh.position.copy(p);return {shape:g,mesh,p,q:new T.Quaternion(),range:hypot(g.w??g.r,g.d??g.r),vx:0,vz:0,touch:0}})
 const box={shape:sugar,mesh:new T.Object3D(),p:new T.Vector3(sugar.x,sugar.y,sugar.z),q:new T.Quaternion(),range:hypot(sugar.w,sugar.d),vx:0,vz:0,touch:0},wasOpen=[false,false,false];box.mesh.position.copy(box.p)
 const football=createFootball(o)
 root.name='roam jobs'
 const groups=Object.fromEntries(Object.keys(areas).map(k=>{const g=new T.Group();root.add(g);return [k,g]}))
 function build(){
   const put=(area,name,x=0,y=0,z=0)=>{const mesh=roamModel(name);if(!mesh)throw Error('No model '+name);mesh.position.set(x,y,z);mesh.userData.forms=[0,1].map(k=>roamShape(name,k)??roamShape(name));groups[area].add(mesh);return mesh}
   const b={chest:put('chest','SpiceChest',-107,-28,-171.5),leaf:put('chest','SpiceLeaf',LEAF.x,LEAF.y,LEAF.z),thimble:put('chest','Thimble'),
     scale:put('weigh','Scale',SCALE.x,SCALE.y,SCALE.z)}
   b.chest.quaternion.copy(half)
   const [dx,dy,dz]=SCALE.dial;for(const k of ['ScaleGoal','ScaleHand'])b[k]=put('weigh',k,SCALE.x+dx,SCALE.y+dy,SCALE.z+dz)
   goods.forEach(g=>{const l=put('weigh',g.shape.name,0,g.shape.off,0);g.mesh.add(l);groups.weigh.add(g.mesh)})
   b.lever=put('toast','ToastLever',...TOAST.knob);b.cord=put('toast','ToastCord',.4,-.5,0);b.lever.add(b.cord)
   b.slices=[0,1].map(()=>put('toast','Toast'));put('toast','Napkin',...TOAST.napkin)
   const {x,y,z}=DOME;put('reveal','RevealFrame',x,y,z);put('reveal','Doily',x,y+.01,z);b.cake=put('reveal','RevealCake',x,y+.02,z);b.dome=put('reveal','RevealDome',x,y+.03,z)
   b.sleds=[0,1].map(i=>{const s=put('reveal','RevealSled');s.quaternion.setFromRotationMatrix(m.makeBasis(v.crossVectors(UP,w.set(...sledWay(i))).normalize().clone(),new T.Vector3().crossVectors(w,v),w));return s})
   b.cords=roamCrowd('RevealCord',CORDS);groups.reveal.add(b.cords)
   // The Grater Escape: its models run along z, the lane along x.
   const row=(name,way,up=0)=>{const l=put('grater',name,...spotAt(0,way,up));l.rotation.y=PI/2;return l}
   row('GraterLane',0);row('GraterDress',0);b.gates=[0,1,2].map(i=>row('GraterGate',gateAt(i),.03));b.plates=[0,1,2].map(i=>row('GraterPlate'+i,plateAt(i)));b.cheese=row('GoldenCheese',LANE.cheese,.4)
   box.mesh.add(put('grater','LoadSugar'));groups.grater.add(box.mesh)
   // Solid as drawn.
   const map=(name,put,gap)=>{const g=roamShape(name);return filled(g.attributes.position.array,g.index.array,{put,gap})}
   const still=(name,X,Y,Z,turn=1)=>solidThing(map(name,([a,b,c])=>[a*turn,b,c*turn]),{x:X,y:Y,z:Z,lean:0},undefined,true)
   b.under=solidThing(map('RevealDome',p=>p,.3),{x,y:y+.03,z,lean:0},undefined,true)
   b.boxes=[0,1].map(i=>{const [a,,c]=sledWay(i),l=hypot(a,c);return solidThing(map('RevealSled',([X,Y,Z])=>[X*c/l+Z*a/l,Y,Z*c/l-X*a/l]),{x:0,y:0,z:0,lean:0},undefined,true)})
   b.lies=solidThing(map('Toast',([X,Y,Z])=>[X,Z,-Y]),{x:TOAST.lands[0],y:TOAST.lands[1],z:TOAST.lands[2],lean:0},()=>STAGES[to.stage]==='cold')
   const along=name=>map(name,([X,Y,Z])=>[Z,Y,-X]),[lx,ly,lz]=spotAt(0,0),laid=name=>solidThing(along(name),{x:lx,y:ly,z:lz,lean:0},undefined,true)
   b.bars=b.gates.map((_,i)=>{const [X,Y,Z]=spotAt(0,gateAt(i),.03);return block([.24,GATE[1],GATE[2]],{x:X,y:Y,z:Z})})
   built=b;pose(0)
   const drop=[roomPart([still('SpiceChest',-107,-28,-171.5,-1),board({x:LEAF.x,y:LEAF.y,z:LEAF.z,long:LEAF.long,half:LEAF.half,thick:.16},()=>at.leaf)],holdOut),
     // The goods are pushed as the course's own loose things are.
     roomPart([still('Scale',SCALE.x,SCALE.y,SCALE.z)],holdOut,{pad:26,more:rig=>rig===o.sim()?o.shove(rig,goods):0}),
     roomPart([still('RevealFrame',x,y,z),b.under,...b.boxes],holdOut,{pad:.6}),roomPart([b.lies],holdOut),
     roomPart([laid('GraterLane'),...b.bars],holdOut,{pad:14,more:rig=>rig===o.sim()?o.shove(rig,[box]):0})].map(addPart)
   off=()=>drop.forEach(f=>f())
 }
 // ---- Where everything is -----------------------------------------------------------------
 function pose(dt){
   const b=built,age=(performance.now()-stageAt)/1000
   b.leaf.quaternion.copy(half).multiply(q.setFromAxisAngle(X,at.leaf))
   b.thimble.visible=!o.done('chest');b.thimble.position.set(THIMBLE[0],THIMBLE[1]+.45+.1*sin(clock*2),THIMBLE[2]);b.thimble.rotation.set(.21,clock*1.4,0)
   b.ScaleHand.rotation.z=-hand;b.ScaleGoal.rotation.z=-goal
   b.lever.position.y=TOAST.knob[1]-at.drop;b.cord.rotation.z=cordSwing(swung)
   b.slices.forEach((s,i)=>{const {p,turn}=slice(i,STAGES[to.stage],age);s.position.set(...p);s.quaternion.setFromAxisAngle(X,turn);if(i)s.quaternion.multiply(half)})
   b.cake.visible=!to.taken;b.cake.rotation.y=clock*.436
   const up=domeHigh(...at.pull),tip=domeTip(...at.pull)
   b.dome.rotation.z=tip;b.dome.position.set(DOME.x+.63*sin(tip),DOME.y+.03+up+.63*(1-cos(tip)),DOME.z)
   b.under.at.x=b.dome.position.x;b.under.at.y=b.dome.position.y;b.under.at.lean=tan(tip)
   for(const i of [0,1]){const p=sled(i,at.pull[i]);b.sleds[i].position.set(...p);Object.assign(b.boxes[i].at,{x:p[0],y:p[1],z:p[2]})}
   b.gates.forEach((g,i)=>{const up=LANE.y+.03+at.high[i];g.position.y=b.bars[i].at.y=up;b.plates[i].position.y=LANE.y-at.sunk[i]})
   b.cheese.visible=!to.gates.taken;b.cheese.position.y=LANE.y+.45+.1*sin(clock*2);b.cheese.rotation.y=clock*.87
   const key=at.pull.map(n=>n.toFixed(3)).join();if(key!==hungAt){hungAt=key;hang()}
 }
 // The cords from the dome up to the reels, and from the reels at the feet to the sledges.
 function hang(){
   const b=built;let n=0
   const run=(from,to)=>{const long=from.distanceTo(to),way=to.clone().sub(from).normalize();q.setFromUnitVectors(UP,way);for(let d=0;d<long&&n<CORDS;d+=CORD)b.cords.setMatrixAt(n++,m.compose(v.copy(from).addScaledVector(way,d),q,one))}
   b.dome.updateMatrix()
   for(const i of [0,1]){const s=i?-1:1
     run(new T.Vector3(s*DOME.eye,.72,0).applyMatrix4(b.dome.matrix),new T.Vector3(DOME.x+s*DOME.eye,DOME.y+9,DOME.z))
     b.sleds[i].updateMatrix();run(new T.Vector3(0,.3,-.84).applyMatrix4(b.sleds[i].matrix),new T.Vector3(DOME.x+s*(DOME.foot+sin(DOME.out)*.4),DOME.y+.22,DOME.z+cos(DOME.out)*.4))}
   b.cords.count=n;b.cords.instanceMatrix.needsUpdate=true
 }
 // ---- News from the server ------------------------------------------------------------------
 function receive(s,full){
   if(s.stage!==to.stage||full||!heard)stageAt=performance.now()-s.age*1000
   to={...to,...s}
   if(full||!heard){at.leaf=s.leaf;at.drop=s.drop;at.pull=[...s.pull];at.high=[...s.gates.high]}
   football.score(s.goals,full||!heard);for(const [i,...a] of s.things??[]){if(i===BALL){football.place(a,full||!heard);continue}const g=i===SUGAR?box:goods[i];g.p.fromArray(a);g.q.fromArray(a,3).normalize();if(!heard||full||g.p.distanceToSquared(g.mesh.position)>16){g.mesh.position.copy(g.p);g.mesh.quaternion.copy(g.q)}}
   heard=true
   for(const [what,ids] of s.did??[]){
     if(what==='latch')swung=0
     if(!ids.includes(o.me())||o.course()!==1)continue
     if(what==='recipe'){told.weigh=false;o.sound('done',.8)}
     else if(what==='latch')o.sound('cog',.7)
     else if(what==='hot'){if(o.idle()&&o.done('toast'))o.say('Toast in 6 seconds! Wait in the ring on the cloth','',5)}
     else if(what==='pop')o.sound('spring',.8)
     else if(what==='land')o.sound('cushion',.6)
     else if(what==='goal'||what==='win')football.news(what==='win',o.idle())
     else done(what)
   }
 }
 function done(id){
   const first=o.finish(id);if(first)o.tell?.(id)
   o.say(first?{toast:'Caught! Job done.',reveal:'A golden cupcake! Job done.',grater:'A golden cheese! Job done.',hop:'Stopped on the gold! Job done.'}[id]??'A golden thimble! Job done.':'Done again!','good',5)
   o.sound('win',.8);o.cheer()
 }
 // ---- What comes next, for the card: one step of a job not done yet ------------------------
 let task=null,fresh_=0
 const here=(a,d)=>{const p=o.sim().p;return hypot(p.x-a[0],p.y-a[1],p.z-a[2])<d}
 function next(reach){
   const p=o.sim().p,holds=k=>o.holds(k),is=(job,title,what,spot,value='',step=0,steps=0,more)=>({job,title,what,value,step,steps,spot,at:!!spot,...more})
   if(!o.done('chest')&&here(areas.chest,20*reach)){
     const h=holds(FLAP),what=chest(to.leaf,h==='me',h==='other'),up=what==='chestFree'||what==='chestClimb'
     return is('chest','The Spice Chest',what,what==='chestHook'?handle(to.leaf):what==='chestClimb'?[THIMBLE[0],THIMBLE[1]+1,THIMBLE[2]]:null,'Step',up?3:what==='chestHook'?1:2,3)
   }
   if(to.recipe<RECIPES.length&&!o.done('weigh')&&here([SCALE.x,SCALE.y,SCALE.z],18*reach)){
     const X=SCALE.x,Z=SCALE.z+SCALE.plate,lies=(a,wide)=>abs(a.x-X)<wide&&abs(a.z-Z)<wide,want=RECIPES[to.recipe],mine=goods.findIndex((_,i)=>holds(i)==='me')
     const what=scale(want,to.on,15,mine>=0&&!lies(goods[mine].p,SCALE.rim),lies(p,SCALE.half));let spot=what==='scaleBring'?[X,SCALE.y+.75,Z]:null
     if((what==='scaleMore'||what==='scaleLess')&&!o.attached()){
       const on=goods.reduce((b,g,i)=>b|(lies(g.p,SCALE.rim)&&g.p.y<SCALE.y+4.2)<<i,0),busy=goods.reduce((b,g,i)=>b|(holds(i)==='other')<<i,0)
       const i=fits(want-to.on,GOODS.map(g=>g.mass*100),goods.map(g=>g.p.distanceTo(p)),on,busy,15)
       if(i>=0){const g=goods[i].p;spot=[g.x,g.y+GOODS[i].off+GOODS[i].h,g.z]}
     }
     return is('weigh','The Weigh-In',what,spot,'Recipe',to.recipe+1,RECIPES.length,{grams:abs(want-to.on),have:Math.round(to.on),want})
   }
   const stage=STAGES[to.stage],age=(performance.now()-stageAt)/1000,hot=stage==='hot'||stage==='flying'&&age<4
   if((hot||stage==='ready')&&!o.done('toast')&&(here(TOAST.knob,19*reach)||hot&&here(TOAST.napkin,30))){
     const [x,y,z]=TOAST.ring,mine=holds(LEVER)==='me',what=toast(hot||to.drop>TOAST.slips,mine,hypot(p.x-x,p.z-z)<2.6),go=what==='toastGo'||what==='toastStay'
     return is('toast','Toast Launch',what,what==='toastGo'?[x,y+.6,z]:what==='toastHook'?TOAST.knob.map((n,i)=>n+TOAST.toggle[i]-(i===1?to.drop:0)):null,stage==='hot'?'Toast in '+max(1,Math.ceil(TOAST.bakes-age))+' s':'Step',go?3:mine?2:1,3)
   }
   if(!to.taken&&!o.done('reveal')&&here(areas.reveal,22*reach)){
     const rings=[0,1].map(i=>sledRing(i,to.pull[i])),held=[0,1].map(i=>holds(SLED+i)),near=i=>hypot(p.x-rings[i][0],p.z-rings[i][2])
     const [what,side]=dome(to.pull,held.indexOf('me'),held.map(Boolean),to.alone?1:max(2,o.about(areas.reveal,DOME.nearby)),near(0)<=near(1)?0:1)
     return is('reveal','The Big Reveal',what,what==='domeHook'||what==='domeOther'?rings[side]:what==='domeDrive'?[DOME.x,DOME.y+1.2,DOME.z]:null)
   }
   const g=to.gates,{side,way}=inLane(p.x,p.y,p.z),gate=spotAt(0,plateAt(0))
   // In the lane, or before its entrance.
   if(!g.taken&&!o.done('grater')&&here(middle,45)&&(abs(side)<LANE.half+1&&way>0&&way<LANE.end+3||here(gate,15*reach))){
     const at=inLane(box.p.x,box.p.y,box.p.z),lies=at.up<4?[0,1,2].findIndex(i=>onPlate(i,at.side,at.way)):-1,[what,n]=gateStep(side,way,g.high,g.held,g.alone,lies,holds(SUGAR)==='me')
     return is('grater','The Grater Escape',what,what==='gateHold'?null:what==='gateCheese'?spotAt(0,LANE.cheese,.6):what==='gateSugar'?[box.p.x,box.p.y+1,box.p.z]:what==='gateGo'?spotAt(0,gateAt(n),.6):spotAt(0,plateAt(n),.6),...n<3?['Gate',n+1,3]:[])
   }
   return null
 }
 // Whoever only drives past is left alone, and a word stays long enough to be read.
 function guide(dt){
   const now=o.guides()&&(task||o.sim().v.length()<9)?next(task?1.4:1):null
   if(!now){task=null;fresh_=0;return}
   if(!task||now.job===task.job&&now.what===task.what||(fresh_+=dt)>.35){task=now;fresh_=0}
 }
 // What there is to do, once each time somebody comes by.
 function speak(dt){
   const p=o.sim().p,near=(a,d)=>hypot(p.x-a[0],p.y-a[1],p.z-a[2])<d,hint=(id,area,far,text)=>{
     if(!o.done(id)){if(near(areas[area],far))told[id]=true;return}
     if(!near(areas[area],far)){if(!near(areas[area],far*2.5))told[id]=false;return}
     if(!told[id]&&o.idle()){told[id]=true;o.say(text,'',5)}}
   if(!o.done('chest')&&hypot(p.x-THIMBLE[0],p.y-THIMBLE[1],p.z-THIMBLE[2])<2.2)done('chest')
   
   if(to.recipe<RECIPES.length&&!o.want())hint('weigh','weigh',15,'Recipe '+(to.recipe+1)+' of '+RECIPES.length+': put '+RECIPES[to.recipe]+' grams on the scale')
   if(!to.stage)hint('toast','toast',18,"Pull the toaster's lever down with the tow line")
   if(!to.taken)hint('reveal','reveal',20,to.alone?'What is under the dome? Tow one sledge, then the other, and drive in':'What is under the dome? Two tow the sledges, one drives in')
   const first=spotAt(0,plateAt(0));if(!to.gates.taken&&o.done('grater')){
     if(!near(first,35))told.grater=false
     else if(near(first,14)&&!told.grater&&o.idle()){told.grater=true;o.say(to.gates.alone?'A plate opens its gate. Alone? Tow the sugar onto it, drive through, and hook it again from the next plate':'One holds a gate from its plate, the other drives on to the next plate','',7)}}
   let rises=false,lands=false;to.gates.high.forEach((h,i)=>{if(!wasOpen[i]&&h>.2)wasOpen[i]=rises=true;else if(wasOpen[i]&&h<.02){wasOpen[i]=false;lands=true}})
   if((rises||lands)&&near(middle,32))o.sound(lands?'magnet':'cog',.6)
   const up=domeHigh(...to.pull),low=min(...to.pull),high=max(...to.pull),by=near(areas.reveal,40)
   if(wasUp?up<.02:up>.25){wasUp=!wasUp;if(by)o.sound(wasUp?'cog':'magnet',.6)}
   quiet=max(0,quiet-dt);tipped=!to.alone&&!to.taken&&high>DOME.tips*.85&&low<.1?tipped+dt:0
   if(tipped>1.5&&!quiet&&by){quiet=20;if(o.done('reveal'))o.say('It only tips. Somebody has to pull the other cord too','',5)}
 }
 return {
   JOBS,receive,goods,complete:done,get plate(){return to.on},
   // {job, title, value, step, steps, have, want, line, spot, button}: what the card says.
   get task(){return task&&{...task,line:line(task),button:button(task.what,o.attached(),o.reach())}},
   get here(){return !!built&&o.course()===1},
   // Things for the tow line, as [their number, x, y, z].
   hooks(){
     if(!built||!heard)return []
     const l=goods.map(({p},i)=>[i,p.x,p.y,p.z]);l.push([FLAP,...handle(to.leaf)])
     if(!to.stage&&to.drop<=TOAST.slips)l.push([LEVER,TOAST.knob[0]+TOAST.toggle[0],TOAST.knob[1]+TOAST.toggle[1]-to.drop,TOAST.knob[2]])
     for(const i of [0,1])l.push([SLED+i,...sledRing(i,to.pull[i])])
     l.push([SUGAR,box.p.x,box.p.y,box.p.z,SUGAR_REACH]);if(football.here){const {x,y,z}=football.thing.p;l.push([BALL,x,y,z])}
     return l
   },
   update(dt,playing){
     if(o.course()!==1){task=null;if(root.parent){root.removeFromParent();football.clear()}return}
     if(!built){if(!roamShape('SpiceChest')||!roamShape('GraterLane'))return;build()}
     if(root.parent!==o.scene())o.scene().add(root)
     dressed(true);clock=(clock+dt)%1000;swung+=dt
     const k=1-Math.exp(-16*dt);at.leaf+=(to.leaf-at.leaf)*k;at.drop+=(to.drop-at.drop)*k;at.pull=at.pull.map((n,i)=>n+(to.pull[i]-n)*k);at.high=at.high.map((n,i)=>n+(to.gates.high[i]-n)*k)
     at.sunk=at.sunk.map((n,i)=>{const t=to.gates.held[i]?LANE.sinks:0;return n+max(-.15*dt,min(.15*dt,t-n))})
     for(const g of [...goods,box]){g.mesh.position.lerp(g.p,1-Math.exp(-30*dt));g.mesh.quaternion.slerp(g.q,1-Math.exp(-30*dt))}
     const want=o.want(),end=min(to.on/SCALE.full,1.03)*SCALE.round,red=(want||(to.recipe<RECIPES.length?RECIPES[to.recipe]:0))/SCALE.full*SCALE.round
     for(let left=min(dt,.1);left>0;left-=.01){const h=min(left,.01);handV+=((end-hand)*60-handV*7)*h;hand+=handV*h}
     goal+=(red-goal)*min(1,dt*4)
     const e=o.cam.position
     for(const [id,g] of Object.entries(groups)){const [x,y,z]=areas[id],far=hypot(e.x-x,e.y-y,e.z-z);g.visible=far<DRAWN;const s=+(far>CLOSE);if(g.userData.step!==s){g.userData.step=s;g.traverse(c=>{if(c.userData.forms)c.geometry=c.userData.forms[s]})}}
     pose(dt);football.update(dt);if(playing&&heard){guide(dt);speak(dt)}else task=null
   },
   clear(){football.clear();to={leaf:LEAF.up,drop:0,pull:[0,0],stage:0,recipe:0,on:0,taken:false,alone:true,gates:SHUT};at={leaf:LEAF.up,drop:0,pull:[0,0],high:[0,0,0],sunk:[0,0,0]};wasOpen.fill(false);box.p.set(sugar.x,sugar.y,sugar.z);box.q.identity();box.mesh.position.copy(box.p);box.mesh.quaternion.identity();heard=false;told={};task=null;wasUp=false;stageAt=-1e6;goods.forEach((g,i)=>{g.p.fromArray(fresh[i]);g.q.identity();g.mesh.position.copy(g.p);g.mesh.quaternion.identity()});root.removeFromParent()},
   samples:()=>[]
 }
}
