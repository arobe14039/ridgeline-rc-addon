// What the free roam games show on the screen: the invitation, the vote, the sign at the start and the end, the board with time
// and points, the arrow to where to go and the golden sign over whoever has the prize. roamgames.js says what is in it.
import {symbols} from './pad.js'
import {edge} from './checkpoints.js'
import {distanceText} from './units.js'
import {stub,dots} from './cards.js'
const {ceil,max,min,PI}=Math
const CSS=`
#roam{position:absolute;left:0;right:0;margin-inline:auto;top:var(--t);z-index:1;display:grid;justify-items:center;gap:8px;zoom:var(--hud,1);pointer-events:none;width:max-content;max-width:calc(100*var(--vw) - 24px)}
#roam button{pointer-events:auto}#roam>:is(.pc,.rgVote){zoom:var(--cz,1)}:where(#roam)>.pc{max-width:calc((100*var(--vw) - 24px)/var(--cz,1))}
/* A list: a colored head, then rows. */
.rgHead,.rgBoard:not(.lab) .rgTop{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;padding:8px 14px 7px 12px;border-radius:10px 10px 0 0;background:var(--tint,var(--tomato));border-bottom:2px solid #00000047;color:#fff}
.rgHead b,.rgBoard:not(.lab) .rgTop b{display:block;font:20px/1.1 B}.rgBoard:not(.lab) .rgTop small{color:#fff;font:700 12px/1.25 A}.rgHead>span,.rgBoard:not(.lab) .rgTime{font:700 18px/1.2 A;font-variant-numeric:tabular-nums}.rgHead[data-tint=mint],.rgHead[data-tint=butter]{color:var(--brown)}
.rgBoard:not(.lab){width:240px}.rgBoard:not(.lab) .stub,.rgBoard.lab :is(.rgRows,.rgNow){display:none}
.rgBoard:not(.lab):before{display:none}.rgNow{margin:6px 12px 0;padding:6px 2px 11px;border-top:2px solid var(--faint);font:700 14px/1.2 A;color:var(--red)}.rgNow[hidden]{display:none}.rgRows:last-of-type{margin-bottom:0}
#roam .rgRows,#rgCrew .rgRows{display:grid;gap:0;margin:0;padding:6px 8px 10px;font:700 14px/18px A}.rgRows li{display:grid;grid-template-columns:18px minmax(0,1fr) auto auto;gap:0 8px;align-items:center;padding:2px 6px;border-radius:6px;background:none;color:var(--brown)}
.rgBoard:has(.rgNow:not([hidden])) .rgRows{padding-bottom:0!important}
.rgRows li.plain{grid-template-columns:minmax(0,1fr) auto auto}.rgRows li.hot{background:#f5b93f99}
.rgRows b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--soft)}.rgRows :is(.mine,.hot) b{color:var(--brown)}.rgRows i{font-style:normal;color:var(--soft)!important}.rgRows i.dot{width:10px;height:10px;border-radius:50%;border:1px solid var(--brown);justify-self:center}
.rgRows li span{color:var(--brown)!important;font-size:15px;font-variant-numeric:tabular-nums}.rgRows li span.hot,.rgRows li span.warm{color:var(--red)!important}.rgRows li span.good{color:var(--green)!important}.rgRows li span.dim{color:var(--soft)!important}
.rgRows em{font:700 12px/1.35 A;color:var(--red)}.rgRows em:not(:empty){padding:1px 7px;border-radius:8px;background:var(--red);color:#fff;font-size:11px}.rgRows em.want{background:var(--butter);color:var(--brown)}.rgRows em.out{background:var(--faint);color:var(--brown)}.rgRows em.gain{padding:0;background:none;color:var(--green);font-size:14px}.rgRows em.dots{display:flex;gap:3px;padding:0;background:none}.rgRows em.dots u{width:8px;height:8px;border-radius:50%;background:var(--red)}
/* A dare: its clock and its two buttons. */
.rgBoard.lab{width:max-content}.touch.narrow:not(.short) .rgBoard.lab{--st:60px}.touch.narrow:not(.short) .rgBoard.lab .words{padding-inline:14px}.touch.narrow:not(.short) .rgBoard.lab .rgTime{font-size:34px}.rgBoard.lab .rgTop{display:flex;justify-content:space-between;align-items:flex-start;gap:26px}.rgBoard.lab .rgTop b{font:22px/1.15 B;color:var(--red);padding-top:6px}.rgBoard.lab .rgTop small{margin-top:9px;color:var(--soft);font:700 16px/1.25 A;font-variant-numeric:tabular-nums}.rgBoard.lab .rgTime{font:42px/1 B;font-variant-numeric:tabular-nums}
.rgBoard:not(.lab)>.words{padding:0;display:block}.rgBoard.lab>.words{padding-bottom:15px}
/* What is said, in one line. */
.rgSay{width:max-content}
/* What comes next at a job. */
.rgTask{animation:rgIn .22s ease-out}.rgTask .rgLine{display:flex;align-items:center;gap:9px 26px;justify-content:space-between}.rgTask .rgLine>b{font:23px/1.15 B;color:var(--red)}.rgTask .rgLine>span{display:flex;align-items:center;gap:9px;font:700 15px/1.2 A;color:var(--soft);font-variant-numeric:tabular-nums;white-space:nowrap}
.rgTask .words>b{margin-top:4px;font:700 21px/1.2 A;overflow-wrap:anywhere}.rgWeigh{display:flex;align-items:center;gap:12px;margin-top:8px;font:700 16px/1 A;font-variant-numeric:tabular-nums}.rgWeigh[hidden]{display:none}.rgWeigh .meter{flex:1;height:10px;border-radius:5px}.rgWeigh.good i{background:var(--green)}.rgWeigh.much{color:var(--red)}.rgWeigh.much i{background:var(--red)}
/* The jump at the Victory Hop, and its board. */
.rgFar{--st:96px;min-width:230px}.rgFar .words{padding:9px 26px 15px 24px;text-align:center}.rgFar b{display:block;font:50px/1 B;font-variant-numeric:tabular-nums}.rgFar small{margin-top:5px;font:700 18px/1.2 A;font-variant-numeric:tabular-nums}.rgFar.good b{color:var(--green)}.rgFar:not([hidden])~:is(.rgTask,.rgSay){margin-top:0!important}
#rgHop{position:absolute;right:var(--r);top:calc(var(--t) + 104px);width:250px;pointer-events:none;zoom:var(--hud,1)}#rgHop ol{margin:0;padding:4px 14px 11px;list-style:none;font:700 14px/22px A;font-variant-numeric:tabular-nums}
#rgHop li{display:grid;grid-template-columns:8px minmax(0,1fr) 56px 56px;gap:8px;align-items:center}#rgHop li.head{grid-template-columns:minmax(0,1fr) 56px 56px;color:var(--red);font-size:12px}#rgHop li.head i{color:var(--soft)}#rgHop i{font-style:normal;text-align:right;white-space:nowrap}#rgHop u{width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1px var(--brown)}#rgHop em{font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--soft)}#rgHop .mine em{color:var(--brown)}#rgHop .top{color:var(--red)}
:is(.touch,.short) #rgHop,.carded.narrow #rgHop,:is(.home,.editing,.staged,.race,.cheering,.roaming:not(.carded)) #rgHop{display:none}@media(max-width:1100px){.carded #rgHop{display:none}}body:not(.touch):has(#rgHop:not([hidden])) .rgSay{max-width:min(560px,calc(100*var(--vw) - 590px))!important}
#rgAim.task{z-index:1}.touch:has(#towMark:not([hidden])) #rgAim.task{display:none}#rgAim.task svg{background:#5cf08a;color:#0d2a1c}#rgAim.task:not(.out){opacity:1}#rgAim.task:not(.out) svg{animation:rgBob 1.57s ease-in-out infinite}#rgAim.task:not(.out) b{display:none}
@keyframes rgBob{50%{translate:0 -8px}}
.rgCard{animation:rgIn .22s ease-out}
.rgShot{position:relative;display:block;aspect-ratio:16/9;background:#1a2430 center/cover;overflow:hidden}
.rgShot img{width:100%;height:100%;object-fit:cover;display:block}.rgCard .rgShot{border-radius:6px}
/* A question: how long there is, and two buttons. */
.rgCard.ask{width:max-content}.rgCard.ask:not(.lab){width:320px}.ask>.rgShot{margin:8px 8px 0}.ask:not(.lab) .words{padding:9px 18px 15px}.ask .words{min-width:0}.ask h2{font-size:29px;line-height:1.15}.ask .words>small{color:var(--red)}.ask p{margin:1px 0 7px;font:500 16px/1.25 A;color:var(--soft)}
#roam kbd{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 5px;border:0;border-radius:6px;background:#e8edf2;color:#10161d;font:700 14px A}
#roam .dpad{display:inline-block;width:26px;height:26px}.touch:not(.controller) .rgKey{display:none}
/* How a game went. */
.rgCard.sign{--st:96px;width:max-content}.sign .words{padding:12px 26px 17px 24px}.sign h2{font-size:46px;letter-spacing:1px}.sign p{margin:3px 0 0;font:700 19px/1.25 A;color:var(--soft)}.sign .rgRows{margin:8px -8px 0!important;padding:6px 0 0!important;border-top:2px solid var(--faint)}
/* A game begins: its picture, and what it is about. --k: as large as the view allows. */
.rgCard.start{width:min(430px,calc((100*var(--vw) - 24px)/var(--cz,1)));border-radius:14px!important}.start>.rgShot{margin:10px 10px 0;aspect-ratio:16/7}.start .words{padding:10px 18px 15px}.start .words>small{color:var(--red);font-size:16px}.start h2{font-size:34px}.start p{margin:3px 0 0;font:700 17px/1.28 A;color:var(--brown)}.start p+p{margin-top:8px;padding-top:7px;border-top:2px solid var(--faint);font:500 15px/1.3 A;color:var(--soft)}
.rgCount{position:absolute;right:16px;top:16px;z-index:1;display:grid;place-items:center;min-width:56px;height:56px;border-radius:50%;background:var(--brown);border:2px solid var(--paper);color:#fff;font:36px/1 B}
.rgCard.start{position:relative}
#rgCrew{position:absolute;left:var(--l);top:calc(var(--t) + 74px);width:230px;pointer-events:none;zoom:var(--hud,1)}#rgCrew .last{color:inherit}
.touch.narrow #rgCrew,.touch.short #rgCrew,.narrow.carded #rgCrew,:is(.home,.editing,.staged,.race,.cheering) #rgCrew{display:none}
/* Which game next: two printed cards. */
.rgVote{width:min(640px,calc((100*var(--vw) - 24px)/var(--cz,1)))}.rgVote .rgText{padding:0 0 10px;text-align:center;color:#fff;text-shadow:0 3px 8px #000c}.rgVote .rgText h2{margin:0;font:36px/1.1 B;letter-spacing:.5px}.rgVote .rgText small{display:block;margin-top:3px;font:700 17px/1.3 A;letter-spacing:0;color:#fff}
.rgPair{display:grid;grid-template-columns:1fr 1fr;gap:14px}.rgPair button{display:block;position:relative;padding:10px 10px 4px!important;border-radius:12px!important;min-height:44px;transition:opacity .2s}
.rgPair button.mine{outline:4px solid var(--hot)}.rgPair button.won{outline:5px solid var(--mint);animation:rgWon .9s ease-in-out infinite alternate}.rgPair button.lost{opacity:.4}
.rgPair button>span:last-child{display:block;position:relative;padding:9px 9px 12px}.rgPair b{display:block;font:27px/1.1 B}.rgPair span small{margin-top:3px;font:500 15px/1.25 A}.rgPair button:has(.rgKey)>span:last-child{padding-right:66px}.rgPair .rgKey{position:absolute;right:6px;top:50%;display:grid;place-items:center;width:50px;height:48px;border-radius:10px;background:var(--brown);transform:translateY(-54%)}.rgPair .rgKey .dpad{width:36px!important;height:36px!important}
.rgPair .rgFor{position:absolute;left:10px;bottom:9px;display:flex;gap:6px;padding:0}.rgFor u{display:grid;place-items:center;width:30px;height:30px;margin:0;padding:0;border:2px solid #fff;border-radius:50%;box-sizing:border-box;color:var(--ink);font:700 15px/1 A;text-decoration:none}.rgFor u.you{font-size:11px}
.rgVote>.meter{margin-top:16px;height:7px;background:#1a1008b3}.rgVote>.meter i{background:var(--hot)}
#rgAim,#rgHas{position:absolute;left:0;top:0;pointer-events:none}
#rgAim svg{position:absolute;left:-19px;top:-19px;width:38px;height:38px;padding:7px;box-sizing:border-box;border-radius:50%;background:#ffd060;color:#1a0d05;fill:currentColor;box-shadow:0 0 0 3px #fff6e6,0 4px 14px #0007;transform:rotate(var(--turn,0rad))}
#rgAim b{position:absolute;top:25px;left:0;transform:translateX(-50%);padding:2px 8px;border-radius:9px;background:var(--plate);font:700 13px/1.2 A;white-space:nowrap;font-variant-numeric:tabular-nums}
#rgAim:not(.out){opacity:.85}
.roaming #challenge,.roaming #pins,.roaming:not(.duo) #joinLocal,.touch.roaming .tl,.roaming #soundHint{display:none!important}
/* Between games what is said hangs under the row of buttons and the line's length. */
body:not(.roaming) :is(.rgSay,.rgTask,.rgFar){margin-top:18px}body:not(.roaming) .rgSay{max-width:calc((100*var(--vw) - 32px)/var(--cz,1))}.touch:not(.roaming) :is(.rgSay,.rgTask,.rgFar){margin-top:calc(196px/var(--cz,1))}.touch.short:not(.roaming) :is(.rgSay,.rgTask,.rgFar){margin-top:calc(70px/var(--cz,1));max-width:calc((100*var(--vw) - 460px)/var(--cz,1))}body:not(.roaming) .rgTask:not([hidden])+.rgSay{margin-top:0}
.touch.narrow:not(.short) :is(.rgTask,.rgFar){--st:56px}.touch.narrow:not(.short):not(.roaming) :is(.rgTask,.rgFar){margin-top:calc(66px/var(--cz,1));min-width:0}.touch.narrow:not(.short) #roam>:is(.rgTask,.rgFar){max-width:calc((100*var(--vw) - 170px)/var(--cz,1))}.touch.short #roam>:is(.rgTask,.rgFar){max-width:calc((100*var(--vw) - 410px)/var(--cz,1))}:is(.touch,.short) :is(.rgTask,.rgFar):not([hidden])~.rgSay{display:none}
.touch.narrow:not(.short) :is(.rgTask,.rgFar) .words{padding-inline:13px}.touch.narrow:not(.short) .rgTask .rgLine{flex-wrap:wrap;justify-content:flex-start}.touch.narrow:not(.short) .rgTask .words>b{font-size:19px}.touch.narrow:not(.short) .rgFar b{font-size:38px}
/* While a card is up, only the menu button and the driving controls stay beside it. */
body:not(.desk).carded :is(#rescue,#garageBtn,#online,.tl),.touch.carded :is(#dash,#lean,#map,#recover,#camera),.short.voting #drift{visibility:hidden!important}
.short.roaming:not(.touch) :is(#rescue,#garageBtn),.daring :is(#rescue,#garageBtn){visibility:hidden}
.cheering :is(.tl,#rescue,#garageBtn,#online,#rail,#dash,#lean,#map,#hints,#steeringWheel,#wheelHelp,#drift,#collective,.pedals){visibility:hidden!important}
.home #roam,.editing #roam,.staged #roam,.race #roam{display:none}
.duo #roam{top:calc(var(--t) + 58px)}
body.roaming:not(#_) #cableStatus{top:auto;bottom:calc(var(--b) + 96px)}
@media(orientation:portrait) and (max-width:700px){.touch #roam{top:calc(var(--t) + 84px)}}
@media(max-width:900px){#rgCrew{display:none}}.short.daring:not(.touch) .tl{visibility:hidden}.touch.short #roam>.rgBoard.wide{--st:60px;max-width:calc((100*var(--vw) - 420px)/var(--cz,1))}.touch.short .rgBoard.lab .words{padding-inline:14px}.touch.short .rgBoard.lab .rgTop{gap:12px}.touch.short .rgBoard.lab .rgTime{font-size:32px}
/* Between the name of the place and the menu button, and beside the lists. */
body:not(.touch):not(.short){--side:276px}body:not(.touch).short{--side:172px}.touch:not(.short):not(.narrow){--side:216px}#roam>:is(.rgFar,.rgTask,.rgBoard.wide){max-width:calc((100*var(--vw)/var(--hud,1) - 2*var(--side,12px))/var(--cz,1))}body:not(.touch) #roam>.rgFar{max-width:calc((100*var(--vw)/var(--hud,1) - 2*var(--side) - 14px)/var(--cz,1))}.touch.short :is(.rgFar,.rgTask){--st:54px}.touch.short :is(.rgFar,.rgTask) .words{padding:8px 14px 12px}.touch.short .rgTask .rgLine{gap:0 12px}.touch.short .rgTask .rgLine>b{font-size:21px;white-space:nowrap}.touch.short .rgTask .words>b{font-size:18px;margin-top:2px}.touch.short .rgFar b{font-size:34px}
/* Phones on their side: the wheel, the pedals and the buttons keep the corners. */
.short .rgCard{max-width:calc((100*var(--vw) - 380px)/var(--cz,1))}.short .rgCard .rgShot{display:none}.short .rgCard.ask:not(.lab){width:max-content}.short .rgCard.start .words{padding-right:84px}.short .sign h2{font-size:36px}.short .sign p{font-size:17px}
.short .rgCard.rgVote{width:calc(480px/var(--cz,1));min-width:calc(320px/var(--cz,1));max-width:calc((100*var(--vw) - 330px)/var(--cz,1))}.short .rgVote .rgText{padding-bottom:5px}.short .rgVote .rgText h2{font-size:30px}.short .rgPair .rgShot{display:block;aspect-ratio:16/5}.short .rgPair span small{display:none}.short .rgPair b{font-size:24px}.short .rgVote>.meter{margin-top:8px}
.short #roam .rgRows{padding-top:3px}.short .rgSay{max-width:calc((100*var(--vw) - 460px)/var(--cz,1))}/* What happens takes the place of the points for a moment, so that it stays off the buttons. */
.touch:is(.narrow,.short).saying .rgBoard .rgRows{display:none}
.touch.narrow:not(.short) .rgSay{max-width:calc((100*var(--vw) - 170px)/var(--cz,1))}.narrow:not(.short) .rgPair b{font-size:23px}.narrow:not(.short) .start>.rgShot{aspect-ratio:16/6}.narrow:not(.short) .sign h2{font-size:38px}
@keyframes rgIn{from{opacity:0;transform:translateY(-12px)}}
@media(prefers-reduced-motion:reduce){.rgCard,.rgCoin,#rgBig b,.rgSign,#rgMine,.rgPair button.won,.rgTask,#rgAim.task:not(.out) svg{animation:none}}
/* The board, and how its rows look: who has what all want, what the last game brought, candies on board. */
#rgBig{position:absolute;left:0;right:0;top:calc(36*var(--vh));z-index:1;transform:translateY(-50%);text-align:center;font:150px/1 B;font-variant-numeric:tabular-nums;text-shadow:0 4px 14px #0009;pointer-events:none;zoom:var(--hud,1)}#rgBig b{display:block;font:inherit;animation:rgNum .18s ease-out}#rgBig small{margin-top:14px;color:var(--hot-soft);font:700 22px/1.2 A;letter-spacing:0}.short #rgBig{font-size:90px}
#rgCover{position:absolute;inset:0;z-index:-1;background:#16202e;pointer-events:none}.counting :is(#pins,#rgHas,#rgAim,#marks){visibility:hidden}
@keyframes rgNum{from{scale:1.35}}
/* On a desktop each has its place, as in the Unreal version: the board at the left, questions at the right, signs across. --k: as large as the view allows. */
.desk .rgBoard:not(.wide){position:fixed;left:calc(24px/var(--hud,1));top:calc(var(--under,84px)/var(--hud,1))}.desk.roaming :is(.rgSay,.rgFar){margin-top:54px}
.desk .rgCard.ask{position:fixed;right:calc(24px/var(--hud,1));top:calc(30*var(--vh)/var(--hud,1));max-width:calc(100*var(--vw)/var(--hud,1) - 48px)}.desk .ask .words{white-space:nowrap}
.desk .rgCard.start{position:fixed;left:0;right:0;top:calc(13*var(--vh)/var(--hud,1));margin-inline:auto;display:grid;grid-template-columns:1fr 1fr;width:calc(960px*var(--k,1));height:calc(270px*var(--k,1));border-radius:calc(14px*var(--k,1))!important}
.desk .start .rgShot{aspect-ratio:auto;height:auto;min-height:0;margin:calc(10px*var(--k,1)) calc(10px*var(--k,1)) calc(14px*var(--k,1))}.desk .start .rgCount{display:none}.desk .start .words{display:flex;flex-direction:column;min-height:0;padding:calc(23px*var(--k,1)) calc(24px*var(--k,1)) calc(20px*var(--k,1)) calc(16px*var(--k,1))}
.desk .start .words>small{font-size:calc(18px*var(--k,1))}.desk .start h2{margin:calc(3px*var(--k,1)) 0 calc(8px*var(--k,1));font-size:calc(46px*var(--k,1));letter-spacing:1px}.desk .start p{font-size:calc(21px*var(--k,1))}.desk .start p+p{margin-top:auto;padding-top:calc(9px*var(--k,1));font-size:calc(17px*var(--k,1))}
.desk .rgCard.sign{position:fixed;left:0;right:0;top:calc(20*var(--vh)/var(--hud,1));margin-inline:auto;max-width:calc(100*var(--vw)/var(--hud,1) - 552px)}
.desk .rgCard.rgVote{position:fixed;left:0;right:0;top:calc(13*var(--vh)/var(--hud,1));margin-inline:auto;width:calc(826px*var(--k,1))}.desk .rgVote .rgText{padding-bottom:calc(18px*var(--k,1))}.desk .rgVote .rgText h2{font-size:calc(42px*var(--k,1))}.desk .rgVote .rgText small{font-size:calc(19px*var(--k,1))}
.desk .rgPair{gap:calc(26px*var(--k,1))}.desk .rgPair b{font-size:calc(30px*var(--k,1))}.desk .rgPair span small{font-size:calc(17px*var(--k,1))}.desk .rgVote>.meter{margin-top:calc(22px*var(--k,1))}
@keyframes rgWon{from{scale:1.02}to{scale:1.045}}
/* Whoever has the butter or the crown, for all the others; and for the one who has it. */
.rgCoin{flex:none;display:grid;place-items:center;width:50px;height:50px;margin:-4px 0;border:2.5px solid #fff0c2;border-radius:50%;box-sizing:border-box;background:#3a2410;color:#ffc24a;animation:rgPulse 1.26s ease-in-out infinite}.rgCoin svg{width:31px;height:31px}@keyframes rgPulse{50%{scale:1.05}}
#rgHas .rgSign,#rgMine{display:flex;align-items:center;gap:5px;box-sizing:border-box;border:2px solid var(--ink);background:#ffc24a;color:var(--ink);white-space:nowrap}
#rgHas .rgSign{position:absolute;left:0;bottom:0;height:46px;padding:0 12px 0 0;border-radius:14px;transform:translateX(-50%)}#rgHas .rgSign.new,#rgMine.new{animation:rgNew .7s ease-out}@keyframes rgNew{from{background:#fff3d2;scale:1.18}}
#rgHas b{display:block;font:700 19px/1.1 A}#rgHas small{font:700 12px/1.25 A;letter-spacing:0;color:inherit;font-variant-numeric:tabular-nums}#rgHas .tip{position:absolute;left:0;top:-1px;margin-left:-11px;border:11px solid transparent;border-top:12px solid #ffc24a;border-bottom:0}
#rgHas .rgWay{display:none;flex:none;place-items:center;width:28px;height:28px;margin-inline:6px 0;border-radius:50%;background:var(--ink);color:#ffc24a}#rgHas .rgWay svg{width:18px;height:18px;fill:currentColor;transform:rotate(var(--turn,0rad))}#rgHas.out .rgWay{display:grid}#rgHas.out .tip{display:none}#rgHas.out .rgSign{bottom:-23px;transform:none}#rgHas.out.right .rgSign{left:auto;right:0;padding-left:0}#rgHas.out.right .rgWay{order:1;margin-inline:0 -6px}
#rgMine{position:absolute;left:50%;top:24px;z-index:1;height:42px;padding:0 20px 0 0;border-radius:21px;transform:translateX(-50%);font:700 19px/1 A;pointer-events:none;zoom:var(--hud,1)}#rgMine .rgCoin{width:58px;height:58px;margin:-8px 0 -8px -11px}
:is(.touch,.short,.narrow,.duo) #rgMine{display:none}.short #rgHas .rgSign{height:36px}.short #rgHas b{font-size:15px}.short #rgHas small{font-size:11px}.short .rgCoin{width:38px;height:38px}.short .rgCoin svg{width:24px;height:24px}
.rgMenu{display:grid;gap:.5rem}
.rgMenu button{display:grid;grid-template-columns:6.5rem minmax(0,1fr);align-items:center;text-align:left;gap:0 .75rem;padding:0;overflow:hidden;min-height:3.75rem}
.rgMenu .rgShot{grid-row:1/3;aspect-ratio:auto;height:100%;min-height:3.75rem}.rgMenu button>b{align-self:end;font:1.25rem/1.1 B}.rgMenu button>span:last-child{align-self:start}
`
const el=(tag,name='',text)=>{const e=document.createElement(tag);if(name)e.className=name;if(text!==undefined)e.textContent=text;return e}
const ARROW='<svg viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg>'
// The butter is our own, the crown from Lucide (ISC), as in the Unreal version.
const THINGS={butter:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9.5 8 5.5h12.5L16 9.5z"/><path fill="currentColor" d="M3.5 9.5H16v6.5H3.5z"/><path d="M20.5 5.5V12L16 16M2 20h20"/></svg>',
 crown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/></svg>'}
export function shot(kind){
 const box=el('span','rgShot'),image=new Image();image.alt='';image.decoding='async';image.src=globalThis.boot?.card('game-'+kind)??'';box.append(image);return box
}
// `how(what)`: the key for 'yes', 'no', 'left' or 'right' as text for symbols(), or a key of the keyboard as {key}, or nothing.
// How far down a trial's own signs reach.
const signsLow=()=>Math.round(['trial','trialNote','trialMedal'].reduce((low,id)=>{const e=document.getElementById(id);return e?.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'?max(low,e.getBoundingClientRect().bottom):low},0))
export function createRoamHud({how}){
 document.head.append(Object.assign(el('style'),{textContent:CSS}))
 const root=el('div'),board=el('div','rgBoard pc list'),card=el('div','rgCard'),say=el('div','rgSay news pc'),task=el('div','rgTask pc lab'),taskStub=el('span','stub'),taskTop=el('b'),taskValue=el('span'),taskDots=el('span','dots'),taskLine=el('b'),weigh=el('div','rgWeigh'),weighBar=el('i'),weighText=el('span'),taskDo=el('button','tab'),farBox=el('div','rgFar pc lab'),farStub=el('span','stub'),farTitle=el('b'),farLine=el('small'),hops=el('div'),hopRows=el('ol'),aim=el('div'),has=el('div'),hasSign=el('div','rgSign'),hasWay=el('span','rgWay'),hasCoin=el('span','rgCoin'),hasName=el('b'),hasText=el('small'),mine=el('div'),mineCoin=el('span','rgCoin'),mineText=el('span'),cover=el('div'),bigBox=el('div'),bigNumber=el('b'),bigLine=el('small','','The others are hiding')
 root.id='roam';aim.id='rgAim';has.id='rgHas';{const words=el('div');words.append(hasName,hasText);hasWay.innerHTML=ARROW;hasSign.append(hasWay,hasCoin,words);has.append(hasSign,el('i','tip'))}mine.id='rgMine';mine.append(mineCoin,mineText);mine.setAttribute('role','status');cover.id='rgCover';bigBox.id='rgBig';bigBox.append(bigNumber,bigLine);bigBox.setAttribute('aria-hidden','true');say.setAttribute('role','status');aim.setAttribute('aria-hidden','true');has.setAttribute('aria-hidden','true')
 aim.innerHTML=ARROW+'<b></b>'
 const head=el('div','rgTop'),name=el('div'),title=el('b'),under=el('small'),time=el('span','rgTime'),now=el('p','rgNow'),rows=el('ol','rgRows'),keys=el('div','tab'),boardStub=el('span','stub'),boardWords=el('div','words'),crew=el('div','pc list'),crewHead=el('div','rgHead'),crewName=el('b'),crewTime=el('span'),crewRows=el('ol','rgRows')
 name.append(title,under);head.append(name,time);stub(boardStub,'dare');boardWords.append(head,rows,now,keys);board.append(boardStub,boardWords)
 let keyed='',tasked='',doIt=()=>{}
 crew.id='rgCrew';task.id='rgTask';task.setAttribute('role','status');crew.hidden=keys.hidden=true;crewHead.append(crewName,crewTime);crew.append(crewHead,crewRows)
 {const words=el('div','words'),line=el('div','rgLine'),right=el('span'),meter=el('div','meter');right.append(taskValue,taskDots);line.append(taskTop,right);meter.append(weighBar);weigh.append(meter,weighText);words.append(line,taskLine,weigh,taskDo);task.append(taskStub,words)}
 {const words=el('div','words');words.append(farTitle,farLine);farBox.append(farStub,words)}
 hops.id='rgHop';hops.className='pc list';{const top=el('div','rgHead');top.dataset.tint='butter';top.append(el('b','','The Victory Hop'));hops.append(top,hopRows)}root.append(farBox,board,card,task,say)
 const pins=document.getElementById('pins');pins.before(cover,aim,has,crew,hops);document.getElementById('challenge').before(root,bigBox,mine)
 // How far down the board or the card in the middle reaches: the golden sign stays below it.
 let low=0,wide=0
 new ResizeObserver(()=>{const b=root.getBoundingClientRect();low=b.bottom;wide=b.width/2+90}).observe(root)
 const text=(e,t)=>{if(e.textContent!==t)e.textContent=t}
 let key='',sunk=0,sayUntil=0,clock=null,bar=null,shown=false
 for(const e of [root,farBox,hops,board,card,task,say,aim,has,mine,cover,bigBox])e.hidden=true
 // Where the name of the map ends: the board stands below it.
 const plate=document.querySelector('.tl');new ResizeObserver(()=>{const b=plate.getBoundingClientRect();if(b.height)document.body.style.setProperty('--under',Math.round(b.bottom+12)+'px')}).observe(plate)
 let desk=false,base='',hadPrize='',hadMine='',numbered='',leftSide=false
 const hint=what=>{const k=how(what);if(!k)return '';const s=el('span','rgKey');s.append(typeof k==='string'?symbols(k):el('kbd','',k.key));return s}
 const press=(b,run)=>{b.type='button';b.tabIndex=-1;b.onpointerdown=e=>e.stopPropagation();b.onclick=e=>{e.preventDefault();b.blur();run()};return b}
 // Two buttons, or the one that is left.
 function pair(no,yes,run){
   const box=el('div','tab'),one=(words,key)=>{const b=press(el('button'),()=>run(key==='yes'));b.append(hint(key),words);box.append(b)}
   if(yes)one(yes,'yes');if(no)one(no,'no');return box
 }
 // A list like the best times: [place, name, tag, points, whether it is this driver, how it looks: {tone, dots, gain, hot, value}].
 function fill(list,items){
   const flat=JSON.stringify(items);if(list.dataset.flat===flat)return
   list.dataset.flat=flat
   list.replaceChildren(...items.map(([place,who,tag,points,mine,look])=>{
     const li=el('li',(mine?'mine':'')+(look?.hot?' hot':'')+(place===''?' plain':'')),dot=String(place).startsWith('#'),i=el('i',dot?'dot':'',dot?'':place),em=el('em',look?.dots?'dots':look?.gain?'gain':look?.tone??'',tag||look?.gain||'');if(dot)i.style.background=place
     if(look?.dots)em.append(...Array.from({length:look.dots},()=>el('u')));if(place!=='')li.append(i);li.append(el('b','',who),em,el('span',look?.value??'',points));return li}))
 }
 // Whether each thing has its desktop place, and how large the cards across may be.
 function measure(){
   const {classList:c}=document.body,is=!c.contains('touch')&&!c.contains('short')&&!c.contains('narrow')&&!c.contains('duo')
   if(is!==desk)c.toggle('desk',desk=is)
   if(!desk||card.hidden)return
   if(card.classList.contains('ask')){
     // Below the list of the Victory Hop, which stands at the same side.
     const c=card.getBoundingClientRect(),low=max(0,...[hops,farBox].map(e=>e.getClientRects()[0]).filter(b=>b&&b.right>c.left).map(b=>b.bottom)),hud=card.currentCSSZoom||1;card.style.top=low+10>innerHeight*.3?(low+10)/hud+'px':'';return
   }
   card.style.top=''
   const {clientWidth:w,clientHeight:h}=document.documentElement,hud=card.currentCSSZoom||1,k=card.classList.contains('rgVote')?min(hud,w*.94/850,h*.62/440):min(hud,w*.94/960,h*.44/270)
   const size=(k/hud).toFixed(3);if(card.dataset.k!==size){card.dataset.k=size;card.style.setProperty('--k',size)}
 }
 const api={
   // The board while a game runs, or null.
   board(b){
     board.hidden=!b;if(!b)return
     board.classList.toggle('wide',!!b.wide);board.classList.toggle('lab',!!b.wide)
     // Buttons below it, as [words, key, run, the main one].
     const id=JSON.stringify((b.keys??[]).map(([t,k])=>[t,how(k)]))
     if(id!==keyed){keyed=id;keys.hidden=!b.keys?.length;keys.replaceChildren(...(b.keys??[]).map(([t,k,run])=>{const e=press(el('button'),run);e.append(hint(k),t);return e}))}
     text(title,b.title);text(under,b.under);under.hidden=!b.under;text(now,b.now);now.hidden=!b.now
     text(time,b.time);time.classList.toggle('last',!!b.last);fill(rows,b.rows)
   },
   // One card at a time: {key, kind: sign, invite, vote or again, ...}. It is built anew when its key changes; `left` and `of` move its bar or its count.
   // Who is on the same trial or dare.
   together(t){
     crew.hidden=!t;if(!t)return
     text(crewName,t.title);text(crewTime,t.time);crewHead.dataset.tint=t.dare?'mint':'tomato';fill(crewRows,t.rows)
   },
   card(c){
     const id=c?JSON.stringify([c.key,how('yes'),desk]):'',stem=c?JSON.stringify(c.key.slice(0,2)):''
     if(id!==key){
       key=id;clock=bar=null;card.hidden=!c
       if(c){
         const ended=!c.pair&&!c.ask&&!c.counts,lab=ended||c.ask&&!c.shot;card.className='rgCard'+(c.pair?' rgVote':' pc'+(c.ask?' ask':c.counts?' start':' sign'))+(lab?' lab':'')+(c.stage?' stage':'');card.style.animation='none';void card.offsetWidth;if(stem!==base)card.style.animation=''
         const body=el('div',c.pair?'rgText':'words'),parts=[]
         if(lab){const end=el('span','stub');stub(end,c.icon??(c.win||c.ask?'crown':'flag'),c.icon?undefined:c.win?'butter':'tomato');parts.push(end)}
         if(c.shot){const s=shot(c.shot);parts.push(s)}
         if(c.counts){clock=el('b','rgCount');parts.push(clock)}
         if(c.small&&!c.pair&&!ended)body.append(el('small','',c.small))
         body.append(el('h2','',c.title));if(c.small&&c.pair)body.append(el('small','',c.small))
         for(const line of c.lines??[])if(line)body.append(el('p','',line))
         if(c.rows){const l=el('ol','rgRows');fill(l,c.rows);body.append(l)}
         const meter=()=>{const l=el('div','meter');bar=el('i');l.append(bar);return l}
         if(c.ask){if(c.of)body.append(meter());body.append(pair(...c.ask))}
         parts.push(body)
         if(c.pair){
           const box=el('div','rgPair')
           c.pair.forEach((p,i)=>{
             const b=press(el('button','pc '+p.state),()=>c.vote(i)),span=el('span'),line=el('b','',p.title);span.append(line,el('small','',p.short));if(p.open){const k=hint(i?'right':'left');if(k)span.append(k)}
             const photo=shot(p.kind),all=el('span','rgFor');all.append(...p.who.map(([t,color,n])=>{const d=el('u',t==='You'?'you':'',t);d.style.background=color;d.title=n;return d}));photo.append(all);b.append(photo,span);box.append(b)
           });parts.push(box)
         }
         if(c.of&&!c.ask)parts.push(meter())
         card.replaceChildren(...parts)
       }
       base=stem
     }
     if(!c)return
     if(clock)text(clock,String(max(1,ceil(c.left))))
     if(bar)bar.classList.toggle('late',c.left<(c.pair?3:c.of/4))
     if(bar)bar.style.transform='scaleX('+max(0,min(1,c.left/c.of)).toFixed(3)+')'
   },
   // The Victory Hop: what was just jumped, {title, line, good}, and the board, both or nothing.
   hop(n,list){
     farBox.hidden=!n;if(n){text(farTitle,n.title);text(farLine,n.line);farLine.hidden=!n.line;farBox.classList.toggle('good',!!n.good);stub(farStub,'jump',n.good?'mint':'butter')}
     hops.hidden=!list;if(!list)return
     const flat=JSON.stringify(list);if(flat===hopRows.dataset.flat)return
     hopRows.dataset.flat=flat;hopRows.replaceChildren(...list.map((r,n)=>{
       if(r.head){const li=el('li','head');li.append(el('b','',r.head));if(!n)li.append(el('i','','Jump'),el('i','','Stop'));return li}
       const [who,color,jump,stop,mine,lead,near]=r,li=el('li',mine?'mine':''),dot=el('u');dot.style.background=color;li.append(dot,el('em','',who),el('i',lead?'top':'',jump),el('i',near?'top':'',stop));return li}))
   },
   // What comes next at a job: {title, value, line, button: 1 hook on, -1 unhook, run}, or null.
   task(t){
     task.hidden=!t||!board.hidden||!card.hidden;if(task.hidden)return
     stub(taskStub,{weigh:'scale',toast:'toast',reveal:'dome',grater:'gate',hop:'jump'}[t.job]??'chest');text(taskTop,t.title);text(taskValue,t.value??'');dots(taskDots,t.step??0,t.steps??0);text(taskLine,t.line)
     // How full the scale is: green when it is right, red when it is too much.
     weigh.hidden=!t.want;if(t.want){const much=t.what==='scaleLess'||t.have>t.want+15;weigh.classList.toggle('much',much);weigh.classList.toggle('good',!much&&t.what==='scaleWait');weighBar.style.transform='scaleX('+max(0,min(1,t.have/t.want)).toFixed(3)+')';text(weighText,t.have+' of '+t.want+' g')}
     taskDo.hidden=!t.button||t.button>0&&how('hook1')===null&&document.body.classList.contains('touch')
     const id=t.button+JSON.stringify(how('hook'+t.button)??'');if(t.button&&id!==tasked){tasked=id;press(taskDo,()=>doIt());taskDo.replaceChildren(hint('hook'+t.button),t.button>0?'Hook on':'Unhook')}
     doIt=t.run
   },
   say(t,tone='',seconds=2){say.textContent=t;say.dataset.tone=tone;say.hidden=false;sayUntil=performance.now()+seconds*1000},
   // A number large over everything, as three, two, one. `hides`: nothing else of the picture is seen.
   big(t,hides=false){
     cover.hidden=bigLine.hidden=!hides;document.body.classList.toggle('counting',hides);bigBox.hidden=!t
     if(!t){numbered='';return}
     if(t===numbered)return
     numbered=t;const b=el('b','',t);bigBox.firstChild.replaceWith(b)
     // Under the card of a game, if that is up.
     const under=desk&&card.classList.contains('start')&&!card.hidden,hud=bigBox.currentCSSZoom||1;bigBox.style.top=under?(card.getBoundingClientRect().bottom+74*hud)/hud+'px':'';bigBox.style.fontSize=under?'104px':''
   },
   // `at` in the picture from -1 to 1, {x, y, behind, far}; `prize` the same with who has which thing. `own`: this player has it.
   point(at,prize,width,height,own){
     aim.hidden=!at;mine.hidden=!own
     if(own){if(own!==hadMine){mineCoin.innerHTML=THINGS[own];text(mineText,'You have the '+own+'!');mine.classList.remove('new');void mine.offsetWidth;mine.classList.add('new')}mine.style.top=desk&&!card.hidden&&!card.classList.contains('ask')?card.getBoundingClientRect().bottom/(mine.currentCSSZoom||1)+12+'px':''}
     hadMine=own??''
     const side=min(70,width*.09),box=t=>({l:side,r:side,t,b:height*(height<480?.52:.37)})
     if(at){
       const spot=edge(at.x,at.y,at.behind,width,height,box(task.hidden?min(desk?190:210,height*(desk?.3:.42)):min(low+72,height*.62)))
       // Where a car already has a name or the golden sign, no arrow is needed.
       if(at.named&&!spot.out||prize&&at.holder)aim.hidden=true
       // On the spot the arrow hangs over what it means, never on it.
       aim.classList.toggle('task',!!at.task);aim.classList.toggle('out',spot.out);aim.style.transform='translate('+spot.x.toFixed(1)+'px,'+(spot.y-(spot.out?0:46)).toFixed(1)+'px)';aim.style.setProperty('--turn',(spot.out?spot.turn:PI).toFixed(2)+'rad')
       text(aim.lastElementChild,distanceText(at.far))
     }
     has.hidden=!prize
     if(prize){
       const who=prize.name+prize.thing;if(who!==hadPrize){hasCoin.innerHTML=THINGS[prize.thing];text(hasName,prize.name);hasSign.classList.remove('new');void hasSign.offsetWidth;hasSign.classList.add('new')}hadPrize=who
       text(hasText,'has the '+prize.thing+' '+distanceText(prize.far))
       const seen=!prize.behind&&Math.abs(prize.x)<=1&&prize.y>=-1&&prize.y<=1.6,half=hasSign.offsetWidth/2;let x,y
       has.classList.toggle('out',!seen)
       if(seen){
         const at=(prize.x+1)*width/2;x=max(half+4,min(width-half-4,at));y=max(Math.abs(x-width/2)<wide?low+56:84,(1-prize.y)*height/2-9)
         has.lastElementChild.style.transform='translateX('+max(14-half,min(half-14,at-x)).toFixed(1)+'px)'
       }else{
         // Straight behind it keeps its side until they are clearly on the other one.
         const spot=edge(prize.x,prize.y,prize.behind,width,height,box(min(190,height*.3)));if(Math.abs(spot.x-width/2)>60)leftSide=spot.x<width/2
         x=leftSide?14:width-14;y=spot.y;has.style.setProperty('--turn',spot.turn.toFixed(2)+'rad')
         // Not over the board.
         if(leftSide&&!board.hidden){const b=board.getBoundingClientRect();if(b.left<hasSign.offsetWidth&&y-23<b.bottom+6&&y+23>b.top-6)y=b.bottom+33}
       }
       has.classList.toggle('right',!seen&&!leftSide);has.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
     }else hadPrize=''
   },
   show(on){
     measure()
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
     if(!on){aim.hidden=has.hidden=mine.hidden=true;api.big(null)}
   }}
 return api
}
