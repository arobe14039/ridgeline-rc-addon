// The cards shown while driving: cream printed labels like the packages on the Kitchen's shelves, as in the Unreal version
// (ridgeline-unreal: Ui/RidgeCard, scripts/look/card-icons.cjs). What tells or asks something is paper; what only measures
// (speed, key hints, pins, names) stays dark glass. No thin orange frames, no letter-spaced capitals, no dots between facts.
// Classes: pc (the sheet), lab (a colored end with a drawing, then the words), list (a colored head, then rows), tab (the buttons, on
// a dark tab over the lower edge), facts, dots, bar, news (one line, with a sign when it is good or bad).
const K='#2b1a10'
const ICONS={
 scale:'<circle cx="48" cy="9" r="5"/><path fill="#db4530" d="M24 90 L30 70 H66 L72 90 Z"/><circle cx="48" cy="45" r="31" fill="#db4530"/><path stroke="none" d="M70 24 A31 31 0 0 1 66 70 A34 34 0 0 0 70 24" fill="#a92d1f"/><circle cx="48" cy="45" r="22" fill="#fff4df"/><path stroke-width="3.5" d="M48 28v5M65 45h-5M31 45h5M60 33l-3 3M36 33l3 3"/><path stroke="#db4530" stroke-width="5" d="M48 46 L59 53"/><circle cx="48" cy="46" r="3.5" fill="#2b1a10" stroke="none"/>',
 chest:'<path fill="#23877a" d="M31 8 H65 V52 H31 Z"/><path stroke-width="3" d="M42.3 9V50M53.7 9V50"/><circle cx="48" cy="21" r="7" fill="none" stroke="#2b1a10" stroke-width="9"/><circle cx="48" cy="21" r="7" stroke="#f0b23e" stroke-width="4"/><path fill="#c98546" d="M8 48 H88 V58 H8 Z"/><path fill="#23877a" d="M12 58 H84 V88 H12 Z"/><path stroke="none" d="M14 79 H82 V86 H14 Z" fill="#17635a"/><path stroke-width="3.5" d="M36 58V88M60 58V88"/><path stroke-width="3" fill="#fff4df" d="M17 65h14v9H17zM41 65h14v9H41zM65 65h14v9H65z"/>',
 toast:'<path fill="#e6a860" d="M31 34 C24 32 24 10 48 10 C72 10 72 32 65 34 V52 H31 Z"/><path fill="#ffd978" stroke="none" d="M37 31 C32 28 33 16 48 16 C63 16 64 28 59 31 V50 H37 Z"/><path fill="#dfe5e6" d="M13 58 C13 48 18 46 26 46 H70 C78 46 83 48 83 58 V84 H13 Z"/><path stroke="none" d="M15.3 72 H80.7 V82 H15.3 Z" fill="#a9b6ba"/><path stroke-width="5" d="M28 46 H68"/><path fill="#db4530" d="M80 58 h11 v9 h-11z"/><path stroke="#fff4df" stroke-width="4" d="M24 56 H52"/><path d="M22 84v5M74 84v5"/>',
 dome:'<path fill="#ffd978" stroke="none" d="M18 64 L8 84 H88 L78 64 Z"/><circle cx="48" cy="14" r="6" fill="#f0b23e"/><path fill="#dfe5e6" d="M12 58 C12 34 28 20 48 20 C68 20 84 34 84 58 Z"/><path stroke="none" d="M62 24.5 C74 30 81.7 42 81.7 56 H68 C69 42 67 32 62 24.5" fill="#a9b6ba"/><path stroke="#fff" stroke-width="5" d="M24 49 C25 40 31 33 38 30"/><path fill="#dfe5e6" d="M7 58 H89 V65 H7 Z"/><path fill="#23877a" d="M10 84 H86 L80 91 H16 Z"/>',
 gate:'<path fill="#f0b23e" d="M26 88 V74 L62 62 L72 74 V88 Z"/><circle cx="42" cy="81" r="3.5" fill="#ffd978" stroke-width="3"/><path fill="#c98546" d="M9 14 H21 V88 H9 Z M75 14 H87 V88 H75 Z"/><path fill="#dfe5e6" d="M21 10 H75 V58 H21 Z"/><path stroke="none" d="M23.3 46 H72.7 V55.7 H23.3 Z" fill="#a9b6ba"/><path stroke-width="5" d="M32 21h1M48 21h1M64 21h1M40 31h1M56 31h1M32 41h1M48 41h1M64 41h1"/><path fill="#db4530" d="M5 7 H91 V16 H5 Z"/>',
 jump:'<path fill="#c98546" d="M5 89 L44 89 L44 70 C32 74 18 84 5 89 Z"/><path stroke="none" d="M41.7 73.5 V86.7 H24 C30 82 36 77 41.7 73.5" fill="#a5672f"/><path fill="#f0b23e" d="M58 82 H90 V89 H58 Z"/><g transform="rotate(-17 52 40)"><path fill="#db4530" d="M20 38 H34 L41 22 H60 L67 37 L84 41 V54 H20 Z"/><path stroke="none" d="M22.3 46 H81.7 V51.7 H22.3 Z" fill="#a92d1f"/><path fill="#fff4df" stroke-width="3.5" d="M44 28 H57 L62 37 H40 Z"/><circle cx="32" cy="56" r="12" fill="#3b2a20"/><circle cx="32" cy="56" r="4.32" fill="#fff4df" stroke="none"/><circle cx="72" cy="56" r="12" fill="#3b2a20"/><circle cx="72" cy="56" r="4.32" fill="#fff4df" stroke="none"/></g>',
 lap:'<path fill="#fff4df" d="M22 14 C36 6 50 24 84 12 V52 C52 64 38 46 22 54 Z"/><g stroke="none" fill="#2b1a10"><path d="M22 14 C27 11.5 32 11.6 37 12.6 V25 C32 24 27 24.5 22 27Z M53 16.3 C58 17.3 63 17.4 69 16.3 V29 C63 30.2 58 30.1 53 29.200Z M37 25 C42 26 47 28 53 29.2 V42 C47 41 42 39 37 38.400Z M69 29 C74 28 79 27 84 25 V38.5 C79 40.5 74 41.8 69 42.400Z M22 40.5 C27 38.2 32 37.8 37 38.4 V50.5 C32 50.3 27 51.5 22 54Z M53 42 C58 42.9 63 43 69 42.4 V55.3 C63 56 58 55.8 53 54.800Z"/></g><path d="M22 14 C36 6 50 24 84 12 V52 C52 64 38 46 22 54 Z"/><path stroke-width="12" d="M18 12 V88"/><path stroke="#f0b23e" stroke-width="4.5" d="M18 12 V88"/>',
 rocks:'<path fill="#23877a" d="M4 88 L20 66 L34 72 L54 50 L74 60 L92 88 Z"/><path stroke="none" d="M54 53 L72 61.5 L87.5 85.7 H60 Z" fill="#17635a"/><g transform="rotate(-24 44 40)"><path fill="#db4530" d="M16 36 H30 L36 20 H56 L62 35 L80 38 V51 H16 Z"/><path stroke="none" d="M18.3 43 H77.7 V48.7 H18.3 Z" fill="#a92d1f"/><path fill="#fff4df" stroke-width="3.5" d="M39 26 H53 L57.5 35 H35.5 Z"/><circle cx="28" cy="53" r="13" fill="#3b2a20"/><circle cx="28" cy="53" r="4.68" fill="#fff4df" stroke="none"/><circle cx="68" cy="53" r="13" fill="#3b2a20"/><circle cx="68" cy="53" r="4.68" fill="#fff4df" stroke="none"/></g>',
 ring:'<ellipse cx="56" cy="48" rx="23" ry="36" stroke-width="15"/><ellipse cx="56" cy="48" rx="23" ry="36" stroke="#f0b23e" stroke-width="7"/><g transform="rotate(-10 46 50)"><path fill="#23877a" d="M14 34 L24 32 L30 44 H18 Z"/><path fill="#db4530" d="M12 44 H62 C74 44 82 48 82 52 C82 57 74 60 62 60 H30 C20 60 12 54 12 44 Z"/><path fill="#fff4df" d="M36 52 H56 L44 72 H33 Z"/><path fill="#dfe5e6" stroke-width="3.5" d="M52 44 C54 37 64 37 67 44.5 Z"/><path d="M85 40 V64"/></g>',
 dare:'<path stroke-width="9" d="M48 9 V18 M72 23 L77 18"/><path stroke-width="8" d="M39 8 H57"/><circle cx="48" cy="54" r="35" fill="#23877a"/><path stroke="none" d="M73 31 A33 33 0 0 1 48 87 A36 36 0 0 0 73 31" fill="#17635a"/><circle cx="48" cy="54" r="25" fill="#fff4df"/><path fill="#db4530" stroke="none" d="M48 54 V33 A21 21 0 0 1 67 63 Z"/><path stroke-width="3.5" d="M48 33v4M69 54h-4M48 75v-4M27 54h4"/><path d="M48 54 L60 42"/><circle cx="48" cy="54" r="4" fill="#2b1a10" stroke="none"/>',
}
const LINE=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="'+K+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'
// The crown from Lucide (ISC). The medals are coins with the game's two peaks.
const MARKS={crown:'<path fill="'+K+'" d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
 flag:'<path fill="'+K+'" d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22V3"/>'}
const COINS={bronze:['#c98a52','#d89a62','#6e3f1c','#f3c79c'],silver:['#c3ccd4','#d5dce2','#5d6873','#ffffff'],gold:['#f6bd3c','#ffcf5c','#7d5310','#fff0bd'],platinum:['#9fe3f1','#baf0fa','#2b6f80','#ffffff']}
const coin=([face,rim,dark,light])=>'<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="45" fill="'+dark+'"/><circle cx="48" cy="48" r="41" fill="'+rim+'"/><circle cx="48" cy="48" r="33" fill="'+dark+'"/><circle cx="48" cy="49" r="32" fill="'+face+'"/><path d="M21 63 L41 31 L50.5 46 L56 38 L75 63 H64 L56.5 52 L49 63 H39 L45 53.5 L41 47 L31.5 63 Z" fill="'+dark+'"/><path d="M13 38 A36.5 36.5 0 0 1 38 13" fill="none" stroke="'+light+'" stroke-width="4" stroke-linecap="round"/></svg>'
export const drawing=name=>COINS[name]?coin(COINS[name]):MARKS[name]?LINE(MARKS[name]):'<svg viewBox="0 0 96 96" fill="none" stroke="'+K+'" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[name]+'</svg>'
// What a color says: butter jobs and offroad, tomato laps and small games, blue planes, mint dares and good news.
const TINT={rocks:'butter',ring:'blue',lap:'tomato',flag:'tomato',dare:'mint',bronze:'pine',silver:'pine',gold:'pine',platinum:'pine'}
export function stub(box,name,tint=TINT[name]??'butter'){
 const now=name+tint;if(box.dataset.is===now)return
 box.dataset.is=now;box.dataset.tint=tint;box.innerHTML=drawing(name)
}
const el=(tag,name,text='')=>{const e=document.createElement(tag);e.className=name;e.textContent=text;return e}
// Facts side by side, a thin line between them.
export function facts(box,list){
 const now=JSON.stringify(list);if(box.dataset.is===now)return
 box.dataset.is=now;box.replaceChildren(...list.map(t=>el('span','',t)))
}
// How far along: done, now, still to come.
export function dots(box,at,of){
 const now=at+'/'+of;if(box.dataset.is===now)return
 box.dataset.is=now;box.replaceChildren(...Array.from({length:of},(_,i)=>el('i',i+1<at?'done':i+1===at?'now':'')))
}
const url=svg=>'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
const RAYS=url('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" preserveAspectRatio="xMidYMid slice"><g fill="#fff" fill-opacity=".3">'+Array.from({length:14},(_,i)=>{
 const a=i*Math.PI/7,at=x=>(128+260*Math.cos(x)).toFixed(0)+' '+(128+260*Math.sin(x)).toFixed(0);return '<path d="M128 128L'+at(a)+'L'+at(a+Math.PI/14)+'Z"/>'}).join('')+'</g></svg>')
const sign=d=>url('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="'+K+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>')
const TEETH='radial-gradient(circle at 50% 50%,#fff4df 1.7px,#fff4df00 2.1px) center/4px 8px repeat-y'
const CSS=`
:root{--paper:#fff4df;--brown:#2b1a10;--soft:#755a44;--faint:#2b1a1021;--red:#b8371f;--green:#1b7443;--butter:#f5b93f;--tomato:#e2533a;--blue:#7cc4dc;--mint:#7cc79b;--pine:#1f6a5e}
.short{--cz:.8}.touch.narrow:not(.short){--cz:.82}.duo{--cz:.8}
[data-tint=butter]{--tint:var(--butter)}[data-tint=tomato]{--tint:var(--tomato)}[data-tint=blue]{--tint:var(--blue)}[data-tint=mint]{--tint:var(--mint)}[data-tint=pine]{--tint:var(--pine)}
.pc{box-sizing:border-box;border:0!important;border-radius:10px!important;background:var(--paper)!important;color:var(--brown);box-shadow:inset 0 -4px #c99a5e,0 4px 14px 3px #1a0d0559;text-align:left;text-shadow:none}
.pc[hidden]{display:none!important}
.pc.lab{display:grid;grid-template-columns:var(--st,92px) minmax(0,1fr)}
.stub{position:relative;display:grid;place-items:center;min-height:0;border-radius:10px 0 0 10px;background:${RAYS} center/cover,var(--tint,var(--butter));box-shadow:inset 0 -4px #0000006b}
.stub svg{display:block;width:calc(var(--st,92px)*.88 - 10px);height:auto;max-height:calc(100% - 14px);margin-bottom:4px}
.stub:after{content:'';position:absolute;right:-2px;top:6px;bottom:8px;width:4px;background:${TEETH}}
.words{min-width:0;display:grid;align-content:start;padding:11px 20px 15px}
.words>*{min-width:0}.pc strong,.pc h2{display:block;margin:0;font:32px/1.1 B;letter-spacing:0;text-transform:none;color:var(--brown);overflow-wrap:anywhere}
.pc small{display:block;font:700 15px/1.25 A;letter-spacing:0;text-transform:none;color:var(--soft)}
.facts{display:flex!important;flex-wrap:wrap;row-gap:2px;font:700 15px/1.25 A!important;letter-spacing:0!important;color:var(--soft)!important;font-variant-numeric:tabular-nums}
.facts span{white-space:nowrap}.facts span+span{margin-left:10px;padding-left:10px;border-left:2px solid #2b1a1038}
.dots{display:inline-flex;gap:5px}.dots i{width:13px;height:13px;box-sizing:border-box;border-radius:50%;border:2px solid #2b1a1059}.dots i.done{border:0;background:var(--green)}.dots i.now{border:2.5px solid var(--brown);background:var(--butter)}
.meter{height:6px;border-radius:3px;background:var(--faint);overflow:hidden}.meter i{display:block;height:100%;border-radius:3px;background:var(--butter);transform-origin:left}.meter i.late{background:var(--red)}
/* The buttons hang over the lower edge. */
.tab{position:relative;z-index:1;justify-self:end;display:flex;align-items:center;gap:20px;width:max-content;max-width:100%;min-height:38px;box-sizing:border-box;margin:8px 0 -32px;padding:0 12px;border:2px solid var(--paper);border-radius:9px;background:var(--brown);color:#fff;font:700 16px/1 A;white-space:nowrap}
.tab[hidden]{display:none}button.tab,.tab button{pointer-events:auto;cursor:pointer;touch-action:manipulation}
button.tab{gap:7px}.tab button{display:inline-flex!important;align-items:center;gap:7px;min-height:34px;margin:0;padding:0!important;border:0!important;border-radius:0!important;background:none!important;color:#fff!important;font:700 16px/1 A!important}
@media(hover:hover){.tab button:hover,button.tab:hover{color:var(--hot-soft)!important}}
.touch:not(.controller) .tab{min-height:calc(46px/var(--cz,1));margin-bottom:calc(-13px - 23px/var(--cz,1));gap:0;padding:0;font-size:calc(15px/var(--cz,1))}.touch:not(.controller) .tab button,.touch:not(.controller) button.tab{justify-content:center;min-height:calc(44px/var(--cz,1));min-width:calc(64px/var(--cz,1));padding:0 14px!important;font-size:calc(15px/var(--cz,1))!important}.touch:not(.controller) .tab button+button{border-left:2px solid #ffffff2e!important}
.pc:has(.tab:not([hidden])){margin-bottom:20px}
.news{display:flex;align-items:center;min-height:40px;padding:5px 16px 9px!important;font:700 17px/1.2 A!important;color:var(--brown)!important}
.news:is([data-tone=good],[data-tone=bad]){position:relative;padding-left:56px!important}
.news:is([data-tone=good],[data-tone=bad]):before{content:'';position:absolute;left:0;top:0;bottom:0;width:40px;border-radius:10px 0 0 10px;background:${sign('M4 12.500 9.500 18 20 6.500')} center 45%/22px no-repeat,${RAYS} center/cover,var(--mint);box-shadow:inset 0 -4px #0000006b}
.news[data-tone=bad]:before{background:${sign('M5.500 5.500l13 13M18.500 5.500l-13 13')} center 45%/20px no-repeat,${RAYS} center/cover,var(--tomato)}
.news:is([data-tone=good],[data-tone=bad]):after{content:'';position:absolute;left:38px;top:4px;bottom:6px;width:4px;background:${TEETH}}
`
// Tests read this file without a page.
if(globalThis.document)document.head.append(Object.assign(document.createElement('style'),{textContent:CSS}))
