// The small games of free roam in one room of the server: who is asked, who plays, the votes and the podium of a party.
// The rules are in roamrules.js. The server knows every vehicle's place but not the ground, so whoever began something
// finds the places for it in the browser (roamgames.js) when `needs` asks for them. Computer drivers are driven by the
// browser of whoever plays alone; here they are seats like any other.
import {SEATS,FULL,KINDS,CHEERS,createGame,createParty,createInvite,needsTwo} from './roamrules.js'
import {createWork} from './roamwork.js'
import {createRun} from './roamrun.js'
import {fair,rest,most,hundredths} from './roamdarerules.js'
import {createDareBook} from './darebook.js'
import {vehicles as fleet} from './models.js'
import {outline} from './props.js'
const {max,round,hypot,abs,random,floor}=Math
export const RIVALS=3
const HOLD=8,KEEP=12,AWAY=5
const dice=()=>floor(random()*2**31)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&abs(n)<1000)?{x:p[0],y:p[1],z:p[2]}:null
const flies=s=>['plane','heli'].includes(fleet[s?.state?.[18]]?.body)
const row=p=>[p.x,p.y,p.z].map(n=>round(n*100)/100)
// `book`: all dares of the server, for every lobby. `hire`: a new driver number. `goods`: what lies on the scale, {plate, on}, or null where there is none.
export function createRoam(room,{hire,goods=()=>room.roam?.work?.goods??null,world,book=createDareBook()}){
 const seats=Array(SEATS).fill(null) // {id, s: connection or null, bot: number or -1, away: s}
 let invite=null,run=null,trial=null,dare=null,round_=0,game=null,party=null,only=new Set(),yard=null,stand=null,cheer=0,needs=null,token=0,held=0,pending=null,leave=0,last='',sent=0,news=[],host=null,waiting=0,told=[],known=''
 const seatOf=id=>seats.findIndex(x=>x?.id===id)
 const people=()=>[...room.drivers]
 const free=s=>s.state&&!s.trial&&!s.state[46]&&Date.now()-s.lastUpdate<3000
 function seat(s){
   let i=seatOf(s.id)
   if(i<0){i=seats.findIndex(x=>!x);if(i>=0)seats[i]={id:s.id,s,bot:-1,away:0}}
   return i
 }
 const here=i=>{const x=seats[i];return !!x&&(x.bot>=0||room.drivers.has(x.s))}
 const bots=()=>seats.filter(x=>x?.bot>=0)
 const busy=()=>!!(invite||game||party)
 // Is somebody at another screen? Then nobody plays against the computer.
 function apart(){const l=people();return l.some(s=>s!==l[0]&&(!s.party||s.party!==l[0].party))}
 function driver(i){
   const x=seats[i]
   if(!x||!only.has(i)&&!party?.in.has(i))return null
   const a=(x.bot>=0?x:x.s).state
   if(!a||x.bot<0&&(!room.drivers.has(x.s)||x.s.trial||a[46]||flies(x.s)||Date.now()-x.s.lastUpdate>4000))return null
   const [,X,Z]=a,[qx,qy,qz,qw]=a.slice(8,12)
   let nx=-2*(qx*qz+qw*qy),nz=-(1-2*(qx*qx+qy*qy));const l=hypot(nx,nz)||1;nx/=l;nz/=l
   // Its real size, with the tires, and whose browser moves it.
   const box=outline(fleet[a[18]]??fleet[0]),front=max(box.front,(box.ahead??0)-.3),rear=max(box.rear,(box.behind??0)-.3),owner=x.bot>=0?people().find(s=>s.id===hiring?.to):x.s
   return {x:X,y:a[7],z:Z,nx,nz,long:(front+rear)/2,wide:max(.25,box.w),mid:(front-rear)/2,by:owner?.party||owner?.id||0}
 }
 const drivers=()=>seats.map((_,i)=>driver(i))
 // ---- Places, from whoever began it --------------------------------------------------
 function ask(what,kind){needs={token:++token,what,kind,to:seats[host]?.id,yard:yard&&row(yard)};waiting=0}
 const real=set=>[...set].filter(i=>seats[i]&&seats[i].bot<0&&here(i))
 const pickHost=set=>{if(!here(host)||seats[host].bot>=0||!set.has(host))host=real(set)[0]??-1}
 function begin(kind,places){
   const g=createGame(kind,drivers(),{...places,dice:dice()})
   if(!g)return false
   if(kind==='order')work?.lay()
   round_++;game=g;return true
 }
 function vote(){
   game=null;pending=null
   if(party.next(dice())){pickHost(party.in);return}
   stand=null;cheer=CHEERS;pickHost(party.in);ask('stand')
 }
 function over(){
   // A game has shown its result.
   const g=game;game=null
   if(!party)return done()
   vote()
 }
 function done(){game=null;party=null;needs=null;pending=null;cheer=0;only.clear();leave=bots().length?KEEP:0}
 function dismiss(){for(let i=0;i<SEATS;i++)if(seats[i]?.bot>=0)seats[i]=null;leave=0;hiring=null}
 let hiring=null // {to: whose browser drives them, list: [[id, number], ...]}
 function engage(s,kind){
   const wanted=['jam','top','bowl','raid','party'].includes(kind)&&!apart()?max(0,RIVALS+1-people().filter(free).length):0
   leave=0
   if(!wanted){dismiss();return}
   if(hiring?.to===s.id&&hiring.list.length===wanted)return
   dismiss()
   const list=[];for(let k=0;k<wanted;k++){const i=seats.findIndex(x=>!x);if(i<0)break;const id=hire();seats[i]={id,s:null,bot:k,away:0,state:null};list.push([id,k])}
   hiring={to:s.id,list}
 }
 const nameOf=s=>s?.name||'Driver '+(s?.id??''),rigOf=s=>fleet[s.state?.[18]]?.id??''
 const begins=(what,ids)=>{run=what==='dare'?createRun('dare',ids,{rest:rest(dare.time),most:most(dare.time)}):createRun(trial,ids)}
 // ---- What browsers say ----------------------------------------------------------------
 function message(s,m){
   if(!m||typeof m!=='object'||room.race)return
   const i=seatOf(s.id)
   if(m.do==='offer'){
     if(busy()||!free(s)||flies(s)||![...KINDS,'party'].includes(m.what))return
     const middle=point(m.middle),spots=(Array.isArray(m.spots)?m.spots:[]).slice(0,24).map(point)
     if(!middle||spots.some(p=>!p)||m.what==='order'&&!goods())return
     const me=seat(s);if(me<0)return
     const pool=Array.isArray(m.pool)?KINDS.filter(k=>k!=='order'&&m.pool.includes(k)):[]
     engage(s,m.what)
     const all=people().filter(free),count=all.length+bots().length
     if(needsTwo(m.what)&&count<2)return
     host=me;held=0
     pending={what:m.what,places:{middle,spots},pool};yard=middle
     invite=createInvite(m.what,me,all.map(seat).filter(x=>x>=0))
     round_++
     return
   }
   // A trial together. The browsers know the trials, here one is only a name.
   if(m.do==='trial'){
     if(busy()||run&&run.stage!=='result'||!free(s)||!/^[\w-]{1,40}$/.test(m.event))return
     const me=seat(s),all=people().filter(free);if(me<0||all.length<2)return
     run=null;engage(s,'trial');host=me;trial=m.event
     invite=createInvite('trial',me,all.map(seat).filter(x=>x>=0));round_++
     return
   }
   // Driven alone, from the list of all dares: its browser took the time, and nobody else was asked.
   if(m.do==='tried'){
     const d=book.find(m.n);if(room.course!==1||!d||flies(s)||!book.possible(d,m.time))return
     const old=book.shown(d,people()).best,beats=book.ran(d,s,{time:hundredths(m.time),name:nameOf(s),rig:rigOf(s)});if(beats)told.push({n:d.n,of:d.name,who:s.id,name:nameOf(s),time:d.time,led:old})
     return
   }
   // A dare: a new one with its time, start and end, or an old one again, for everybody. Whoever is alone has just driven it, so it only stays.
   if(m.do==='dare'){
     if(busy()||run&&run.stage!=='result'||!free(s)||flies(s)||room.course!==1)return
     if(m.time!==undefined){
       const start=point(m.start),end=point(m.end),time=Number.isFinite(m.time)&&hundredths(m.time)
       if(!start||!end||!time||!Number.isFinite(m.yaw)||!fair(time,start,end))return
       dare=book.add(s,{time,start:row(start),end:row(end),yaw:round(m.yaw*1000)/1000,name:nameOf(s),rig:rigOf(s)})
       if(people().length<2)return
     }
     else if(m.n!==undefined)dare=book.find(m.n)??dare
     if(!dare)return
     const me=seat(s),all=people().filter(free);if(me<0)return
     run=null;round_++
     if(all.length<2){begins('dare',[s.id]);return}
     engage(s,'dare');host=me;invite=createInvite('dare',me,all.map(seat).filter(x=>x>=0))
     return
   }
   if(m.do==='gate'&&run){if(Number.isInteger(m.n)&&m.n>=0&&m.n<100&&run.rows.some(r=>r[0]===s.id))run.gates[s.id]=m.n;return}
   if(m.do==='ran'&&run){if(Number.isFinite(m.time)&&m.time<3600)run.arrive(s.id,m.time);return}
   if(m.do==='bot'){
     const x=seats[seatOf(m.id)]
     if(x?.bot>=0&&hiring?.to===s.id&&Array.isArray(m.state)&&m.state.length===54&&m.state.every(n=>Number.isFinite(n)&&abs(n)<10000)&&fleet[m.state[17]])x.state=[x.id,...m.state]
     return
   }
   if(i<0&&m.do!=='join')return
   if(m.do==='answer'&&invite&&m.round===round_)invite.answer(i,m.yes===true)
   else if(m.do==='vote')party?.vote(i,m.which)
   else if(m.do==='join'&&party&&!cheer&&free(s)){const k=seat(s);if(k>=0)party.join(k)}
   else if(m.do==='leave'){party?.leave(i);only.delete(i)}
   else if(m.do==='stop'&&i===host){if(invite)invite=null;else if(game&&game.stage!=='over'&&!party)game.stop();else if(party)done()}
   else if(m.do==='sees'&&Array.isArray(m.ids)){seats[i].sees=new Set(m.ids.slice(0,SEATS));seats[i].saw=Date.now()}
   else if(m.do==='place'&&needs&&m.token===needs.token&&s.id===needs.to){
     const at=point(m.middle),spots=(Array.isArray(m.spots)?m.spots:[]).slice(0,24).map(point),{what}=needs
     needs=null
     if(what==='dish'){if(at)game?.next(at);else game?.stop()}
     else if(what==='stand')stand=at&&Number.isFinite(m.yaw)?{at,yaw:m.yaw}:null
     else if(what==='game')pending=at&&!spots.some(p=>!p)?{middle:at,spots}:{fail:true}
   }
 }
 // The Kitchen's jobs, only there.
 let work=null
 function jobs(){
   if(room.course===1&&world)work??=createWork(room,{world,heldBy:k=>!!room.shared?.holds(k)})
   else if(work){work.dispose();work=null}
 }
 // ---- Every tick ---------------------------------------------------------------------------
 function tick(dt){
   jobs();work?.tick(dt)
   news=[]
   for(let i=0;i<SEATS;i++){
     const x=seats[i];if(!x||x.bot>=0)continue
     // Who fetches another vehicle is back in a moment; who left is not.
     const gone=!room.drivers.has(x.s);x.away=gone||x.s.trial||flies(x.s)?x.away+dt:0
     if(gone||x.away>AWAY){party?.leave(i);only.delete(i)}
     if(gone)seats[i]=null
   }
   // Somebody real came to another screen: the computer's drivers go at the next chance.
   if(hiring&&(!people().some(s=>s.id===hiring.to)||!busy()&&apart()))dismiss()
   if(leave&&!busy()&&(leave-=dt)<=0)dismiss()
   if(needs&&(waiting+=dt)>6){const {what}=needs;needs=null;if(what==='dish')game?.stop();else if(what==='game')pending={fail:true}}
   if(run){
     const was=run.stage
     if(!run.step(id=>people().some(s=>s.id===id),dt))run=null
     else if(run.stage==='result'&&was!=='result'&&run.event==='dare'&&dare)for(const [id,t] of run.rows){const s=people().find(s=>s.id===id);if(t>0&&s)book.ran(dare,s,{time:t,name:nameOf(s),rig:rigOf(s)})}
   }
   if(invite){
     const v=invite
     const runs=v.what==='trial'||v.what==='dare'
     if(runs&&v.stage==='set')v.left=0
     if(v.stage==='set'&&v.left-dt<=0&&hiring&&hiring.list.some(([id])=>!seats[seatOf(id)]?.state)&&(held+=dt)<HOLD)v.left=dt*1.5
     if(v.step(here,dt)){
       if(runs){invite=null;begins(v.what,v.yes().map(i=>seats[i].id));return}
       invite=null;only=new Set([...v.yes(),...seats.flatMap((x,i)=>x?.bot>=0&&x.state?[i]:[])])
       if(v.what==='party'){
         const who=[...only].slice(0,FULL)
         // Nobody can hide from the computer, or from somebody who looks at the same screen.
         const shared=who.some(i=>seats[i].bot>=0||seats[i].s.party&&who.some(k=>k!==i&&seats[k].s?.party===seats[i].s.party)),pool=pending.pool.filter(k=>k!=='hide'||!shared)
         party=who.length>1&&pool.length>1?createParty(who,pool):null
         if(party)vote();else done()
       }else if(!begin(v.what,pending.places))done()
     }else if(v.stage==='off'){invite=null;leave=bots().length?KEEP:0}
     return
   }
   if(cheer){if((cheer-=dt)<=0||!real(party.in).length)done();return}
   if(party&&!game){
     if(!real(party.in).length)return done()
     const was=party.chosen,ready=party.count(dt,real(party.in),dice())
     if(party.chosen&&!was){pickHost(party.in);pending=null;ask('game',party.chosen)}
     // The other one, if there is no place for it.
     if(ready&&pending?.fail){const other=party.pick.find(k=>k!==party.chosen);if(!other||party.tried)return done();party.tried=true;party.chosen=other;pending=null;ask('game',other);return}
     if(ready&&pending){
       const kind=party.chosen;only=new Set(party.in);party.tried=false;party.pick=null
       if(!begin(kind,pending))return done()
       pending=null
     }
     return
   }
   if(!game)return
   const wasOver=game.stage==='over',goes=game.step(drivers(),dt,{...goods(),sees:(a,b)=>{const x=seats[a];return x.bot<0&&Date.now()-x.saw<900&&!!x.sees?.has(seats[b].id)}})
   news=game.news
   if(!wasOver&&game.stage==='over'&&party){const who=game.in.flatMap((on,i)=>on&&party.in.has(i)?[i]:[]);if(who.length)party.award(game.kind,game.points,who)}
   if(game.wants&&!needs&&game.stage!=='over'){host=game.holder;ask('dish')}
   if(!goes)over()
   else if(game.stage!=='over'&&!real(only).length)done()
 }
 // ---- What browsers hear --------------------------------------------------------------------
 function view(){
   const ids=set=>[...set].map(i=>seats[i]?.id).filter(Boolean),out={round:round_}
   if(hiring)out.bots=hiring
   if(needs)out.needs=needs
   if(host>=0&&seats[host])out.host=seats[host].id
   if(invite)out.invite={what:invite.what,...invite.what==='trial'&&{event:trial},by:seats[invite.by]?.id,stage:invite.stage,left:invite.left,said:Object.entries(invite.said).map(([i,v])=>[seats[i]?.id,v])}
   if(run)out.run={event:run.event,stage:run.stage,left:run.left,rows:run.rows,gates:run.gates}
   if(dare)out.dare=book.shown(dare,people())
   if(game)out.game={kind:game.kind,stage:game.stage,left:game.left,middle:row(game.middle),spots:game.spots.map(row),gone:game.gone,alone:game.alone,wants:game.wants,want:game.want,holder:seats[game.holder]?.id??0,by:seats[game.by]?.id??0,from:seats[game.from]?.id??0,
     rows:game.in.flatMap((on,i)=>on&&seats[i]?[[seats[i].id,game.points[i],game.purse[i],...game.kind==='raid'?[game.gone>>i&1]:[]]]:[])}
   if(party)out.party={at:party.at+1,games:party.games,in:ids(party.in),joining:ids(party.joining),sum:ids(party.in).map(id=>{const i=seatOf(id);return [id,party.sum[i],party.gain[i]]}),
     pick:party.pick,votes:party.votes.map(ids),chosen:party.chosen,left:cheer||party.voteLeft,...cheer&&{podium:ids(party.order()),stand:stand&&[...row(stand.at),stand.yaw]}}
   return out
 }
 // Only when something changed, and once a second for whoever missed it.
 function text(){
   const v=view(),busy_=v.game||v.invite||v.party||v.bots||v.run
   const flat=JSON.stringify(v,(k,n)=>k==='left'?Math.ceil(n):n)
   if(flat===last&&!news.length&&(!busy_||Date.now()-sent<1000))return null
   last=flat;sent=Date.now();if(news.length)v.news=news
   return JSON.stringify({roam:v,revision:room.revision},(k,n)=>k==='left'?round(n*100)/100:n)
 }
 function reset(){run=dare=invite=game=party=needs=pending=null;cheer=0;only.clear();dismiss();seats.fill(null);last=''}
 // The list of all dares, for whoever sees it change: another time, or somebody who came or left.
 function dares(){
   const l=people(),key=room.course+' '+book.rev+' '+l.map(s=>s.id)
   if(key===known||room.race)return null
   known=key;const news=told;told=[]
   return JSON.stringify({dares:book.list.map(d=>book.shown(d,l)),...news.length&&{told:news}})
 }
 return {message,tick,text,reset,dares,get busy(){return busy()},get work(){return work},get orders(){return game?.kind==='order'},get cars(){return bots().filter(x=>x.state)},hello(){return JSON.stringify({roam:view(),...work&&{work:work.state(true)},revision:room.revision})},
  // The state of the jobs, when something moved.
  progress(){const w=work?.state();return w?JSON.stringify({work:w,revision:room.revision}):null},
  dispose(){work?.dispose();work=null}}
}
