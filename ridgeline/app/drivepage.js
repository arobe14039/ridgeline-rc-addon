// The Drive page of the menu, as in the Unreal version (ridgeline-unreal: Ui/SRidgeMenu.cpp, BuildDrive and BuildShelf). On the left
// what a driver opens the menu for in a hurry, on the right a photo card for each kind of thing to do. A card opens a page of its own
// with a poster for everything there is, and B comes back to the card. The cards are paper with a photo, like the ones over the road.
import {button,tile,section,columns} from './menu.js'
import {assign} from './pad.js'
import {TITLE,TELL,MODE} from './roamwords.js'
import {TIME,needsTwo} from './roamrules.js'
import {mapCut} from './map.js'
// One line about each trial. A new trial needs one, and a picture card-go-<id>.webp.
const ABOUT={1:'A fast track round a mown green lawn','pizza-run':'Once round the dinner table','countertop-cruise':'Along the worktops, past window and stove','bakery-row':'Past cookies, a pie and rolling pins',
 'high-line':'Race the train right under the ceiling','helter-skelter':'The long slide down to the floor','big-dipper':'The mega ramp, round the whole Kitchen','larder-run':'Up the pantry shelves and down again',
 'crumbtown-express':'Down under the table and back up','chopping-block':'Cookbooks, a narrow bridge and high boards','sink-or-swim':'Across the sink, over plates and sponges',babel:'Climb the tower of books',
 'spaghetti-junction':'Lasagne waves, ravioli and a meatball','big-cheese':'Up the cheese and over the jars','breadbasket-climb':'Up a stair of books onto the fridge','big-chill':'Shelf by shelf up the open fridge','noodle-canyon':'Right through a bowl of ramen'}
const PHOTO={1:'kitchen-cup','tool-time':'any-offroad','crash-test':'any-offroad'},JOB={chest:'spicechest',weigh:'weighin',toast:'toastlaunch',reveal:'bigreveal',grater:'graterescape',hop:'victoryhop'}
const GAMES=['butter','spill','raid','jam','top','bowl','order','hide'],FULL=8
const SHELF={party:['Party'],clocked:['Time trials','Against the clock and your best ghost.'],offroad:['Offroad trials','No faults and a good time bring Gold.'],jobs:['Kitchen jobs','Pick one, and you are set down in front of it.'],
 dares:['Dares','Pick one and you stand at its start. Any way to the mark counts.'],specials:['Specials','Fill the card while you drive around.'],friends:['Friends here','Who is in the drive, and what you can do together.']}
const CSS=`
#mbody .drivePage{max-width:92rem;margin:0 auto}.cols.drivePage{grid-template-columns:minmax(0,25rem) minmax(0,1fr)}
.scenes{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:.9rem}.scenes>*{grid-column:span 4}.scenes>.big{grid-column:span 8;grid-row:span 2}.scenes.seven>:nth-child(n+4){grid-column:span 3}
#mbody :is(.scene,.poster){position:relative;display:flex;flex-direction:column;align-items:stretch;min-width:0;margin:0;text-align:left;border:0;border-radius:.75rem;color:var(--brown);background:var(--paper);box-shadow:inset 0 -.25rem #c99a5e,0 .25rem .9rem #0006}
#mbody .scene{aspect-ratio:1.58;padding:2%;overflow:hidden}#mbody .scene.big{aspect-ratio:auto}.scene .print{width:100%;aspect-ratio:2.35;min-height:0}.scene.big .print{flex:1;aspect-ratio:auto}
.print{position:relative;display:block;overflow:hidden;border-radius:.3rem;background:var(--faint)}.print :is(img,canvas){display:block;width:100%;height:100%;object-fit:cover}.scene.big .print img{position:absolute;inset:0}
.print em{position:absolute;top:.4rem;left:.4rem;display:flex;align-items:center;gap:.4rem;padding:.3rem .65rem;border-radius:1rem;background:var(--paper);color:var(--brown);font:700 .9375rem/1.2 A;font-style:normal;white-space:nowrap}.print em .ic{width:1.1rem;height:1.1rem;color:var(--red)}
.print em.worth{left:auto;right:.4rem}.poster.done .worth{background:var(--green);color:var(--paper)}.poster.done .worth .ic{color:inherit}.print em[data-medal]{background:var(--brown);color:var(--paper)}.print em[data-medal]:before{content:'';width:1rem;height:1rem;border-radius:50%;background:#7a6a60;box-shadow:inset 0 0 0 2px #0003}
.print em[data-medal=bronze]:before{background:#d89a62}.print em[data-medal=silver]:before{background:#d5dce2}.print em[data-medal=gold]:before{background:#ffcf5c}.print em[data-medal=platinum]:before{background:#baf0fa}.print em[data-medal]:empty{padding:.3rem}
.scene .foot{display:flex;align-items:center;gap:.6rem;flex:1;padding:0 .5rem .15rem}.scene.big .foot{flex:none;height:7.6rem;padding:0 1rem .3rem}.foot>span{flex:1;min-width:0}
:is(.scene,.poster) :is(.ttl,.dtl){display:block;margin:0;color:inherit;letter-spacing:0;text-transform:none}.scene .ttl{font:1.9rem/1.05 B}.scene .dtl{font:500 1rem/1.2 A;color:var(--soft)}.scene.big .ttl{font-size:3.8rem;line-height:1}.scene.big .dtl{font-size:1.25rem}
.foot>i{flex:none;display:flex;align-items:center;justify-content:center;gap:.5rem;min-width:2.2rem;height:2.2rem;border-radius:2rem;background:var(--tint);color:var(--brown);font:700 1.3rem/1 A;font-style:normal}.foot>i .ic{width:1.15rem;height:1.15rem}.scene.big .foot>i{height:3.4rem;padding:0 1.1rem 0 1.5rem;background:var(--red);color:var(--paper)}
#mbody :is(.scene,.poster).dim .print:after{content:'';position:absolute;inset:0;background:#0b10178c}#mbody :is(.scene,.poster).dim{background:#b9b2a5;box-shadow:inset 0 -.25rem #8d7456}.dim .dtl{color:inherit}.poster.dim .worth{background:var(--butter);z-index:1}
.posters{display:grid;grid-template-columns:repeat(auto-fill,minmax(max(14rem,(100% - 4rem)/5),1fr));gap:1rem}.posters.three{grid-template-columns:repeat(auto-fill,minmax(max(14rem,(100% - 2rem)/3),1fr));max-width:65rem}
#mbody .poster{padding:.5rem .5rem .9rem}.poster .print{aspect-ratio:16/9}.poster.go{background:#fad98f!important}.poster .ttl{margin:.7rem .4rem .25rem;font:1.625rem/1.05 B}.poster .dtl{flex:1;margin:0 .4rem .65rem;font:500 1rem/1.25 A;color:var(--soft)}.poster.go .dtl{color:inherit}.poster .dtl b{display:flex;align-items:center;gap:.4rem;color:var(--brown)}.poster .dtl .ic{flex:none;width:1.2rem;height:1.2rem;color:var(--red)}.poster.done .dtl :is(b,.ic){color:var(--green)}.posters.four{grid-template-columns:repeat(auto-fill,minmax(max(14rem,(100% - 3rem)/4),1fr))}
.notes{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 .3rem}.notes i{display:flex;align-items:center;gap:.3rem;padding:.2rem .55rem;border-radius:1rem;background:var(--faint);font:700 .875rem/1.3 A;white-space:nowrap}.notes .ic{width:1.05rem;height:1.05rem;color:var(--red)}
#mbody :is(.scene,.poster):is([data-aim],:focus-visible){outline:.35rem solid var(--hot);outline-offset:0}@media(hover:hover){#mbody :is(.scene,.poster):hover:not(.dim){outline:.2rem solid #fff}}
.shelf{display:flex;align-items:center;gap:.5rem 1rem;flex-wrap:wrap}#mbody .shelf button{display:grid;place-items:center;width:2.75rem;height:2.75rem;padding:0;border-radius:.75rem;background:var(--raised)}.shelf strong{font:2.5rem/1 B}.shelf span{font:500 1.125rem/1.3 A;color:var(--dim)}
.goals .say{margin-top:1rem}.goals{display:grid;grid-template-columns:minmax(0,56rem) minmax(0,1fr);gap:2rem;align-items:start}.goals .tiles{gap:.75rem}.goals img{width:100%;border-radius:1rem}
.medium .cols.drivePage{grid-template-columns:minmax(0,18rem) minmax(0,1fr)}.medium .scenes:not(#_)>*{grid-column:span 6;grid-row:auto}.medium .scenes:not(#_)>.big{grid-column:1/-1}.medium .scene.big .print{flex:none;aspect-ratio:2.35}.medium .scene.big .foot{height:5.5rem}.medium .scene.big .ttl{font-size:2.5rem}.medium .scene .ttl{font-size:1.5rem}.medium .scene .dtl{font-size:.9375rem}.medium .goals{grid-template-columns:minmax(0,1fr)}.medium .goals img{display:none}
.narrow .posters{grid-template-columns:repeat(auto-fill,minmax(min(100%,9.75rem),1fr));gap:.625rem}.narrow .poster .ttl{font-size:1.375rem}.narrow .poster .dtl{font-size:.9375rem}.narrow .poster .notes i{white-space:normal;font-size:.8125rem;padding:.15rem .45rem}.narrow .scenes{gap:.625rem}.narrow #mbody .scene:not(.big){aspect-ratio:auto}.narrow .scene:not(.big) .foot{padding:.4rem .35rem .5rem}.narrow .scene:not(.big) .foot>i{display:none}.narrow .scene.big .dtl{font-size:1rem}.narrow .scene.big .foot>i{font-size:1rem;height:2.75rem;padding:0 .75rem 0 1rem}.narrow .print em{font-size:.8125rem;padding:.25rem .5rem}.narrow .shelf strong{font-size:2rem}.narrow .shelf span{flex-basis:100%;font-size:1rem}
.medium.upright .cols.drivePage{grid-template-columns:minmax(0,1fr)}.medium.upright .drivePage>:first-child{position:static}
.short .scenes:not(#_)>*{grid-column:span 6;grid-row:auto}.short .scenes:not(#_)>.big{grid-column:1/-1}.short .scene.big .print{flex:none;aspect-ratio:3.2}.short .scene.big .foot{height:4.5rem}.short .scene.big .ttl{font-size:2.25rem}.short .scene .ttl{font-size:1.5rem}.short .scene .dtl{font-size:.9375rem}.short .scene.big .foot>i{height:2.75rem;font-size:1.0625rem}.short .shelf strong{font-size:2rem}.short .goals{grid-template-columns:minmax(0,1fr)}.short .goals img{display:none}
`
const el=(tag,name='',text='')=>{const e=document.createElement(tag);if(name)e.className=name;if(text)e.textContent=text;return e}
const sign=name=>{const t=el('template');t.innerHTML='<svg class="ic"><use href="#i-'+name+'"/></svg>';return t.content.firstChild}
const print=(name,...on)=>{const box=el('span','print');if(typeof name!=='string'){box.append(name,...on.filter(Boolean));return box}const image=new Image();image.alt='';image.loading='lazy';image.decoding='async';image.src=globalThis.boot?.card(name)??'';box.append(image,...on.filter(Boolean));return box}
const badge=(text,name='')=>el('em',name,text)
// o: what the game knows and does, see game.js. act(run): closes the menu, then runs.
export function createDrivePage(o){
 document.head.append(Object.assign(el('style'),{textContent:CSS}))
 const {act,sure,assign:as=assign}=o
 let shelf='',lucky=''
 const open=name=>{const from=shelf;shelf=name;o.turn(name?'.drivePage [data-group] button':'#page-'+from)}
 // A card that is not possible now stays in its place, dark, and says why. lead: another vehicle or a friend helps, so it goes there.
 function bar(b,verb,lead){b.classList.add('dim');b.dataset.verb=lead?verb:'';if(!lead)b.setAttribute('aria-disabled','true');b.onclick=lead??(()=>o.deny());return b}
 function scene(id,tint,value,{title=SHELF[id][0],detail,photo=id,why,lead}){
   const b=el('button','scene'),foot=el('span','foot'),words=el('span'),more=el('i');b.id='page-'+id;b.dataset.tint=tint;b.dataset.verb='Open';b.dataset.say=title
   words.append(el('strong','ttl',title),el('small','dtl',why??detail));foot.append(words)
   if(id==='party'){b.classList.add('big');more.append('See all games')}
   const pill=!why&&value&&badge('');if(pill){if(id==='party')pill.append(sign('users'));pill.append(value)}
   if(!why){more.append(sign('next'));foot.append(more)}
   b.append(print('go-page-'+photo,pill),foot);b.onclick=()=>open(id)
   return why?bar(b,'Pick a vehicle',lead&&(()=>o.show('vehicle'))):b
 }
 function poster(title,run,{id,leader,detail='',icon='users',photo,verb='Start',mark,value,medal,notes=[],go,done,alt,altSay}){
   const b=el('button','poster'+(go?' go':'')+(done?' done':'')),foot=el('span','notes'),worth=(value||medal!==undefined)&&badge('','worth')
   if(id)b.id=id;b.dataset.verb=verb;b.dataset.say=title
   if(worth){if(done)worth.append(sign('check'));if(medal!==undefined)worth.dataset.medal=medal||'none';if(value)worth.append(value)}
   notes.forEach((text,i)=>{const n=el('i');if(!i)n.append(sign(icon));n.append(text);foot.append(n)})
   const words=el('small','dtl',detail);if(leader){const b=el('b','',leader);b.prepend(sign('crown'));words.prepend(b)}
   b.append(print(photo,mark&&badge(mark),worth),el('strong','ttl',title),words,foot);b.onclick=run
   if(alt){
     // X, the right mouse button, or a long press.
     b.alt=alt;b.dataset.alt=altSay;let timer=0,held=false;const rest=()=>clearTimeout(timer)
     b.oncontextmenu=e=>{e.preventDefault();if(!held){held=true;alt()}}
     b.addEventListener('pointerdown',e=>{held=false;if(e.pointerType==='touch')timer=setTimeout(()=>{if(!held){held=true;alt()}},650)})
     for(const e of ['pointerup','pointercancel','pointerleave'])b.addEventListener(e,rest)
     b.onclick=()=>{if(!held)run()}
   }
   return b
 }
 const best=event=>o.best(event.id),gold=m=>m==='Gold'||m==='Platinum'
 const lists=()=>({clocked:o.events().filter(e=>!e.offroad),offroad:o.events().filter(e=>e.offroad)})
 // Somebody asked for a game or a trial.
 function asked(pane){
   const a=o.games.asked;if(!a)return
   const yes=!a.mine&&a.yes,list=[]
   if(!yes){const b=tile(a.mine?'Start now':'Join '+a.title,act(()=>o.games.answer(true)),{icon:'check',detail:a.mine?'With those who are in':'It starts in a moment',id:'inviteYes'});b.classList.add('hot');list.push(b)}
   list.push(tile(a.mine?'Call it off':yes?'Cancel':'Not now',act(()=>o.games.answer(false)),{icon:'close',detail:a.mine?'Nobody has to come':'Keep driving around',id:'inviteNo'}))
   section(pane,a.mine?'You asked everybody':yes?'You are in for '+a.title:a.by+' asks you',list,'tiles')
 }
 const SHOW={
   party(pane){
     const {games}=o,company=games.company
     if(games.live)return pane.append(el('p','say','A game is on. The next one can start when it is over.'))
     const can=GAMES.filter(k=>games.can(k)),may=can.filter(k=>k!=='hide'||company),start=kind=>act(()=>games.start(kind)),kept=games.kept
     const one=(kind,more)=>{
       const pairs=needsTwo(kind),wins=kept.won[kind],most=!pairs&&kept.best[kind],b=poster(kind==='party'?'Start a party':TITLE[kind],start(kind),{detail:TELL[kind],photo:'game-'+kind,mark:kind!=='order'&&TIME[kind]&&kind!=='hide'?TIME[kind]+' s':'',
         value:most?'Best '+most:wins?wins===1?'Won once':'Won '+wins+' times':'',notes:[(kind==='hide'?2:1)+' to '+FULL+' players',!company&&pairs&&kind!=='hide'?'vs. computer':MODE[kind]],...more});b.dataset.roam=kind;return b}
     const any=poster('Random game',act(()=>{const list=may.length>1?may.filter(k=>k!==lucky):may;lucky=list[Math.floor(Math.random()*list.length)];if(lucky)games.start(lucky)}),{id:'gameAny',detail:"Can't decide? One is picked for you and starts right away",photo:'go-lucky',verb:'Surprise me',go:true,notes:['1 to '+FULL+' players',may.length+' games']})
     const hide=k=>k==='hide'&&!company?bar(one(k,{value:'Needs a friend'}),'Invite a friend',o.guest?null:()=>o.show('friends')):one(k)
     section(pane,'',[one('party',{go:true}),any,...can.map(hide)],'posters').id='roamMenu'
   },
   clocked:pane=>trials(pane,lists().clocked),offroad:pane=>trials(pane,lists().offroad),
   jobs(pane){
     section(pane,'',o.jobs().map(({id,name,what,go})=>{const done=o.games.done(id);return poster(name,act(go),{detail:what,photo:'go-'+JOB[id],verb:'Go there',done,value:done?'Done':'',notes:['Alone or together']})}),'posters three').id='jobs'
   },
   dares(pane){
     const d=o.games.dare,{company}=o.games
     const list=[poster(d.set?'Stop this dare':'Set a dare',act(d.run),{id:'dareNew',detail:d.set?'Nobody hears of it':company?'Mark a place, dare the others':'Mark a place, then beat your time',photo:'go-any-dare',verb:d.set?'Stop':'Start',go:!d.set,notes:['Alone or together']})]
     // Newest first. One press puts only you at its start; the second way asks everybody in the drive.
     for(const x of d.list){
       const p=poster(x.title,act(x.run),{leader:(x.mine?'You lead':x.bestName+' leads')+(o.rig(x.rig)?', '+o.rig(x.rig):''),icon:'flag',photo:mapCut(1,x.start,x.end),value:x.clock,done:x.mine,verb:'Try it',
         notes:[x.tries?'Driven '+(x.tries===1?'once':x.tries+' times'):'Nobody tried yet',o.far(x)],...company&&{alt:act(x.all),altSay:'Dare everybody'}})
       p.dataset.dare=x.n;list.push(p)
     }
     section(pane,'',list,'posters four').id='dareMenu'
   },
   specials(pane){
     const box=el('div','goals'),left=el('div'),{lines,cards}=o.specials
     const goals=lines.map(({title,how,value,done})=>{const t=tile(title,act(()=>o.say(title+': '+how)),{icon:done?'check':'route',detail:how,value});t.classList.toggle('done',done);return t})
     goals.push(sure(tile('Another card',null,{icon:'next',detail:'Three other goals instead',id:'otherCard'}),'Really another one?',()=>{o.specials.another();o.redraw()},'Press again. This card is gone then'))
     section(left,'',goals,'tiles one').id='specials';left.append(el('p','say',(cards===1?'1 card':cards+' cards')+' filled. Every full card counts as a find, for paint and toppers.'))
     const image=new Image();image.alt='';image.src=globalThis.boot?.card('go-page-specials')??'';box.append(left,image);pane.append(box)
   },
   friends(pane){
     const {names,deeds}=o.friends
     if(!o.flying()||o.heli())section(pane,'Go to a friend',names.map(([name,go])=>button(name,act(go),{icon:'route'})),'grid quick')
     if(o.flying()||o.trial())return
     const grid=section(pane,'With a friend, anywhere',deeds.map(({name,how,done})=>tile(name,act(()=>o.say(name+': '+how)),{icon:done?'check':'users',detail:how,value:done?'Done':''})),'tiles many');grid.id='moments'
     grid.parentNode.querySelector('h3').append(el('small','',deeds.filter(d=>d.done).length+' of '+deeds.length+' done'))
   }
 }
 function trials(pane,list){
   section(pane,'',list.map((event,i)=>{
     const b=best(event),medal=event.offroad?o.medal(event,b):undefined,p=poster(event.name,act(()=>o.enter(event)),{detail:o.lead(event.id)||ABOUT[event.id]||(event.ring?'Fly through '+event.gates.length+' hoops':event.offroad?'Climb it slowly, without a fault':'Drive it as fast as you can'),
       photo:'go-'+(PHOTO[event.id]??event.id),mark:event.grade,value:b?o.clock(b.time):'',medal:event.offroad?(medal??'').toLowerCase():undefined,notes:['Alone or together'],alt:act(()=>o.go(event)),altSay:'Only go there'})
     if(!i)p.id='trialStart';p.dataset.trial=event.id;return p
   }),'posters').id=list[0]?.offroad?'climbs':'laps'
 }
 function page(pane){
   const top=el('div','shelf'),[name,about]=SHELF[shelf],back=button('',()=>open(''),{icon:'back'}),air=o.flying()&&!o.heli()
   back.setAttribute('aria-label','Back');back.dataset.verb='Back'
   const say=shelf==='party'?o.games.company?'Pick a game, and everybody in the drive is asked to join in.':'Pick a game. It starts right away.':about
   top.append(back,el('strong','',shelf==='clocked'&&air?'Ring trials':name),el('span','',say+((shelf==='clocked'||shelf==='offroad')&&o.touch()?' Hold one to only go there.':shelf==='dares'&&o.touch()&&o.games.company&&o.games.dare.list.length?' Hold one to dare everybody.':'')))
   const box=el('div','drivePage pane');box.append(top);asked(box);SHOW[shelf](box);pane.append(box)
 }
 function front(pane){
   const [now,things]=columns(pane),event=o.trial(),{games}=o,live=games.live,air=o.flying(),plane=air&&!o.heli()
   pane.firstChild.classList.add('drivePage')
   const resume=as(tile('Resume',()=>o.close(),{icon:'play',detail:'Back to the wheel'}),'menu','Resume');resume.classList.add('hot')
   section(now,'',[resume],'tiles one')
   if(event)section(now,'Current run',[
     as(tile('Start again',act(o.again),{icon:'retry',detail:event.name}),'y','Start again'),
     tile(event.offroad?'Exit trial':event.ring?'Exit ring trial':'Exit time trial',act(o.exit),{icon:'flag',id:'menuExit',detail:'Go back to free roam'})
   ],'tiles one')
   if(live&&!air&&!event){
     const list=[]
     if(live.party&&live.may){const b=tile(live.in?'Leave the party':'Join the party',act(live.in?games.leave:games.join),{icon:live.in?'close':'check',detail:live.in?'The others play on':'In for the next game'});b.dataset.roam='party';b.classList.toggle('hot',!live.in);list.push(b)}
     if(live.host)list.push(tile('End '+(live.party?'the party':TITLE[live.kind]),act(games.stop),{icon:'close',detail:live.party?'For everybody':'Whoever leads wins',id:'gameEnd'}))
     if(list.length)section(now,live.party?'The party':'Current game',list,'tiles one')
   }
   section(now,'',o.quick(as),'grid quick')
   if(games.company&&!live)now.append(el('p','say','Start a game or a run, and everybody in the drive is asked to join in.'))
   asked(things)
   const busy=event?'Finish your run first':'A game is on right now',{clocked,offroad}=lists(),cards=[],put=(...a)=>cards.push(scene(...a)),land={why:'For cars and trucks',lead:true}
   put('party','tomato','1 to '+FULL+' players',{detail:'Small games, alone or with friends',...event||live?{why:busy}:air?land:{}})
   if(o.has('clocked'))put('clocked',plane?'blue':'tomato',clocked.filter(best).length+' of '+clocked.length+' driven',{title:plane?'Ring trials':undefined,detail:'Race the clock and your ghost',photo:plane?'rings':'clocked',...clocked.length?{}:{why:'Not with this vehicle',lead:true}})
   if(o.has('offroad'))put('offroad','butter',offroad.filter(e=>gold(o.medal(e,best(e)))).length+' of '+offroad.length+' Gold',{detail:'Climb for a medal',...offroad.length?{}:{why:'You need a truck for these',lead:true}})
   const jobs=o.jobs();if(jobs.length)put('jobs','butter',jobs.filter(j=>games.done(j.id)).length+' of '+jobs.length+' done',{detail:'Pull, push and launch things',...event?{why:busy}:air?land:{}})
   if(games.dare){const all=games.dare.list,n=all.filter(d=>!d.mine).length;put('dares','mint',n?n+' to beat':all.length?'You lead '+(all.length>1?'all '+all.length:'it'):'',{detail:'Beat a time, or set your own',...event||games.inside?{why:busy}:air?land:{}})}
   put('specials','blue',o.specials.lines.filter(l=>l.done).length+' of 3 done',{detail:'Three small goals on the way',...event?{why:busy}:{}})
   const here=o.friends.names.length;if(here)put('friends','mint',here+' in the drive',{detail:'Go to them, and things for two'})
   const grid=section(things,'',cards,'scenes'+(cards.length>6?' seven':''));grid.id='things'
 }
 return {
   get shelf(){return shelf},reset(){shelf=''},back(){if(!shelf)return false;open('');return true},
   pane(pane){shelf?page(pane):front(pane)}
 }
}
