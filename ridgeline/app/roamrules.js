// The small games of free roam and the party around them: rules only, no imports. The room server runs them (roamroom.js),
// the browsers show them, tests/roam-rules.test.mjs plays them. They come from ridgeline-unreal, Roam/Ridge*Rules.h.
// Metres and seconds, y up. A driver is {x,y,z,nx,nz}: where it is and where its nose points, or null when it is away.
//
// Butterfingers. One vehicle has the golden butter: a point a second. A bump takes it. Alone: from dish to dish before it melts.
// Spill! Two dozen candies, six fit on board, they count at the dish. A bump spills up to three.
// Top Crumb. Whoever is alone on the crown of the turning table scores.
// In a Jam. Whoever is jammed jams the others by a bump, five points each; a clean second near the middle is one.
// Scrambled! Out of the mixing bowl is out, a point for each one who was out before.
// Hide and Seek. 20 s to hide, 70 s to seek, then a second time with the first one found.
// Pantry Raid. Two teams in the walk-in pantry, each with a mat full of biscuits. Take one from the others' mat, bring it home.
// A bump by the other team sends it back.
// Order Up! Everybody together: put on the kitchen scale what its red hand asks for.
const {min,max,abs,hypot,sqrt,floor,round}=Math
export const SEATS=16,FULL=8
export const KINDS=['butter','spill','top','jam','order','bowl','hide','raid']
export const COUNT_IN=6,RESULT=7,HEAVY=.88
export const TIME={butter:90,spill:100,top:75,jam:90,order:60,bowl:90,hide:20,alone:30,aloneFull:40,raid:120}
export const MOST=24,FEWEST=12,LOAD=6,DROPS=3,REACH=2.6,DISH=4.2,CROWN=2.8,PEN=45,CATCH=5,RIM=9,SIGHT=12,YARD=60,FIND=15,UNSEEN=10,HUNT=70
const DESERTED=3,SAFE=2,PATIENCE=6,UNDER=.5,FREE=.4,LEAN=6,SETTLE=2.5,STIR=25,PAUSE=3,GLANCE=.5,DAZED=8
// Pantry Raid's two mats, Mint's and Cherry's, and the way between them that the computer's drivers take: along the north side, past the wall of tins.
const on=l=>l.map(([x,z])=>({x,y:-28,z}))
export const MATS=on([[270,-127],[336,-154]]),TRAIL=on([[270,-127],[276.5,-145],[283,-157],[300,-159],[322,-159],[330,-154.5],[336,-154]]),TEAMS=['Mint','Cherry']
export const needsTwo=kind=>['top','jam','bowl','hide','raid'].includes(kind)
const flat=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const far=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const same=(a,b,within)=>flat(a,b)<within&&abs(a.y-b.y)<2.5
const zeros=()=>Array(SEATS).fill(0)
// Body to body, or nearly, each with its own size. long, wide: half its length and width with the tires; mid: how far ahead of its place
// the middle of that lies; by: whose browser drives it. How much air is between the two seen from above, along the sides of both.
const BUMP=.4,LAG=.8 // metres of air that still count, and how much more when one of the two is seen late
export function touch(a,b){
 const {long:la=1.4,wide:wa=.8,mid:ma=0}=a,{long:lb=1.4,wide:wb=.8,mid:mb=0}=b
 const x=b.x+b.nx*mb-a.x-a.nx*ma,z=b.z+b.nz*mb-a.z-a.nz*ma,along=abs(a.nx*b.nx+a.nz*b.nz),across=abs(a.nx*b.nz-a.nz*b.nx)
 const air=max(abs(x*a.nx+z*a.nz)-la-lb*along-wb*across,abs(z*a.nx-x*a.nz)-wa-lb*across-wb*along,abs(x*b.nx+z*b.nz)-lb-la*along-wa*across,abs(z*b.nx-x*b.nz)-wb-la*across-wa*along)
 return abs(b.y-a.y)<2&&air<BUMP+(a.by!==b.by?LAG:0)
}
// Near enough and before a's nose, or right beside it.
export function facing(a,b){const d=far(a,b),x=b.x-a.x,z=b.z-a.z;return d<5||d<SIGHT&&x*a.nx+z*a.nz>.5*hypot(x,z)}

// ---- Order Up! ------------------------------------------------------------------
export const GOODS=[100,150,200,300,400] // salt, butter, sugar, flour, rice
export const LONGEST=120,NEAR=15
const CALM=.8
export const gives=nth=>max(16,36-2*nth)
const moves=nth=>nth<4?1:nth<10?2:3
export const sum=set=>GOODS.reduce((s,g,i)=>s+(set>>i&1?g:0),0)
// Always so many things away from what lies there, and never the same weight again.
export function nextOrder(want,on,nth,dice){
 let may=[]
 for(let m=moves(nth);m>0&&!may.length;m--)for(let flip=1;flip<32;flip++){
   const bits=GOODS.reduce((n,_,i)=>n+(flip>>i&1),0),to=sum(on^flip)
   if(bits===m&&to>=100&&to<=950&&to!==want&&to!==sum(on))may.push(to)
 }
 return may.length?may[dice%may.length]:350
}

// ---- One game ---------------------------------------------------------------------
// Everything others may see is in `view()`. `news`: what happened in a step, for sound and words.
export function createGame(kind,drivers,{middle,spots=[],dice=0}){
 const who=drivers.flatMap((d,i)=>d?[i]:[])
 if(kind==='raid'){const [a,b]=MATS;spots=MATS;middle={x:(a.x+b.x)/2,y:a.y,z:(a.z+b.z)/2}}
 if(!KINDS.includes(kind)||!who.length||kind==='spill'&&spots.length<FEWEST||needsTwo(kind)&&who.length<2)return null
 const g={kind,stage:'ready',left:COUNT_IN,middle,spots:spots.slice(0,MOST),alone:who.length===1,holder:-1,points:zeros(),purse:zeros(),in:Array(SEATS).fill(false),gone:0,wants:false,news:[],by:-1,want:0,filled:0}
 const was=drivers.map(d=>d&&{...d}),shield=zeros(),stood=zeros(),blind=zeros(),seen=zeros(),of=Array(MOST).fill(-1),pairs=new Map()
 let second=0,lonely=0,age=0,rests=false,seeker=-1,caught=-1,lies=0
 for(const i of who)g.in[i]=true
 const any=who[dice%who.length]
 if(kind==='butter'){g.holder=any;g.wants=g.alone}
 if(kind==='bowl')g.gone=1
 if(kind==='hide'){seeker=any;g.purse[any]=1}
 if(kind==='jam')g.purse[any]=1
 // Pantry Raid. gone: a bit for each player of the second team. jar: the biscuits on each mat.
 const jar=[0,0];let empty=0
 const side=i=>g.gone>>i&1,many=()=>{const n=[0,0];seats(i=>n[side(i)]++);return n},tell=()=>{for(let i=0;i<SEATS;i++)g.points[i]=g.in[i]?jar[side(i)]:0}
 // What this one carries is back on the mat it came from.
 const give=i=>{jar[1-side(i)]+=g.purse[i];g.purse[i]=0}
 // A newcomer goes to the team that needs them more.
 const enlist=i=>{const n=many();n[side(i)]--;if(n[0]!==n[1])g.gone=n[1]<n[0]?g.gone|1<<i:g.gone&~(1<<i);g.purse[i]=0}
 if(kind==='raid'){
   // Teams by lot, as even as can be.
   const l=[...who];for(let k=l.length;k>1;k--){dice=Math.imul(dice,1664525)+1013904223>>>0;const n=(dice>>>8)%k;[l[k-1],l[n]]=[l[n],l[k-1]]}
   l.forEach((i,k)=>{g.gone|=(k%2)<<i});jar.fill(4+floor((l.length+1)/2));tell()
 }
 const say=(what,by=g.by)=>{g.news.push(what);g.by=by}
 const end=()=>{if(kind==='raid'){for(let i=0;i<SEATS;i++)give(i);tell()}g.stage='over';g.left=RESULT;g.holder=-1;g.wants=false;g.news.push('ends')}
 const pair=(a,b)=>{const k=min(a,b)*SEATS+max(a,b);if(!pairs.has(k))pairs.set(k,{on:false,apart:0,lean:0});return pairs.get(k)}
 const seats=f=>{for(let i=0;i<SEATS;i++)if(g.in[i])f(i)}
 const nearest=to=>{let found=-1,least=1e9;seats(i=>{if(i!==to&&drivers[i]&&was[to]){const d=far(drivers[i],was[to]);if(d<least){least=d;found=i}}});return found}
 const pass=(to,why)=>{if(to<0)return;g.holder=to;shield[to]=SAFE;say(why,to)}
 const smear=i=>{g.purse[i]=1;shield[i]=SAFE;g.by=i}
 const score=(i,dt)=>{for(stood[i]+=dt;stood[i]>=1;stood[i]--)g.points[i]++}
 function drop(i,count){
   count=min(count,g.purse[i]);if(count<=0)return
   g.purse[i]-=count
   for(let s=0;s<g.spots.length&&count;s++)if(g.gone>>s&1&&of[s]===i){g.gone&=~(1<<s);of[s]=-1;count--}
   say('spilt',i)
 }
 const play={
  butter(dt){
   if(g.holder<0||!g.in[g.holder])pass(nearest(max(0,g.holder)),'slipped')
   if(g.holder<0||!g.in[g.holder]){const i=g.in.indexOf(true);pass(i,'slipped')}
   const h=g.holder
   if(g.alone){
     if(g.wants||!same(drivers[h],g.middle,DISH))return
     g.points[h]++;g.left=min(TIME.aloneFull,g.left+9*.93**g.points[h]);g.wants=true;say('banked',h)
     return
   }
   for(second+=dt;second>=1;second--)g.points[h]++
   if(shield[h]>0)return
   for(let i=0;i<SEATS;i++)if(i!==h&&g.in[i]&&touch(drivers[h],drivers[i]))return pass(i,'taken')
  },
  top(dt){
   const up=[];seats(i=>{const d=drivers[i];if(flat(d,g.middle)<CROWN&&d.y>g.middle.y-UNDER&&d.y<g.middle.y+3)up.push(i)})
   const old=g.holder;g.holder=up.length===1?up[0]:-1
   if(g.holder>=0){if(old!==g.holder)g.by=g.holder;score(g.holder,dt)}
  },
  jam(dt){
   for(const [k,p] of pairs)if(p.on){
     const a=drivers[floor(k/SEATS)],b=drivers[k%SEATS]
     p.apart=a&&b&&(touch(a,b)||touch(b,a))?0:p.apart+dt
     if(p.apart>=FREE||(p.lean+=dt)>=LEAN)p.on=false
   }
   let clean=0,full=0,first=-1;seats(i=>{g.purse[i]?full++:clean++;if(first<0)first=i})
   if(!full){smear(first);clean--}
   const anew=but=>{seats(i=>{if(i!==but&&g.purse[i]){g.purse[i]=0;shield[i]=SAFE}});g.news.push('slipped')}
   if(clean<=0)return anew(first)
   for(let a=0;a<SEATS;a++)if(g.in[a]&&g.purse[a]&&shield[a]<=0)for(let b=0;b<SEATS;b++)if(g.in[b]&&!g.purse[b]&&shield[b]<=0&&!pair(a,b).on&&touch(drivers[a],drivers[b])){
     g.points[a]+=CATCH;smear(b);say('taken',b);g.from=a;Object.assign(pair(a,b),{on:true,apart:0,lean:0})
     if(!--clean)return anew(b)
   }
   seats(i=>{if(!g.purse[i]&&flat(drivers[i],g.middle)<PEN)score(i,dt)})
  },
  // purse 1: out. gone: the number of the round.
  bowl(dt){
   age+=dt
   if(rests){if(age>=PAUSE){rests=false;age=0;g.gone++;g.purse.fill(0);g.news.push('slipped')}return}
   if(age<SETTLE)return
   let before=0,left=0;seats(i=>{before+=g.purse[i]?1:0})
   seats(i=>{if(g.purse[i])return;if(flat(drivers[i],g.middle)<RIM){left++;return}g.purse[i]=1;g.points[i]+=before;say('spilt',i)})
   if(left>1&&age<STIR)return
   let fell=0;seats(i=>{fell+=g.purse[i]?1:0})
   seats(i=>{if(!g.purse[i]){g.points[i]+=fell+(left===1?1:0);g.by=i}})
   rests=true;age=0;g.news.push('banked')
  },
  // purse 1: seeks. gone: 0 hiding, 1 hunting, 2 and 3 the second time. sees(a,b): nothing stands between them.
  hide(dt,{sees}){
   let hidden=0,seeking=0,first=-1;seats(i=>{g.purse[i]?seeking++:hidden++;if(first<0)first=i})
   if(!seeking){seeker=first;g.purse[first]=1;hidden--}
   if(!(g.gone&1)){if(g.left>0)return;g.gone++;g.left=HUNT;stood.fill(0);seen.fill(0);g.news.push('slipped');return}
   seats(b=>{
     if(g.purse[b])return
     let by=-1,bumped=false
     for(let a=0;a<SEATS&&!bumped;a++)if(g.in[a]&&g.purse[a]&&blind[a]<=0){
       bumped=touch(drivers[a],drivers[b])
       if(bumped||facing(drivers[a],drivers[b])&&sees(a,b))by=a
     }
     seen[b]=by<0?0:seen[b]+dt
     if(by>=0&&(bumped||seen[b]>=GLANCE)){g.purse[b]=1;g.points[by]+=FIND;hidden--;say('taken',b);g.from=by;if(caught<0)caught=b;return}
     if(flat(drivers[b],g.middle)<YARD)score(b,dt)
   })
   if(hidden>0&&g.left>0)return
   seats(i=>{if(!g.purse[i])g.points[i]+=UNSEEN})
   if(g.gone>1)return end()
   if(caught<0||!g.in[caught])for(let k=1;k<SEATS;k++){const i=(seeker+k)%SEATS;if(g.in[i]){caught=i;break}}
   seeker=caught;caught=-1;g.purse.fill(0);g.purse[seeker]=1;g.gone++;g.left=TIME.hide;g.news.push('banked')
  },
  // purse: biscuits on board. points: what lies on one's own team's mat.
  raid(dt){
   const n=many()
   // Everybody of one team has left: after a while one of the others changes sides, rather one with nothing on board.
   empty=n[0]&&n[1]?0:empty+dt
   if(empty>DESERTED){let goes=-1;seats(i=>{if(goes<0||g.purse[i]<g.purse[goes])goes=i});give(goes);g.gone^=1<<goes;empty=0;g.news.push('slipped')}
   seats(a=>seats(b=>{if(g.purse[b]&&shield[b]<=0&&side(a)!==side(b)&&(touch(drivers[a],drivers[b])||touch(drivers[b],drivers[a]))){give(b);say('spilt',a)}}))
   seats(i=>{
     const own=side(i)
     if(!g.purse[i]&&jar[1-own]&&same(drivers[i],g.spots[1-own],DISH)){g.purse[i]=min(n[own]<n[1-own]?2:1,jar[1-own]);jar[1-own]-=g.purse[i];shield[i]=SAFE;say('taken',i)}
     else if(g.purse[i]&&same(drivers[i],g.spots[own],DISH)){jar[own]+=g.purse[i];g.purse[i]=0;say('banked',i)}
   })
   tell()
   if(g.purse.every(c=>!c)&&(!jar[0]||!jar[1]))end()
  },
  order(dt,{plate=0,on=0}){
   if(!g.want){g.want=nextOrder(0,on,0,dice);lies=0}
   else{
     lies=abs(plate-g.want)<=NEAR?lies+dt:0
     if(lies>=CALM){
       dice=Math.imul(dice,1664525)+1013904223>>>0
       g.left=min(LONGEST,g.left+gives(g.filled));g.filled++;g.want=nextOrder(g.want,on,g.filled,dice>>>8);lies=0;g.news.push('banked')
     }
   }
   seats(i=>{g.points[i]=g.filled})
  },
  spill(){
   for(let a=0;a<SEATS;a++)for(let b=a+1;b<SEATS;b++){
     const p=pair(a,b),now=g.in[a]&&g.in[b]&&touch(drivers[a],drivers[b]),fresh=now&&!p.on
     p.on=now
     if(fresh)for(const i of [a,b])if(shield[i]<=0&&g.purse[i]){drop(i,DROPS);shield[i]=SAFE}
   }
   let empty=true
   seats(i=>{
     for(let s=0;s<g.spots.length&&g.purse[i]<LOAD&&shield[i]<=0;s++)if(!(g.gone>>s&1)&&same(drivers[i],g.spots[s],REACH)){g.gone|=1<<s;of[s]=i;g.purse[i]++;say('picked',i)}
     if(g.purse[i]&&same(drivers[i],g.middle,DISH)){g.points[i]+=g.purse[i];g.purse[i]=0;say('banked',i);for(let s=0;s<MOST;s++)if(of[s]===i)of[s]=-1}
     empty&&=!g.purse[i]
   })
   if(!empty||g.gone!==2**g.spots.length-1)return
   if(g.alone)seats(i=>{g.points[i]+=floor(g.left)})
   end()
  }
 }
 g.next=where=>{g.middle=where;g.wants=false}
 g.stop=()=>{if(g.stage==='ready'||g.stage==='on')end()}
 // `all`: the drivers now. Returns false once it is over and its result has been shown.
 g.step=(all,dt,extra={sees:()=>true})=>{
   g.news=[];drivers=all;g.left-=dt
   if(g.stage==='over')return g.left>0
   let here=0
   for(let i=0;i<SEATS;i++){
     shield[i]=max(0,shield[i]-dt)
     const d=all[i],gone=g.in[i]&&(!d||was[i]&&far(d,was[i])>5+60*dt)
     if(!g.in[i]&&d&&!g.alone){g.in[i]=true;if((kind==='bowl'||kind==='hide')&&g.stage==='on')g.purse[i]=1;if(kind==='raid')enlist(i)}
     blind[i]=gone&&kind==='hide'?DAZED:max(0,blind[i]-dt)
     // Who was set down elsewhere, or went off, loses what they had.
     if(gone&&g.stage==='on'){
       if(kind==='spill')drop(i,g.purse[i])
       else if(kind==='butter'&&g.holder===i&&!g.alone)pass(nearest(i),'slipped')
       else if(kind==='jam')stood[i]=-5
       else if(kind==='raid')give(i)
     }
     if(!d)g.in[i]=false
     else was[i]={...d}
     here+=g.in[i]?1:0
   }
   if(here<(g.alone||kind==='spill'||kind==='order'?1:2)){if((lonely+=dt)>PATIENCE||g.stage==='on'&&g.left<=0)end();return true}
   lonely=0
   if(g.stage==='ready'){if(g.left<=0){g.stage='on';g.left=kind==='butter'&&g.alone?TIME.alone:TIME[kind];g.news.push('begins')}return true}
   play[kind](dt,extra)
   if(g.stage==='on'&&g.left<=0)end()
   return true
 }
 return g
}
// How much is left of the butter, 0 to 1.
export const melt=g=>g.stage==='ready'?1:g.stage==='on'?max(0,min(1,g.left/(g.alone?TIME.aloneFull:TIME.butter))):0
// Place among those who played, equals share the better one.
export const rankOf=(points,who,i)=>1+who.filter(k=>points[k]>points[i]).length

// ---- A party: a vote, a game, points by place, four times, then the podium --------------
export const PRIZE=[5,3,2],GAMES=4,CHEERS=14,VOTE=10
const RUSH=1,SHOW=2.2
export function createParty(who,pool){
 const p={pool,played:[],at:-1,games:pool.length<2?0:GAMES,pick:null,votes:[new Set(),new Set()],chosen:null,voteLeft:0,in:new Set(who),joining:new Set(),sum:zeros(),last:zeros(),gain:zeros()}
 p.final=()=>p.at===p.games-1
 // Two games that were not played yet, as long as there are such. False: that was the last one.
 p.next=dice=>{
   for(const i of p.joining)p.in.add(i)
   p.joining.clear();p.pick=null;p.votes=[new Set(),new Set()];p.chosen=null
   if(++p.at>=p.games)return false
   const fresh=p.pool.filter(k=>!p.played.includes(k)),old=p.pool.filter(k=>p.played.includes(k)&&k!==p.played.at(-1))
   p.pick=[0,1].map(()=>{const from=fresh.length?fresh:old;if(!from.length)return p.played.at(-1);const n=dice%from.length;dice=floor(dice/7)+11;return from.splice(n,1)[0]})
   if(dice&1)p.pick.reverse()
   p.voteLeft=VOTE
   return true
 }
 p.vote=(i,which)=>{if(!p.pick||p.chosen||which!==0&&which!==1||!p.in.has(i))return false;p.votes[1-which].delete(i);p.votes[which].add(i);return true}
 // `asked`: whose votes are waited for. True: now the chosen game begins.
 p.count=(dt,asked,dice)=>{
   if(!p.pick)return false
   p.voteLeft-=dt
   if(p.chosen)return p.voteLeft<=0
   const [a,b]=p.votes
   if(a.size+b.size&&asked.every(i=>a.has(i)||b.has(i)))p.voteLeft=min(p.voteLeft,RUSH)
   if(p.voteLeft>0)return false
   p.chosen=p.pick[a.size>b.size?0:b.size>a.size?1:dice&1];p.voteLeft=SHOW
   return false
 }
 p.join=i=>{if(!p.in.has(i)&&p.in.size+p.joining.size<FULL)(p.pick?p.in:p.joining).add(i)}
 p.leave=i=>{p.in.delete(i);p.joining.delete(i);p.sum[i]=p.gain[i]=0;for(const v of p.votes)v.delete(i)}
 p.award=(kind,points,who)=>{
   p.gain.fill(0);p.last.fill(0)
   for(const i of who){const r=rankOf(points,who,i)-1;p.gain[i]=(points[i]>0&&r<3?PRIZE[r]:1)*(p.final()?2:1);p.sum[i]+=p.gain[i];p.last[i]=points[i]}
   p.played.push(kind)
 }
 p.order=()=>[...p.in].sort((a,b)=>p.sum[b]-p.sum[a]||p.last[b]-p.last[a]||a-b)
 return p
}

// ---- Asking everybody in the room ---------------------------------------------------------
export const ASK=20
const SET=2
export function createInvite(what,by,free){
 const v={what,by,left:ASK,stage:'asking',said:Object.fromEntries(free.map(i=>[i,'waiting']))}
 v.said[by]='yes'
 const all=as=>Object.keys(v.said).filter(i=>v.said[i]===as).map(Number)
 const go=()=>{for(const i of all('waiting'))v.said[i]='no';v.stage='set';v.left=SET}
 v.yes=()=>all('yes')
 v.answer=(i,yes)=>{
   if(v.stage!=='asking'||!v.said[i])return
   if(i===by){if(yes)go();else v.stage='off';return}
   v.said[i]=!yes?'no':v.said[i]==='yes'||all('yes').length<FULL?'yes':'full'
   if(!all('waiting').length)go()
 }
 // True in the step in which it begins.
 v.step=(here,dt)=>{
   for(const i of Object.keys(v.said))if(!here(+i)){if(+i===by&&v.stage==='asking'){v.stage='off';return false}v.said[i]='no'}
   v.left-=dt
   if(v.stage==='asking'){if(v.left<=0||!all('waiting').length)go();return false}
   if(v.stage==='set'&&v.left<=0){v.stage='off';return true}
   return false
 }
 if(!all('waiting').length)go()
 return v
}
export const placeWords=['first','second','third','fourth','fifth','sixth','seventh','eighth']
