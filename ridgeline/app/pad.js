// Everything a controller needs in every menu: the button symbols, the bar that
// says what each button does right now, moving through a form, and typing.
//
// The rules, the same on every screen:
//   A selects or opens. B goes back. LB and RB change tabs. LT and RT jump a section.
//   The Menu button presses the big button of the screen: Resume, Save, Start.
//   X, Y and View press the button that shows their symbol.
// So a symbol on a button always means: press that now. Give a button one with
// `assign`. The bar at the foot finds it there and names it.
import {view} from './split.js'
import {nextInRows,neighbor,aim,regain,selected,activate,turning,opening,visible} from './menu.js'
export const BUTTONS={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,view:8,menu:9}
const shortcuts=['x','y','menu','view']

export function assign(el,key,say){
 el.dataset.pad=key
 if(say)el.dataset.say=say
 return el
}
export function glyph(key){
 const i=document.createElement('i')
 i.className='gl';i.dataset.gl=key
 return i
}
// Names of controller buttons in a text, such as "RT / LT" or "D-pad up", as symbols.
const named={'☰':'menu',View:'view','LS':'ls','RS':'rs','Left stick':'ls','Right stick':'rs'}
for(const key of ['A','B','X','Y','LB','RB','LT','RT'])named[key]=key.toLowerCase()
const arms='M9 2h6v7h7v6h-7v7H9v-7H2V9h7z'
function cross(way){
 const box=document.createElement('i')
 box.innerHTML='<svg class="dpad '+way+'" viewBox="0 0 24 24"><path d="'+arms+'"/><path d="M9 9v6H2V9z"/></svg>'
 return box.firstChild
}
export function symbols(text){
 const box=document.createElement('span')
 box.className='cap';box.setAttribute('aria-label',text)
 for(const part of text.split(/(D-pad (?:up|down|left|right)(?: \/ (?:up|down|left|right))?|Left stick|Right stick|\b(?:LB|RB|LT|RT|LS|RS|View|[ABXY])\b|☰)/)){
   if(part.startsWith('D-pad '))box.append(...part.slice(6).split(' / ').map(cross))
   else if(named[part])box.append(glyph(named[part]))
   else if(part.trim()&&part.trim()!=='/')box.append(part)
 }
 return box
}
const label=el=>el.dataset.say||(el.querySelector('b')??el).textContent.trim()
// What to call the button that has the symbol `key` in this screen, if any.
const holder=(root,key)=>[...root.querySelectorAll('[data-pad='+key+']')].find(el=>!el.disabled&&visible(el))
// Presses the button whose symbol was hit. Returns whether there was one.
export function pressShortcut(root,hit){
 for(const key of shortcuts)if(hit(BUTTONS[key])){
   const el=holder(root,key)
   if(el){typable(el)?typing.open(el):el.click();return true}
 }
 return false
}
const text=el=>el.matches('input:not([type=button],[type=submit])')
export const typable=el=>!!el&&text(el)&&!el.readOnly
// What A does to the selected thing.
function verb(el){
 if(!el||el===document.body)return ''
 if(el.dataset.verb!==undefined)return el.dataset.verb
 if(text(el))return 'Type'
 if(el.turn)return 'Change'
 if(el.matches('a'))return 'Open'
 if(!el.matches('button'))return ''
 return el.matches('.choice:not(.action)')?'Change':el.hasAttribute('aria-pressed')?'Choose':'Select'
}

export const parts=root=>[...root.querySelectorAll('button:enabled,input:enabled,select:enabled,a[href],[data-focus]')].filter(visible)
// A controller in a dialog or any other screen that is one form.
export function form(root,hit,dx,dy,{back,list=parts(root)}={}){
 if(turning(hit,dx,dy))return
 if(hit(BUTTONS.b))return back?.()
 if(pressShortcut(root,hit))return
 if(!list.length){root.scrollTop+=dy*root.clientHeight*.4;return}
 if(regain(list))return
 if(dx||dy){
   const now=selected(),next=neighbor(list,now,dx,dy)
   // Past the last button there may be more to read.
   if(next===now)root.scrollTop+=dy*root.clientHeight*.4
   else aim(next)
 }else if(hit(BUTTONS.a))press(selected())
}
export function press(el){typable(el)?typing.open(el):activate(el)}

// One bar for the whole game, always at the foot of the screen. A dialog covers
// everything else, so the bar moves into whichever is on top.
// Made on first use, because the tests load this file without a page.
let bar=null
let written=''
// Where the bar has no room for everything, the symbols that also stand on
// their button go first, and in the menu the tabs, which show theirs. A and B stay.
const spare=['H','[ ]','- +','Wheel','view','menu','y','x','lt','lb']
function trim(items){
 for(const span of bar.children)span.hidden=false
 // While a menu slides in, the bar is laid out inside it and is too narrow for a moment.
 const room=Math.max(bar.clientWidth,view().width)
 for(const key of bar.closest('#panel')?['lb',...spare]:spare){
   if(bar.scrollWidth<=room)return
   const at=items.findIndex(([keys])=>[].concat(keys)[0]===key)
   if(at>1)bar.children[at].hidden=true
 }
}
globalThis.addEventListener?.('resize',()=>{written=''})
function write(items,root){
 const home=root?.closest('dialog')??document.body
 if(!bar){
   bar=document.createElement('div');bar.id='padbar';bar.setAttribute('aria-hidden','true')
   document.addEventListener('click',read)
 }
 if(bar.parentNode!==home)home.append(bar)
 const {classList}=document.body,now=JSON.stringify(items)+classList.contains('duo')+classList.contains('quad')
 if(now===written)return
 written=now
 bar.replaceChildren(...items.map(([keys,label])=>{
   const span=document.createElement('span'),name=document.createElement('b')
   for(const key of [].concat(keys))span.append(key.length>5||/^[↑↓←→HX]$|^(Esc|Enter|Space|Wheel|WASD|Q \/ E|\[ \]|- \+)$/.test(key)?Object.assign(document.createElement('kbd'),{textContent:key}):glyph(key))
   name.textContent=label;span.append(name)
   return span
 }))
 bar.hidden=!items.length
 if(items.length)trim(items)
}
// root: the screen that is open, or null while driving. back: what B does.
export function legend(root,{back='Back',tabs='',jumps=false,extra=[],only=null}={}){
 if(!root)return write([],null)
 if(only)return write(only,root)
 if(opening())return write([[['left','right'],'Change'],['a','Done'],['b','Undo']],root)
 const items=[],say=verb(selected())
 if(say)items.push(['a',say])
 if(back)items.push(['b',back])
 // What X does to the selected thing itself.
 const other=selected()?.dataset?.alt;if(other)items.push(['x',other])
 for(const key of shortcuts){
   const el=holder(root,key)
   if(el)items.push([key,label(el)])
 }
 if(tabs)items.push([['lb','rb'],tabs])
 if(jumps)items.push([['lt','rt'],'Jump'])
 write([...items,...extra],root)
}
// The same bar for a keyboard, where the arrow keys do the moving.
export function keyLegend(root,{back='Back',keys=null}={}){write(root&&keys?keys:root?[[['↑','↓'],'Move'],['Enter','Select'],...selected()?.dataset?.alt?[['X',selected().dataset.alt]]:[],...back?[['Esc',back]]:[]]:[],root)}

// ---- Typing ----
// Opens over a text field when A is pressed on it. The field itself is shown at
// the top, because the keyboard covers it.
const pages={
 text:['1234567890','qwertyuiop',"asdfghjkl'",'zxcvbnm.-!'],
 email:['1234567890','qwertyuiop','asdfghjkl_','zxcvbnm.-@'],
 marks:['!@#$%^&*()','-_=+[]{}\\|',';:\'"<>?/~`','.,€£§°+*=!'],
 digits:['123','456','789','0'],
 letters:['BCDFGHJ','KLMNPQR','STVWXZ']
}
const kindOf=input=>input.dataset.keys??(input.type==='email'?'email':input.inputMode==='numeric'?'digits':'text')
function createTyping(){
 let dialog=null,field=null,value='',at=0,kind='text',upper=false,marks=false,shown=false,done=null
 const make=(tag,className,...rest)=>{const e=document.createElement(tag);if(className)e.className=className;e.append(...rest);return e}
 function build(){
   dialog=make('dialog');dialog.id='typing';dialog.setAttribute('aria-label','Keyboard')
   dialog.addEventListener('cancel',e=>{e.preventDefault();close(false)})
   dialog.addEventListener('keyup',e=>e.stopPropagation())
   // A real keyboard still types.
   dialog.addEventListener('keydown',e=>{
     e.stopPropagation()
     const {key}=e
     if(key==='Escape'||key==='Tab')return
     if(key==='Enter')close(true)
     else if(key==='Backspace')rub()
     else if(key==='ArrowLeft'||key==='ArrowRight')caret(key==='ArrowLeft'?-1:1)
     else if(key.length===1&&!e.ctrlKey&&!e.metaKey)add(key)
     else return
     e.preventDefault()
   })
   document.body.append(dialog)
 }
 const most=()=>field.maxLength>0?field.maxLength:200
 const words=()=>kind==='text'&&field.dataset.words!==undefined&&/^$|\s$/.test(value.slice(0,at))
 const accepts=s=>kind==='digits'?s.replace(/\D/g,''):s
 function add(s){
   s=accepts(s)
   if(!s||value.length+s.length>most())return
   value=value.slice(0,at)+s+value.slice(at);at+=s.length
   // A name starts each word with a capital, like the keyboard of a phone.
   const next=words()
   if(upper!==next&&kind==='text'){upper=next;draw()}else line()
 }
 function rub(){if(at){value=value.slice(0,at-1)+value.slice(at);at--;line()}}
 function caret(by){at=Math.max(0,Math.min(value.length,at+by));line()}
 function line(){
   const box=dialog.querySelector('.tline'),secret=field.type==='password'&&!shown,show=s=>secret?'•'.repeat(s.length):s
   box.replaceChildren(show(value.slice(0,at)),make('i'),show(value.slice(at)))
   box.classList.toggle('empty',!value)
   if(!value&&field.placeholder)box.append(field.placeholder)
   dialog.querySelector('.tcount').textContent=field.maxLength>0&&field.maxLength<60?value.length+' / '+field.maxLength:''
 }
 function draw(fresh=false){
   const focus=fresh?null:dialog.querySelector(':focus')?.dataset.at
   const label=field.dataset.label??field.labels?.[0]?.firstChild?.textContent??field.getAttribute('aria-label')??field.placeholder??''
   const button=(text,run,where,className='')=>{const b=make('button',className,text);b.type='button';b.dataset.at=where;b.dataset.verb='Type';b.onclick=run;return b}
   const rows=pages[kind==='digits'?'digits':marks?'marks':kind].map((row,y)=>make('div','trow',...[...row].map((c,x)=>{const s=upper?c.toUpperCase():c;return button(s,()=>add(s),y+','+x)})))
   const tool=(text,run,where,key,className)=>{const b=button(text,run,where,className);b.dataset.verb='Select';if(key)b.dataset.pad=key;return b}
   const chips=kind==='email'&&!marks?make('div','tchips',...['@gmail.com','@outlook.com','@icloud.com','@yahoo.com','.com'].map((s,i)=>button(s,()=>{if(s[0]==='@'&&value.includes('@')){value=value.slice(0,value.indexOf('@'));at=value.length}add(s)},'c'+i))):null
   const plain=kind==='digits'
   const tools=make('div','ttools',
     ...plain?[]:[tool(upper?'Small letters':'Capitals',shift,'shift','lt'),tool(marks?'Letters':'Symbols',symbols,'marks','rt'),tool('Space',()=>add(' '),'space','y','wide')],
     tool('Delete',rub,'rub','x'),
     field.type==='password'?tool(shown?'Hide':'Show',()=>{shown=!shown;draw()},'show','view'):tool('Clear',()=>{value='';at=0;upper=words();draw()},'clear','view'),
     tool('Done',()=>close(true),'done','menu','go'))
   dialog.dataset.kind=kind
   dialog.replaceChildren(make('div','thead',make('strong','',label.trim()),make('span','tcount')),make('div','tline'),...chips?[chips]:[],make('div','tkeys',...rows),tools)
   line()
   ;(dialog.querySelector('[data-at="'+(focus??(kind==='digits'?'1,1':'1,4'))+'"]')??dialog.querySelector('.tkeys button')).focus({preventScroll:true})
 }
 function shift(){upper=!upper;marks=false;draw()}
 function symbols(){marks=!marks;draw()}
 function close(keep){
   const input=field
   dialog.close();field=null
   if(!input.isConnected)return
   if(keep){
     input.value=value
     input.dispatchEvent(new Event('input',{bubbles:true}))
     // On to the next empty field, or else to the button that sends the form.
     const fields=[...input.closest('form')?.elements??[]].filter(e=>typable(e)&&visible(e)),next=fields.slice(fields.indexOf(input)+1).find(e=>!e.value)
     aim(next??input.form?.querySelector('[data-pad=menu]')??input)
   }else input.focus({preventScroll:true})
   if(keep)done?.(value)
 }
 return {
   get on(){return !!field},get root(){return dialog},
   open(input,run=null){
     if(!dialog)build()
     field=input;value=input.value;at=value.length;kind=kindOf(input);marks=shown=false;done=run
     upper=words()
     dialog.showModal();draw(true)
   },
   pad(hit,dx,dy){
     const keys=[...dialog.querySelectorAll('button')]
     if(hit(BUTTONS.b))close(false)
     else if(hit(BUTTONS.lb)||hit(BUTTONS.rb))caret(hit(BUTTONS.lb)?-1:1)
     else if(hit(BUTTONS.lt)){if(kind!=='digits')shift()}
     else if(hit(BUTTONS.rt)){if(kind!=='digits')symbols()}
     else if(pressShortcut(dialog,hit)){/* Delete, space, show or done. */}
     else if(regain(keys)){/* Back on a key. */}
     else if(dx||dy){
       const boxes=keys.map(b=>b.getBoundingClientRect()),from=keys.indexOf(selected()),to=nextInRows(boxes,from,dx,dy),a=boxes[from]
       // Round the ends: the far key is one press away.
       const row=keys.filter((k,i)=>Math.min(a.bottom,boxes[i].bottom)-Math.max(a.top,boxes[i].top)>4)
       keys[to===from?keys.indexOf(dx>0?row[0]:dx<0?row.at(-1):dy>0?keys[0]:keys.at(-1)):to].focus({preventScroll:true})
     }else if(hit(BUTTONS.a))selected().click()
   }
 }
}
export const typing=createTyping()

// ---- Reading ----
// Credits, terms and privacy open in the game for a controller, because another
// browser tab would leave it with no way back.
const papers=['/credits','/terms','/privacy']
let sheet=null
export const paper={
 get on(){return !!sheet?.open},get root(){return sheet},
 async open(path,title){
   if(!sheet){
     sheet=document.createElement('dialog');sheet.id='reader'
     sheet.addEventListener('keydown',e=>e.stopPropagation())
     document.body.append(sheet)
   }
   const head=document.createElement('strong'),text=document.createElement('div')
   head.textContent=title;text.className='rtext';text.textContent='Loading…';text.tabIndex=0
   sheet.replaceChildren(head,text);sheet.showModal();text.focus()
   try{
     const response=await fetch(path)
     if(!response.ok)throw Error(response.status)
     const page=new DOMParser().parseFromString(await response.text(),'text/html')
     for(const e of page.querySelectorAll('script,style,link,meta,title'))e.remove()
     // The way back is B.
     page.querySelector('a[href="/"]')?.parentNode.remove()
     text.replaceChildren(...[...page.body.childNodes].map(n=>document.importNode(n,true)))
   }catch{text.textContent='This page could not be loaded. Try again later.'}
 },
 pad(hit,dx,dy){
   const text=sheet.querySelector('.rtext')
   if(hit(BUTTONS.b)||hit(BUTTONS.a)||hit(BUTTONS.menu))sheet.close()
   else if(dy)text.scrollBy({top:dy*text.clientHeight*.3})
   else if(hit(BUTTONS.lt)||hit(BUTTONS.rt))text.scrollBy({top:(hit(BUTTONS.rt)?1:-1)*text.clientHeight*.9})
 }
}
function read(e){
 const link=e.target.closest?.('a[href]'),path=link?.getAttribute('href')
 if(!papers.includes(path)||!document.body.classList.contains('controller'))return
 e.preventDefault();paper.open(path,link.textContent)
}
