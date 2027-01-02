// The free roam games in the browser: Party with its votes, the small games, invitations and "Once more", from the menu to the
// podium. The room's server runs them (roamroom.js, rules in roamrules.js). This finds the places on the ground, sets the own
// vehicle down, draws what belongs to the game and says what happens. From ridgeline-unreal, Roam/RidgeGames.cpp.
import * as T from 'three'
import {loadRoamModels,roamModel,roamCrowd,roamShape,dressed} from './roammodels.js'
import {createRaceFx} from './racefx.js'
import {createPodium} from './podium.js'
import {ranked} from './roamrun.js'
import {createRoamHud,shot} from './roamhud.js'
import {createDares} from './roamdare.js'
import {DARE,arrives,createTrail,hundredths} from './roamdarerules.js'
import {distanceText} from './units.js'
import {tintOf} from './talk.js'
import {SCALE} from './roamwork.js'
import {createRivals,CREW} from './roamrivals.js'
import {TITLE,SHORT,about,score,doing,tag,many} from './roamwords.js'
import {RIM,MOST,FEWEST,LOAD,CATCH,FIND,CROWN,PEN,YARD,HUNT,HEAVY,TIME,ASK,GAMES,needsTwo,melt,rankOf,facing,placeWords,MATS,TRAIL,TEAMS} from './roamrules.js'
const {min,max,abs,hypot,sin,cos,atan2,sqrt,random,floor,ceil,PI}=Math
const flat=(a,b)=>hypot(a.x-b.x,a.z-b.z),upper=s=>s.toUpperCase()
const CANDY=[0xe0353f,0x47c08d,0xf5b52e]
// Party's podium: biscuits with cream. Height, and distance to the side of the middle one.
const STEPS=[[0,1.02],[-3.3,.68],[3.3,.34]]
const AGAIN=10
const time=s=>{s=max(0,ceil(s));return floor(s/60)+':'+String(s%60).padStart(2,'0')}
// The turning table's crown and the mixing bowl, web metres, with where players begin.
const TABLE={x:168,y:-27.1,z:-137,bays:[[183,-137],[153,-137],[181,-129.5],[155,-144.5],[181,-144.5],[155,-129.5],[189,-133.5],[147,-140.5],[189,-140.5],[147,-133.5]]}
// Pantry Raid: how far from its mat each team stands, and where round it, degrees. Measured on the pantry's floor plan.
const CAMPS=[[7.5,300,260,340,220,180,140,100,20],[7.5,140,180,100,320,0,280,40,[160,11.5]]],TINTS=['#3fd39a','#e8324a']
// Open cars have the jam behind the driver, not on them: behind the middle and above it, how it leans, and its size.
const OPEN={'fernowl-71':[.62,.13,.244,[.42,.5,.62]],crumpet:[1.04,.34,.175,[.72,.7,.62]]}
const BOWL={x:-109,y:-27.95,z:14.2,ride:6.5}

const blocks=root=>{const g=roamModel('Podium');if(g)root.add(g)}
export const roamPodium=createPodium({steps:STEPS,blocks})
export function createRoamGames(o){
 const root=new T.Group(),fx=createRaceFx((x,z,y)=>o.height(x,z,y)),v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),size=new T.Vector3(),up=new T.Vector3(0,1,0),side=new T.Vector3(1,0,0)
 const how=what=>o.onPad()?{'hook1':'D-pad down','hook-1':'RB',yes:'D-pad right',no:'D-pad left',left:'D-pad left',right:'D-pad right'}[what]:o.touch()?'':{key:o.keyed()?{yes:'/',right:'/'}[what]??'':{'hook1':'T','hook-1':'T',yes:'B',no:'N',left:'N',right:'B'}[what]}
 const hud=createRoamHud({how:what=>{const k=how(what);return k&&(typeof k==='string'||k.key)?k:null}})
 let now={},heard=0,answered={round:-1,at:-1e9,yes:false},echo=null,sign=null,outside=false,slow=0,turn=0,seen='',sawAt=0,things=null,token=0,podium=null,launching=0,saved={best:{},won:{},done:[]}
 root.name='roam-games';root.add(fx.object)
 try{saved={...saved,...JSON.parse(localStorage.getItem(o.storage+'roam')??'{}')}}catch{}
 const keep=()=>{try{localStorage.setItem(o.storage+'roam',JSON.stringify(saved))}catch{}}
 const me=()=>o.me(),left=t=>max(0,t-(performance.now()-heard)/1000)
 const row=(g,id)=>g?.rows.find(r=>r[0]===id)
 const bot=id=>now.bots?.list.find(([n])=>n===id)
 const who=id=>id===me()?'You':bot(id)?CREW[bot(id)[1]]:o.name(id)
 const rigOf=id=>id===me()?o.car():o.others.get(id)
 const bodyOf=id=>id===me()?o.sim():o.others.get(id)?.proxy
 const say=(t,tone,s)=>hud.say(t,tone,s),play=(name,power=.7)=>o.sound(name,power)
 const joinWords=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' and '+list.at(-1)

 // ---- Places on the ground --------------------------------------------------------------
 // Level ground with room for a car near the height of `from`, or null.
 // `calm`: loose things count as in the way, anybody's vehicle does not.
 function ground(from,x,z,calm){
   const y=o.height(x,z,from.y+1.3)
   if(!(abs(y-from.y)<2.5))return null
   for(const [a,b] of [[.9,0],[-.9,0],[0,.9],[0,-.9]])if(!(abs(o.height(x+a,z+b,y+.6)-y)<.42))return null
   return o.open(x,y,z,calm?.9:1.3)?{x,y,z}:null
 }
 // A car could drive straight from one to the other.
 function way(a,b){
   const n=ceil(flat(a,b)/1.6);let y=a.y
   for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,g=o.height(x,z,y+.7);if(!(abs(g-y)<.9)||!o.open(x,g,z,.5))return false;y=g}
   return true
 }
 function places(middle,count,least,most,apart){
   const out=[]
   for(let i=0;i<count*9&&out.length<count;i++){
     const a=random()*2*PI,d=sqrt(least*least+random()*(most*most-least*least)),p=ground(middle,middle.x+cos(a)*d,middle.z+sin(a)*d)
     if(p&&!out.some(b=>hypot(b.x-p.x,b.y-p.y,b.z-p.z)<apart)&&way(middle,p))out.push(p)
   }
   return out
 }
 const dares=createDares(o,{root,ground,way,say,play,now:()=>now,company:()=>company(),dare:()=>dare(),near:()=>near(),rerun(){if(sole)tryDare(sole.dare);return !!sole}})
 const triple=p=>[p.x,p.y,p.z].map(n=>Math.round(n*100)/100)
 const wide=c=>[...Array(10)].every((_,k)=>[2.6,5.2].every(r=>{const g=ground(c,c.x+cos(k*.628)*r,c.z+sin(k*.628)*r);return g&&abs(g.y-c.y)<.06}))
 // Enough open floor around `p` for a game, or else the nearest place that has it.
 function floorNear(p,dish){
   let best=null,most=FEWEST-1
   for(let i=0;i<34;i++){
     const a=i*2.4,d=i?6+i*2:0,c=ground(p,p.x+cos(a)*d,p.z+sin(a)*d);if(!c)continue
     // The doily lies flat, with nothing standing in it.
     if(dish&&!wide(c))continue
     const spots=places(c,MOST,7,32,3)
     if(spots.length>most){most=spots.length;best={middle:c,spots}}
     if(spots.length>=MOST-4||i>12&&best)break
   }
   return best
 }
 const open=kind=>o.course()<5&&(!['top','bowl','order','raid'].includes(kind)||o.stands()[{top:'susan',bowl:'bowl',order:'scale',raid:'larder'}[kind]])
 const pool=()=>['butter','spill','top','jam','bowl','hide','raid'].filter(open)
 function fixedPlace(kind){return kind==='top'?TABLE:kind==='bowl'?BOWL:kind==='raid'?MATS[0]:kind==='order'?SCALE:null}
 function start(kind){
   const i=now.invite,tell=t=>say(t,'',4)
   if(i&&saidOf(i)==='yes')return tell('It starts in a moment')
   if(i||now.run&&now.run.stage!=='result')return tell('One thing at a time: somebody has already asked for something')
   if(needsTwo(kind)&&!company()&&kind==='hide')return tell('That needs somebody else in the drive')
   if(now.game||now.party)return tell('A game is still on')
   if(o.flying()||o.trial())return tell('Only for vehicles on the ground, and not during a trial')
   if(performance.now()<launching)return
   launching=performance.now()+1500
   const at=fixedPlace(kind),found=at?{middle:at,spots:[]}:floorNear(o.sim().p.clone().setY(o.sim().p.y-.6),kind==='spill')
   if(!found)return tell('Not enough room here. Try a more open place.')
   echo=null
   // A swap of vehicles has to be known to the room first.
   setTimeout(()=>o.send({do:'offer',what:kind,middle:triple(found.middle),spots:kind==='spill'?found.spots.map(triple):[],pool:kind==='party'?pool():undefined}),o.settling()?500:0)
 }
 // ---- A trial together ------------------------------------------------------------------
 // `mine`: {event, rank, down, go, told}. The clock of the run never stops: whoever starts again loses that time.
 let mine_=null,offered=null,offerOf=null
 const titleOf=i=>i.what==='dare'?dares.title():i.what==='trial'?o.trialName(i.event)??'A trial':TITLE[i.what]
 const runs=w=>w==='trial'||w==='dare'
 const company=()=>[...o.others.keys()].some(id=>!bot(id)&&!o.busy(id))
 // Every trial is offered to the others first. False where there is nobody to ask.
 function together(event){
   if(now.invite||now.game||now.party||now.run&&now.run.stage!=='result'||o.trial()||!company())return false
   if(offered&&performance.now()-offered.at<1500)return true
   offered={event,at:performance.now()};echo=null
   setTimeout(()=>o.send({do:'trial',event:String(event)}),o.settling()?500:0);return true
 }
 // ---- Dares ------------------------------------------------------------------------------------
 // All dares of the server, and the one driven alone from that list: {n, dare, run, rig}. It looks like a run of the room but is only
 // in this browser, so nobody else is asked, and others may do something else meanwhile.
 let book=[],sole=null,tries=0,was_=0
 const dare=()=>sole?.dare??now.dare,run_=()=>sole?.run??now.run
 // Whose marks stand on the ground: the one being driven, or else the one that starts nearest.
 function near(){
   if(daring()||sole||dares.ask>0)return dare()
   const {p}=o.sim();let best=null,most=1e9
   for(const d of book){const l=hypot(d.start[0]-p.x,d.start[1]-p.y,d.start[2]-p.z)-(d.n===was_?4:0);if(l<most){most=l;best=d}}
   was_=best?.n??0;return best??now.dare
 }
 function tryDare(d){
   const tell=t=>say(t,'',4),i=now.invite,mine=now.run&&now.run.stage!=='result'&&row(now.run,me())
   if(o.course()!==1)return
   if(row(now.game,me())||now.party?.in.includes(me())||mine)return tell('Finish what you are in first')
   if(i&&saidOf(i)==='yes')return tell('It starts in a moment')
   if(dares.set)dares.press(false)
   if(o.trial())o.leaveTrial()
   if(o.flying())o.choose(o.land())
   d=book.find(x=>x.n===d.n)??d;echo=null;dares.rest()
   sole={n:d.n,dare:d,rig:o.car(),run:{event:'dare',stage:'count',left:DARE.count,rows:[[me(),0]],gates:{}}}
   mine_={event:'dare',dare:true,round:'alone '+ ++tries,alone:true,time:0,at:performance.now()}
 }
 function soleDone(time){
   const d=book.find(x=>x.n===sole.n)??sole.dare,any=time>0,beats=any&&time<d.time,still=o.clock(d.time)+' is still the time to beat'
   sole.run.stage='result';sole.run.rows[0][1]=time;sole.dare=beats?{...d,time,best:me()}:d
   const word=beats?o.clock(time)+'. You lead this dare now':any?o.clock(time)+'. '+still:still
   say(word,beats?'good':'',6);play(beats?'win':'done',.7);dares.over(word)
   if(any)o.send({do:'tried',n:d.n,time})
   if(beats&&d.best!==me()){saved.won.dare=(saved.won.dare??0)+1;keep()}
 }
 // From the server: the whole list, and who has just beaten one of them.
 function listed({dares:list,told}){
   book=list
   for(const w of told??[])if(w.who!==me()){
     const mine=list.find(d=>d.n===w.n)?.by===me(),it=mine?'your dare':w.of+"'s dare"
     say(w.led===me()?w.name+' beat your time on '+(mine?'your own dare':it)+': '+o.clock(w.time):w.name+' is the fastest on '+it+' now: '+o.clock(w.time),'',6)
   }
 }
 const far={}
 // How far each of them is: gates on a trial, and the nearer to its mark the more on a dare.
 function ahead(r){
   for(const k in far)delete far[k]
   for(const [id] of r.rows){const b=r.event==='dare'&&bodyOf(id),e=now.dare?.end;far[id]=b&&e?-hypot(b.p.x-e[0],b.p.y-e[1],b.p.z-e[2]):r.gates?.[id]??0}
   return far
 }
 function ran(was,old){
   const r=now.run,id=me(),row=r?.rows.find(x=>x[0]===id)
   if(sole){if(!row||r.stage==='result')return;sole=null}
   if(!row){mine_=null;return}
   if(!mine_||mine_.round!==now.round){const alone=r.rows.length<2;mine_={event:r.event,dare:r.event==='dare',round:now.round,alone,time:0,at:performance.now()+(alone||r.event==='dare'?0:min(r.rows.indexOf(row),6)*350)}}
   for(const [n,t] of r.rows)if(n!==id&&t>0&&was?.rows.find(x=>x[0]===n)?.[1]===0&&r.stage==='on')say(who(n)+' finished in '+o.clock(t),'',3)
   if(r.stage!=='result'||was?.stage==='result'||mine_.alone&&!mine_.dare)return
   const l=ranked(r.rows),first=l[0],any=first[1]>0,win=any&&first[0]===id,place=l.findIndex(x=>x[0]===id)+1,t=any&&o.clock(first[1])
   if(mine_.dare){
     // What there was to beat before this run.
     const d=now.dare,to=old?.time??d?.time??0,beats=any&&first[1]<to,ends=beats?', the new time to beat':'',still=o.clock(to)+' is still the time to beat'
     const word=!any?'Nobody got there. '+still:mine_.alone?beats?t+ends:t+'. '+still:win?'You win in '+t+ends:who(first[0])+' wins in '+t+ends+'. You are number '+place
     say(word,any&&win&&(beats||!mine_.alone)?'good':'',6);dares.over(word)
     if(win&&beats&&d.by!==id){saved.won.dare=(saved.won.dare??0)+1;keep()}
   }else if(!any)say('Nobody arrived','',6)
   else if(win)say('You win in '+t,'good',6)
   else say(who(first[0])+' wins. '+(row[1]>0?'You are number '+place:'You did not finish'),'',6)
   play(win?'win':'done',.7)
 }
 const give=time=>{mine_.told=true;if(sole)return soleDone(time);if(!mine_.alone||mine_.dare)o.send({do:'ran',time})}
 // On a dare that is on: still on the way to its mark.
 const daring=()=>!!mine_?.dare&&mine_.down&&!mine_.told&&!!run_()&&run_().stage!=='result'
 function back(){if(!daring())return;if(sole)return tryDare(sole.dare);dares.line(mine_.turn);mine_.trail=createTrail(o.sim().p)}
 function giveUp(){if(!daring())return;give(-1);say('You gave up')}
 function drive(dt){
   if(offered&&performance.now()-offered.at>1500){const {event}=offered;offered=null;if(!now.invite&&(!now.run||now.run.stage==='result')&&!o.trial())o.startTrial(event)}
   dares.step(dt)
   // The one driven alone is over once its result has been read, and without one when something else begins.
   if(sole&&(row(now.game,me())||now.party?.in.includes(me())||daring()&&(o.trial()||o.car()!==sole.rig)||sole.run.stage==='result'&&dares.ask<=0))sole=mine_=null
   const r=run_(),t=mine_;if(!t||!r)return
   if(sole&&t.down&&r.stage==='count'&&(r.left-=dt)<=0)r.stage='on'
   // Nobody drives on for ever.
   if(sole&&daring()&&t.time>min(600,max(90,6*sole.dare.time)))return give(-1)
   if(!t.down){
     if(performance.now()<t.at)return
     t.down=true
     if(t.dare){t.turn=max(0,r.rows.findIndex(x=>x[0]===me()));if(o.flying())o.choose(o.land());if(o.trial())o.leaveTrial();dares.line(t.turn)}
     else if(!o.startTrial(t.event)){give(-1);say('Your vehicle cannot drive this trial','',4);return}
   }
   if(!t.go){
     const n=r.stage==='count'?ceil(sole?r.left:left(r.left)):0
     if(t.alone&&!t.dare||r.stage!=='count'||!n){t.go=true;t.from=performance.now();t.trail=createTrail(o.sim().p);if(!t.alone||t.dare){say('Go!','good',1.5);play('done',.9)}}
     else if(n!==t.said&&n<4){t.said=n;play('cog',.7)}
     return
   }
   if(t.told||r.stage==='result')return
   if(!t.dare){const g=o.gate();if(!o.onTrial(t.event))give(-1);else if(g!==t.gate&&!t.alone)o.send({do:'gate',n:t.gate=g});return}
   t.time=(performance.now()-t.from)/1000
   const end=dare()?.end;if(o.flying()||o.trial()||!end)return give(-1)
   const s=o.sim(),was=t.trail.last,calm=t.trail.calm
   if(!t.trail.step(s.p,s.v.length(),dt)){back();say('You were put somewhere else, so you start again','bad',4)}
   else if(calm&&arrives(was,s.p,{x:end[0],y:end[1],z:end[2]})){
     fx.confetti(v.copy(s.p).setY(s.p.y+1.2),36,6);say('You are there: '+o.clock(t.time),'good',4);play('done',.9);give(hundredths(t.time))
   }
 }
 // What the server cannot know: where there is room.
 function place({token:t,what,kind,yard}){
   token=t
   const y={x:yard[0],y:yard[1],z:yard[2]},send=(p,more={})=>o.send({do:'place',token:t,middle:p&&triple(p),...more})
   if(what==='dish'){
     const from=bodyOf(me()),here=ground({y:from.p.y-.6},from.p.x,from.p.z)??y,l=places(here,3,14,34,5);if(!l.length)l.push(...places(y,2,7,30,5))
     return send(l.sort((a,b)=>flat(b,here)-flat(a,here))[floor(random()*l.length)])
   }
   if(what==='stand'){const s=standNear(y);return send(s?.at,{yaw:s?.yaw})}
   const at=fixedPlace(kind);if(at)return send(at)
   const at0=ground(y,y.x,y.z),mid=at0&&(kind!=='spill'||wide(at0))?at0:floorNear(y,true)?.middle??at0??y,spots=kind==='spill'?places(mid,MOST,7,32,3):[]
   send(kind==='spill'&&spots.length<FEWEST?null:mid,{spots:spots.map(triple)})
 }
 // Room for the podium, whose front looks back to where everybody played. Its front is the way a car with that yaw drives.
 function standNear(y){
   for(const far of [0,9,15,21,30])for(let k=0;k<8;k++){
     if(!far&&k>3)break
     const a=k*PI/(far?4:2),p=ground(y,y.x+cos(a)*far,y.z+sin(a)*far);if(!p)continue
     const yaw=atan2(cos(a),sin(a)),c=cos(yaw),s=sin(yaw)
     if([[-4.8,-2.5],[4.8,-2.5],[-4.8,2.5],[4.8,2.5],[0,-6],[0,-10],[-5,-6],[5,-6],[-8,0],[8,0]].every(([u,w])=>{const g=ground(p,p.x+u*c+w*s,p.z-u*s+w*c);return g&&abs(g.y-p.y)<.08}))return {at:p,yaw}
   }
   const p=ground(y,y.x,y.z);return p&&{at:p,yaw:0}
 }
 // Where one of the players begins: on a ring round the middle, looking in.
 function ring(id,g){
   const list=g.rows.map(([n])=>n),count=max(1,list.length),rank=max(0,list.indexOf(id)),mid={x:g.middle[0],y:g.middle[1],z:g.middle[2]}
   if(g.kind==='top'){const good=TABLE.bays.filter(([x,z])=>ground({y:mid.y-.9},x,z)),[x,z]=good[rank%max(1,good.length)]??TABLE.bays[rank%10];return {x,z,y:mid.y-.9,a:atan2(x-mid.x,z-mid.z)}}
   if(g.kind==='bowl'){const a=o.bowl?.(rank,count)??2*PI*rank/count;return {x:mid.x+cos(a)*BOWL.ride,z:mid.z+sin(a)*BOWL.ride,y:mid.y+1,a:atan2(sin(a),-cos(a))}}
   if(g.kind==='raid'){
     // Each team round its own mat, all looking the way they will go.
     const side=row(g,id)?.[3]??0,[near,...turns]=CAMPS[side],turn=turns[g.rows.filter(r=>r[3]===side).findIndex(r=>r[0]===id)%turns.length],[deg,far]=Array.isArray(turn)?turn:[turn,near],at=deg*PI/180,mat=MATS[side],to=side?TRAIL.at(-3):TRAIL[1]
     return {x:mat.x+cos(at)*far,z:mat.z+sin(at)*far,y:mat.y+1,a:atan2(mat.x-to.x,mat.z-to.z)}
   }
   if(g.kind==='order'){
     // Four before the scale's face, so that they see its dial, then four behind it. The goods lie at its sides and behind it.
     const l=[11,-10].flatMap(z=>[-2.2,2.2,-6.5,6.5].map(x=>{const p=ground(mid,mid.x+x,mid.z+z);return p&&{...p,a:z<0?PI:0}})).filter(Boolean);return l[rank]??null
   }
   if(count<2)return null
   for(const far of [7,5,9,12])for(const off of [0,.12,-.12,.24,-.24]){
     const a=2*PI*(rank+off*(count>4?.5:1))/count,p=ground(mid,mid.x+cos(a)*far,mid.z+sin(a)*far)
     // A car with yaw a drives along (-sin a, -cos a).
     if(p&&way(mid,p))return {...p,a:atan2(p.x-mid.x,p.z-mid.z)}
   }
   return null
 }
 function setDown(g){
   filling=2;looks=.3
   o.close()
   if(o.flying())o.choose(o.land())
   const p=ring(me(),g);if(p)o.teleport(p)
   for(const id of rivals.ids()){const p=ring(id,g);if(p)rivals.place(id,p)}
 }

 // Scrambled!: whoever is not in the bowl, or on the roof, within the first 2 s of a round is set in again.
 let filling=0,looks=0
 function refill(dt){
   const g=now.game;if(g?.kind!=='bowl'||!row(g,me()))return void(filling=0)
   if(filling<=0||(filling-=dt,(looks-=dt)>0)||filling<=0)return
   looks=.4
   const lost=b=>hypot(b.p.x-g.middle[0],b.p.z-g.middle[2])>RIM-.2||1-2*(b.q.x*b.q.x+b.q.z*b.q.z)<.3
   if(!row(g,me())[2]&&lost(o.sim())){const p=ring(me(),g);if(p)o.teleport(p)}
   for(const id of rivals.ids()){const r=row(g,id),b=bodyOf(id);if(r&&!r[2]&&b&&lost(b)){const p=ring(id,g);if(p)rivals.place(id,p)}}
 }

 // ---- The computer's drivers ---------------------------------------------------------------
 const rivals=createRivals({make:o.make,height:(x,z,y,head)=>o.height(x,z,y,head),hold:o.hold,open:(x,y,z)=>o.open(x,y,z,.7),rides:o.rides,send:(id,state)=>o.send({do:'bot',id,state})})
 const begun=()=>{const g=now.game,p=now.invite?o.sim().p:null;return id=>g&&ring(id,g)||(p?beside(id,p):null)}
 // While the invitation is on they come up beside the one they play with.
 function beside(id,p){
   const n=rivalIndex(id),from={x:p.x,y:p.y-.6,z:p.z}
   for(let k=0;k<16;k++){const a=(n*2.1+k*.9),g=ground(from,p.x+cos(a)*(6+k*.3),p.z+sin(a)*(6+k*.3));if(g)return {...g,a:atan2(g.x-p.x,g.z-p.z)}}
   return {x:p.x+4*(n+1),y:p.y,z:p.z,a:o.sim().yaw}
 }
 const rivalIndex=id=>bot(id)?.[1]??0

 // ---- News from the server ----------------------------------------------------------------------
 function receive(next){
   const was=now;now=next;heard=performance.now()
   const g=next.game,b=was.game,id=me()
   if(next.invite||next.run)offered=null
   ran(was.run,was.dare)
   aside(was,next,id)
   if(next.needs?.to===id&&next.needs.token!==token){const n=next.needs;setTimeout(()=>{if(now.needs?.token===n.token||now.needs===undefined)place(n)},0);token=n.token}
   if(next.bots?.to===id)rivals.set(next.bots.list,begun());else if(rivals.on)rivals.clear()
   if(next.invite&&next.invite.stage==='asking'&&was.invite?.stage!=='asking'&&asked(next.invite))play('done',.5)
   const mine=row(g,id),old=row(b,id),fresh=g&&(!b||next.round!==was.round),stage=g&&(fresh||g.stage!==b.stage)
   if(next.party?.pick&&JSON.stringify(next.party.pick)!==JSON.stringify(was.party?.pick)&&next.party.in.includes(id)){o.close();play('cog',.7);sign=null}
   if(next.party?.chosen&&!was.party?.chosen&&next.party.in.includes(id))play('win',.45)
   if(next.party?.podium&&!was.party?.podium)cheer(next.party)
   if(!next.party?.podium&&podium)uncheer()
   if(b?.stage==='over'&&!g&&!next.party&&old&&!next.invite)echo={kind:b.kind,until:performance.now()+AGAIN*1000}
   if(!g){if(b)slow=0;return}
   if(!mine&&!old)return
   if(stage&&g.stage==='ready'){echo=null;outside=false;if(mine){setDown(g);play('done',.5)}}
   else if(stage&&g.stage==='on'){if(g.kind==='bowl')setDown(g);say('Go!','good',1.5);play('cog',.8)}
   else if(stage&&g.stage==='over')ended(g,mine??old)
   else if(g.stage==='on'&&mine)during(g,b,mine,old??[id,0,0])
 }
 // What an invitation or a party came to, for those it does not simply begin for.
 function aside(was,next,id){
   const i=was.invite,p=next.party,plain=(t,s=3)=>say(t,'',s),word=i?.said.find(([n])=>n===id)?.[1],count=i?.said.filter(([,s])=>s==='yes').length
   if(next.invite&&word==='waiting'&&next.round===was.round&&next.invite.said.find(([n])=>n===id)?.[1]==='full')plain('8 are in already. You can join the next one',4)
   if(i&&!next.invite&&!next.game&&!p&&next.run?.stage!=='count'&&next.round===was.round){
     if(i.stage==='asking'){if(i.by!==id&&word&&word!=='no')plain('It was called off')}
     else if(i.by===id&&count<2&&(needsTwo(i.what)||i.what==='party'))plain('Nobody came along this time')
     else if(word==='yes')plain('It could not begin: somebody\'s vehicle is missing')
   }
   const among=(q,n)=>!!q&&(q.in.includes(n)||q.joining.includes(n))
   if(p&&was.party&&!among(was.party,id)&&p.joining.includes(id))plain('You are in for the next game')
   if(p&&was.party&&!p.podium&&!among(p,id)){
     if(among(was.party,id))plain('You left the party')
     else if(next.game?.stage==='over'&&was.game?.stage!=='over'&&p.at<p.games)plain("A party is on. Join it on the menu's Drive page",5)
   }
 }
 const asked=i=>i.said.some(([n,s])=>n===me()&&s==='waiting')
 function ended(g,mine){
   if(mine[1]>=0)o.over?.(g.kind,mine[1],mine[1]>0&&g.rows.every(r=>r[0]===mine[0]||r[1]<mine[1]),g.alone)
   const id=me(),points=mine[1],alone=g.alone||g.kind==='order',best=max(...g.rows.map(r=>r[1])),place=1+g.rows.filter(r=>r[1]>points).length
   let won=points>0
   if(g.kind==='raid'){
     // The teams count, not the players. Without anybody on the other side its mat is empty.
     const own=mine[3],jars=jarsOf(g),ours=jars[own],theirs=jars[1-own],count=many(ours,'biscuit')+', '+TEAMS[1-own]+' has '+theirs
     won=ours>theirs;if(won){saved.won.raid=(saved.won.raid??0)+1;keep()}
     sign={title:ours===theirs?'A tie!':TEAMS[won?own:1-own]+' wins',line:(won?'Well done, your team has ':'Your team has ')+count,win:won}
   }else if(alone){
     const old=saved.best[g.kind]??0,record=points>old
     if(record){saved.best[g.kind]=points;keep()}
     const count=g.kind==='spill'?many(points,'candy','candies'):g.kind==='order'?many(points,'order filled','orders filled'):many(points,g.kind==='butter'?'doily':'point',g.kind==='butter'?'doilies':'points')
     sign={title:record?'Your best!':points?'Well done!':'Time is up',line:count+(!record&&old?'. Your best is '+old:''),win:record}
   }else{
     const first=g.rows.filter(r=>r[1]===best&&r[0]!==id).map(r=>who(r[0])),text=many(points,'point')
     won=points===best&&!first.length&&best>0
     if(won){saved.won[g.kind]=(saved.won[g.kind]??0)+1;keep()}
     sign=!best?{title:'Nobody wins',line:'No points this time'}:points===best?{title:first.length?'A tie!':'You win!',line:first.length?'You and '+joinWords(first)+' have '+text:'With '+text,win:true}
       :{title:joinWords(first)+(first.length>1?' win':' wins'),line:'You came in '+(placeWords[place-1]??'last')+' with '+text}
   }
   sign.at=performance.now();play(won?'win':'done',.7);o.rumble(.4,.5,.2)
   if(won)fx.confetti(v.copy(o.sim().p).setY(o.sim().p.y+1.2),36,6)
 }
 const jarsOf=g=>{const l=[0,0];for(const [,n,,s] of g.rows)l[s]=n;return l}
 function during(g,b,[id,points,purse,team],[,old,had,before=team]){
   const good=(t,s=2)=>{say(t,'good',s);play('done',.75)},bad=(t,s=2.5)=>{say(t,'bad',s);play('deny',.65);o.rumble(.6,.4,.2)}
   const far=limit=>{const out=!purse&&hypot(o.sim().p.x-g.middle[0],o.sim().p.z-g.middle[2])>limit;if(out&&!outside)say('Too far out, nothing counts here','bad',2.5);outside=out}
   if(g.kind==='butter'){
     if(g.alone){if(points>old)good('Next doily!',1.2)}
     else if(g.holder!==b.holder){if(g.holder===id)good('You have the butter. Get away!');else if(b.holder===id)bad(who(g.holder)+' took the butter',2)}
   }else if(g.kind==='top'){if(g.holder!==b.holder){if(g.holder===id)good('The crown is yours. Stay!',1.5);else if(b.holder===id)play('deny',.5)}}
   else if(g.kind==='bowl'){
     if(g.gone!==b.gone){setDown(g);say('Round '+g.gone+'. Stay in!','',2);play('cog',.8)}
     else if(purse>had)bad('You are out. The next round comes in a moment',3)
     else if(!purse&&points>old)good('You stayed in!',2.5)
   }else if(g.kind==='hide'){
     if(g.gone!==b.gone&&!(g.gone&1)){outside=false;setDown(g);say(purse?'Now you seek. Count while the others hide':'Once more! Hide','',4);play('cog',.8)}
     else if(g.gone!==b.gone){say(purse?'Go and find them! An arrow helps now and then':'The search is on. Stay out of sight','',3);play('done',.8)}
     else if(purse>had)bad('Found! Now help to seek',3)
     else if(purse&&points>=old+FIND)good('Found one!')
     far(YARD)
   }else if(g.kind==='jam'){
     if(purse>had)bad('You are in a jam! Now bump the others')
     else if(purse<had)good('All caught! You are clean again. Get away',2.5)
     else if(purse&&points>=old+CATCH)play('done',.7)
     far(PEN)
   }else if(g.kind==='raid'){
     if(team!==before){say('You drive for '+TEAMS[team]+' now','',4);play('cog',.8)}
     else if(purse>had){say(purse>1?'Two biscuits! Bring them home':'You have a biscuit! Bring it home','good',2);play('cog',.7)}
     else if(purse<had){if(points>old)good('Home! It is yours now');else bad('Bumped! It is back on their mat',2)}
     else if(points<old){say('Somebody has your biscuit! Bump them','bad',2);play('deny',.5)}
     // By a friend, or saved.
     else if(points>old){const saved=b.rows.some(([n,,p,s])=>s!==team&&p>(row(g,n)?.[2]??0));say(saved?'Your biscuit is back':'Your team brought one home','good',1.5);play('done',.5)}
   }else if(g.kind==='order'){
     if(points>old)good('Order filled! Next: '+g.want+' grams',3);else if(g.want!==b.want)say('First order: '+g.want+' grams','',3)
   }else if(points>old)good('+'+many(points-old,'candy','candies'),1.2)
   else if(purse>had)play('cog',.5)
   else if(purse<had)bad('You spilled some!',1.5)
 }

 // ---- Podium -----------------------------------------------------------------------------------------
 function cheer(p){
   const id=me();if(!p.in.includes(id)&&!p.podium.includes(id))return
   const sums=new Map(p.sum.map(([n,s])=>[n,s])),mine=sums.get(id)??0,best=max(...sums.values()),place=1+[...sums.values()].filter(s=>s>mine).length
   const firsts=p.podium.filter(n=>n!==id&&sums.get(n)===best).map(who),text=many(mine,'point')
   sign=place===1?{title:firsts.length?'You share first place!':'You win the party!',line:firsts.length?'With '+joinWords(firsts)+', '+text+' each':'With '+text,win:true}
     :{title:joinWords(firsts)+(firsts.length>1?' share the party':' wins the party'),line:'You came in '+(placeWords[place-1]??'last')+' with '+text}
   sign.at=performance.now()
   if(place===1)saved.won.party=(saved.won.party??0)+1
   // A whole party is a find of its own, see roamlooks.js.
   if(!saved.done.includes('party'))saved.done.push('party')
   keep();play('win',place===1?.9:.6)
 }
 function uncheer(){podium=null;o.podium.hide();sign=null;for(const r of o.others.values())r.shown=undefined}
 // Everybody who has played, the best three on the steps and the rest before them.
 function award(){
   const p=now.party;if(!p?.podium||!p.stand||!p.in.includes(me())&&!p.podium.includes(me()))return false
   if(!podium){
     if(!roamShape('Podium'))return false
     podium=p.podium;o.close()
     const [x,y,z,a]=p.stand;o.podium.show(o.scene(),{x,y,z,a},'Party',(X,Z)=>o.height(X,Z,y+.5))
   }
   for(const [id,r] of [...o.others].concat([[me(),o.car()]])){
     const k=podium.indexOf(id),rig=r
     rig.p.visible=k>=0;if(rig!==o.car())rig.shown=k>=0
     if(k>=0)o.podium.place(rig,k,o.extent(rig).low)
   }
   o.shade(podium.includes(me()))
   const c=left(p.left)>3&&o.podium.party();if(c)fx.confetti(c,20,5)
   return true
 }

 // ---- What is drawn ---------------------------------------------------------------------------------
 loadRoamModels().then(make,e=>console.error(e))
 function make(){
   things={butter:roamModel('Butter'),crown:roamModel('TopCrown'),doily:roamModel('Doily'),candy:roamCrowd('Candy',MOST),jam:roamCrowd('Jam',8),hat:roamCrowd('TopHat',8),biscuit:roamCrowd('Biscuit',48),mint:roamModel('MatMint'),cherry:roamModel('MatCherry')}
   for(const t of Object.values(things)){t.visible=false;root.add(t)}
 }
 const high=rig=>o.extent(rig).high
 function draw(dt){
   const g=now.game
   turn=(turn+dt)%1000
   fx.ready();fx.update(dt)
   if(!things)return
   for(const t of Object.values(things))t.visible=false
   if(!g||g.stage==='over')return
   dressed(o.course()===1)
   const mid=g.middle,{butter,crown,doily,candy,jam,hat}=things
   const over=(id,lift)=>{const r=rigOf(id);if(!r?.p.visible)return null;return v.copy(r.p.position).setY(r.p.position.y+high(r)+lift)}
   if(g.kind==='butter'&&over(g.holder,.35+.08*sin(turn*3))){
     // Smaller and smaller.
     butter.visible=true;butter.position.copy(v);butter.rotation.y=turn*1.22;butter.scale.setScalar(.9+.8*melt({...g,left:left(g.left)}))
   }
   if(g.kind==='top'){
     const king=g.holder&&over(g.holder,.7)
     crown.visible=true;king||v.set(mid[0],mid[1]+2.6,mid[2]);crown.position.copy(v).y+=.08*sin(turn*3);crown.rotation.y=turn*1.22;crown.scale.setScalar(king?4:6)
   }
   if(g.kind==='jam'||g.kind==='hide'){
     const batch=g.kind==='jam'?jam:hat;let n=0
     g.rows.forEach(([id,,purse],i)=>{
       const r=purse&&n<8?rigOf(id):null;if(!r?.p.visible)return
       if(batch===hat){over(id,.4+.08*sin(turn*3+i));m.compose(v,q.setFromAxisAngle(up,turn*.87+i*.7),size.setScalar(4))}
       else{
         // On the roof, leaning with it, wobbling.
         const e=o.extent(r),w=.06*sin(turn*7+i),car=OPEN[bodyOf(id)?.model?.id]
         if(car){const [z,y,lean,[a,b,c]]=car;v.set(0,y,z).applyQuaternion(r.p.quaternion).add(r.p.position);q.setFromAxisAngle(side,lean).premultiply(r.p.quaternion);batch.setMatrixAt(n++,m.compose(v,q,size.set(a*(1+.4*w),b*(1-1.5*w),c*(1+.4*w))));return}
         const s=max(.75,min(1.35,e.wide*.62/.58))
         v.set(0,high(r)-.04,0).applyQuaternion(r.p.quaternion).add(r.p.position);q.copy(r.p.quaternion)
         m.compose(v,q,size.set(s*(1+.4*w),1-1.5*w,s*(1+.4*w)))
       }
       batch.setMatrixAt(n++,m)
     })
     batch.count=n;batch.visible=n>0;batch.instanceMatrix.needsUpdate=true
   }
   if(g.kind==='raid')stock(g)
   doily.visible=g.kind==='spill'||g.kind==='butter'&&g.alone&&!g.wants&&g.stage==='on'
   if(doily.visible)doily.position.set(mid[0],mid[1]+.015,mid[2])
   if(g.kind==='spill'){
     paint(0)
     g.spots.forEach(([x,y,z],i)=>candy.setMatrixAt(i,m.compose(v.set(x,y+.65+.08*sin(turn*2.5+i),z),q.setFromEuler(new T.Euler(0,turn*1.05+i*.82,.21)),size.setScalar(g.gone>>i&1?1e-4:1.25))))
     candy.count=g.spots.length;candy.visible=true;candy.instanceMatrix.needsUpdate=true
   }
 }

 // The colors of the candies: by turns, or Mint's and Cherry's.
 let painted=-1
 function paint(way,list){
   const key=list?list.join(''):String(way);if(key===painted)return
   painted=key;for(let i=0;i<MOST;i++)things.candy.setColorAt(i,new T.Color(CANDY[list?list[i]?0:1:i%3]));things.candy.instanceColor.needsUpdate=true
 }
 // The mats of Pantry Raid with their biscuits in a ring above them, clear of every vehicle, a candy in its team's color over each vehicle, and what it carries over that.
 function stock(g){
   const {mint,cherry,biscuit,candy}=things,jars=jarsOf(g),e=new T.Euler(0,0,0,'YXZ'),colors=[];let n=0,c=0
   const bite=(x,y,z,a,lean,s=1)=>{if(n<48)biscuit.setMatrixAt(n++,m.compose(v.set(x,y,z),q.setFromEuler(e.set(lean,a,0)),size.setScalar(s)))},sweet=(x,y,z,a,s,side)=>{if(c<MOST){colors.push(side);candy.setMatrixAt(c++,m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,a,.21)),size.setScalar(s)))}}
   ;[mint,cherry].forEach((mat,t)=>{
     const [x,y,z]=g.spots[t];mat.visible=true;mat.position.set(x,y+.005,z)
     for(let k=0;k<jars[t];k++){const layer=floor(k/12),a=turn*.5*(layer%2?-1:1)+k%12*PI/6;bite(x+cos(a)*2.1,y+4+1.05*layer+.08*sin(turn*2+k),z+sin(a)*2.1,-a,1.36)}
     // A large candy turns high over the mat, seen from the other side of the room.
     sweet(x,y+7.2+.12*sin(turn*2+t),z,turn*.7,5,t)
   })
   g.rows.forEach(([id,,purse,side],i)=>{
     const r=rigOf(id);if(!r?.p.visible)return
     const {x,y,z}=r.p.position,roof=y+high(r),bob=.06*sin(turn*3+i)
     sweet(x,roof+.42+bob,z,turn*1.05+i*.82,.9,side);for(let k=0;k<purse;k++)bite(x,roof+1.18+.74*k+bob,z,turn*1.57+i*.7,1.08,1.15)
   })
   paint(0,colors);candy.count=c;biscuit.count=n;candy.visible=biscuit.visible=true;candy.instanceMatrix.needsUpdate=biscuit.instanceMatrix.needsUpdate=true
 }

 // ---- Where to -----------------------------------------------------------------------------------------
 function goal(g,[id,,purse]){
   if(g.stage!=='on')return null
   const p=o.sim().p,mid={x:g.middle[0],y:g.middle[1]+1,z:g.middle[2]},far=flat(p,mid)
   const nearest=may=>{let best=null,d=1e9;for(const [n,,s] of g.rows){const b=n!==id&&may(s,n)&&bodyOf(n);if(b){const l=b.p.distanceTo(p);if(l<d){d=l;best={x:b.p.x,y:b.p.y+1.2,z:b.p.z}}}}return best}
   if(g.kind==='top')return g.holder!==id&&far>CROWN?mid:null
   if(g.kind==='hide'){
     if(!purse)return far>YARD?mid:null
     // Every 15 seconds a hint for a moment, always for whoever hides too far away.
     if(!(g.gone&1))return null
     const hint=(HUNT-left(g.left))%15>12.5
     return nearest((s,n)=>!s&&(hint||flat(bodyOf(n)?.p??mid,mid)>YARD))
   }
   if(g.kind==='raid'){
     // Home with what one carries. Else after a thief who is near, or to the others' mat.
     const side=row(g,id)[3],[x,y,z]=g.spots[purse?side:1-side],to={x,y:y+1,z};if(purse)return to
     const thief=nearest((s,n)=>s&&row(g,n)[3]!==side);return thief&&hypot(thief.x-p.x,thief.y-p.y,thief.z-p.z)<30?{...thief,named:true}:to
   }
   if(g.kind==='order')return far>20?{...mid,y:mid.y+2.5}:null
   if(g.kind==='jam'){const next=purse?nearest(s=>!s):null;return next?{...next,named:true}:purse?null:far>PEN?mid:null}
   if(g.kind==='butter')return g.alone?g.wants?null:mid:g.holder!==id?nearest((s,n)=>n===g.holder):null
   if(g.kind!=='spill')return null
   if(purse<LOAD){let best=null,d=1e9;g.spots.forEach(([x,y,z],i)=>{if(g.gone>>i&1)return;const l=hypot(x-p.x,z-p.z);if(l<d){d=l;best={x,y:y+.6,z}}});if(best)return best}
   return purse?mid:null
 }
 function onScreen(p,extra){
   const {cam}=o;cam.updateMatrixWorld();v.set(p.x,p.y,p.z).applyMatrix4(cam.matrixWorldInverse)
   const behind=v.z>-.3;v.applyMatrix4(cam.projectionMatrix)
   return {x:v.x,y:v.y,behind,far:hypot(p.x-o.sim().p.x,p.y-o.sim().p.y,p.z-o.sim().p.z),...extra}
 }
 // Over the roof of the seeker to the middle or the roof of whoever hides: only then it counts as found.
 function look(g){
   const p=o.sim().p,s=sin(o.sim().yaw),c=cos(o.sim().yaw),self={x:p.x,y:p.y,z:p.z,nx:-s,nz:-c},ids=[]
   for(const [id,,purse] of g.rows){
     const b=!purse&&bodyOf(id);if(!b||!facing(self,b.p))continue
     if([.1,.8].some(top=>clear(p.x,p.y+1,p.z,b.p.x,b.p.y+top,b.p.z)))ids.push(id)
   }
   const text=ids.join();if(text===seen&&(!ids.length||performance.now()-sawAt<250))return
   seen=text;sawAt=performance.now();o.send({do:'sees',ids})
 }
 function clear(x,y,z,X,Y,Z){
   const n=ceil(hypot(X-x,Z-z)/.4)
   for(let i=2;i<n-2;i++){const t=i/n;if(o.blocked(x+(X-x)*t,y+(Y-y)*t,z+(Z-z)*t))return false}
   return true
 }

 // ---- The screen -----------------------------------------------------------------------------------------
 // On a desktop as in the Unreal version: the board at the left under the map's name, questions at the right, the signs across.
 const desk=()=>{const {classList:c}=document.body;return !c.contains('touch')&&!c.contains('short')&&!c.contains('narrow')&&!c.contains('duo')}
 // Rows of a board: [place, name, tag, points, own, how it looks]. `sums`: the party's points with what the last game brought.
 function table(rows,sums,g,podium){
   const id=me(),list=[...rows].sort((a,b)=>b[1]-a[1]),at=list.findIndex(r=>r[0]===id)
   // Three rows on a phone, and always the own one.
   const {classList:c}=document.body,most=desk()?8:c.contains('short')||c.contains('narrow')&&c.contains('touch')?3:5
   const show=list.length>most?[...list.slice(0,most-1),at>=most?list[at]:list[most-1]]:list
   return show.map(r=>{
     const spill=g?.kind==='spill',wants=g?.kind==='butter'||g?.kind==='top',word=g&&!spill?tag(g,r[0],r[2]):''
     return ['',(podium?rankOf(rows.map(x=>x[1]),rows.map((_,i)=>i),rows.indexOf(r))+'.  ':'')+who(r[0]),word,r[1],r[0]===id,
       {tone:wants?'want':g?.kind==='bowl'?'out':'',dots:spill&&g.stage==='on'?r[2]:0,gain:sums&&!podium&&r[2]?'+'+r[2]:'',hot:wants&&g.holder===r[0]}]
   })
 }
 // Pantry Raid: one's own team first, and what is on the road.
 function camps(g,own){const j=jarsOf(g),road=g.rows.reduce((n,r)=>n+r[2],0);return [[TINTS[own],TEAMS[own]+', your team','',j[own],true],[TINTS[1-own],TEAMS[1-own],'',j[1-own],false],['','On the road','',road,false,{value:road?'warm':'dim'}]]}
 // Order Up! is for all together: what is asked, what lies there, how many are done.
 const scale=(g,done)=>[['','Wanted','',g.want?g.want+' g':'-',false,{value:'hot'}],['','On the scale','',o.plate()+' g',false,{value:g.want&&abs(o.plate()-g.want)<=15?'good':''}],['','Orders filled','',done,false]]
 const gap=g=>{const n=g.want-o.plate();return abs(n)<=15?'Right! Leave it like that':n>0?n+' g more, labels say how much':-n+' g too much, pull some off'}
 const nth=p=>p.at===p.games?'Last game, double points':'Party, game '+p.at+' of '+p.games
 function screen(visible){
   const g=now.game,p=now.party,i=now.invite,id=me(),mine=row(g,id),wide=desk(),tall=document.documentElement.clientHeight>=760;let card=null,board=null,big=null
   const said=i?.stage==='asking'?saidOf(i):null
   if(said){
     const host=i.by===id,count=s=>i.said.filter(([n,x])=>(n===id?said:x)===s).length,thinks=count('waiting')+' still thinking'
     card={ask:[host?'Call off':said==='yes'?'Cancel':said==='waiting'?'Not now':null,host?'Start now':said==='yes'?null:'Join',yes=>answer(yes)],
       key:['ask',now.round,said,count('yes'),count('waiting')],shot:i.what==='trial'||host||wide&&!tall?undefined:i.what,small:host?'You asked everybody':who(i.by)+' invites you',title:titleOf(i),of:ASK,left:left(i.left),icon:i.what==='trial'?'lap':i.what==='dare'?'dare':undefined,
       lines:[!host&&said==='waiting'&&(i.what==='trial'?!o.fits(i.event):o.flying())?'You get a vehicle that fits':!host&&said==='waiting'&&i.what==='dare'?'Any way to the mark. '+o.clock(now.dare?.time??0)+' to beat':!host&&said==='yes'?'You are in, '+thinks:count('yes')+' in, '+thinks]}
   }else if(p?.pick&&p.in.includes(id)){
     card={key:['vote',p.at,p.votes,p.chosen],small:p.at===p.games?'The last game counts double':'Game '+p.at+' of '+p.games,title:p.chosen?'Next: '+TITLE[p.chosen]:p.at===1?'What do we play first?':'What do we play next?',of:p.chosen?0:10,left:left(p.left),vote,
       pair:p.pick.map((kind,n)=>({kind,title:TITLE[kind],short:SHORT[kind],who:p.votes[n].map(v=>[v===id?'You':who(v)[0].toUpperCase(),tintOf(v),who(v)]),open:!p.chosen,state:p.chosen?p.chosen===kind?'won':'lost':p.votes[n].includes(id)?'mine':''}))}
     if(wide&&tall)board={title:'Party points',under:nth(p),time:'',rows:table(p.sum,true)}
   }else if(p?.podium&&sign&&podium){
     card={stage:true,key:['podium',now.round,sign],title:sign.title,lines:[sign.line],win:sign.win,until:sign.at+8000,rows:table(p.sum,true,null,true)}
     board={title:'Party points',under:'The podium',time:time(left(p.left)),rows:card.rows}
   }else if(g&&mine){
     const under=p?nth(p):''
     if(g.stage==='ready')card={key:['ready',now.round],shot:g.kind,counts:true,small:under||'Small game',title:TITLE[g.kind],lines:[about(g,mine[2]>0,mine[3]),score(g)],left:left(g.left)}
     else if(g.stage==='over'&&sign)card={key:['over',now.round,sign,p?.sum],small:TITLE[g.kind]+(under?', '+under.toLowerCase():''),title:sign.title,lines:[sign.line],win:sign.win,until:sign.at+5500,rows:p?table(p.sum,true):g.rows.length>1&&g.kind!=='raid'?table(g.rows):null}
     if(g.stage!=='ready'||tall){
       const s=left(g.left),sums=p&&g.stage==='over'
       board={title:sums?'Party points':TITLE[g.kind],under,now:g.stage!=='on'?'':g.kind==='order'&&g.want?gap(g):doing(g,id,mine[2]),time:time(s),last:g.stage==='on'&&s<=10,rows:sums?table(p.sum,true):g.kind==='raid'?camps(g,mine[3]):g.kind==='order'?scale(g,mine[1]):table(g.rows,null,g)}
     }
   }else if(echo&&performance.now()<echo.until&&!p)card={key:['again',echo.kind],shot:wide&&tall?echo.kind:undefined,small:'Once more?',title:TITLE[echo.kind],lines:[company()?'Everybody is asked again':'It starts right away'],of:AGAIN,left:(echo.until-performance.now())/1000,ask:['Not now','Play again',yes=>repeat(yes)]}
   // On a small screen there is room for one of them.
   if(!wide&&card)board=null
   if(wide&&card){card.rows=null;if(performance.now()>card.until)card=null}
   const s=dares.set
   if(!card&&!board&&daring())board={title:dares.title(),under:o.clock(dare().time)+' to beat, '+distanceText(hypot(...['x','y','z'].map((k,i)=>o.sim().p[k]-dare().end[i])))+' to go',now:'',time:o.clock(mine_.time),rows:[],wide:true,keys:[['Start again','no',back],['Give up','yes',giveUp]]}
   else if(!card&&!board&&s)board={title:'Your new dare',under:s.stage==='ready'?'Ready for the others':s.stage==='count'?'It begins where you stand':'Drive anywhere, then mark the end',now:'',time:o.clock(s.time),rows:[],wide:true,
     keys:[...s.stage==='count'?[]:[[s.stage==='ready'?'Ask everybody':'Mark the end','yes',()=>dares.press(true)]],[s.stage==='ready'?'Throw it away':'Stop','no',()=>dares.press(false)]]}
   else if(!card&&!board&&dares.ask>0&&dare())card={key:['dare',dare().n,dare().time],icon:'dare',small:'Once more?',title:dares.title(),lines:[dares.word||dares.lineOf()],of:DARE.again,left:dares.ask,ask:['Not now','Drive it again',yes=>dares.press(yes)]}
   const hop=o.hop()
   // On a small screen the length goes into the question.
   const {classList:c}=document.body,tight=hop.asks&&(c.contains('short')||c.contains('narrow')&&c.contains('touch')),went=tight&&hop.news
   if(!card&&!board&&hop.asks)card={key:['hop'],icon:'jump',small:went?went.title:'The Victory Hop',title:'Jump again?',lines:[went?went.line:'Back to the last straight of the ramp'],of:8,left:hop.ask,ask:['Not now','Jump again',yes=>hop.press(yes)]}
   // Whoever counts in Hide and Seek sees nothing of where the others go.
   const counts=visible&&counting()
   if(counts)big=String(ceil(left(g.left)))
   else if(visible&&!card&&s?.stage==='count')big=String(ceil(s.left))
   else if(visible&&mine_?.down&&!mine_.go&&run_()?.stage==='count'){const n=ceil(sole?sole.run.left:left(now.run.left));if(n&&n<4)big=String(n)}
   else if(visible&&wide&&card?.counts&&card.left<=3)big=String(max(1,ceil(card.left)))
   hud.hop(visible&&!board&&!tight?hop.news:null,visible&&!board&&!(wide&&hop.asks&&!tall)?hop.board:null)
   hud.together(visible&&shared());hud.board(board);hud.card(visible?card:null);hud.big(big,counts)
   const t=visible&&!card&&!board&&!hop.news?o.task():null;hud.task(t&&{...t,run:o.hooks})
   const to=aim=visible&&daring()?{x:dare().end[0],y:dare().end[1]+1,z:dare().end[2]}:visible&&mine&&g.stage!=='over'?goal(g,mine):t?.spot?{x:t.spot[0],y:t.spot[1],z:t.spot[2],task:true}:null
   const wants=visible&&mine&&!g.alone&&(g.kind==='butter'||g.kind==='top')&&g.stage!=='over'&&g.holder,prize=wants&&g.holder!==id?bodyOf(g.holder):null
   const {clientWidth:w,clientHeight:h}=o.canvas
   hud.point(to&&onScreen(to,{named:to.named,task:to.task,holder:g?.kind==='butter'&&!g.alone}),prize&&onScreen({x:prize.p.x,y:prize.p.y+(g.kind==='butter'?2.6:3.1),z:prize.p.z},{name:who(g.holder),thing:g.kind==='butter'?'butter':'crown'}),w,h,wants&&g.holder===id?g.kind==='butter'?'butter':'crown':null)
   hud.show(visible)
 }
 let aim=null
 const counting=()=>{const g=now.game,r=row(g,me());return g?.kind==='hide'&&g.stage==='on'&&!(g.gone&1)&&r?.[2]>0}
 // The list of those on the same trial or dare: times, how far they are, and how long the others have left.
 function shared(){
   const r=now.run,id=me();if(!r||r.rows.length<2||!r.rows.some(x=>x[0]===id))return null
   const f=ahead(r),l=ranked(r.rows,f),on=r.stage!=='result',s=left(r.left)
   return {title:on?'Together':'Result',dare:r.event==='dare',time:r.stage==='on'&&l[0][1]>0?time(s):'',last:s<=10,
     rows:l.map(([n,t],i)=>[i+1,who(n),'',t>0?o.clock(t):t?'Out':r.event==='dare'?distanceText(-f[n]):'Gate '+f[n],n===id])}
 }
 // What this player said to the invitation: 'yes', 'no', 'waiting', 'full', or nothing when not asked. The own word counts before the server has it.
 const saidOf=i=>answered.round===now.round&&performance.now()-answered.at<900?answered.yes?'yes':'no':i.said.find(([n])=>n===me())?.[1]
 // Until it begins anybody may still change their mind.
 const mayAnswer=yes=>{const i=now.invite,s=i?.stage==='asking'&&saidOf(i);return !!s&&(i.by===me()||(yes?s!=='yes':s==='yes'||s==='waiting'))}
 function answer(yes){
   if(!mayAnswer(yes))return
   const host=now.invite.by===me();if(!host)answered={round:now.round,at:performance.now(),yes};play(yes?'done':'deny',.5)
   if(yes&&!host){if(o.trial())o.leaveTrial();if(o.flying()&&now.invite?.what!=='trial')o.choose(o.land())}
   o.send({do:'answer',round:now.round,yes})
 }
 function vote(which){if(now.party?.pick&&!now.party.chosen){o.send({do:'vote',which});play('cog',.4)}}
 function repeat(yes){const {kind}=echo;echo=null;play(yes?'done':'deny',.5);if(yes)start(kind)}
 // What the two buttons (D-pad left and right, or two keys) are for right now, or null.
 function pair(){
   const i=now.invite,id=me()
   if(mayAnswer(true)||mayAnswer(false))return answer
   if(now.party?.pick&&!now.party.chosen&&now.party.in.includes(id))return yes=>vote(yes?1:0)
   if(daring())return yes=>yes?giveUp():back()
   if(dares.asks&&!i)return dares.press
   if(o.hop().asks&&!i&&!now.game&&!now.party)return o.hop().press
   return !now.game&&!now.party&&!i&&echo&&performance.now()<echo.until?repeat:null
 }
 const api={
   receive,start,award,say,bridge:o,together,
   // A trial was finished, with its faults.
   ran(event,faults=0){if(mine_?.go&&!mine_.told&&String(event)===mine_.event)give((performance.now()-mine_.from)/1000+faults*5)},
   // What this player keeps of free roam, also for roamlooks.js and roamspecials.js.
   get kept(){return saved},keep,
   get want(){return now.game?.kind==='order'?now.game.want||0:0},
   // The Kitchen's jobs (roamjobs.js) keep what is done here too. True the first time.
   done:id=>saved.done.includes(id),finish(id){if(saved.done.includes(id))return false;saved.done.push(id);keep();return true},
   cheer(){fx.confetti(v.copy(o.sim().p).setY(o.sim().p.y+1.2),36,6)},
   // The tow line stays off while a game is on, but for Order Up!, where it does the work.
   get tows(){return !(now.game&&row(now.game,me())&&now.game.kind!=='order')&&!now.party?.in.includes(me())},
   get playing(){return !!row(now.game,me())||!!now.party?.in.includes(me())},
   get on(){return !!(now.game||now.party||now.invite)},
   get podium(){return !!podium},
   // The one who seeks waits until the others are hidden, and nobody drives on the podium.
   get held(){return !!podium||!!mine_?.down&&!mine_.go||dares.held||counting()},
   // The motor of whoever has the butter is a little weaker, eased in and out.
   get power(){return 1-(1-HEAVY)*slow},
   // Names over cars: the computer's drivers have one, and who hides has none for who seeks.
   // Where the arrow points, for the map.
   get aim(){return aim},
   tags:{plain:true,team:id=>{const s=now.game?.kind==='raid'&&row(now.game,id)?.[3];return s===0||s===1?TINTS[s]:''},lift:id=>now.game?.kind==='raid'&&row(now.game,id)?1.6+.74*row(now.game,id)[2]:0,driver:id=>bot(id)?{name:CREW[bot(id)[1]],bot:true}:null,hides:id=>hidden(id)||!!id&&id===now.game?.holder&&!now.game.alone},
   hidden:id=>hidden(id),bot:id=>!!bot(id),
   say,get offers(){return pair()},
   press(yes){const run=pair();if(!run||run===answer&&!mayAnswer(yes))return false;run(yes);return true},
   // B and N, as in the Unreal version. On a dare B is back to its start and N is out of it.
   key(k){const run=pair();if(!run)return false;const yes=k===(o.keyed()?'x':'b'),no=k==='n';if(!yes&&!no||run===answer&&!mayAnswer(yes))return false;run(daring()?!yes:yes);return true},
   // On a dare: as on a trial nobody is in the other's way, and the tow line rests. The tow line also rests while one is set.
   get daring(){return daring()},get setting(){return !!dares.set},
   // For the card at its start.
   get dareOffer(){const d=dares.offer;if(!d)return null;if(offerOf?.d!==d||offerOf.time!==d.time)offerOf={d,time:d.time,x:d.start[0],y:d.start[1],z:d.start[2],title:dares.title(d),kind:'dare',open:()=>true,accept:()=>tryDare(d),facts:()=>[dares.lineOf(d)]};return offerOf},
   // Its sign: over its start, or over its mark for whoever drives it.
   get darePin(){const d=o.course()===1?near():null;if(!d||dares.set||o.flying())return null;const on=daring(),[x,y,z]=on?d.end:d.start;return {x,y:y+(on?2.6:3.8),z,name:on?'The mark':dares.title(d),only:on}},
   // For the menu (drivepage.js): which games this map has, what goes on, and what somebody asked for.
   can:kind=>kind==='order'?open(kind):pool().includes(kind),start,get company(){return company()},
   get live(){const p=now.party;if(!p&&!now.game)return null;const inside=!!p&&(p.in.includes(me())||p.joining.includes(me()));return {party:!!p,kind:now.game?.kind,in:inside,may:!!p&&(inside||!p.podium),host:now.host===me()}},
   join:()=>o.send({do:'join'}),leave:()=>o.send({do:'leave'}),stop:()=>o.send({do:'stop'}),
   get asked(){const i=now.invite;return i?.stage==='asking'?{mine:i.by===me(),by:who(i.by),title:titleOf(i),yes:saidOf(i)==='yes'}:null},answer:yes=>{if(mayAnswer(yes))answer(yes)},
   // Whether I am in a game or a party myself.
   get inside(){return !!row(now.game,me())||!!now.party?.in.includes(me())},
   // A dare can be set, and every one driven: run() alone and at once, all() asks everybody. Null where there are none.
   get dare(){
     if(o.course()!==1)return null
     return {set:!!dares.set,run(){if(daring())giveUp();dares.set?dares.press(false):dares.begin()},list:[...book].sort((a,b)=>b.n-a.n).map(d=>({...d,title:dares.title(d),mine:d.best===me(),clock:o.clock(d.time),run:()=>tryDare(d),all:()=>dares.again(d.n)}))}
   },listed,
   update(dt,visible){
     const g=now.game,has=g?.kind==='butter'&&!g.alone&&g.stage==='on'&&g.holder===me()
     slow+=(has?1:-1)*min(dt/.6,1);slow=max(0,min(1,slow))
     if(root.parent!==o.scene())o.scene().add(root)
     if(rivals.on)rivals.update(dt,g&&{...g,left:left(g.left),middle:{x:g.middle[0],y:g.middle[1],z:g.middle[2]},spots:g.spots.map(([x,y,z])=>({x,y,z}))},g?g.rows.filter(([id])=>!bot(id)).flatMap(([id])=>{const b=bodyOf(id);return b?[{id,x:b.p.x,z:b.p.z}]:[]}):[],o.sim(),id=>now.game?ring(id,now.game):beside(id,o.sim().p))
     drive(dt);refill(dt)
     const r=row(g,me());if(g?.kind==='hide'&&g.stage==='on'&&g.gone&1&&r?.[2])look(g)
     draw(dt);dares.draw();screen(visible)
   },
   clear(){dares.clear();hud.together(null);now={};mine_=offered=sole=null;echo=sign=null;if(podium)uncheer();rivals.clear();fx.clear();hud.board(null);hud.card(null);hud.show(false);root.removeFromParent()},
   // One of each, to be drawn once behind the loading screen.
   samples(){if(!things)return [];dressed(o.course()===1);const l=['Butter','TopCrown','Doily','Podium'].map(roamModel),c=roamCrowd('Candy',1);c.setMatrixAt(0,m.identity());c.setColorAt(0,new T.Color(1,1,1));return [...l,c].filter(Boolean)}}
 function hidden(id){const g=now.game,r=row(g,me()),b=row(g,id);return g?.kind==='hide'&&g.stage==='on'&&r?.[2]>0&&!!b&&!b[2]}
 return api
}
