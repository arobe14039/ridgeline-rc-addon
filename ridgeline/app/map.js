// The map: small and round at the lower right, turned the way the player looks, and large over the middle of the view after the View
// button (M on a keyboard, a tap on a phone). Both show the same: who drives where, what there is to do, and on a run the
// checkpoints. Driving goes on under it. From ridgeline-unreal: Ui/SRidgeMap.cpp; the pictures are from scripts/look/map/draw.py there.
import {distanceText} from './units.js'
import {symbols} from './pad.js'
import {tintOf} from './talk.js'
const {min,max,abs,hypot,sin,cos,atan2,exp,PI,ceil}=Math
// Metres, x right and z down. above: shown while the vehicle is higher than this, the lowest first.
const SHEETS={
 1:{x:-178,z:-200,w:550,h:383.96875,name:'Kitchen',levels:[[-999,'Under the floor','kitchen-under'],[-30.5,'The floor','kitchen-floor'],[-5,'Counters and table','kitchen-counters'],[34,'Under the ceiling','kitchen-high']]},
 3:{x:-80,z:-80,w:326,h:289.93625,name:'Proving Ground',levels:[[-999,'','proving-floor']]}}
// From the middle to the rim, standing and at full speed. Every sign that stands on the screen is on it too. STOREY: from this far up or down a mark says so.
const NEAR=78,WIDE=120,STOREY=6
const INK='#1a0d05',RIM='#fff6e6',PAPER='#fff4df',CRUST='#cfa673',PRINT='#2b1a10',FAINT='#755a44',DARK='#0c1218',TARGET='#5cf08a',HOT='#ff702b'
const PLACES={race:[HOT,'flag','Time trial'],offroad:['#ffc24a','peak','Offroad trial'],ring:['#7fdcff','plane','Ring trial'],job:['#ffe08a','box','Kitchen job'],dare:['#99f7ab','flag','Dare']}
const ARROW=new Path2D('M12 3l8 9h-5v9H9v-9H4z')
const CSS=`
#map{width:min(184px*var(--hud,1),25*var(--vh));height:min(184px*var(--hud,1),25*var(--vh));box-sizing:border-box;border:0;padding:0;background:none;box-shadow:none;border-radius:50%;pointer-events:auto;cursor:pointer}
#map[hidden],#mapKey[hidden],#mapSheet[hidden]{display:none}#map canvas{display:block;width:100%;height:100%}
#mapKey{position:absolute;left:5%;bottom:3%;display:grid;place-items:center;min-width:28px;height:28px;padding:0 2px;border-radius:14px;background:#0c1218e6;font:700 13px/1 A;zoom:var(--hud,1)}#mapKey .gl{display:inline-grid}#mapKey kbd{padding:0 5px;border:0;background:none;color:#fff;font:inherit}.touch:not(.controller) #mapKey{display:none}
:is(.home,.editing,.counting,.cheering,.photoing) #map,:is(.home,.editing,.counting,.photoing) #mapSheet{display:none}
#mapSheet{pointer-events:none;position:fixed;inset:0;z-index:3;display:grid;place-items:center;background:#0c121873;animation:mapIn .16s ease-out}@keyframes mapIn{from{opacity:0}}
#mapSheet>div{pointer-events:auto;margin:0!important;padding:0 12px 4px;border-radius:14px!important;box-shadow:inset 0 -5px #cfa673,0 6px 18px 4px #130b0659}
#mapTop{display:flex;align-items:center;gap:12px;height:48px;zoom:var(--hud,1)}#mapTop strong{font:29px/1 B}#mapTop span{font:700 15px/1 A;color:var(--soft);padding-top:3px}#mapTop .tab{margin:0 0 0 auto;min-height:34px;padding:0 10px;border:0;gap:8px}#mapTop .tab .gl{display:inline-grid}.touch:not(.controller) #mapTop .tab{min-height:40px;min-width:76px}.touch:not(.controller) #mapTop{height:52px}
#mapSheet canvas{display:block;border-radius:8px}
#mapWords{display:flex;gap:22px;align-items:center;height:42px;padding-left:2px;overflow:hidden;font:700 13px/1 A;white-space:nowrap;zoom:var(--hud,1)}#mapWords span{display:flex;align-items:center;gap:6px}#mapWords canvas{width:26px;height:26px}
.short #mapTop{height:40px}.short #mapTop strong{font-size:23px}.short #mapWords{height:34px;gap:14px}.touch.narrow #mapWords{gap:10px;font-size:12px}
`
const el=(tag,id,name='')=>{const e=document.createElement(tag);if(id)e.id=id;if(name)e.className=name;return e}
// What the signs are drawn from is in the page already; each color of one is made once.
const icons=new Map()
function icon(name,color){
 const key=name+color;let image=icons.get(key)
 if(!image){
   image=new Image();icons.set(key,image)
   const from=document.getElementById('i-'+name);if(from)image.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+from.innerHTML+'</svg>')
 }
 return image.complete&&image.naturalWidth?image:null
}
const disc=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
function arrow(c,x,y,size,turn,color){c.save();c.translate(x,y);c.rotate(turn);c.scale(size/24,size/24);c.translate(-12,-12);c.fillStyle=color;c.fill(ARROW);c.restore()}
// One mark around a point of the view. turn: how far the map is turned.
function draw(c,m,x,y,k,turn,clock){
 if(m.kind==='gate'){disc(c,x,y,3.6*k,INK);disc(c,x,y,2.4*k,RIM);return}
 const place=PLACES[m.kind],r=(place?9.5:8.5)*k*(m.kind==='target'?1+.12*sin(clock*5):1),sign=place&&icon(place[1],INK)
 disc(c,x,y,r+1.6*k,place?DARK:RIM);disc(c,x,y,r,place?place[0]:m.kind==='target'?TARGET:m.tint)
 if(sign)c.drawImage(sign,x-6*k,y-6*k,12*k,12*k)
 else if(m.kind==='target')disc(c,x,y,3*k,'#0d2a1c')
 else if(m.face!==undefined)arrow(c,x,y,13*k,m.face+turn+PI/2,INK)
 if(m.level){
   const up=y-m.level*(r+6*k),s=m.level*k;c.beginPath();c.moveTo(x,up-4*s);c.lineTo(x+4.6*k,up+3*s);c.lineTo(x-4.6*k,up+3*s);c.closePath()
   c.lineJoin='round';c.lineWidth=3*k;c.strokeStyle=INK;c.stroke();c.fillStyle='#fff';c.fill()
 }
}
const self=(c,x,y,k,turn)=>{disc(c,x,y,12*k,'#fff');disc(c,x,y,10*k,HOT);arrow(c,x,y,17*k,turn,'#fff')}
const box=(x,y,w,h)=>({x,y,w,h,r:x+w,b:y+h})
function plate(c,b,r,color){c.fillStyle=color;c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,r);c.fill()}
// Where the names go: beside the mark, under it or over it, the nearest first; where there is no room, the nearest free place around it
// with a dotted line. spots: [{x, y, w}] in that order. full: what is taken. Returns [{x, y, w, h, r, b, far}] or null for each.
export function label(spots,full,area,tall,gap){
 const clear=b=>b.x>area.x+3&&b.r<area.r-3&&b.y>area.y+3&&b.b<area.b-3&&!full.some(o=>b.x<o.r+1&&b.r>o.x-1&&b.y<o.b+1&&b.b>o.y-1)
 const out=spots.map(({x,y,w})=>{
   const spot=[[gap,-tall/2],[-gap-w,-tall/2],[-w/2,gap],[-w/2,-gap-tall],[gap*.5,gap*.9],[gap*.5,-gap*.9-tall],[-gap*.5-w,gap*.9],[-gap*.5-w,-gap*.9-tall]].map(([a,b])=>box(x+a,y+b,w,tall)).find(clear)
   if(spot)full.push(spot);return spot??null})
 spots.forEach(({x,y,w},i)=>{
   for(let ring=1;ring<=(area.w<420?6:24)&&!out[i];ring++)for(let turn=0;turn<24&&!out[i];turn++){
     const a=2*PI*turn/24,far=(1+.5*ring)*tall,b=box(x+cos(a)*(far+w/2)-w/2,y+sin(a)*far-tall/2,w,tall)
     if(clear(b)){b.far=true;out[i]=b;full.push(b)}
   }
 })
 return out
}
// o: what the game knows. course(), sim(), cam, marks(): places with a distance d, run(): {gates, next} or null, aim(): where to go or null,
// people(): [{name, x, y, z, yaw, tint}], how(): the button as text, or a key as {key}, or nothing.
// A cut of the map with a dare's start and its mark on it, for its card in the menu. Wide enough that the places can be recognized.
export function mapCut(course,start,end,wide=384,high=216){
 const map=SHEETS[course],c=Object.assign(el('canvas'),{width:wide,height:high}),g=c.getContext('2d'),levels=map.levels
 const need=max(80,abs(start[0]-end[0])/.6,abs(start[2]-end[2])/.5*wide/high),w=min(map.w,map.h*wide/high,need),h=w*high/wide
 const keep=(v,least,most)=>max(least,min(most,v)),x=keep((start[0]+end[0]-w)/2,map.x,map.x+map.w-w),z=keep((start[2]+end[2]-h)/2-h*.08,map.z,map.z+map.h-h)
 const at=p=>[keep((p[0]-x)/w*wide,14,wide-14),keep((p[2]-z)/h*high,14,high-14)],[a,b]=[at(start),at(end)]
 let level=levels[0];for(const l of levels)if(start[1]+.6>l[0])level=l
 const image=new Image();image.decoding='async'
 const draw=()=>{
   g.fillStyle='#e9dcc2';g.fillRect(0,0,wide,high)
   if(image.naturalWidth){const k=image.naturalWidth/map.w;g.drawImage(image,(x-map.x)*k,(z-map.z)*k,w*k,h*k,0,0,wide,high)}
   const dot=([u,v],r,color,rim,line)=>{g.beginPath();g.arc(u,v,r,0,7);g.fillStyle=color;g.fill();g.lineWidth=line;g.strokeStyle=rim;g.stroke()}
   const far=hypot(b[0]-a[0],b[1]-a[1]);for(let d=23;d<far-20;d+=12)dot([0,1].map(i=>a[i]+(b[i]-a[i])*d/far),3,RIM,INK,1.5)
   dot(a,9,'#1d7a46',RIM,5);dot(b,13,'#c23a22',RIM,2.5)
   // The mark: a small flag.
   const [u,v]=b;g.strokeStyle=RIM;g.lineWidth=2;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(u-5,v+7);g.lineTo(u-5,v-6);g.lineTo(u+6,v-6);g.lineTo(u+3,v-2);g.lineTo(u+6,v+2);g.lineTo(u-5,v+2);g.stroke()
 }
 draw();image.onload=draw;image.src=globalThis.boot?.card('map-'+level[2])??''
 return c
}
export function createMap(o){
 document.head.append(Object.assign(el('style'),{textContent:CSS}))
 const small=el('button','map'),view=el('canvas'),key=el('span','mapKey'),sheet=el('div','mapSheet'),paper=el('div','','pc'),top=el('div','mapTop'),title=el('strong'),under=el('span'),close=el('button','','tab'),large=el('canvas'),words=el('div','mapWords')
 small.type=close.type='button';small.tabIndex=close.tabIndex=-1;small.setAttribute('aria-label','Map');small.append(view,key);top.append(title,under,close);paper.append(top,large,words);sheet.append(paper);small.hidden=sheet.hidden=true
 document.getElementById('dash').before(small);document.body.append(sheet)
 for(const e of [small,paper])e.addEventListener('pointerdown',e=>e.stopPropagation())
 const c=view.getContext('2d'),l=large.getContext('2d'),pictures=new Map()
 let open=false,level=-1,course=-1,reach=0,clock=0,marks=[],said='',told='',skip=0,face=0,looks=0
 // The sharp one only where the screen can show it.
 function picture(name,fine){
   const file='map-'+name+(fine?'':'-small');let image=pictures.get(file)
   if(!image){image=new Image();image.decoding='async';image.src=globalThis.boot?.card(file)??'';pictures.set(file,image)}
   return image.complete&&image.naturalWidth?image:null
 }
 function set(on){open=on;sheet.hidden=!on;if(on)skip=9}
 small.onclick=()=>{small.blur();set(true)};paper.onclick=()=>set(false)
 function collect(p){
   const add=(kind,x,y,z,more)=>marks.push({kind,x,z,level:y-p.y>STOREY?1:y-p.y<-STOREY?-1:0,...more}),run=o.run(),aim=!run&&o.aim()
   marks=[]
   for(const m of o.marks())add(m.kind,m.x,m.y-3.4,m.z,{name:m.name,d:hypot(m.x-p.x,m.y-p.y,m.z-p.z)})
   // On a run: its checkpoints, and the next one in green.
   if(run){run.gates.forEach((g,i)=>{if(i!==run.next)add('gate',g.x,g.y??p.y,g.z)});const g=run.gates[run.next];if(g)add('target',g.x,g.y??p.y,g.z)}
   else if(aim)add('target',aim.x,aim.y,aim.z)
   for(const w of o.people())add('player',w.x,w.y,w.z,{name:w.name,tint:w.tint,face:w.yaw===undefined?undefined:atan2(-cos(w.yaw),-sin(w.yaw)),d:hypot(w.x-p.x,w.y-p.y,w.z-p.z)})
 }
 // Canvas and page are as sharp as the screen, up to twice.
 function fit(canvas,w,h){const k=min(2,devicePixelRatio||1),a=Math.round(w*k),b=Math.round(h*k);if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b}canvas.getContext('2d').setTransform(k,0,0,k,0,0)}
 function round(map,p){
   const size=small.clientWidth;if(!size)return
   fit(view,size,size)
   const mid=size/2,r=mid*.94,k=r/92,turn=-looks-PI/2,image=picture(map.levels[level][2],false),s=r/reach
   c.clearRect(0,0,size,size);disc(c,mid,mid+2.5*k,r+4*k,CRUST);disc(c,mid,mid,r+4*k,PAPER)
   c.save();c.beginPath();c.arc(mid,mid,r,0,2*PI);c.clip();c.fillStyle=DARK;c.fillRect(0,0,size,size);c.translate(mid,mid);c.rotate(turn);c.scale(s,s)
   if(image)c.drawImage(image,map.x-p.x,map.z-p.z,map.w,map.h)
   c.restore();c.lineWidth=3*k;c.strokeStyle=PAPER;c.beginPath();c.arc(mid,mid,r,0,2*PI);c.stroke()
   const C=cos(turn),S=sin(turn),most=r-10*k
   for(const m of marks){
     const a=(m.x-p.x)*s,b=(m.z-p.z)*s;let x=a*C-b*S,y=a*S+b*C;const far=hypot(x,y)
     // People and the way to go wait at the rim; everything else is on the large map.
     if(far>most){if(m.kind!=='player'&&m.kind!=='target')continue;x*=most/far;y*=most/far}
     draw(c,m,mid+x,mid+y,k,turn,clock)
   }
   self(c,mid,mid,k,face+turn+PI/2)
 }
 function whole(map,p){
   const hud=top.currentCSSZoom||1,w0=innerWidth,h0=innerHeight,head=(top.offsetHeight+words.offsetHeight)*hud+4,rim=document.body.classList.contains('short')||w0<700?16:32
   const scale=min((w0-rim-24)/map.w,(h0-rim-head)/map.h),w=map.w*scale,h=map.h*scale;if(!(scale>0))return
   if(large.style.width!==w+'px'){large.style.width=w+'px';large.style.height=h+'px';for(const e of [top,words])e.style.maxWidth=w/hud+'px'}
   fit(large,w,h);l.fillStyle=DARK;l.fillRect(0,0,w,h)
   const [,name,file]=map.levels[level],fine=w*min(2,devicePixelRatio||1)>1100,image=fine&&picture(file,true)||picture(file,false);if(image)l.drawImage(image,0,0,w,h)
   if(title.textContent!==map.name)title.textContent=map.name;if(under.textContent!==name)under.textContent=name
   const size=max(.72*hud,min(1.25*hud,scale*.62)),letter=max(12.5*size,10.5*hud),tall=letter*1.5
   const spot=m=>({x:max(12*size,min(w-12*size,(m.x-map.x)*scale)),y:max(12*size,min(h-12*size,(m.z-map.z)*scale))}),me=spot(p),ring=(s,r)=>box(s.x-r,s.y-r,2*r,2*r)
   const full=[ring(me,13*size),...marks.filter(m=>m.kind!=='gate').map(m=>ring(spot(m),12*size))]
   const named=marks.filter(m=>m.name).sort((a,b)=>(b.kind==='player')-(a.kind==='player')||a.d-b.d)
   l.font='700 '+letter+'px A';l.textBaseline='middle'
   const at=named.map(m=>{const far=distanceText(m.d);return {...spot(m),name:m.name,far,w:l.measureText(m.name).width+l.measureText(far).width+2.1*letter}}),put=label(at,full,box(0,0,w,h),tall,14*size)
   put.forEach((b,i)=>{
     if(!b?.far)return
     const {x,y}=at[i],dx=max(b.x+tall/2,min(b.r-tall/2,x))-x,dy=b.y+tall/2-y,n=max(2,ceil(hypot(dx,dy)/(6*size)))
     for(const [r,color] of [[2.6,PRINT],[1.7,PAPER]])for(let d=1;d<n;d++)disc(l,x+dx*d/n,y+dy*d/n,r*size,color)
   })
   put.forEach((b,i)=>{
     if(!b)return
     plate(l,box(b.x,b.y+1.5*size,b.w,b.h),5*size,CRUST);plate(l,b,5*size,PAPER)
     l.textAlign='left';l.fillStyle=PRINT;l.fillText(at[i].name,b.x+.6*letter,b.y+tall/2+.5);l.textAlign='right';l.fillStyle=FAINT;l.fillText(at[i].far,b.r-.6*letter,b.y+tall/2+.5)
   })
   for(const m of marks){const s=spot(m);draw(l,m,s.x,s.y,size,0,clock)}
   self(l,me.x,me.y,size,face+PI/2)
   legend()
 }
 // What the signs mean, as far as there are any.
 function legend(){
   const seen=new Map();for(const m of marks){const word=PLACES[m.kind]?.[2]??(m.kind==='player'?'Player':m.kind==='target'?'Go here':'Checkpoint');if(!seen.has(word))seen.set(word,m)}
   const now=[...seen.keys()].join();if(now===told&&words.children.length)return
   // The signs need a moment when they are drawn for the first time.
   if([...seen.values()].every(m=>!PLACES[m.kind]||icon(PLACES[m.kind][1],INK)))told=now
   const one=(word,paint)=>{const s=el('span'),v=el('canvas');v.width=v.height=52;const g=v.getContext('2d');g.scale(2,2);paint(g);s.append(v,word);return s}
   words.replaceChildren(one('You',g=>self(g,13,13,.85,0)),...[...seen].map(([word,m])=>one(word,g=>draw(g,{...m,level:0,face:undefined},13,13,.95,0,0))))
 }
 return {
   get open(){return open},
   toggle(){if(!small.hidden||open)set(!open)},close(){set(false)},
   // Loaded while the game still loads, so that the first look at it does not stutter. What is below the floor only once somebody is there.
   load(next){const map=SHEETS[next];map?.levels.forEach((v,i)=>{if(i||map.levels.length===1)picture(v[2],false)})},
   update(dt,allowed){
     const map=SHEETS[o.course()];small.hidden=!allowed||!map
     if(small.hidden){if(open)set(false);return}
     const {p,yaw,v}=o.sim(),e=o.cam.matrixWorld.elements
     clock+=dt;face=atan2(-cos(yaw),-sin(yaw));if(hypot(e[8],e[10])>.05)looks=atan2(-e[10],-e[8])
     if(course!==o.course()){course=o.course();level=-1;reach=0}
     // The level, which only changes once the vehicle is clearly on another one.
     let want=0;map.levels.forEach(([above],i)=>{if(i&&p.y>above+(level<0?0:i>level?.6:-.6))want=i});level=want
     const far=NEAR+(WIDE-NEAR)*max(0,min(1,v.length()/28));reach=reach?reach+(far-reach)*(1-exp(-dt*1.2)):far
     const how=o.how(),now=JSON.stringify(how);if(now!==said){said=now;const sign=()=>!how?'':typeof how==='string'?symbols(how):Object.assign(el('kbd'),{textContent:how.key});key.replaceChildren(sign());key.hidden=!how;close.replaceChildren(sign(),'Close')}
     // On a phone every second picture is enough.
     if(skip++<(document.body.classList.contains('touch')?1:0))return
     skip=0;collect(p)
     if(open)whole(map,p);else round(map,p)
   }}
}
