// Race mode in the browser: lobby, start, gates, places, results. The rules are in
// race.js and the room server has the last word on phases and points.
import {cups,levels,trackOf,finishOf,grid,roadSpot,respawnAt,gateAt,slack,Tracker,progress,order,standings,nth,racingLine,roadHalf} from './race.js'
import {crossing,clock,gap} from './trials.js'
import {pilot} from './playroom.js'
import {FACTORY,namesFor,reels,validSetup,character} from './raceparts.js'
import {vehicles} from './models.js'
import {pass} from './rings.js'
import {airSpot,racePilot,Rush,jostle} from './airrace.js'
import {button,nextFocus,regain,selected,aim,hold} from './menu.js'
import {assign,form} from './pad.js'
const {max,min,floor,abs}=Math
const $=id=>document.getElementById(id)
const make=(tag,className,...parts)=>{
 const e=document.createElement(tag)
 if(className)e.className=className
 e.append(...parts.filter(p=>p!==null&&p!==undefined));return e
}
// Cars pass through a car that has just been put back on the road.
const PHANTOM=2000
// How far ahead a car has to be to take a place, so that it does not flicker.
const PASS=.8

export function createRacing({guest,account,names,notes,card,thumb,send,choose,place,sound,open,leave,storage,local,copyLink,code,selection,change,builder,model,kart,cheer,linked}){
 let asked='',info=null,self=0,host=false,startAt=null,shown=null,beeps=0,arriving=0
 let quickest=null,passed=0,sent=0,crossings=[],last=null,missed=false,tracker=null,safe=0,wrong=0,off=0,tipped=0,phantom=0,tries=0
 let ranks=[],rankClock=0,note='',call=null,callUntil=0,finished=false,unheard=0,running='',watching=null,key='',rush=null,nav={},stray=0,flash=-1,late=0,still=0,far=0,spotted=0,gone=false
 const stage=$('raceStage'),body=document.body
 const me=()=>info?.drivers.find(d=>d.id===self)
 const cup=()=>cups[info.cup],race=()=>cup().races[info.round],track=()=>trackOf(race()),air=()=>!!race().air
 const lapOf=n=>min(race().laps,max(1,1+floor((n-1)/track().gates.length)))
 const staged=()=>!!info&&['lobby','results','final'].includes(info.phase)
 function announce(text,seconds=1.4,tone='',detail=''){
   call=text;callUntil=performance.now()+seconds*1000
   $('raceCall').textContent=text;$('raceCall').dataset.tone=tone;$('raceCall').classList.toggle('long',text.length>20)
   if(detail){const small=document.createElement('small');small.textContent=detail;$('raceCall').append(' ',small)}
   // Restart the animation.
   $('raceCall').hidden=true;void $('raceCall').offsetWidth;$('raceCall').hidden=false
 }
 // Ignore the server's idea of the car until it has heard about this one.
 // `making` is what this player is doing in the lobby: picking a car, building it or done.
 let lost=null,making='cars',parts=[...FACTORY],picked=-Infinity,untold=false,photo=null,chosen=null
 function pick(index,refit){picked=performance.now();untold=true;choose(index,refit);send({car:index,ready:false})}
 // The last build of each car comes back the next time it is picked.
 const saved=index=>storage+'race:'+model(index).base.id
 function build(){
   const index=selection()
   parts=[...FACTORY]
   try{const old=JSON.parse(localStorage.getItem(saved(index)));if(validSetup(old))parts=old}catch{}
   making='parts';drawLobby()
   builder.open({model:model(index),parts,title:names[index],
     done(next,shot){
       parts=next;photo=shot;making='set'
       try{localStorage.setItem(saved(index),JSON.stringify(parts))}catch{}
       choose(index,true);send({setup:parts});focusOn('go')
     },
     back(next){
       try{localStorage.setItem(saved(index),JSON.stringify(next))}catch{}
       making='cars';focusOn('car'+index)
     }})
 }
 // Planes have no parts to pick, so choosing one is enough.
 function settlePlane(){parts=[...FACTORY];photo=null;making='set';send({setup:parts});focusOn('go')}
 // Tell the server what it has not heard, also after a lost connection.
 function flush(){for(;sent<crossings.length;sent++)send({gate:sent+1,at:crossings[sent]})}
 function begin(mine){
   passed=mine?.gates??0;crossings=Array(passed).fill(0);sent=passed
   quickest=last=null;missed=false;tries=0;finished=mine?.time!=null;safe=passed&&!air()?gateAt(track(),passed-1):0
   tracker=air()?null:new Tracker(track());rush=air()?new Rush(track()):null;nav={lost:true};stray=0;flash=-1;wrong=off=tipped=late=still=spotted=0;gone=false;kart.catchup=0;note=null;beeps=0;startAt=null;phantom=0
   if(mine?.racing)place(air()?airSpot(track(),passed,mine.slot):passed?roadSpot(track(),respawnAt(track(),passed,safe)):grid(track(),mine.slot))
 }
 function receive(next,id,lag,isHost){
   const before=info
   const back=self&&self!==id
   if(back)lost={cup:info?.cup,ready:!!me()?.ready}
   info=next;self=id;host=isHost
   const mine=me(),{phase}=info
   if(mine?.car===selection())untold=false
   // Arrived in the middle of a race: drive along, if there is a car free.
   if(phase==='lobby')asked=''
   else if(mine&&!mine.racing&&['load','count','race'].includes(phase)&&asked!==info.cup+':'+info.round){asked=info.cup+':'+info.round;send({drive:true})}
   // A lost connection comes back under a new id. Repeat what got lost.
   if(back&&mine){sent=min(sent,mine.gates);if(phase==='race')flush()}
   // A new race, a new round, or back after a lost connection.
   const now=info.cup+':'+info.round+':'+(phase==='lobby'?'lobby':['load','count','race'].includes(phase)?'race':'end')
   if(phase==='lobby'&&(before?.phase!=='lobby'||before.cup!==info.cup)){
     builder.close();making='cars';chosen=null;parts=[...FACTORY]
   }
   if(phase==='lobby'){
     startAt=null;finished=false;watching=null
     if(!mine)return
     if(before?.phase!=='lobby'){
       // Bring the car you last drove, if this cup allows it.
       if(cup().cars.includes(selection()))pick(selection(),true)
       else choose(mine.car,true)
     }else if(lost?.cup===info.cup){
       // The server forgot this driver with the lost connection. Carry on with the same car.
       picked=performance.now()
       send({car:selection(),...making==='set'&&{setup:parts},...lost.ready&&{ready:true}})
     }else if(mine.car!==selection()&&(before.cup!==info.cup||performance.now()-picked>(untold?6000:800))){builder.close();making='cars';chosen=null;choose(mine.car)}
     lost=null
     const slot=info.drivers.filter(d=>d.id).indexOf(mine)
     if(now!==running||before?.phase!=='lobby')place(grid(trackOf(cup().races[0]),slot))
   }else if(now.endsWith('race')&&(now!==running||!before||mine?.racing&&!before.drivers.find(d=>d.id===self)?.racing&&!back)){
     if(mine?.racing){parts=mine.setup??[...FACTORY];choose(mine.car,true)}
     begin(mine);arriving=phase==='load'?3:0
     if(mine?.took){phantom=performance.now()+PHANTOM;watching=null;announce('You take over from '+mine.took,2.6,'good')}
   }
   running=now
   // News can only be late, never early, so the earliest start is the right one.
   if((phase==='count'||phase==='race')&&info.clock!==null&&(startAt===null||!passed&&!finished))startAt=min(startAt??Infinity,performance.now()-info.clock-lag*500)
   if(mine?.time!=null&&!finished)finished=true
   if(before?.phase!==phase)change(phase)
   draw()
 }
 function crossed(at){
   passed++;crossings.push(max(0,at));flush();missed=false;tries=0
   const total=finishOf(race()),n=track().gates.length
   if(passed===total){
     finished=true;rank()
     const spot=ranks.indexOf(self)+1,alone=info.drivers.filter(d=>d.racing).length<2
     announce(alone?'Finish':spot===1?'You win!':nth(spot)+' place',4,'good')
     cheer(alone?1:spot)
   }else if(passed>1&&(passed-1)%n===0){
     // How long that lap took, unless this player joined or came back halfway.
     const lap=lapOf(passed),from=crossings[passed-1-n],took=from>0?(crossings[passed-1]-from)/1000:null
     const best=took!==null&&quickest!==null&&took<quickest,detail=took===null?'':clock(took)+(best?' · your best lap':'')
     if(took!==null)quickest=min(quickest??Infinity,took)
     if(lap===race().laps&&race().laps>1){announce('Final lap!',2,'hot',detail);sound.item?.('final',.8,0)}
     else{announce('Lap '+lap,1.6,'',detail);sound.tone(1320,.09)}
   }
 }
 // Runs on physics steps. `at` is the wall clock of this step, in ms.
 function step(sim,at,dt,others){
   if(!live()||watching)return
   // A car on a second road counts where it would be on the lap.
   const p=track().layout?.main(sim.p)??sim.p,a=last,{gates}=track(),n=gates.length
   last={x:p.x,y:p.y,z:p.z}
   if(rush)fly(sim,dt,others)
   if(finished||!a)return
   if(crossing(gates[passed%n],a,p)>=0)return crossed(at-startAt)
   if(air()){
     const ring=gates[passed%n],near=missed?null:pass(ring,a,p)
     if(near&&near.off<ring.radius*4)missed=true
   }else if(passed&&!missed)for(let k=1;k<4;k++)if(crossing(gates[(passed+k)%n],a,p)>=0)missed=true
 }
 // Boost hoops, slipstream, and rivals close enough to touch.
 function fly(sim,dt,others){
   const hit=rush.step(sim,dt,others)
   if(hit>=0){flash=hit;announce('Boost',.9,'good');sound.tone(990,.12);setTimeout(()=>sound.tone(1480,.2),90)}
   if(!(performance.now()<phantom))for(const o of others)jostle(sim,o,dt)
 }
 const live=()=>info?.phase==='race'||info?.phase==='count'&&startAt!==null&&performance.now()>=startAt
 // Keep the last safe place, and notice a car that needs help. Returns true when
 // it should go back on the road by itself.
 function watch(sim,dt,busy=false){
   if(!live()||finished||watching)return false
   if(air()){
     // Missed a hoop and still not through it, or sitting on the ground.
     stray=missed||passed&&!sim.air?stray+dt:0
     return stray>6
   }
   if(busy){off=late=still=wrong=0;const p=tracker.find(sim.p);if(passed)safe=p.distance;return false}
   const p=tracker.find(sim.p),up=1-2*(sim.q.x**2+sim.q.z**2),half=roadHalf(track(),p)+(p.right?max(p.left,p.right)-p.half:0)
   const onRoad=tracker.off<half+1.5&&sim.wheels.every(w=>w.load>.06)&&up>.7
   const way=track().layout?.near(sim.p.x,sim.p.z)?.p??p,speed=sim.v.x*way.dx+sim.v.z*way.dz
   if(onRoad&&!missed&&speed>1&&passed)safe=p.distance
   wrong=onRoad&&speed<-2?wrong+dt:0
   // On another part of the lap counts as off the road too.
   const t=track(),room=t.length/t.gates.length,along=passed?((p.distance-gateAt(t,passed-1))%t.length+t.length)%t.length:0
   const astray=along>room*2&&along<t.length-slack(t)
   // Coming back to the road by itself is fine.
   const wide=tracker.off>half+2.5
   off=wide||astray?off+(wide&&!astray&&tracker.off<far-dt?0:dt):0;far=tracker.off
   tipped=up<.35&&sim.v.length()<2?tipped+dt:0
   late=missed?late+dt:0
   // Against something, with the throttle down.
   still=abs(sim.throttle)>.5&&sim.v.length()<1&&!kart.stalled?still+dt:0
   return tipped>1.2||off>1.5||late>2.2||still>2
 }
 // A recovery during a race. Returns false when there is no race to return to.
 function recover(){
   if(!info||staged())return !!info
   if(!live()||watching)return true
   if(air()){
     place(airSpot(track(),passed,me()?.slot??0,++tries));last=null;missed=false;stray=0;rush.clear();nav.lost=true;phantom=performance.now()+PHANTOM
     return true
   }
   if(finished){place(roadSpot(track(),track().path[tracker.at].distance));return true}
   const t=track(),at=respawnAt(t,passed,safe)
   // Past the loop there can be a gate the car never drove through.
   while(passed&&passed%t.gates.length&&passed<finishOf(race())-1&&at>=gateAt(t,passed))crossed(performance.now()-startAt)
   place(roadSpot(t,at),.5);last=null;missed=false;tracker.lost=true
   wrong=off=tipped=late=still=0;phantom=performance.now()+PHANTOM
   return true
 }
 // The driver's inputs, or what replaces them before the start and after the flag.
 // `push` is the throttle pedal itself, for the rocket start.
 function controls(sim,input,push=input.gas){
   if(!info)return input
   const mine=me()
   if(!air()&&info.phase==='count'&&startAt!==null&&!live())kart.ready(push,(startAt-performance.now())/1000)
   else if(live()&&!gone){gone=true;if(!air()&&!passed)kart.go()}
   if(!live()&&info.phase!=='results'&&info.phase!=='final')return {gas:0,steering:0,brake:true,airPitch:0,airRoll:0}
   if(!finished)return staged()?{gas:0,steering:0,brake:true,airPitch:0,airRoll:0}:input
   if(mine?.racing&&air())return {brake:false,airRoll:0,...autopilot(sim)}
   if(!mine?.racing||!tracker)return {gas:0,steering:0,brake:true,airPitch:0,airRoll:0}
   const auto=race().course===2?pilot(sim):racingLine(track(),sim,tracker,.6)
   return {gas:auto.gas,steering:auto.steering,brake:!!auto.brake,airPitch:auto.airPitch||0,airRoll:0}
 }

 const autopilot=sim=>{const {gas,steering,pitch}=racePilot(sim,track(),nav,{gas:0,up:1});return {gas,steering,airPitch:pitch}}

 // ---- Places ------------------------------------------------------------------
 let where=()=>null
 function rank(){
   const t=track()
   const spots=order(info.drivers.filter(d=>d.racing).map(d=>{
     const mine=d.id===self,gates=mine?max(passed,d.gates):d.gates,p=d.id?where(d.id):null
     return {...d,time:d.time??(mine&&finished&&crossings.length===finishOf(race())?crossings.at(-1)/1000:null),far:p?progress(t,gates,p):gates}
   }))
   // Side by side nobody passes anybody: it takes most of a car's length.
   const name=d=>d.id||'gone-'+d.slot
   for(let i=1;i<spots.length;i++){
     const [a,b]=[spots[i-1],spots[i]]
     if(a.time===null&&b.time===null&&(a.far-b.far)*t.length/t.gates.length<PASS&&ranks.indexOf(name(b))>=0&&ranks.indexOf(name(b))<ranks.indexOf(name(a))){spots[i-1]=b;spots[i]=a}
   }
   ranks=spots.map(name)
   // The further behind, the faster the car: a little, so skill still counts.
   const mineNow=spots.find(d=>d.id===self),ahead=spots.find(d=>d.time===null)
   kart.catchup=!air()&&mineNow?.racing&&ahead&&!finished?.08*max(0,min(1,((ahead.far-mineNow.far)*t.length/t.gates.length-12)/110)):0
   // Without a car in this race, or after the flag, follow the one in front.
   const mine=me()
   watching=mine?.racing?null:(info.drivers.find(d=>d.id===ranks.find(id=>info.drivers.find(d=>d.id===id)?.time===null))??info.drivers.find(d=>d.id&&d.id===ranks[0]))?.id??null
 }

 // ---- Driving display -----------------------------------------------------------
 function display(show){
   for(const id of ['race','raceOrder'])$(id).hidden=!show
   if(!show){$('raceCall').hidden=true;$('raceNote').textContent=''}
 }
 function hud(){
   const now=performance.now(),mine=me(),{laps,name}=race(),field=info.drivers.filter(d=>d.racing)
   const spot=ranks.indexOf(self)+1
   // A crossing the server never took: say it again.
   if(!mine?.racing||mine.gates>=sent)unheard=0
   else if(!unheard)unheard=now
   else if(now-unheard>1500){unheard=0;sent=mine.gates;flush()}
   $('racePlace').textContent=spot||'–'
   // A place won or lost.
   if(live()&&!finished&&mine?.racing&&spotted&&spot&&spot!==spotted&&startAt!==null&&now-startAt>2500){
     const plate=$('racePlace').parentElement;plate.classList.remove('up','down');void plate.offsetWidth;plate.classList.add(spot<spotted?'up':'down')
     sound.item?.(spot<spotted?'up':'down',.4,0)
   }
   spotted=spot;$('racePlace').dataset.place=spot<4&&spot?spot:''
   $('raceCogs').hidden=air()||!mine?.racing||finished
   if($('cogCount').textContent!==String(kart.cogs))$('cogCount').textContent=kart.cogs
   $('raceNth').textContent=spot?nth(spot).slice(String(spot).length):''
   document.querySelector('.rpos').hidden=!mine?.racing
   $('raceOf').textContent='of '+field.length
   $('raceLap').textContent=mine?.racing?'LAP '+lapOf(max(1,passed))+' / '+laps:'WATCHING'
   const elapsed=mine?.time??(finished&&crossings.length===finishOf(race())?crossings.at(-1)/1000:startAt===null?0:max(0,(now-startAt)/1000))
   $('raceTime').textContent=clock(elapsed)
   const text=!linked()?'Connection lost. Trying again':info.phase==='load'?info.drivers.some(d=>d.racing&&!d.bot&&!d.loaded&&d.id!==self)?'Waiting for all drivers':'Setting up the grid':info.phase==='count'?tip():!mine?.racing?'You join in the next race':
     info.closing!==null&&!finished?'Race ends in '+max(0,Math.ceil((closeAt-now)/1000))+' s':
     finished?'Waiting for the others':missed?(air()?'Missed a hoop. ':'Missed a checkpoint. ')+hint():wrong>1?'Wrong way':off>.5?'Off the track. '+hint():rush?.draft>.5?'Slipstream':''
   if(text!==note){note=text;$('raceNote').textContent=text;$('raceNote').dataset.tone=!linked()||missed||wrong>1||off>.5?'bad':''}
   const rows=ranks.map((id,i)=>[id,i,info.drivers.find(d=>(d.id||'gone-'+d.slot)===id)]).filter(r=>r[2])
   const mark=rows.map(([id,i,d])=>id+d.name+(d.time!==null)).join()
   if(mark!==key){
     key=mark
     $('raceOrder').replaceChildren(...rows.map(([id,i,d])=>{
       const li=make('li',id===self?'mine':'',make('i','',String(i+1)),make('b','',d.name))
       if(d.time!==null)li.append(make('span','',i&&rows[0][2].time!==null?'+'+max(0,d.time-rows[0][2].time).toFixed(1):'✓'))
       if(!d.id)li.classList.add('gone')
       return li
     }))
   }
 }
 const hint=()=>body.classList.contains('controller')?'Press B to go back':body.classList.contains('touch')?'Tap the round arrow to go back':'Press '+(body.classList.contains('keyed')?'Backspace':guest?'B':'R')+' to go back'
 const throttle=()=>body.classList.contains('controller')?'RT':body.classList.contains('touch')?'the throttle':body.classList.contains('keyed')?'Up':guest?'RT':'W'
 const drift=()=>body.classList.contains('controller')?'A':body.classList.contains('touch')?'Drift':body.classList.contains('keyed')?'Enter':guest?'A':'Space'
 const tip=()=>air()?[()=>info.items===false?'':'Fly through a box under a balloon for an item',()=>'The small gold hoops give a boost',()=>'Stay behind another plane for a pull from its slipstream',()=>info.items===false?'':'Bubble Wrap or something held behind you stops a Paper Dart'][info.round%4]():[()=>'Press '+throttle()+' just after the 2 for a rocket start',()=>'Hold '+drift()+' in a bend. When the sparks change color, let go for a boost',
   ()=>'Tap '+drift()+' high up in a jump for a boost when you land',()=>'On a straight, hold '+drift()+' without steering, then let go to leap over traps'][info.round%4]()
 let closeAt=0,nextAt=0
 // Once a frame. `at` finds another driver's car.
 function update(at){
   if(!info)return
   where=at
   const now=performance.now()
   if(arriving&&!--arriving)send({loaded:true})
   if(startAt!==null&&!staged()){
     const left=startAt-now,mark=left>3000?0:left>2000?1:left>1000?2:left>0?3:4
     if(mark!==beeps){
       beeps=mark
       if(mark&&mark<4){announce(String(4-mark),1,'hot');sound.tone(660,.16)}
       else if(mark===4&&now-startAt<1500){announce('Go!',1.1,'good');sound.tone(1320,.6)}
     }
   }
   if(call&&now>callUntil){call=null;$('raceCall').hidden=true}
   if(staged()){countdown();return}
   if(now-rankClock>200||now<rankClock){rankClock=now;rank();hud()}
 }

 // ---- Lobby and results ----------------------------------------------------------
 function countdown(){
   const e=$('raceNext')
   if(!e)return
   const left=max(0,Math.ceil((nextAt-performance.now())/1000)),text=info.phase==='results'?'Next: '+cup().races[info.round+1].name+' in '+left+' s':'Back to the lobby in '+left+' s'
   if(e.textContent!==text)e.textContent=text
 }
 // Rebuild without losing the focused button.
 // The other players on this screen take the focus away with every step they make, so
 // the last button that had it here is remembered.
 let chosenKey=null
 stage.addEventListener('focusin',e=>{chosenKey=e.target.dataset?.key??null})
 const keyed=key=>key?stage.querySelector('[data-key="'+key+'"]'):null
 function recall(){const last=stage.contains(selected())?null:keyed(chosenKey);if(last&&!last.disabled)hold(last)}
 function show(...parts){
   const focus=stage.contains(selected())?selected().dataset.key:local().active&&shown===info.phase?chosenKey:null,scroll=stage.querySelector('.rbody')?.scrollTop??0
   stage.replaceChildren(...parts)
   if(stage.querySelector('.rbody'))stage.querySelector('.rbody').scrollTop=scroll
   const again=keyed(focus)
   if(again)hold(again)
   // Also when the button that was pressed is gone, such as the one for a fourth player.
   else if(focus||shown!==info.phase){
     const first=stage.querySelector('.rcars button,.rgo')
     hold(first)
     // A quarter of the screen does not show the first car by itself.
     if(body.classList.contains('quad'))first?.scrollIntoView({block:'nearest'})
   }
   shown=info.phase
 }
 // The symbol on each of these buttons presses it from anywhere on the screen.
 const pads={go:'menu',pick:'menu',invite:'x',split:'y',settings:'view'}
 const act=(label,run,key,options={},className='')=>{
   const b=button(label,run,options)
   b.dataset.key=key;if(className)b.className=className
   if(pads[key])assign(b,pads[key])
   return b
 }
 function head(title,sub){
   const short=code()
   const tools=make('div','rtools',
     short?make('div','rcode','Room code',make('b','',short)):null,
     act('Invite',copyLink,'invite',{icon:'link'}),
     !guest&&!body.classList.contains('touch')&&!local().full?act(local().active?'Add player '+local().next:'Split screen',()=>{local().join(null);draw()},'split',{icon:'split'}):null,
     !guest&&local().active?act('End split',()=>{local().leave();draw()},'unsplit',{icon:'split'}):null,
     act('Settings',()=>open('settings'),'settings',{icon:'settings'}),
     guest?act('Leave split',()=>local().leave(),'leave',{icon:'split'}):act('Leave',leave,'leave',{icon:'home'}))
   return make('div','rhead',make('div','',make('h2','',title),typeof sub==='string'?make('p','',sub):sub),tools)
 }
 function strip(){
   return make('ol','rtracks',...cup().races.map((r,i)=>{
     const li=make('li',info.phase!=='lobby'&&i<=info.round?'done':info.phase==='results'&&i===info.round+1?'next':'',make('b','',r.name),make('span','',r.laps===1?'1 long lap':r.laps+' laps'))
     li.style.setProperty('--thumbnail','url("'+thumb(r.course)+'")')
     return li
   }))
 }
 const person=(d,...rest)=>make('li',d.id===self?'mine':d.id?'':'gone',...rest)
 const picture=index=>{const i=new Image();i.alt='';i.src=card(index);return i}
 // The host's choice of computer drivers, kept for the next race room.
 function settle(change){
   send(change)
   try{localStorage.raceBots=JSON.stringify({extra:info.extra,level:info.level,items:info.items,...change})}catch{}
 }
 let settled=false
 function resettle(){
   if(settled||!host)return
   settled=true
   // Only in a room that nobody else has set up.
   if(info.drivers.length===1)try{const {extra,level,items}=JSON.parse(localStorage.raceBots);send({extra,level,items})}catch{}
 }
 function focusOn(key){
   drawLobby()
   const target=stage.querySelector('[data-key="'+key+'"]')
   hold(target)
   target?.scrollIntoView({block:'nearest'})
 }
 // The finished car, with a way back to its parts or to the other cars.
 function builtPanel(){
   const back=()=>send({car:selection()})
   if(cup().air)return make('section','rcar rbuilt',make('h3','','Your plane'),picture(selection()),make('b','rname',names[selection()]),
     make('div','rline',act('Change plane',()=>{back();making='cars';focusOn('car'+selection())},'back')))
   const base=model(selection()).base,lists=namesFor(base)
   return make('section','rcar rbuilt',make('h3','','Your car'),photo??picture(selection()),make('b','rname',names[selection()]),
     make('ul','rparts',...lists.map((list,i)=>make('li','',make('small','',reels[i]),make('span','',list[parts[i]])))),
     make('div','rline',act('Change parts',()=>{back();build()},'parts'),act('Change car',()=>{back();making='cars';focusOn('car'+selection())},'back')))
 }
 // The way to the start line, with the step this player is on.
 function steps(alone){
   const names=[cup().air?'Pick a plane':'Pick a car',...cup().air?[]:['Customize'],alone?'Start':'Ready up'],at=making==='cars'?0:making==='parts'?1:names.length-1
   return make('ol','rsteps',...names.map((name,i)=>{
     const li=make('li',i<at?'done':'',make('i','',i<at?'✓':String(i+1)),name)
     if(i===at)li.setAttribute('aria-current','step')
     return li
   }))
 }
 // Leads back to the vehicles from anywhere in the lobby.
 function showCars(){
   const cars=stage.querySelector('.rcar'),first=cars?.querySelector('.rcars button')
   if(!first)return
   stage.querySelector('.rbody').scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
   first.focus({preventScroll:true})
   cars.classList.remove('nudge');void cars.offsetWidth;cars.classList.add('nudge')
 }
 function drawLobby(){
   resettle()
   const mine=me(),present=info.drivers.filter(d=>d.id),alone=present.length===1,ready=present.filter(d=>d.ready).length
   const cupsRow=make('div','rcups',...cups.map((c,i)=>{
     const b=act(c.name,()=>send({cup:i}),'cup'+i,{lead:true,detail:c.note,pressed:i===info.cup});b.disabled=!host&&i!==info.cup;return b
   }))
   // Computer drivers for the places nobody takes. The host decides.
   const empty=8-present.length,extra=min(info.extra,empty)
   const count=(label,by,key)=>{
     const b=act(label,()=>settle({extra:max(0,min(empty,min(info.extra,empty)+by))}),key);b.disabled=!host||extra+by<0||extra+by>empty
     b.setAttribute('aria-label',by>0?'One more computer driver':'One computer driver less');return b
   }
   const computers=make('div','rcpu',make('div','rcount',count('−',-1,'less'),make('p','',make('b','',String(extra)),make('span','',extra===1?'driver':'drivers')),count('+',1,'more')),
     make('div','rlevel',...levels.map((name,i)=>{const b=act(name,()=>settle({level:i}),'level'+i,{pressed:i===info.level});b.disabled=!host||!extra;return b})))
   computers.lastChild.setAttribute('role','group');computers.lastChild.setAttribute('aria-label','Difficulty')
   const boxes=act('Mystery boxes',()=>settle({items:!info.items}),'items',{icon:'box',lead:true,detail:cup().air?info.items?'8 items, from paper darts to party balloons':'Hoops and slipstreams, but no items':info.items?'14 items, from banana peels to bottle rockets':'Drifts, boosts and cogs, but no items',pressed:info.items},'rboxes')
   boxes.append(make('i','',info.items?'On':'Off'));boxes.disabled=!host
   const cars=make('div','rcars',...cup().cars.filter(index=>!account.barred('vehicle',index)).map(index=>{
     const b=act(names[index],()=>{chosen=index;pick(index);cup().air?settlePlane():build()},'car'+index,{lead:true,detail:notes[index],pressed:index===chosen})
     // What it is good at, in two or three words.
     const [word]=character(vehicles[index]);if(word)b.append(make('em','rtype',word))
     b.prepend(make('span','shot',picture(index)));return b
   }))
   const list=make('ul','rlist',...present.map(d=>person(d,picture(d.car),make('b','',d.name),make('span','',d.setup?names[d.car]:cup().air?'Picking a plane':'Picking a car'),make('i',d.ready?'yes':'',d.ready?'Ready':d.setup?'Set':d.slow?'Away?':''))))
   const go=making!=='set'?act(cup().air?'Pick a plane':'Pick a car',showCars,'pick',{icon:'up'},'rgo rback'):alone?act('Start race',()=>send({ready:true}),'go',{icon:'flag'},'rgo'):mine.ready?act('Not ready',()=>send({ready:false}),'go',{},'rgo wait'):act('Ready',()=>send({ready:true}),'go',{icon:'flag'},'rgo')
   const foot=make('div','rfoot',make('p','',making!=='set'?(cup().air?'First pick a plane. Then you can start.':'First pick a car. Then you customize it.'):alone?extra?'You race computer drivers. Invite friends to take their places.':'You are the only driver so far. Invite friends or race alone.':ready+' of '+present.length+' ready. The race starts when everyone is.'),
     host&&!alone&&making==='set'&&present.every(d=>d.setup||d.slow)?act('Start now',()=>send({start:true}),'force',{}):null,go)
   const picking=make('section','rcar rpick',make('div','rask',make('h3','',cup().air?'Pick your plane':'Pick your car'),
       make('p','',(body.classList.contains('touch')?'Tap one':'Choose one')+(cup().air?' to fly in the ':' to drive in the ')+cup().name+'.'),
       host?act('Change cup',()=>{const b=stage.querySelector('[data-key=cup'+info.cup+']');b.closest('section').scrollIntoView({block:'start'});b.focus({preventScroll:true})},'tocup'):null),cars)
   stage.classList.toggle('picking',making!=='set')
   show(head('Race lobby',steps(alone)),
     make('div','rbody',column(making==='set'?builtPanel():picking),
       column(make('section','rcup',make('h3','',host?'Pick the cup, which sets the tracks and vehicles':'The cup, picked by the host'),cupsRow,strip())),column(make('section','rpeople',make('h3','','Drivers'),list,make('h3','','Computer drivers'),computers,make('h3','','Items'),boxes))),foot)
 }
 // Marks a computer driver.
 const cpu=d=>d.bot?make('small','','CPU'):null
 function table(rows,cells){
   return make('ol','rtable',...rows.map((d,i)=>person(d,make('i','',String(i+1)),picture(d.car),make('b','',d.name,cpu(d)),...cells(d,i))))
 }
 function drawResults(){
   stage.classList.remove('picking')
   const raced=info.drivers.filter(d=>d.place!==null).sort((a,b)=>a.place-b.place),[first]=raced,mine=me()
   const total=standings(info.drivers.filter(d=>d.places.length)),last=info.phase==='final'
   stage.classList.toggle('prize',last)
   const lap=table(raced,(d,i)=>[make('span','',d.time===null?'Did not finish':i?gap(d.time-first.time):clock(d.time)),make('em','',d.gain?'+'+d.gain:'0')])
   // At the end of the cup, the places of every race as well.
   const before=last?null:earlier(total)
   const cupTable=table(total,d=>[last?make('span','rplaces',d.places.map(nth).join(' ')):null,make('em','',d.points+(d.points===1?' point':' points'))])
   const single=make('section','',make('h3','','This race'),lap),whole=make('section','',make('h3','',cup().name+' standings'),cupTable)
   const waiting=info.drivers.filter(d=>d.id&&!d.bot&&!d.ready).length
   const go=mine.ready?act('Waiting for '+waiting+(waiting===1?' driver':' drivers'),()=>{},'go',{},'rgo wait'):act(last?'Back to the lobby':'Continue',()=>send({ready:true}),'go',{icon:last?'retry':'play'},'rgo')
   const next=make('p','');next.id='raceNext'
   const winner=total[0]
   const top=last?make('section','rwinner',make('div','',make('small','',cup().name.toUpperCase()+' WINNER'),make('strong','',winner.name),make('span','',names[winner.car]+', '+winner.points+' points'))):null
   const mineIs=total.indexOf(mine)+1
   show(head(last?mineIs===1?'You win the cup!':mineIs?'You finished '+nth(mineIs):'Final standings':mine.place?'You finished '+nth(mine.place):'Results',last?cup().name+', after '+cup().races.length+' races':race().name+', race '+(info.round+1)+' of '+cup().races.length),
     make('div','rbody results',top,...last?[whole]:[single,whole],last?null:make('section','rwide',strip())),
     make('div','rfoot',next,go))
   if(before)tally(cupTable,total,before)
   countdown()
 }
 // The cup table counts the points of this race and then lets the rows overtake
 // each other. It starts once for each race and carries on when the page is drawn again.
 const earlier=list=>standings(list.map(d=>({...d,points:d.points-(d.gain||0),places:d.places.slice(0,-1),of:d}))).map(d=>d.of)
 const TALLY={wait:1,count:1.1,slide:.6}
 let tallied='',tallyAt=0,tallying=0
 function tally(ol,after,before){
   const id=info.cup+'/'+info.round+'/'+after[0].name,calm=matchMedia('(prefers-reduced-motion:reduce)').matches
   if(tallied!==id){tallied=id;tallyAt=performance.now()}
   ol.classList.add('tally')
   const rows=[...ol.children].map((li,i)=>{
     const d=after[i],was=info.round?before.indexOf(d):i,em=li.querySelector('em')
     const move=make('small','rmove',was===i?'':(was>i?'▲':'▼')+Math.abs(was-i));move.dataset.up=was>i?1:'';move.ariaHidden='true'
     em.before(move)
     return {li,d,i,was,em,move,rank:li.querySelector('i')}
   })
   cancelAnimationFrame(tallying)
   const paint=()=>{
     if(!ol.isConnected)return
     const t=calm?Infinity:(performance.now()-tallyAt)/1000-TALLY.wait,counted=max(0,min(1,t/TALLY.count)),s=max(0,min(1,(t-TALLY.count-.2)/TALLY.slide)),k=s*s*(3-2*s)
     const tops=rows.map(r=>r.li.offsetTop)
     for(const r of rows){
       const n=r.d.points-Math.round((r.d.gain||0)*(1-counted)),text=n+(n===1?' point':' points')
       if(r.em.textContent!==text)r.em.textContent=text
       r.rank.textContent=(s>0?r.i:r.was)+1;r.li.classList.toggle('rlead',(s>0?r.i:r.was)===0)
       r.li.style.transform=k<1&&r.was!==r.i?'translateY('+(tops[r.was]-tops[r.i])*(1-k)+'px)':''
       r.li.style.zIndex=k<1&&r.was>r.i?1:''
       r.move.style.opacity=k
     }
     if(k<1)tallying=requestAnimationFrame(paint)
   }
   paint()
 }
 // Others change the lobby all the time. New buttons under a finger would
 // swallow the press, so they wait until it is done.
 let pressing=-Infinity,stale=false,release=0
 stage.addEventListener('pointerdown',()=>{clearTimeout(release);pressing=performance.now()})
 for(const type of ['pointerup','pointercancel'])addEventListener(type,()=>{clearTimeout(release);release=setTimeout(()=>{pressing=-Infinity;if(stale)draw()},80)})
 function draw(){
   const on=staged()
   if(performance.now()-pressing<3000&&on&&shown===info.phase){stale=true;return}
   stale=false
   const now=performance.now()
   if(info.closing!==null)closeAt=now+info.closing
   if(on&&info.clock!==null)nextAt=now+info.clock
   body.classList.add('race')
   body.classList.toggle('staged',on)
   if(info.phase!=='lobby')builder.close()
   if(info.phase!=='final')stage.classList.remove('prize')
   stage.hidden=!on;display(!on)
   $('mode').textContent=info.phase==='lobby'?'RACE LOBBY':'RACE '+(info.round+1)+'/'+cup().races.length
   if(!on){shown=null;stage.replaceChildren();rank();hud()}
   else if(me())info.phase==='lobby'?drawLobby():drawResults()
 }
 const column=el=>{el.dataset.col='';return el}
 // LB and RB go to the panel before or after this one.
 function panel(by){
   const open=c=>[...c.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length)
   const all=[...stage.querySelectorAll('[data-col]')].filter(c=>open(c).length),at=all.findIndex(c=>c.contains(selected()))
   const next=open(all[at<0?0:(at+by+all.length)%all.length])
   aim(next.find(b=>b.getAttribute('aria-pressed')==='true')??next[0])
 }
 // A controller on the lobby and the results. B only goes to the Leave button,
 // because leaving cannot be taken back.
 function pad(hit,dx,dy){
   recall()
   if(hit(4)||hit(5))panel(hit(5)?1:-1)
   else form(stage,hit,dx,dy,{back:()=>aim(stage.querySelector('[data-key=leave]')),list:[...stage.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length)})
 }
 // Arrow keys, or W A S D for a player who shares the keyboard.
 function press(k){
   if(builder.on)return builder.key(k)
   const list=[...stage.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length)
   const move={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[k]
   if(!move&&k!==' '&&k!=='enter')return
   recall()
   if(regain(list))return
   if(move)focusNext(list,...move)
   else selected().click()
 }
 function focusNext(list,dx,dy){
   const at=list.indexOf(selected()),next=list[nextFocus(list.map(b=>b.getBoundingClientRect()),at,dx,dy)]
   next?.focus();next?.scrollIntoView({block:'nearest'})
 }
 return {redraw(){if(info?.phase==='lobby'&&me()&&!builder.on)drawLobby()},
   receive,step,watch,recover,controls,update,press,pad,get panels(){return stage.querySelectorAll('[data-col]').length>1},
   get setup(){return parts},
   get on(){return !!info},get staged(){return staged()},get watching(){return watching},
   // The lobby and the results show the car from a slowly turning camera.
   driver:id=>info?.drivers.find(d=>d.id===id),
   get touring(){return staged()},
   get drives(){return !!info&&(info.phase==='lobby'||!!me()?.racing)},
   get phantom(){return performance.now()<phantom},
   // Mystery boxes stand on this track, and whether this driver can use an item.
   get boxed(){return !!info&&!staged()&&info.items!==false},
   get holds(){return !!me()?.racing&&!finished&&watching===null},
   get live(){return live()},
   button:drift,shout:(text,seconds=1.1)=>announce(text,seconds,'good'),
   // On the road in a race, with cogs and boost pads.
   get road(){return !!info&&!staged()&&!cup().air},
   // In the air in a race, and whether a boost hoop pushes this plane.
   get skies(){return !!info&&!staged()&&!!cup().air},
   get pushed(){return (rush?.boost??0)>0&&!finished},
   // This player has the wheel of a car that is racing.
   get driving(){return !!info&&!air()&&!!me()?.racing&&live()&&!finished&&watching===null},
   get over(){return finished},
   // The best three of a cup that has just ended, and where they stand.
   get prize(){
     if(info?.phase!=='final')return null
     const t=track(),{strip}=t,spot=air()?{...strip,x:strip.x+4*Math.sin(strip.a),z:strip.z+4*Math.cos(strip.a),strip:true}:roadSpot(t,9)
     return {best:standings(info.drivers.filter(d=>d.places.length)).slice(0,3).map(d=>d.id),title:cup().name,spot}
   },
   get last(){return !!info&&!staged()&&race().laps>1&&!finished&&lapOf(max(1,passed))===race().laps},
   // Seconds to the start.
   get until(){return !info||startAt===null||staged()?null:(startAt-performance.now())/1000},
   get next(){return info&&air()&&!finished&&!staged()?track().gates[passed%track().gates.length]:null},
   // The hoops to draw: the next one, and any boost hoop flown since last asked.
   get hoops(){
     if(!info||!air())return null
     const hit=flash;flash=-1
     const flown=watching?me()?.gates??info.drivers.find(d=>d.id===watching)?.gates??0:passed
     return {track:track(),passed:flown,last:finishOf(race())-1,done:finished,hit,own:!watching}
   }}
}
