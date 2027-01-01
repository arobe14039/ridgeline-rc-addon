// Horns and greetings in free roam: what can be said, how often, which vehicle has
// which horn, and what the screen shows of it. No typing, so it is safe with
// strangers and works with a controller. The server shares the first part.
export const lines=['Horn','Hello!','Follow me!','Nice one!','Thanks!','Sorry!','Help me!','Come here!']
export const HORN=0,HERE=7
// Two pages of a cross: up, right, down. Left turns the page. Fingers see all seven.
export const pages=[[2,3,HERE],[1,4,6]]
export const SHOWN=3.5,MARKED=20,EARSHOT=90
// Five at once, then three every two seconds. The game holds to it, the server insists.
export function createPace(now,burst=5,rate=1.5){
 let left=burst,last=now
 return now=>{
   left=Math.min(burst,left+(now-last)/1000*rate);last=now
   if(left<1)return false
   left--;return true
 }
}
// A message from a player: the line, and for "Come here!" the place.
export function readSay({say,at}={}){
 if(!Number.isInteger(say)||!lines[say])return null
 if(say!==HERE)return {say}
 return Array.isArray(at)&&at.length===3&&at.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)?{say,at:at.map(n=>+n.toFixed(2))}:null
}
// Recording and pitch of every horn. Recordings: tools/horn-recordings.json.
const horns={'whirligust-88':['air',1],'apex-27':['air',1.22],'fernowl-71':['beep',1.18],crumpet:['beep',.94],furrowby:['bulb',.8],thistlejack:['bulb',1],
 brackenback:['truck',1.15],'tussock-500':['bulb',1.25],'nettlewasp-200':['beep',1.42],'tall-order':['truck',.86],'skitter-8':['toy',1.12],'dust-baron':['truck',1.32],
 cragjack:['toy',.88],'clay-comet':['air',.84],'swift-a1':['beep',1.36],'balsa-biplane':['bulb',1.45],'paper-plane':['squeak',1.05],'kestrel-h1':['truck',1.5]}
export const hornOf=id=>horns[id]??['beep',1]
// Everybody has one color, the same on every screen.
const tints=['#ffb648','#7fdcff','#8be28b','#ff8fb8','#c9a6ff','#fff07a','#6fe3c8','#ff9a6a','#e8e8f0','#5aa9ff','#d4ff6b','#ff6f91','#9b8cff','#e0c090','#4fd6e0','#d98cd9']
export const tintOf=uid=>tints[uid%tints.length]
// Where a point is on the screen. What is outside, or behind, moves to the edge with
// the direction to it. point: x, y from -1 to 1 and whether it is behind.
export function edge(x,y,behind,width,height,side=56,top=96,bottom=150){
 let sx=(x+1)*width/2,sy=(1-y)*height/2
 const cx=width/2,cy=height/2
 if(!behind&&sx>side&&sx<width-side&&sy>top&&sy<height-bottom)return {x:sx,y:sy,turn:null}
 let dx=sx-cx,dy=sy-cy
 // Behind the lens everything is mirrored, and a place straight behind has no side.
 if(behind){dx=-dx;dy=Math.abs(dy)+height*.2}
 if(!dx&&!dy)dy=1
 const k=Math.min(dx?((dx>0?width-side:side)-cx)/dx:Infinity,dy?((dy>0?height-bottom:top)-cy)/dy:Infinity)
 return {x:cx+dx*k,y:cy+dy*k,turn:Math.atan2(dy,dx)}
}

// send(packet), aimed(): the place this player looks at, or null. horn(uid, own): play it.
export function createTalk({send,aimed,horn,name,notify,point,distance}){
 const $=id=>document.getElementById(id),root=$('talk'),layer=$('marks')
 const muted=new Set(),quiet=uid=>muted.has(name(uid)),bubbles=new Map(),marks=new Map()
 let page=0,open=0,may=createPace(performance.now())
 const seconds=()=>performance.now()/1000
 function draw(){
   const {classList}=document.body,touch=classList.contains('touch')&&!classList.contains('controller'),pad=classList.contains('controller')
   root.classList.toggle('sheet',touch)
   const make=(text,run,place,key)=>{
     const b=document.createElement('button')
     b.type='button';b.dataset.place=place;b.tabIndex=-1
     if(key&&!touch){const k=document.createElement('kbd');k.textContent=key;b.append(k)}
     b.append(text);b.onclick=run
     return b
   }
   const say=n=>()=>speak(n)
   root.replaceChildren(...touch
     ?[make(lines[HORN],say(HORN),'horn'),...[2,3,HERE,1,4,5,6].map(n=>make(lines[n],say(n),'cell'))]
     :[...['up','right','down'].map((place,i)=>make(lines[pages[page][i]],say(pages[page][i]),place,String(i+1))),make('More',turn,'left','V')])
   if(!touch){
     const hub=document.createElement('i')
     hub.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/></svg>'
     if(pad)root.append(hub)
   }
 }
 function show(){page=0;open=seconds()+4;draw();root.hidden=false}
 function turn(){page=1-page;open=seconds()+4;draw()}
 function close(){open=0;root.hidden=true}
 function speak(n){
   if(n!==HORN)close()
   else if(open)open=seconds()+4
   const packet={say:n}
   if(n===HERE){
     packet.at=aimed()
     if(!packet.at)return
   }
   if(!may(performance.now()))return
   if(!send(packet))return
   if(n===HORN)return horn(null,true)
   notify('You: '+lines[n])
   if(n===HERE)mark(0,packet.at,'You')
 }
 function mark(uid,at,label){
   marks.get(uid)?.root.remove()
   const el=document.createElement('div'),text=document.createElement('b'),far=document.createElement('span')
   el.className='mark-here';el.style.setProperty('--accent',uid?tintOf(uid):'#ff9a36')
   el.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 12h13M11 5l7 7-7 7"/></svg>'
   text.textContent=label;el.append(text,far);layer.append(el)
   marks.set(uid,{root:el,far,at,until:seconds()+MARKED})
 }
 // Whether the horns of others are heard, remembered by this browser.
 let horns=true
 try{horns=localStorage.getItem('friendsHorns')!=='off'}catch{}
 const drop=uid=>{marks.get(uid)?.root.remove();marks.delete(uid)}
 return {bubbles,marks,speak,show,close,
   get horns(){return horns},set horns(on){horns=on;try{localStorage.setItem('friendsHorns',on?'on':'off')}catch{}},
   get open(){return open>0},
   toggle(){open?close():show()},
   // Another player said something. near: from this same screen, which has heard it.
   receive([uid,n,at],near,seen){
     if(quiet(uid)||!lines[n])return
     if(n===HORN){bubbles.set(uid,{text:'',until:seconds()+.7});if(!near&&horns)horn(uid,false);return}
     bubbles.set(uid,{text:lines[n],until:seconds()+SHOWN})
     if(n===HERE&&at){mark(uid,at,name(uid));notify(name(uid)+': '+lines[n])}
     else if(!seen(uid))notify(name(uid)+': '+lines[n])
   },
   // By name, so it lasts when somebody comes back.
   quiet,mute(uid){quiet(uid)?muted.delete(name(uid)):(muted.add(name(uid)),bubbles.delete(uid),drop(uid))},
   // Somebody left.
   keep(ids){for(const uid of bubbles.keys())if(!ids.has(uid))bubbles.delete(uid);for(const uid of marks.keys())if(uid&&!ids.has(uid))drop(uid)},
   clear(){close();bubbles.clear();for(const uid of [...marks.keys()])drop(uid)},
   // Left and right on the D-pad while driving. True when the cross took the press.
   pad(hit){
     if(hit(15)&&!open){speak(HORN);return true}
     if(hit(14)){open?turn():show();return true}
     if(!open)return false
     const at=[12,15,13].findIndex(hit)
     if(at>=0)speak(pages[page][at])
     return true
   },
   key(k){
     if(k==='e'){speak(HORN);return true}
     if(k==='v'){open?turn():show();return true}
     if(!open)return false
     const at=['1','2','3'].indexOf(k)
     if(at<0)return false
     speak(pages[page][at]);return true
   },
   update(p,cam,width,height,on){
     const now=seconds()
     if(open&&(!on||now>open))close()
     for(const [uid,b] of bubbles)if(now>b.until)bubbles.delete(uid)
     layer.hidden=!on||!marks.size
     for(const [uid,m] of marks){
       if(now>m.until){drop(uid);continue}
       if(layer.hidden)continue
       point.fromArray(m.at);point.y+=1.2
       const far=point.distanceTo(p),behind=point.applyMatrix4(cam.matrixWorldInverse).z>-.2
       point.applyMatrix4(cam.projectionMatrix)
       const {x,y,turn}=edge(point.x,point.y,behind,width,height)
       m.root.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'
       m.root.classList.toggle('away',turn!==null)
       m.root.style.setProperty('--turn',(turn??Math.PI/2)+'rad')
       const text=distance(far)
       if(m.far.textContent!==text)m.far.textContent=text
     }
   }}
}
