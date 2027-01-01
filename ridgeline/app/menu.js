// Game menu: tabs, small builders and directional focus for keys and pads.
// `nextFocus` has no DOM use, so the tests can drive it directly.

// Closest box in the pressed direction. Distance along the press counts once
// and sideways gaps count double, so rows and columns feel straight.
export function nextFocus(boxes,from,dx,dy){
 const a=boxes[from]
 if(!a)return boxes.length?0:-1
 const across=(p,q,lo,hi)=>Math.max(0,p[lo]-q[hi],q[lo]-p[hi])
 let best=from,score=Infinity
 boxes.forEach((b,i)=>{
   if(i===from)return
   const ahead=dx?dx*((b.left+b.right)-(a.left+a.right))/2:dy*((b.top+b.bottom)-(a.top+a.bottom))/2
   const clear=dx?dx>0?b.left-a.right:a.left-b.right:dy>0?b.top-a.bottom:a.top-b.bottom
   if(ahead<=0||clear<-4)return
   const side=dx?across(a,b,'top','bottom'):across(a,b,'left','right')
   const offset=dx?Math.abs(a.top-b.top):Math.abs(a.left-b.left)
   const cost=Math.max(0,clear)+side*2+offset*.02
   if(cost<score){score=cost;best=i}
 })
 return best
}

// A controller moves by rows: down goes to the nearest row below, then to the
// item closest to this column. Sideways stays in the row. No row is skipped.
export function nextInRows(boxes,from,dx,dy){
 // Nothing selected yet, or something that is not in the list.
 if(!boxes[from])return boxes.length?0:-1
 if(dx){
   const a=boxes[from]
   const row=boxes.map((b,i)=>[b,i]).filter(([b,i])=>i!==from&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>4&&dx*((b.left+b.right)-(a.left+a.right))>0)
   return row.sort(([p],[q])=>dx*(p.left-q.left))[0]?.[1]??from
 }
 const a=boxes[from],gap=b=>dy>0?b.top-a.bottom:a.top-b.bottom
 const ahead=boxes.map((b,i)=>[b,i]).filter(([b,i])=>i!==from&&gap(b)>=-4)
 if(!ahead.length)return from
 const [near]=ahead.reduce((p,q)=>gap(q[0])<gap(p[0])?q:p)
 const side=b=>Math.max(0,a.left-b.right,b.left-a.right)*1e3+Math.abs(a.left-b.left)
 return ahead.filter(([b])=>Math.min(near.bottom,b.bottom)-Math.max(near.top,b.top)>4).reduce((p,q)=>side(q[0])<side(p[0])?q:p)[1]
}
// Things to select, column by column: down stays in its column, left and right
// go to the nearest thing in the next one. Without columns it moves by rows.
// Going back to a column returns to where you were in it.
let step=null
export function neighbor(list,now,dx,dy){
 const back=step&&step.to===now&&dx&&step.dx===-dx&&list.includes(step.from)
 const to=back?step.from:seek(list,now,dx,dy)
 step=dx&&to.closest('[data-col]')!==now.closest('[data-col]')?{from:now,to,dx}:null
 return to
}
function seek(list,now,dx,dy){
 const go=items=>items[nextInRows(items.map(e=>e.getBoundingClientRect()),items.indexOf(now),dx,dy)]??now
 const column=now.closest('[data-col]')
 if(!column)return go(list)
 const inside=go(list.filter(e=>e.closest('[data-col]')===column))
 if(inside!==now)return inside
 if(dy){
   // Where columns are stacked, the next one starts where this one ends.
   const box=column.getBoundingClientRect()
   return go(list.filter(e=>{
     const other=e.closest('[data-col]'),b=other?.getBoundingClientRect()
     return e===now||!other||other!==column&&(dy>0?b.top>=box.bottom-4:b.bottom<=box.top+4)
   }))
 }
 const a=now.getBoundingClientRect(),beside=list.map(e=>[e,e.getBoundingClientRect()]).filter(([e,b])=>e.closest('[data-col]')!==column&&(dx>0?b.left>=a.right-4:b.right<=a.left+4))
 const far=b=>Math.max(0,b.top-a.bottom,a.top-b.bottom)*2+(dx>0?b.left-a.right:a.left-b.right)
 return beside.reduce((p,q)=>!p||far(q[1])<far(p[1])?q:p,null)?.[0]??now
}
export function aim(el){el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest'})}
// D-pad or left stick as single steps. A held direction repeats, but not one
// already held when the screen opened, such as steering.
export function createSteps(){
 let held='',screen=null,armed=false,wait=0
 return (pad,on,dt)=>{
   const down=i=>+!!pad.buttons[i]?.pressed
   let dx=down(15)-down(14),dy=dx?0:down(13)-down(12)
   if(!dx&&!dy){
     const x=pad.axes[0]||0,y=pad.axes[1]||0
     // Let go further in than it takes to press, so a shaky thumb counts once.
     if(Math.max(Math.abs(x),Math.abs(y))>(held?.4:.6))Math.abs(x)>Math.abs(y)?dx=Math.sign(x):dy=Math.sign(y)
   }
   const now=dx||dy?dx+','+dy:'',fresh=now!==held
   if(fresh){held=now;armed=true;wait=.4}
   else if(screen!==on)armed=false
   screen=on
   if(!now||!fresh&&(!armed||(wait-=dt)>0))return {dx:0,dy:0}
   if(!fresh)wait=.12
   return {dx,dy}
 }
}
// What a controller has selected. Browsers hide the focus ring after a mouse
// click, and drop the focus when the other half of a split screen takes it, so
// remember the selection and mark it ourselves.
let aimed=null,spot=null
export const visible=el=>el?.isConnected&&el.getClientRects().length>0
export function selected(){
 const el=document.activeElement
 return el?.matches('button,select,input,a[href],[data-focus]')&&visible(el)||!visible(aimed)?el:aimed
}
export function mark(on){
 const el=on?selected():null,next=el&&el!==document.body?el:null
 if(next!==aimed){aimed?.removeAttribute('data-aim');next?.setAttribute('data-aim','');aimed=next}
 if(next)spot=next.getBoundingClientRect()
 if(opened&&opened!==next)shut()
 if(!on)spot=null
}
// Selects something in a screen that is drawn anew. A controller needs no focus for
// that, so it leaves another player's part of the screen alone if that has it.
export function hold(el){
 if(!el)return
 const pad=document.body.classList.contains('controller')
 if(!pad||document.hasFocus()&&document.activeElement?.tagName!=='IFRAME')el.focus({preventScroll:true})
 if(!pad)return
 aimed?.removeAttribute('data-aim');el.setAttribute('data-aim','');aimed=el
}
// Go back to where the selection was when its button went away or was disabled.
export function regain(list){
 if(list.includes(selected()))return false
 const far=b=>{const r=b.getBoundingClientRect();return spot?Math.hypot(r.left-spot.left,r.top-spot.top):0}
 const el=list.length?list.reduce((p,q)=>far(q)<far(p)?q:p):null
 el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest'})
 return true
}

// Rows with several values. Moving over one never changes it: A opens it, left
// and right change it, then A keeps the new value and B brings the old one back.
let opened=null,moved=0
function shut(undo=false){
 const el=opened,by=Math.sign(moved)
 if(!el)return
 opened=null;el.classList.remove('open');document.body.classList.remove('turning')
 if(undo)for(;moved;moved-=by)el.turn(-by)
 moved=0
}
export const opening=()=>!!opened
export function activate(el){
 if(!el.turn)return el.click()
 opened=el;moved=0;el.classList.add('open');document.body.classList.add('turning')
}
// Whether an open row took this controller input. Up and down close the row and
// move on, so nobody gets stuck in it.
export function turning(hit,dx,dy){
 if(!opened)return false
 if(opened!==selected()||opened.disabled||dy||hit(4)||hit(5)||hit(9)){shut();return false}
 if(hit(0)||hit(1))shut(hit(1))
 else if(dx){opened.turn(dx);moved+=dx}
 return true
}

export function button(label,run,{icon,detail,id,pressed,lead}={}){
 const b=document.createElement('button')
 if(id)b.id=id
 if(icon)b.innerHTML='<svg class="ic"><use href="#i-'+icon+'"/></svg>'
 if(lead){
   const title=document.createElement('b')
   title.textContent=label
   b.append(title)
   if(detail){const span=document.createElement('span');span.textContent=detail;b.append(span)}
 }else b.append(label)
 if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed))
 b.onclick=run
 return b
}
// A card with a sign, a title, a line under it and a word at its right end.
export function tile(label,run,{icon,detail,value,id}={}){
 const b=document.createElement('button'),box=document.createElement('span'),title=document.createElement('strong'),line=document.createElement('small'),now=document.createElement('b')
 b.className='tile'
 if(id)b.id=id
 if(icon)b.innerHTML='<svg class="ic"><use href="#i-'+icon+'"/></svg>'
 title.className='ttl';title.textContent=label;line.className='dtl';line.textContent=detail??''
 box.append(title,line);b.append(box)
 if(value!==undefined){now.textContent=value;b.append(now)}
 b.onclick=run
 return b
}
// A setting that is on or off, with a switch at its right end.
export function toggle(label,get,set,{id,detail}={}){
 const b=choice(label,'',()=>{set(!get());paint()},{id,detail}),paint=()=>{const on=!!get();setChoice(b,on?'On':'Off');b.setAttribute('aria-pressed',String(on))}
 b.classList.add('switch');b.append(document.createElement('i'));b.paint=paint;paint()
 return b
}
// A setting on one row: its name on the left, its value on the right. A press
// moves to the next value. `turns` is for more than two values: it adds an arrow
// on each side, and a controller opens the row before it can change.
// Without a value the row is an action.
export function choice(label,value,run,{id,detail,icon,turns}={}){
 const b=document.createElement('button'),name=document.createElement('span'),now=document.createElement('b')
 b.className='choice';name.textContent=label;now.textContent=value??''
 if(id)b.id=id
 if(detail){const small=document.createElement('small');small.textContent=detail;name.append(' ',small)}
 if(icon)b.innerHTML='<svg class="ic"><use href="#i-'+icon+'"/></svg>'
 b.append(name,' ',now)
 b.onclick=e=>run(+e.target.dataset?.by||1,e)
 if(turns){
   const arrow=by=>{const i=document.createElement('i');i.dataset.by=by;return i}
   now.before(arrow(-1));now.after(arrow(1));b.turn=run;b.classList.add('turns')
 }
 if(value===null)b.classList.add('action')
 return b
}
export const setChoice=(b,value)=>{b.querySelector('b').textContent=value}
// The value `by` places along, round the ends.
export const cycle=(list,now,by)=>list[(list.indexOf(now)+by+list.length)%list.length]
// Arrow keys for a small dialog, so a TV remote can leave the text field.
export function arrows(dialog){
 dialog.addEventListener('keydown',e=>{
   const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp'),now=document.activeElement
   if(!dx&&!dy||dx&&now.matches('input,select')||dy&&now.matches('select')&&e.altKey)return
   const list=[...dialog.querySelectorAll('button:enabled,input,select')].filter(visible)
   e.preventDefault()
   list[nextInRows(list.map(b=>b.getBoundingClientRect()),list.indexOf(now),dx,dy)]?.focus()
 })
}
// A titled group. Returns the grid so callers can append more buttons.
export function section(pane,title,buttons=[],className='grid'){
 const box=document.createElement('div'),grid=document.createElement('div')
 if(title){const h=document.createElement('h3');h.textContent=title;box.append(h)}
 grid.className=className;box.dataset.group=''
 grid.append(...buttons);box.append(grid);pane.append(box)
 return grid
}

// Side by side where there is room. Down stays in a column, left and right change it.
export function columns(pane,count=2){
 const box=document.createElement('div'),list=Array.from({length:count},()=>{const c=document.createElement('div');c.dataset.col='';return c})
 box.className='cols';box.append(...list);pane.append(box)
 return list
}

export function createMenu(changed){
 const $=id=>document.getElementById(id)
 const panel=$('panel'),body=$('mbody'),tabs=[...$('mtabs').querySelectorAll('[role=tab]')]
 const panes=Object.fromEntries([...body.querySelectorAll('[data-pane]')].map(p=>[p.dataset.pane,p]))
 let current='drive'
 function select(name){
   const fresh=name!==current
   current=name
   if(fresh)changed?.(name)
   for(const [key,pane] of Object.entries(panes)){
     pane.hidden=key!==name
     if(key===name){pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby','tab-'+key)}
   }
   for(const tab of tabs){
     const on=tab.dataset.tab===name
     tab.id='tab-'+tab.dataset.tab
     tab.setAttribute('aria-selected',String(on))
   }
   body.scrollTop=0
 }
 for(const tab of tabs)tab.onclick=()=>select(tab.dataset.tab)
 const items=()=>Array.from(panel.querySelectorAll('button:enabled,[data-focus]')).filter(b=>b.getClientRects().length)
 function move(dx,dy){
   const list=items(),at=list.indexOf(document.activeElement)
   const next=list[nextFocus(list.map(b=>b.getBoundingClientRect()),at,dx,dy)]
   next?.focus()
   next?.scrollIntoView({block:'nearest'})
   // Tabs follow focus, so the pane is ready before you step into it.
   if(next?.role==='tab'&&next.dataset.tab!==current)select(next.dataset.tab)
 }
 function step(by){
   // The home screen and most maps have fewer tabs.
   const open=tabs.filter(t=>t.getClientRects().length),at=open.findIndex(t=>t.dataset.tab===current)
   select(open[(at+by+open.length)%open.length].dataset.tab)
   enter()
 }
 // Start on the current vehicle or course, or else the first button.
 function enter(){
   const list=inside(),el=list.find(b=>b.matches('#vehicles [aria-pressed=true],#courses [aria-pressed=true]'))||list[0]
   if(el){el.focus({preventScroll:true});if(!document.body.matches('.touch:not(.controller)'))el.scrollIntoView({block:'nearest'})}
   else document.activeElement?.blur()
 }
 // A controller stays inside the open tab. LB, RB and B do the rest.
 const inside=()=>items().filter(b=>body.contains(b))
 function walk(dx,dy){
   const list=inside(),scroll=()=>{if(dy)body.scrollTop+=dy*body.clientHeight*.4}
   if(!list.length)return scroll()
   if(regain(list))return
   const now=selected(),r=now.getBoundingClientRect(),view=body.getBoundingClientRect()
   // Text past the last button was scrolled into view. Come back to the button.
   if(dy<0&&r.bottom<view.top+8||dy>0&&r.top>view.bottom-8)return now.scrollIntoView({block:'nearest'})
   const next=neighbor(list,now,dx,dy)
   next===now?scroll():aim(next)
 }
 // LT and RT go to the first thing of the group before or after this one.
 const starts=()=>{
   const list=inside(),heads=[...panes[current].querySelectorAll('[data-group]')].map(g=>list.find(b=>g.contains(b)))
   return [list,[...new Set(heads.filter(Boolean))].sort((p,q)=>list.indexOf(p)-list.indexOf(q))]
 }
 function jump(by){
   const [list,heads]=starts(),at=list.indexOf(selected())
   const to=by>0?heads.find(b=>list.indexOf(b)>at)??list.at(-1):heads.findLast(b=>list.indexOf(b)<at)??list[0]
   if(!to)return
   aim(to)
   if(to===list[0])body.scrollTop=0
 }
 return {panes,select,move,step,enter,walk,jump,get jumps(){return starts()[1].length>2},pane:()=>panes[current],
   // The selected thing, or null when the press only brought the selection back.
   get pick(){return regain(inside())?null:selected()}}
}
