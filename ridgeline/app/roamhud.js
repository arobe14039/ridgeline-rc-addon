// What the free roam games show on the screen: the invitation, the vote, the sign at the start and the end, the board with time
// and points, the arrow to where to go and the golden sign over whoever has the prize. roamgames.js says what is in it.
import {symbols} from './pad.js'
import {edge} from './checkpoints.js'
import {distanceText} from './units.js'
const {ceil,max,min,PI}=Math
const CSS=`
#roam{position:absolute;left:50%;top:var(--t);transform:translateX(-50%);z-index:1;display:grid;justify-items:center;gap:8px;zoom:var(--hud,1);pointer-events:none;text-align:center;width:max-content;max-width:calc(100*var(--vw) - 24px)}
#roam button{pointer-events:auto}
.rgBoard,.rgCard,.rgSay{background:#0c1218eb;border:1px solid var(--line);border-radius:16px}
.rgBoard{min-width:248px;padding:10px 12px}
.rgTop{display:flex;align-items:center;justify-content:space-between;gap:18px;text-align:left}
.rgTop b{display:block;font:22px/1.05 B}.rgTop small{letter-spacing:.6px;color:var(--dim);margin-top:3px}
.rgTime{font:34px/1 B;font-variant-numeric:tabular-nums}.rgTime.last{color:#ff9a6b}
.rgNow{margin:8px 0 0;font:700 15px/1.25 A;color:#ffd98a}
#roam .board{margin-top:8px}#roam .board li{grid-template-columns:18px minmax(0,1fr) auto auto}#roam .board em{font:700 12px A;color:#ffd060}
#roam .board i.dot{width:10px;height:10px;border-radius:50%;align-self:center;justify-self:center}
.rgSay{padding:9px 16px;font:700 16px/1.25 A}.rgSay.good{color:#99f7ab}.rgSay.bad{color:#ffb08c}
.rgTask{padding:9px 20px 11px;background:#0c1218eb;border:1px solid var(--hot);border-radius:14px;animation:rgIn .22s ease-out}
.rgTask small{color:var(--hot-soft);letter-spacing:.8px;font:700 12px A;text-transform:uppercase;font-variant-numeric:tabular-nums}.rgTask b{display:block;margin-top:3px;font:700 20px/1.2 A;overflow-wrap:anywhere}
.rgTask button{display:inline-flex;align-items:center;gap:8px;min-height:36px;margin-top:7px;padding:3px 14px;border:0;border-radius:10px;background:none;color:#fff;font:700 15px A}.touch .rgTask button{min-height:44px;background:var(--hot);color:var(--ink)}
#roam .rgFar{min-width:170px;padding:8px 24px 10px;background:#0c1218eb;border:1px solid var(--line);border-radius:18px}.rgFar b{display:block;font:50px/1 B;font-variant-numeric:tabular-nums}.rgFar small{margin-top:4px;color:#a9e8ff;font:700 17px/1.2 A;letter-spacing:0}.rgFar.good{border:2px solid #99f7ab}.rgFar.good b{color:#99f7ab}.rgFar:not([hidden])~:is(.rgTask,.rgSay){margin-top:0!important}
.short #roam .rgFar,.touch.narrow #roam .rgFar{min-width:120px;padding:5px 14px 7px}.short .rgFar b,.touch.narrow .rgFar b{font-size:32px}.short .rgFar small,.touch.narrow .rgFar small{font-size:14px}
#rgHop{position:absolute;right:var(--r);top:calc(var(--t) + 104px);width:250px;padding:8px 12px;background:var(--plate);border:1px solid var(--line);border-radius:12px;pointer-events:none;zoom:var(--hud,1)}#rgHop>b{font:17px/1.2 B}#rgHop ol{margin:4px 0 0;padding:0;list-style:none;font:700 14px/22px A;font-variant-numeric:tabular-nums}
#rgHop li{display:grid;grid-template-columns:8px minmax(0,1fr) 56px 56px;gap:8px;align-items:center}#rgHop li.head{grid-template-columns:minmax(0,1fr) 56px 56px;color:var(--hot-soft);font-size:12px}#rgHop li.head i{color:var(--dim)}#rgHop i{font-style:normal;text-align:right;white-space:nowrap}#rgHop u{width:8px;height:8px;border-radius:50%}#rgHop em{font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#a9e8ff}#rgHop .mine em{color:#fff}#rgHop .top{color:#ffd060}
:is(.touch,.short) #rgHop,.carded.narrow #rgHop,:is(.home,.editing,.staged,.race,.cheering,.roaming:not(.carded)) #rgHop{display:none}@media(max-width:1100px){.carded #rgHop{display:none}}body:not(.touch):has(#rgHop:not([hidden])) .rgSay{max-width:min(560px,calc(100*var(--vw) - 590px))!important}
#rgAim.task{z-index:1}.touch:has(#towMark:not([hidden])) #rgAim.task{display:none}#rgAim.task svg{background:#5cf08a;color:#0d2a1c}#rgAim.task:not(.out){opacity:1}#rgAim.task:not(.out) svg{animation:rgBob 1.57s ease-in-out infinite}#rgAim.task:not(.out) b{display:none}
@keyframes rgBob{50%{translate:0 -8px}}
.rgCard{position:relative;overflow:hidden;width:min(430px,calc(100*var(--vw) - 24px));animation:rgIn .22s ease-out}
.rgCard.win{border-color:#ffd060}
.rgShot{position:relative;display:block;aspect-ratio:16/7;background:#1a2430 center/cover;overflow:hidden}
.rgShot img{width:100%;height:100%;object-fit:cover;display:block}
.rgText{padding:12px 18px 15px}.rgText>small{color:var(--hot-soft);letter-spacing:.6px;font-size:13px}
.rgText h2{margin:2px 0 4px;font:33px/1.05 B;letter-spacing:0;overflow-wrap:anywhere}.win h2{color:#ffd060}.rgText p{margin:0;font:500 16px/1.35 A}.rgText p+p{margin-top:5px;color:#a9e8ff;font-size:14px}
.rgText .board{text-align:left}
.rgCount{position:absolute;right:12px;top:12px;display:grid;place-items:center;min-width:58px;height:58px;border-radius:50%;background:var(--hot);color:var(--ink);font:36px/1 B}
.rgDo{display:grid;grid-template-columns:1fr 1.4fr;gap:10px;margin-top:12px}
.rgDo button{display:flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:6px 14px;font:700 16px A;border-radius:12px}
.rgDo .go{background:var(--hot);color:var(--ink)}
#roam kbd{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 5px;border:0;border-radius:6px;background:#e8edf2;color:#10161d;font:700 14px A}
#roam .dpad{display:inline-block;width:24px;height:24px}.touch:not(.controller) .rgKey{display:none}
.rgLeft{height:4px;background:#ffffff1f}.rgLeft i{display:block;height:100%;background:var(--hot);transform-origin:left}
.rgBoard.wide .board{display:none}.rgBoard .rgDo{margin-top:8px;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:1fr}.rgBoard .rgDo button{min-height:40px;padding:4px 12px;font-size:14px;white-space:nowrap}.touch .rgBoard .rgDo button{min-height:44px}
#rgCrew{position:absolute;left:var(--l);top:calc(var(--t) + 74px);width:230px;padding:8px 10px;background:var(--plate);border:1px solid var(--line);border-radius:12px;pointer-events:none;zoom:var(--hud,1)}#rgCrew>div{display:flex;justify-content:space-between;font:700 15px/1.2 A;color:var(--hot-soft)}#rgCrew span{font-variant-numeric:tabular-nums}#rgCrew>div span{color:#fff}#rgCrew>div .last{color:#ff9a6b}#rgCrew .board{margin-top:5px}#rgCrew .board li{grid-template-columns:18px minmax(0,1fr) auto auto}
.touch.narrow #rgCrew,.touch.short #rgCrew,.narrow.carded #rgCrew,:is(.home,.editing,.staged,.race,.cheering) #rgCrew{display:none}
.rgWho{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:10px 0 0;padding:0;list-style:none}
.rgWho li{padding:4px 10px;border-radius:12px;background:#ffffff14;font:500 13px A}.rgWho .yes{background:#99f7ab;color:#0d2413;font-weight:700}.rgWho .no{opacity:.5;text-decoration:line-through}
.rgVote{width:min(640px,calc(100*var(--vw) - 24px))}.rgVote .rgText{padding-bottom:8px}
.rgPair{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 12px 12px}
.rgPair button{display:block;padding:0;overflow:hidden;border:2px solid var(--line);border-radius:14px;background:#17202a;text-align:left;min-height:44px}
.rgPair button.mine{border-color:var(--hot)}.rgPair button.won{border-color:#ffd060;box-shadow:0 0 0 3px #ffd06055}.rgPair button.lost{opacity:.4}
.rgPair span{display:block;padding:8px 12px 10px}.rgPair b{display:flex;align-items:center;justify-content:space-between;gap:8px;font:23px/1.05 B}.rgPair span small{letter-spacing:0;font:500 14px/1.3 A;color:#dbe3ea;margin-top:3px}
.rgPair u{display:block;min-height:18px;margin-top:5px;text-decoration:none;font:700 13px/1.35 A;color:#ffd060}
#rgAim,#rgHas{position:absolute;left:0;top:0;pointer-events:none}
#rgAim svg{position:absolute;left:-19px;top:-19px;width:38px;height:38px;padding:7px;box-sizing:border-box;border-radius:50%;background:#ffd060;color:#1a0d05;fill:currentColor;box-shadow:0 0 0 3px #fff6e6,0 4px 14px #0007;transform:rotate(var(--turn,0rad))}
#rgAim b{position:absolute;top:25px;left:0;transform:translateX(-50%);padding:2px 8px;border-radius:9px;background:var(--plate);font:700 13px/1.2 A;white-space:nowrap;font-variant-numeric:tabular-nums}
#rgAim:not(.out){opacity:.85}
#rgHas b{position:absolute;left:0;bottom:0;transform:translateX(-50%);padding:5px 12px;border-radius:14px;background:linear-gradient(#ffe08a,#f2ab1f);color:#2a1600;font:19px/1 B;white-space:nowrap;box-shadow:0 0 0 2px #fff3c8,0 4px 14px #0008}
#rgHas b:after{content:'';position:absolute;left:50%;top:100%;transform:translateX(-50%);border:8px solid transparent;border-top:9px solid #f2ab1f;border-bottom:0}
.roaming #challenge,.roaming #pins,.roaming:not(.duo) #joinLocal,.touch.roaming .tl,.roaming #soundHint{display:none!important}
/* Between games what is said hangs under the row of buttons and the line's length. */
body:not(.roaming) :is(.rgSay,.rgTask,.rgFar){margin-top:106px;max-width:min(560px,calc(100*var(--vw) - 32px));white-space:normal;text-align:center}.touch:not(.roaming) :is(.rgSay,.rgTask,.rgFar){margin-top:196px}.touch.short:not(.roaming) :is(.rgSay,.rgTask,.rgFar){margin-top:70px;max-width:calc(100*var(--vw) - 460px)}body:not(.roaming) .rgTask:not([hidden])+.rgSay{margin-top:0}
.touch.narrow:not(.short) .rgTask{padding:5px 12px 7px}.touch.narrow:not(.short) .rgTask b{font-size:15px}.touch.narrow:not(.short):not(.roaming) :is(.rgTask,.rgFar){margin-top:66px;max-width:calc(100*var(--vw) - 170px)}.touch.short:not(.roaming) :is(.rgTask,.rgFar){max-width:calc(100*var(--vw) - 530px)}:is(.touch,.short) .rgTask:not([hidden])~.rgSay{display:none}
.short .rgTask{padding:5px 12px 7px}.short .rgTask small{font-size:11px}.short .rgTask b{font-size:15px}.short .rgTask button{margin-top:4px;font-size:14px}
/* While a card is up, only the menu button and the driving controls stay beside it. */
.carded :is(#rescue,#garageBtn,#online,.tl),.touch.carded :is(#dash,#lean,#map,#recover,#camera),.short.voting #drift{visibility:hidden!important}
.short.roaming:not(.touch) :is(#rescue,#garageBtn),.daring :is(#rescue,#garageBtn){visibility:hidden}
.cheering :is(.tl,#rescue,#garageBtn,#online,#rail,#dash,#lean,#map,#hints,#steeringWheel,#wheelHelp,#drift,#collective,.pedals){visibility:hidden!important}
.home #roam,.editing #roam,.staged #roam,.race #roam{display:none}
.duo #roam{top:calc(var(--t) + 58px)}
body.roaming:not(#_) #cableStatus{top:auto;bottom:calc(var(--b) + 96px)}
@media(orientation:portrait) and (max-width:700px){.touch #roam{top:calc(var(--t) + 84px)}}
@media(max-width:900px){#rgCrew{display:none}}.short.daring:not(.touch) .tl{visibility:hidden}.touch.short .rgBoard.wide{max-width:calc(100*var(--vw) - 420px)}.touch.short .rgBoard.wide .rgDo{gap:6px}.touch.short .rgBoard.wide .rgDo button{padding:4px 6px;font-size:13px}.touch.short .rgBoard.wide .rgTop{gap:8px}
/* Phones on their side: the wheel, the pedals and the buttons keep the corners. */
.short .rgCard{width:min(400px,calc(100*var(--vw) - 380px));min-width:280px}.short .rgCard .rgShot{display:none}.short .rgText{padding:8px 14px 10px}.short .rgCount{min-width:44px;height:44px;font-size:27px;top:9px;right:10px}.short .rgCard:has(.rgCount) h2{padding:0 40px}.short .rgText h2{font-size:25px}.short .rgText p{font-size:14px}.short .rgText p+p{font-size:13px;margin-top:2px}
.short .rgVote{width:min(480px,calc(100*var(--vw) - 330px));min-width:320px}.short .rgVote .rgText{padding:7px 12px 5px}.short .rgPair{gap:8px;padding:0 8px 8px}.short .rgPair .rgShot{display:block;aspect-ratio:16/5}.short .rgPair span{padding:5px 9px 7px}.short .rgPair b{font-size:18px}.short .rgPair span small{display:none}.short .rgPair u{min-height:16px;margin-top:2px;font-size:12px}
.short .rgBoard{padding:6px 10px;min-width:220px}.short .rgTop b{font-size:18px}.short .rgTime{font-size:26px}.short .rgNow{margin-top:4px;font-size:13px}.short #roam .board{gap:1px;margin-top:4px;font-size:12px}.short #roam .board li{padding:1px 6px}
.short .rgSay{font-size:14px;padding:6px 12px;max-width:calc(100*var(--vw) - 460px)}/* What happens takes the place of the points for a moment, so that it stays off the buttons. */
.touch:is(.narrow,.short).saying .rgBoard .board{display:none}
.touch.narrow:not(.short) .rgSay{font-size:14px;padding:7px 12px;max-width:calc(100*var(--vw) - 170px)}.short .counts .rgText{padding-inline:62px}.short .rgDo{margin-top:7px}.short .rgDo button{min-height:44px;font-size:15px}.short .rgWho{margin-top:6px}
.narrow:not(.short) .rgPair b{font-size:19px}.narrow:not(.short) .rgCard .rgShot{aspect-ratio:16/6}.narrow:not(.short) .rgPair .rgShot{aspect-ratio:16/9}
@keyframes rgIn{from{opacity:0;transform:translateY(-12px)}}
@media(prefers-reduced-motion:reduce){.rgCard,.rgTask,#rgAim.task:not(.out) svg{animation:none}}
.rgMenu{display:grid;gap:.5rem}
.rgMenu button{display:grid;grid-template-columns:6.5rem minmax(0,1fr);align-items:center;text-align:left;gap:0 .75rem;padding:0;overflow:hidden;min-height:3.75rem}
.rgMenu .rgShot{grid-row:1/3;aspect-ratio:auto;height:100%;min-height:3.75rem}.rgMenu button>b{align-self:end;font:1.25rem/1.1 B}.rgMenu button>span:last-child{align-self:start}
`
const el=(tag,name='',text)=>{const e=document.createElement(tag);if(name)e.className=name;if(text!==undefined)e.textContent=text;return e}
export function shot(kind){
 const box=el('span','rgShot'),image=new Image();image.alt='';image.decoding='async';image.src=globalThis.boot?.card('game-'+kind)??'';box.append(image);return box
}
// `how(what)`: the key for 'yes', 'no', 'left' or 'right' as text for symbols(), or a key of the keyboard as {key}, or nothing.
// How far down a trial's own signs reach.
const signsLow=()=>Math.round(['trial','trialNote','trialMedal'].reduce((low,id)=>{const e=document.getElementById(id);return e?.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'?max(low,e.getBoundingClientRect().bottom):low},0))
export function createRoamHud({how}){
 document.head.append(Object.assign(el('style'),{textContent:CSS}))
 const root=el('div'),board=el('div','rgBoard'),card=el('div','rgCard'),say=el('div','rgSay'),task=el('div','rgTask'),taskTop=el('small'),taskLine=el('b'),taskDo=el('button'),farBox=el('div','rgFar'),farTitle=el('b'),farLine=el('small'),hops=el('div'),hopRows=el('ol'),aim=el('div'),has=el('div'),hasText=el('b')
 root.id='roam';aim.id='rgAim';has.id='rgHas';has.append(hasText);say.setAttribute('role','status');aim.setAttribute('aria-hidden','true');has.setAttribute('aria-hidden','true')
 aim.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg><b></b>'
 const head=el('div','rgTop'),name=el('div'),title=el('b'),under=el('small'),time=el('span','rgTime'),now=el('p','rgNow'),rows=el('ol','board'),keys=el('div','rgDo'),crew=el('div'),crewName=el('b'),crewTime=el('span'),crewRows=el('ol','board')
 name.append(title,under);head.append(name,time);board.append(head,now,rows,keys)
 let keyed='',tasked='',doIt=()=>{}
 crew.id='rgCrew';task.id='rgTask';task.setAttribute('role','status');crew.hidden=keys.hidden=true;{const top=el('div');top.append(crewName,crewTime);crew.append(top,crewRows)}
 task.append(taskTop,taskLine,taskDo);farBox.append(farTitle,farLine);hops.id='rgHop';hops.append(el('b','','The Victory Hop'),hopRows);root.append(farBox,board,card,task,say)
 const pins=document.getElementById('pins');pins.before(aim,has,crew,hops);document.getElementById('challenge').before(root)
 // How far down the board or the card in the middle reaches: the golden sign stays below it.
 let low=0,wide=0
 new ResizeObserver(()=>{const b=root.getBoundingClientRect();low=b.bottom;wide=b.width/2+90}).observe(root)
 const text=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 let key='',sunk=0,sayUntil=0,clock=null,bar=null,shown=false
 for(const e of [root,farBox,hops,board,card,task,say,aim,has])e.hidden=true
 const hint=what=>{const k=how(what);if(!k)return '';const s=el('span','rgKey');s.append(typeof k==='string'?symbols(k):el('kbd','',k.key));return s}
 const press=(b,run)=>{b.type='button';b.tabIndex=-1;b.onpointerdown=e=>e.stopPropagation();b.onclick=e=>{e.preventDefault();b.blur();run()};return b}
 function pair(no,yes,run){
   const box=el('div','rgDo'),a=press(el('button'),()=>run(false)),b=press(el('button','go'),()=>run(true))
   a.append(hint('no'),no);b.append(hint('yes'),yes);box.append(a,b);return box
 }
 // A list like the best times: [place, name, tag, points, whether it is this driver].
 function fill(list,items){
   const flat=JSON.stringify(items);if(list.dataset.flat===flat)return
   list.dataset.flat=flat
   list.replaceChildren(...items.map(([place,who,tag,points,mine])=>{const li=el('li',mine?'mine':'');const dot=String(place).startsWith('#'),i=el('i',dot?'dot':'',dot?'':place);if(dot)i.style.background=place;li.append(i,el('b','',who),el('em','',tag),el('span','',points));return li}))
 }
 const api={
   // The board while a game runs, or null.
   board(b){
     board.hidden=!b;if(!b)return
     board.classList.toggle('wide',!!b.wide)
     // Buttons below it, as [words, key, run, the main one].
     const id=JSON.stringify((b.keys??[]).map(([t,k,,main])=>[t,main,how(k)]))
     if(id!==keyed){keyed=id;keys.hidden=!b.keys?.length;keys.replaceChildren(...(b.keys??[]).map(([t,k,run,main])=>{const e=press(el('button',main?'go':''),run);e.append(hint(k),t);return e}))}
     text(title,b.title);text(under,b.under);under.hidden=!b.under;text(now,b.now);now.hidden=!b.now
     text(time,b.time);time.classList.toggle('last',!!b.last);fill(rows,b.rows)
   },
   // One card at a time: {key, kind: sign, invite, vote or again, ...}. It is built anew when its key changes; `left` and `of` move its bar or its count.
   // Who is on the same trial or dare.
   together(t){
     crew.hidden=!t;if(!t)return
     text(crewName,t.title);text(crewTime,t.time);crewTime.classList.toggle('last',!!t.last);fill(crewRows,t.rows)
   },
   card(c){
     const id=c?JSON.stringify([c.key,how('yes')]):''
     if(id!==key){
       key=id;clock=bar=null;card.hidden=!c
       if(c){
         card.className='rgCard'+(c.win?' win':'')+(c.pair?' rgVote':'')+(c.counts?' counts':'')+(c.stage?' stage':'');card.style.animation='none';void card.offsetWidth;if(c.fresh!==false)card.style.animation=''
         const body=el('div','rgText'),parts=[]
         if(c.shot){const s=shot(c.shot);parts.push(s)}
         if(c.counts){clock=el('b','rgCount');parts.push(clock)}
         if(c.small){body.append(el('small','',c.small))}
         body.append(el('h2','',c.title))
         for(const line of c.lines??[])if(line)body.append(el('p','',line))
         if(c.rows){const l=el('ol','board');fill(l,c.rows);body.append(l)}
         if(c.who){const l=el('ul','rgWho');l.append(...c.who.map(([n,s])=>el('li',s,n)));body.append(l)}
         if(c.ask)body.append(pair(...c.ask))
         parts.push(body)
         if(c.pair){
           const box=el('div','rgPair')
           c.pair.forEach((p,i)=>{
             const b=press(el('button',p.state),()=>c.vote(i)),span=el('span'),line=el('b','',p.title);line.append(hint(i?'right':'left'));span.append(line,el('small','',p.short),el('u','',p.who))
             b.append(shot(p.kind),span);box.append(b)
           });parts.push(box)
         }
         if(c.of){const l=el('div','rgLeft');bar=el('i');l.append(bar);parts.push(l)}
         card.replaceChildren(...parts)
       }
     }
     if(!c)return
     if(clock)text(clock,String(max(1,ceil(c.left))))
     if(bar)bar.style.transform='scaleX('+max(0,min(1,c.left/c.of)).toFixed(3)+')'
   },
   // The Victory Hop: what was just jumped, {title, line, good}, and the board, both or nothing.
   hop(n,list){
     farBox.hidden=!n;if(n){text(farTitle,n.title);text(farLine,n.line);farLine.hidden=!n.line;farBox.classList.toggle('good',!!n.good)}
     hops.hidden=!list;if(!list)return
     const flat=JSON.stringify(list);if(flat===hopRows.dataset.flat)return
     hopRows.dataset.flat=flat;hopRows.replaceChildren(...list.map((r,n)=>{
       if(r.head){const li=el('li','head');li.append(el('b','',r.head));if(!n)li.append(el('i','','Jump'),el('i','','Stop'));return li}
       const [who,color,jump,stop,mine,lead,near]=r,li=el('li',mine?'mine':''),dot=el('u');dot.style.background=color;li.append(dot,el('em','',who),el('i',lead?'top':'',jump),el('i',near?'top':'',stop));return li}))
   },
   // What comes next at a job: {title, value, line, button: 1 hook on, -1 unhook, run}, or null.
   task(t){
     task.hidden=!t||!board.hidden||!card.hidden;if(task.hidden)return
     text(taskTop,t.title+(t.value?' \u00b7 '+t.value:''));text(taskLine,t.line);taskDo.hidden=!t.button||t.button>0&&how('hook1')===null&&document.body.classList.contains('touch')
     const id=t.button+JSON.stringify(how('hook'+t.button)??'');if(t.button&&id!==tasked){tasked=id;press(taskDo,()=>doIt());taskDo.replaceChildren(hint('hook'+t.button),t.button>0?'Hook on':'Unhook')}
     doIt=t.run
   },
   say(t,tone='',seconds=2){say.textContent=t;say.className='rgSay '+tone;say.hidden=false;sayUntil=performance.now()+seconds*1000},
   // `at` in the picture from -1 to 1, {x, y, behind, far}; `prize` the same with the words over it.
   point(at,prize,width,height){
     const seen=!!prize&&!prize.behind&&Math.abs(prize.x)<=1&&prize.y>=-1&&prize.y<=1.1
     aim.hidden=!at
     if(at){
       const side=min(70,width*.09),spot=edge(at.x,at.y,at.behind,width,height,{l:side,r:side,t:task.hidden?min(210,height*.42):min(low+72,height*.62),b:height*(height<480?.52:.37)})
       // Where a car already has a name or the golden sign, no arrow is needed.
       if(at.named&&!spot.out||seen&&!spot.out)aim.hidden=true
       // On the spot the arrow hangs over what it means, never on it.
       aim.classList.toggle('task',!!at.task);aim.classList.toggle('out',spot.out);aim.style.transform='translate('+spot.x.toFixed(1)+'px,'+(spot.y-(spot.out?0:46)).toFixed(1)+'px)';aim.style.setProperty('--turn',(spot.out?spot.turn:PI).toFixed(2)+'rad')
       text(aim.lastElementChild,distanceText(at.far))
     }
     has.hidden=!seen
     if(!has.hidden){const x=(prize.x+1)*width/2;text(hasText,prize.text);has.style.transform='translate('+x.toFixed(1)+'px,'+max(Math.abs(x-width/2)<wide?low+46:46,(1-prize.y)*height/2).toFixed(1)+'px)'}
   },
   show(on){
     say.hidden=performance.now()>sayUntil||!card.hidden
     // In a trial it stands under the clock and what belongs to it.
     const deep=say.hidden||root.hidden?0:signsLow(),down=deep&&Math.round((deep-root.getBoundingClientRect().top)/(root.currentCSSZoom||1)+8);if(down!==sunk){sunk=down;say.style.marginTop=down?down+'px':''}
     const any=on&&(!farBox.hidden||!board.hidden||!card.hidden||!task.hidden||!say.hidden)
     document.body.classList.toggle('carded',any&&!card.hidden);document.body.classList.toggle('voting',any&&!card.hidden&&card.classList.contains('rgVote'))
     document.body.classList.toggle('cheering',any&&!card.hidden&&card.classList.contains('stage'))
     document.body.classList.toggle('saying',any&&!say.hidden)
     document.body.classList.toggle('daring',any&&!board.hidden&&board.classList.contains('wide'))
     if(any!==shown){shown=any;root.hidden=!any}
     // Something said between games leaves the rest of the screen as it is.
     document.body.classList.toggle('roaming',any&&!(card.hidden&&board.hidden))
     if(!on)aim.hidden=has.hidden=true
   }}
 return api
}
