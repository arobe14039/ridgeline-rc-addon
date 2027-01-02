// Added to the end of game.js by play-test.cjs, so it sees everything in there.
{
const {sqrt}=Math
const paint=gl.render;gl.render=()=>{}
let clockNow=Date.now()
const realNow=Date.now.bind(Date),FPS=60
const go=(n=1)=>{for(let i=0;i<n;i++){clockNow+=1000/FPS;Date.now=()=>clockNow;frame(last+1000/FPS)}}
const clamp=(v,l,h)=>max(l,min(h,v)),wrap=v=>atan2(sin(v),cos(v)),round1=v=>Math.round(v*10)/10
// Shares of the pace, one after the other: who goes flat out tries again slower, who goes gently may have been too slow for a jump.
const FAST=[1,.8,.6,.45,1,.35],GENTLE=[1,1.4,.8,1.8,.6,2.2,.7,1.2,.5,.9]
function bends(line){
 return line.map((p,i)=>{
   const a=line[i-3],b=line[i+3];if(!a||!b)return 0
   const u=[p[0]-a[0],p[2]-a[2]],v=[b[0]-p[0],b[2]-p[2]],lu=hypot(...u),lv=hypot(...v)
   return lu+lv>.1?Math.acos(clamp((u[0]*v[0]+u[1]*v[1])/(lu*lv||1),-1,1))/((lu+lv)/2):0
 })
}
const GRIP=8,BRAKE=5
function along(s,line,bend,st,share){
 const {p,v}=s,speed=hypot(v.x,v.z)
 let least=Infinity;const was=st.near
 for(let i=max(0,was-6);i<min(line.length,was+30);i++){const q=line[i],d=(q[0]-p.x)**2+(q[2]-p.z)**2+((q[1]-p.y)*.5)**2+((i-was)*.05)**2;if(d<least){least=d;st.near=i}}
 let aim=st.near
 for(let d=0,reach=3+speed*.33;aim+1<line.length&&d<reach;aim++)d+=hypot(line[aim+1][0]-line[aim][0],line[aim+1][2]-line[aim][2])
 const g=line[aim],turn=wrap(atan2(p.x-g[0],p.z-g[2])-s.yaw)
 let want=99*share,far=0
 for(let i=st.near;i+1<line.length&&far<8+speed*speed/10;i++){
   if(bend[i]>.01)want=min(want,sqrt((sqrt(GRIP/bend[i])*min(share,1.2))**2+2*BRAKE*far))
   far+=hypot(line[i+1][0]-line[i][0],line[i+1][2]-line[i][2])
 }
 const down=min(line.length-1,st.near+Math.floor(speed*.5)),after=min(line.length-1,down+3),flat=hypot(line[after][0]-line[down][0],line[after][2]-line[down][2])
 const slope=flat>.1?clamp((line[after][1]-line[down][1])/flat,-.6,.6):0,nose=new V(0,0,-1).applyQuaternion(s.q).y,rate=(nose-(st.nose??nose))*FPS;st.nose=nose
 return {gas:speed>want+1?-clamp((speed-want-1)*.3,0,1):clamp((want-speed)*.7+.15,0,1),steering:clamp(turn*2.6,-1,1),pitch:s.airTime>.1?clamp((slope-nose)*2.5-rate*.5,-1,1):0}
}
// As tests/trial-driver.mjs: the line of an offroad trial with its own pace.
function trail(s,path,st,share){
 let least=Infinity;const was=st.near
 for(let i=max(0,was-8);i<min(path.length,was+15);i++){const d=hypot(path[i].x-s.p.x,path[i].z-s.p.z)+abs(path[i].y-s.p.y)*.3;if(d<least){least=d;st.near=i}}
 const at=st.near,speed=hypot(s.v.x,s.v.z),here=path[at],reach=1.4+speed*.22
 let j=at,d=0
 while(j<path.length-1&&d<reach){d+=hypot(path[j+1].x-path[j].x,path[j+1].z-path[j].z);j++}
 const q=path[j],soon=path[min(path.length-1,at+9)],off=s.model.bike?-(q.rail??here.rail??soon.rail??0):0
 let X=q.x+off*cos(q.a),Z=q.z-off*sin(q.a)
 if(j===path.length-1){X-=sin(q.a)*2;Z-=cos(q.a)*2}
 const e=wrap(atan2(s.p.x-X,s.p.z-Z)-s.yaw),nose=new V(0,0,-1).applyQuaternion(s.q),slope=clamp((path[min(path.length-1,at+3)].y-here.y)/1.5,-.6,.6)
 const wait=here.lift&&path[min(path.length-1,at+5)]?.lift!==here.lift&&here.lift.y<here.lift.home+here.lift.rise-.08,forward=-s.v.x*sin(s.yaw)-s.v.z*cos(s.yaw),f=here.ferry
 if(f&&f.sail<f.far-.08){const t=-(s.p.x-f.x)*f.s-(s.p.z-f.z)*f.c;if(t>-.35)return {gas:clamp((f.rate*.95-forward-t*.8)*1.6,-1,.4),steering:clamp(e*3,-1,1)}}
 const ball=soon.swing??here.swing,left=ball?(s.p.x-ball.x)*ball.s+(s.p.z-ball.z)*ball.c:0
 let late=false
 if(left>1.9&&left<3.6+speed*.3){const slow=speed<1.5?.25:0;for(let t=max(0,(left-2.4)/max(2.6,speed)+slow);t<(left+2.3)/3.6+slow*1.6;t+=.06)if(abs(ball.ahead(t))<1.55)late=true}
 return {gas:late?clamp(-forward*1.6,-1,.3):wait?clamp(-forward*1.6,-.4,.4):clamp(((here.pace??st.pace)*share-speed)*1.6+.25,-.4,1),steering:clamp(e*3,-1,1),
   pitch:s.airTime>.08?clamp((slope-nose.y)*3-s.omega.dot(new V(1,0,0).applyQuaternion(s.q))*.4,-1,1):0}
}
// Steady paces for the trials that bring none, as in the Unreal game's test.
const EVEN={'breadbasket-climb':4.5,'big-chill':3.4,'noodle-canyon':5}
const index=id=>fleet.findIndex(m=>m.id===id)
function begin(event,car){
 window.drive=()=>({});trials.exit()
 if(selection!==index(car)){choose(index(car));go(5)}
 startTrial(event);go(30)
}
async function run({trial,car,limit=900},given){
 const event=events.find(e=>e.id===(trial==='kitchen-cup'?1:trial)),out={trial,car,faults:[],gates:[]}
 begin(event,car)
 if(!trials.active)return {...out,result:'barred'}
 const ring=event.ring,path=ring?flightPath(event):event.offroad?event.path:null,line=!ring&&!path?given??event.path.map(p=>[p.x,p.y??0,p.z]):null,bend=line&&bends(line)
 const st={near:0,at:0,pace:EVEN[trial]??3},shares=event.offroad?GENTLE:FAST,nearGate=[]
 if(line){let k=0;event.gates.forEach((g,i)=>{let best=Infinity,b=k;for(let j=k;j<min(line.length,k+(i?420:line.length));j++){const d=hypot(line[j][0]-g.x,line[j][2]-g.z)+abs(line[j][1]-(g.y??line[j][1]))*.5;if(d<best){best=d;b=j}}nearGate.push(k=b)})}
 else if(path&&!ring)event.gates.forEach(g=>nearGate.push(g.at??0))
 let tries=0,since=0,lying=0,still=0,off=0,gate=0,time=0,seen=epoch,flown=0,pause=0,result='',hit=0,was=null,settle=0
 const lap=()=>trials.testing
 window.drive=()=>{
   if(ring)return navigate(sim,path,st)
   const c=line?along(sim,line,bend,st,shares[tries%shares.length]):trail(sim,path,st,shares[tries%shares.length])
   return settle>0?{gas:-clamp((-sim.v.x*sin(sim.yaw)-sim.v.z*cos(sim.yaw)),-1,1),steering:0}:c
 }
 const fault=(why,byGame)=>{
   out.faults.push({gate,why,at:[round1(was?.x??sim.p.x),round1(was?.y??sim.p.y),round1(was?.z??sim.p.z)],speed:round1(was?.s??sim.v.length()),share:shares[tries%shares.length],near:st.near})
   tries++
   if(!byGame)recover()
   seen=epoch;since=lying=still=off=0;settle=.4
   // A lap goes on at its checkpoint; a plane at its ring.
   const L=lap();st.near=line||!ring?nearGate[max(0,L.next-1)]??0:st.near
   if(ring){let b=Infinity;path.forEach((q,i)=>{const d=hypot(q[0]-sim.p.x,q[1]-sim.p.y,q[2]-sim.p.z);if(d<b){b=d;st.at=i}})}
   if(tries>=shares.length)result='NOT POSSIBLE after gate '+gate
 }
 for(let n=0;!result&&time<limit;n++){
   go();time+=1/FPS;settle-=1/FPS
   if(n%240===239)await new Promise(r=>setTimeout(r))
   const L=lap();if(!L){result='ended by the game';break}
   if(L.finished){result='done';out.time=L.finished.time;out.officialFaults=L.finished.faults;break}
   if(L.running&&L.next-1>gate){gate=L.next-1;out.gates.push([gate,round1(time),tries]);tries=0;since=0}
   if(epoch!==seen){fault('put back by the game',true);continue}
   was={x:sim.p.x,y:sim.p.y,z:sim.p.z,s:sim.v.length()}
   since+=1/FPS
   const up=1-2*(sim.q.x**2+sim.q.z**2),speed=sim.v.length();flown=max(flown,sim.airTime??0);hit=max(hit,struck)
   if(ring){const missed=L.missed;if(missed||since>30)fault(missed?'missed a ring':'too slow');continue}
   lying=up<.3?lying+1/FPS:0;still=speed<.7?still+1/FPS:0
   const q=line?line[st.near]:[path[st.near].x,path[st.near].y,path[st.near].z],half=event.gates[min(gate,event.gates.length-1)].half
   off=hypot(sim.p.x-q[0],sim.p.z-q[2])>half+9||sim.p.y<q[1]-4?off+1/FPS:0
   const gone=line&&nearGate[gate+1]!==undefined&&st.near>nearGate[gate+1]+24
   const why=lying>1.5?'rolled over':still>(event.offroad?9:3.5)?'stuck':off>1?'left the way':since>(event.offroad?40:60)?'too slow':gone?'missed the gate':null
   if(why)fault(why)
 }
 window.drive=()=>({});out.result=result||'time is up';out.gate=gate;out.seconds=round1(time);out.flown=round1(flown);out.hit=round1(hit)
 return out
}
// ---- Jobs, ways and small games, in real time because the room's server moves them ---------------------
const GAMES={butterfingers:'butter',spill:'spill',jam:'jam','top-crumb':'top',scrambled:'bowl','order-up':'order',raid:'raid',hide:'hide',party:'party'}
async function task({trial,car},{steps,line}){
 const out={trial,car,faults:[],notes:[]},where=()=>[sim.p.x,sim.p.y,sim.p.z].map(round1),t0=realNow()
 const live=async(each,limit)=>{
   let began=realNow(),was=began,t=0
   for(;;){
     await new Promise(r=>setTimeout(r,10))
     const now=realNow();let n=Math.min(12,Math.round((now-was)*FPS/1000));if(!n)continue
     was=now;while(n--){clockNow=realNow();Date.now=realNow;frame(last+1000/FPS);t+=1/FPS;const r=each(t);if(r!==undefined)return r}
     if(t>limit)return 'too long'
   }
 }
 const bad=(i,why)=>out.faults.push({gate:i,why:steps[i].slice(0,2).join(' ')+': '+why,at:where(),speed:round1(sim.v.length())})
 window.drive=()=>({});if(trials.active)trials.exit()
 if(selection!==index(car)){choose(index(car));go(5)}
 const toward=(X,Z,pace,back)=>{
   const turn=wrap(atan2(sim.p.x-X,sim.p.z-Z)-sim.yaw+(back?Math.PI:0)),along_=(-sim.v.x*sin(sim.yaw)-sim.v.z*cos(sim.yaw))*(back?-1:1),want=abs(turn)>.8?min(pace,3):pace,gas=clamp((want-along_)*.8+.1,-.5,1)
   return {gas:back?-gas:gas,steering:clamp(turn*(back?-2.2:2.2),-1,1)}
 }
 for(let i=0;i<steps.length;i++){
   const [what,...n]=steps[i],skip=()=>{while(i+1<steps.length&&steps[i+1][0]!=='at')i++}
   let lying=0;const flat=()=>(lying=1-2*(sim.q.x**2+sim.q.z**2)<.3?lying+1/FPS:0)>2
   if(what==='at'){
     if(rescue.attached)rescue.release()
     const a=n[3]*Math.PI/180;window.drive=()=>({})
     const y=terrainHeight(n[0],n[2],n[1]+1.3);if(!(abs(y-n[1])<1.5))bad(i,'the ground is at '+round1(y))
     teleport({x:n[0],z:n[2],y:n[1]+1,a:atan2(-cos(a),-sin(a))});safe=[{x,z,a:sim.yaw,y:sim.p.y}]
     await live(t=>t>1?0:undefined,3)
     if(hypot(sim.p.x-n[0],sim.p.z-n[2])>1.2)bad(i,'pushed away from where it was set down')
   }else if(what==='go'||what==='back'){
     const [X,Z,pace=5,near=1.5,limit=15]=n;window.drive=()=>toward(X,Z,pace,what==='back')
     const r=await live(()=>hypot(sim.p.x-X,sim.p.z-Z)<near?'':flat()?'rolled over':undefined,limit);if(r)bad(i,r)
     if(r==='rolled over')skip()
   }else if(what==='along'){
     const st={near:0},bend=bends(line),cap=n[0];let still=0,low=0,off=0
     window.drive=()=>{const c=along(sim,line,bend,st,1);const v=hypot(sim.v.x,sim.v.z);if(v>cap)c.gas=-clamp((v-cap-1)*.3,0,1);else if(cap<99)c.gas=min(c.gas,clamp((cap-v)*.7+.15,0,1));return c}
     const r=await live(()=>{
       const q=line[st.near];still=sim.v.length()<.7?still+1/FPS:0;low=sim.p.y<q[1]-5?low+1/FPS:0;off=hypot(sim.p.x-q[0],sim.p.z-q[2])>9?off+1/FPS:0
       return st.near>=line.length-5?'':flat()?'rolled over':still>4?'stuck':low>1?'fell':off>1?'left the way':undefined},n[1]??60)
     if(r){bad(i,r);skip()}
   }else if(what==='wait'||what==='brake'||what==='pull'){const gas=what==='pull'?n[0]:0;window.drive=()=>({gas,brake:what==='brake'});await live(t=>t>(what==='pull'?n[1]:n[0])?0:undefined,60)}
   else if(what==='hook'){
     window.drive=()=>({});const r=await live(t=>{if(rescue.attached)return '';if(t>.8&&Math.round(t*FPS)%40===0)tow.press();return t>5?'nothing to hook onto':undefined},6);if(r)bad(i,r);else out.notes.push('hooked '+(rescue.attached?.target??''))
   }else if(what==='loose'){if(rescue.attached)rescue.release();else out.notes.push('line off already');await live(t=>t>.5?0:undefined,2)}
   else if(what==='wind'){window.drive=()=>({brake:true,reel:-1});await live(t=>t>n[0]?0:undefined,n[0]+1)}
   else if(what==='check'){const [name,X,Y,Z,r=3,h=1.5]=n;if(!(hypot(sim.p.x-X,sim.p.z-Z)<r&&abs(sim.p.y-Y)<h+.6))bad(i,'not there')}
   else if(what==='held'){const [name,X,Z,r=3]=n,near=chores.goods.some(g=>hypot(g.p.x-X,g.p.z-Z)<r);if(!near)bad(i,'the loads are at '+chores.goods.map(g=>round1(g.p.x)+'/'+round1(g.p.z)).join(' '))}
   else if(what==='game'){
     window.drive=()=>({});games.start(GAMES[n[0]])
     let yes=0;const r=await live(t=>{if(games.offers&&games.testing.invite&&t>yes+1){yes=t;games.press(true)}return games.playing?'':undefined},30);if(r){bad(i,'the game did not begin');skip()}
   }else if(what==='play'){
     let still=0,best=0,put=0,stages=new Set(),rivals={},since=0,set=false,party=0
     window.drive=()=>{const g=games.testing,to=games.aimAt();if(g.game?.stage!=='on')return {};return to?toward(to.x,to.z,n[2]??9):{gas:.35,steering:.6}}
     const r=await live(t=>{
       const g=games.testing,me=g.game?.rows.find(r=>r[0]===id)
       if(games.offers&&g.party?.pick&&t>yes2+1.5){yes2=t;games.press(true)}
       if(g.party)party=g.party.at
       if(g.game){stages.add(g.game.kind+' '+g.game.stage);if(me)best=max(best,me[1])
         if(g.game.stage==='ready'&&!set){if((since+=1/FPS)>2){set=true;const up=1-2*(sim.q.x**2+sim.q.z**2);out.notes.push('set down at '+where()+(up<.9?' TILTED '+up.toFixed(2):'')+(sim.v.length()>.6?' MOVING':''))}}else if(g.game.stage!=='ready'){since=0;if(g.game.stage==='over')set=false}
         if(g.game.stage==='on'){
           still=sim.v.length()<.5&&games.aimAt()?still+1/FPS:0
           if(flat()||still>6){out.faults.push({gate:i,why:g.game.kind+': '+(still>6?'stands still':'rolled over')+' after '+round1(t-put)+' s',at:where(),speed:round1(sim.v.length())});recover();put=t;still=lying=0}
           for(const [uid,o] of others)if(games.bot(uid)&&o.proxy){const q=rivals[uid]??={far:0,x:o.proxy.p.x,z:o.proxy.p.z,low:9};q.far+=hypot(o.proxy.p.x-q.x,o.proxy.p.z-q.z);q.x=o.proxy.p.x;q.z=o.proxy.p.z;q.low=min(q.low,o.proxy.p.y)}
         }}
       return !games.playing?'':undefined},n[1]??150)
     if(r)bad(i,'the game did not end')
     out.notes.push('points '+best,'stages '+[...stages].join(', '),...Object.values(rivals).map(q=>'rival drove '+round1(q.far)+' m, lowest '+round1(q.low)))
   }else if(what==='job'){const [name]=n;if(!games.done(name))bad(i,'the job does not count as done');else out.notes.push('job '+name+' done')}
 }
 window.drive=()=>({});out.result=out.faults.length?'faults':'done';out.time=(realNow()-t0)/1000
 return out
}
let yes2=0
const LEAVE=['summit-01','kestrel-h1','nettlewasp-200']
window.PT={
 eval:text=>eval('(async()=>{'+text+'})()'),
 // One picture, as the player sees it, or from `eye` toward `to`.
 shot(eye,to){gl.render=paint;frame(last+1);if(eye){cam.position.set(...eye);cam.lookAt(...to);cam.updateMatrixWorld()}paint.call(gl,scene,cam);const url=gl.domElement.toDataURL('image/jpeg',.85);gl.render=()=>{};return url},
 ready(){go();return !joining&&!arrival&&!!id},run,task,go,
 cars:()=>fleet.filter(m=>!m.retired&&!LEAVE.includes(m.id)&&!['plane','heli'].includes(m.body)).map(m=>m.id),
 list(kind){
   const here=events.filter(e=>e.course===course&&(kind==='all'||(kind==='rings'?e.ring:kind==='offroad'?e.offroad:kind==='laps'&&!e.ring&&!e.offroad)))
   return here.flatMap(e=>fleet.filter(m=>!m.retired&&!LEAVE.includes(m.id)&&eligible(e,m.body)).map(m=>({trial:e.id===1?'kitchen-cup':String(e.id),car:m.id})))
 }
}
}
