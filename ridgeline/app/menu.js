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
// A titled group. Returns the grid so callers can append more buttons.
export function section(pane,title,buttons=[],className='grid'){
 const box=document.createElement('div'),grid=document.createElement('div')
 if(title){const h=document.createElement('h3');h.textContent=title;box.append(h)}
 grid.className=className
 grid.append(...buttons);box.append(grid);pane.append(box)
 return grid
}

export function createMenu(){
 const $=id=>document.getElementById(id)
 const panel=$('panel'),body=$('mbody'),tabs=[...$('mtabs').querySelectorAll('[role=tab]')]
 const panes=Object.fromEntries([...body.querySelectorAll('[data-pane]')].map(p=>[p.dataset.pane,p]))
 let current='drive'
 function select(name,focus=false){
   current=name
   for(const [key,pane] of Object.entries(panes)){
     pane.hidden=key!==name
     if(key===name&&key!=='rescue'){pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby','tab-'+key)}
   }
   for(const tab of tabs){
     const on=tab.dataset.tab===name
     tab.id='tab-'+tab.dataset.tab
     tab.setAttribute('aria-selected',String(on))
     if(on&&focus)tab.focus()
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
   if(panel.classList.contains('compact'))return
   // A race hides some tabs.
   const open=tabs.filter(t=>t.getClientRects().length),at=open.findIndex(t=>t.dataset.tab===current)
   select(open[(at+by+open.length)%open.length].dataset.tab,true)
 }
 return {panes,select,move,step,press(){const el=document.activeElement;if(panel.contains(el))el.click()}}
}
