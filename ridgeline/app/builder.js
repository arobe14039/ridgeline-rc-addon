// The build screen of races and of the free-roam garage: a live car on a stage, one
// endless reel per part, and parts that fly off and on as the reels turn. Race parts
// are in raceparts.js, garage parts in garagebuilds.js, their models in racekit.js.
import * as T from 'three'
import {light} from './lighting.js'
import {buildVehicle,fitVehicle,pose} from './vehicle.js'
import {fitRace,part,setupModel,standing} from './racekit.js'
import {reels,namesFor,raceBias,WORTH,randomSetup,FACTORY} from './raceparts.js'
import {palette} from './tuning.js'
import {raceTune} from './race.js'
const {PI,sin,cos,min,max,abs,round,exp}=Math
const clamp=(x,a,b)=>max(a,min(b,x)),mod=(a,n)=>((a%n)+n)%n
const make=(tag,className,...parts)=>{const e=document.createElement(tag);if(className)e.className=className;e.append(...parts);return e}
// Lands past the mark and settles back.
const over=t=>{t=clamp(t,0,1)-1;return 1+2.7*t*t*t+1.7*t*t}
const ease=t=>1-(1-clamp(t,0,1))**3
const ICON=168
// Where the camera goes for each reel: angle, pitch, share of the full distance,
// then how far it looks towards the back of the car.
const views={color:[2.36,.2,1,0],wheels:[2.02,.09,.76,-.2],rear:[.66,.27,.8,.24],front:[2.72,.2,.86,-.22],body:[2.3,.24,1.02,0],motor:[.95,.17,1,0],setup:[1.75,.06,1,0]}
// What a screen offers: its reels, how a pick changes the car and what it says.
// Races use this one; the garage brings its own.
function racePlan(model){
 const kinds=['color','wheels','rear','front'],{base}=model,names=namesFor(base),figure=['Top speed','Launch','Grip']
 return {heading:'Step 2 of 3: customize',stamp:'Locked in',back:'Change car',other:'Surprise me',go:'Lock it in',start:1,photo:true,
  reels:kinds.map((kind,reel)=>({kind,name:reels[reel],cards:names[reel].map((name,i)=>({name,
   look:kind==='color'?i?palette[i]:palette[model.settings[0]]:kind==='rear'?[i,0]:kind==='front'?[0,i]:i}))})),
  tune:parts=>raceTune(model,parts),
  fit(rig,tuned,parts){fitVehicle(rig,tuned);fitRace(rig,parts)},
  figures:parts=>raceBias(parts,base).map((points,i)=>({name:figure[i],change:points*WORTH[i],lit:3+points})),
  // What one part trades by itself.
  trade(parts,focus){
   const alone=FACTORY.slice();alone[focus]=parts[focus]
   const own=raceBias(alone,base).flatMap((v,i)=>v?[make('b',v>0?'up':'down',(v>0?'+':'−')+abs(v)*WORTH[i]+'% '+figure[i].toLowerCase())]:[])
   return own.length?own:[make('span','',focus?parts[focus]?'Balanced':'As it comes: balanced':'Cosmetic only')]
  },
  remix:()=>randomSetup()}
}

export function createBuilder({gl,sound}){
 const root=make('section');root.id='builder';root.hidden=true;root.setAttribute('aria-label','Build your car')
 document.body.append(root)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.1,80)
 scene.environmentIntensity=.95
 const studio={sky:0x35526b,ground:0x141a20,ambient:.85,panels:[[2.4,.85,3,9,0xfff3e2,13],[-.9,.5,2,8,0xa9d2ff,11],[.5,1.4,7,3,0xffffff,8],[-2.6,.25,9,1,0xffa56a,6],[1.7,.3,1.2,7,0xffffff,8]]}
 scene.userData.studio=studio

 // ---- Stage ------------------------------------------------------------------------
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{time:{value:0},accent:{value:new T.Color(0xff702b)},center:{value:new T.Vector2(.5,.5)},aspect:{value:1.6},kick:{value:0}},
  vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 at;uniform float time,aspect,kick;uniform vec3 accent;uniform vec2 center;
  float band(float x,float w){return smoothstep(0.,.006,x)*smoothstep(w+.006,w,x);}
  void main(){
   vec2 p=(at-center)*vec2(aspect,1.);float r=length(p*vec2(.8,1.));
   vec3 c=mix(vec3(.075,.24,.33),vec3(.012,.035,.06),smoothstep(.05,.95,r));
   c+=accent*accent*.42*exp(-r*r*6.5)*(1.+kick);
   // Slanted speed stripes drift past, wide and narrow.
   float s=p.x+p.y*.42;
   float a=fract(s*1.15-time*.045),b=fract(s*2.3+time*.03+.3);
   c+=(vec3(.05,.12,.15)+accent*.1)*band(a,.3)*(.45+.55*smoothstep(-.6,.5,p.y));
   c+=accent*band(b,.035)*.2*(1.+2.*kick);
   // A halftone that fades towards the floor.
   vec2 q=vec2(p.x+p.y,p.y-p.x)*34.;float d=length(fract(q)-.5),size=.36*smoothstep(-.1,.62,p.y+.12*sin(p.x*3.+time*.4));
   c+=vec3(.045,.1,.12)*smoothstep(size,size-.12,d);
   // Two beams from the rig above.
   for(int i=0;i<2;i++){float k=float(i)*2.-1.,x=p.x-k*(.42+.08*sin(time*.35+k));c+=vec3(.1,.13,.14)*exp(-abs(x+k*(p.y-.6)*.35)*(9.-5.*(.6-p.y)))*smoothstep(-.3,.7,p.y);}
   c*=1.-.35*smoothstep(.5,1.1,length((at-.5)*vec2(1.1,1.)));
   gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.,1.);
   #include <colorspace_fragment>
  }`}))
 backdrop.frustumCulled=false;backdrop.renderOrder=-10;scene.add(backdrop)
 const table=new T.Group();scene.add(table)
 const top=document.createElement('canvas');top.width=top.height=1024
 {
  const c=top.getContext('2d');c.translate(512,512)
  c.fillStyle='#1d2126';c.beginPath();c.arc(0,0,512,0,2*PI);c.fill()
  // Rubber pit mat with a printed grid, a gauge ring and the maker's name.
  c.save();c.clip();c.strokeStyle='#ffffff0d';c.lineWidth=1.5
  for(let i=-512;i<512;i+=32){c.beginPath();c.moveTo(i,-512);c.lineTo(i,512);c.moveTo(-512,i);c.lineTo(512,i);c.stroke()}
  let seed=7;for(let i=0;i<26000;i++){seed=seed*48271%2147483647;const x=seed%1024-512;seed=seed*48271%2147483647;const y=seed%1024-512;c.fillStyle=i%2?'#ffffff0b':'#00000026';c.fillRect(x,y,2,2)}
  c.restore()
  c.strokeStyle='#ff7a30';c.lineWidth=5;c.beginPath();c.arc(0,0,486,0,2*PI);c.stroke()
  c.strokeStyle='#dfe6eb';for(let i=0;i<120;i++){c.lineWidth=i%10?2:5;c.beginPath();c.moveTo(0,-478);c.lineTo(0,i%10?-466:-452);c.stroke();c.rotate(PI/60)}
  c.fillStyle='#e8edf0';c.font='italic 900 44px "Arial Narrow",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(let k=0;k<4;k++){[...'RIDGELINE RACING'].forEach((l,i)=>{c.save();c.rotate((i-7.5)*.063);c.fillText(l,0,-418);c.restore()});c.rotate(PI/2)}
  c.setLineDash([26,18]);c.strokeStyle='#ffffff30';c.lineWidth=4;c.beginPath();c.arc(0,0,376,0,2*PI);c.stroke()
 }
 const mat=new T.CanvasTexture(top);mat.colorSpace=T.SRGBColorSpace;mat.anisotropy=8
 const disc=new T.Mesh(new T.CircleGeometry(2.62,96),new T.MeshStandardMaterial({map:mat,roughness:.9,metalness:0,envMapIntensity:.45}));disc.rotation.x=-PI/2;disc.receiveShadow=true;table.add(disc)
 const edge=new T.Mesh(new T.CylinderGeometry(2.62,2.7,.13,96,1,true),new T.MeshStandardMaterial({color:0x9aa2a8,roughness:.25,metalness:.9}));edge.position.y=-.066;table.add(edge)
 const glow=new T.Mesh(new T.TorusGeometry(2.7,.022,8,128),new T.MeshBasicMaterial({color:0xff8a3c}));glow.rotation.x=PI/2;glow.position.y=-.12;table.add(glow)
 // The floor fades out before its edge would show.
 const fade=document.createElement('canvas');fade.width=fade.height=256
 {const c=fade.getContext('2d'),g=c.createRadialGradient(128,128,40,128,128,128);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,256,256)}
 const floor=new T.Mesh(new T.CircleGeometry(9,64),new T.MeshStandardMaterial({color:0x10212b,roughness:.28,metalness:.3,transparent:true,alphaMap:new T.CanvasTexture(fade),depthWrite:false}))
 floor.rotation.x=-PI/2;floor.position.y=-.14;floor.receiveShadow=true;floor.renderOrder=-5;scene.add(floor)
 scene.add(new T.HemisphereLight(0xf7fbff,0x7d8b9a,.45))
 for(const [x,y,z,c,i] of [[4,6,-4,0xfff2d8,2.7],[-4,2,3,0x7fc4ff,3.1],[1,2.4,4,0xffac6b,1.5]]){
  const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)
  if(y===6){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-3,right:3,bottom:-3,top:3,far:17});l.shadow.normalBias=.008}
 }
 const flash=new T.PointLight(0xffffff,0,6,1.6);scene.add(flash)
 // Dust rings and sparks from the landing parts. One pool for all of them.
 const dots=document.createElement('canvas');dots.width=dots.height=64
 {const c=dots.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'#fffa');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,64,64)}
 const COUNT=120,motes=Array.from({length:COUNT},()=>({life:0})),dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.BufferAttribute(new Float32Array(COUNT*3),3));dust.setAttribute('color',new T.BufferAttribute(new Float32Array(COUNT*4),4));dust.setAttribute('size',new T.BufferAttribute(new Float32Array(COUNT),1))
 const cloud=new T.Points(dust,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:new T.CanvasTexture(dots)},scale:{value:600}},
  vertexShader:'attribute float size;attribute vec4 color;varying vec4 tone;uniform float scale;void main(){tone=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-v.z;gl_Position=projectionMatrix*v;}',
  fragmentShader:'uniform sampler2D map;varying vec4 tone;void main(){gl_FragColor=tone*texture2D(map,gl_PointCoord);\n#include <colorspace_fragment>\n}'}))
 cloud.frustumCulled=false;scene.add(cloud)
 let nextMote=0
 function puff(x,y,z,n,spark){
  for(let i=0;i<n;i++){
   const a=Math.random()*2*PI,v=(spark?1.6:.7)*(.4+Math.random()),o=motes[nextMote=(nextMote+1)%COUNT]
   Object.assign(o,{x,y,z,vx:cos(a)*v,vz:sin(a)*v,vy:spark?1+Math.random()*2:.15+Math.random()*.3,life:1,rate:spark?2.4:1.5,size:spark?.035:.16+Math.random()*.16,spark})
  }
 }
 function drift(dt){
  const {position:p,color:c,size:s}=dust.attributes
  motes.forEach((o,i)=>{
   if(o.life>0){
    o.life-=dt*o.rate;o.x+=o.vx*dt;o.y=max(.01,o.y+o.vy*dt);o.z+=o.vz*dt
    if(o.spark)o.vy-=7*dt;else{o.vx*=exp(-dt*3);o.vz*=exp(-dt*3);o.size+=dt*.3}
   }
   const k=max(0,o.life||0);p.setXYZ(i,o.x||0,o.y||0,o.z||0);s.setX(i,k?o.size:0)
   o.spark?c.setXYZW(i,1,.62,.2,k):c.setXYZW(i,.6,.68,.74,k*.3)
  })
  p.needsUpdate=c.needsUpdate=s.needsUpdate=true
 }

 // ---- Part pictures ----------------------------------------------------------------
 // Drawn by the same renderer into a corner of the canvas, a few per frame.
 const booth=new T.Scene(),lens=new T.PerspectiveCamera(22,1,.01,30),pictures=new Map(),queue=[]
 booth.environmentIntensity=1.25;booth.add(new T.HemisphereLight(0xffffff,0x9aa8b8,1.1))
 // The same kinds of lights as the stage, so a part's shaders are ready before it is picked.
 for(const [x,y,z,i] of [[3,5,4,3],[-4,2,2,1.6],[0,-3,1,.2]]){const l=new T.DirectionalLight(0xffffff,i);l.position.set(x,y,z);if(y===5){l.castShadow=true;l.shadow.mapSize.set(256,256);l.shadow.normalBias=.008}booth.add(l)}
 booth.add(new T.PointLight(0xffffff,0,1))
 function subject(rig,base,kind,index,look){
  const g=new T.Group()
  if(kind==='color'){
   const m=new T.MeshPhysicalMaterial({color:look,clearcoat:1,clearcoatRoughness:.05,roughness:.3,metalness:.2})
   // A sprayed test panel, bent like a fender.
   const p=new T.PlaneGeometry(1,.74,40,24),q=p.attributes.position
   for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);q.setZ(i,-.55*x*x-.5*max(0,y)**2+.06*Math.tanh((y+.1)*16))}
   p.computeVertexNormals();m.side=T.DoubleSide;g.add(new T.Mesh(p,m));g.userData.dispose=()=>{p.dispose();m.dispose()};g.rotation.set(-.25,.5,.08);return [g,0,.1]
  }
  if(kind==='wheels'){
   const {tire,mount}=rig.wheels[0],w=index?part(base,1,index).clone():new T.Group()
   if(!index)for(const o of rig.race?.stock?.[0]??tire.children){const c=o.clone();c.visible=true;w.add(c)}
   const h=new T.Group();h.add(w)
   // Factory wheels already face the left side of the car.
   if(!index)h.rotation.y=base.bike?-PI/2:mount.position.x<0?PI/2:-PI/2
   g.add(h);return [g,.62,.16]
  }
  if(kind==='setup'||kind==='motor'){g.add(setupModel(look).clone());return kind==='motor'?[g,.75,.42]:[g,.5,.12]}
  const [rear,front]=look,back=rear?part(base,2,rear).clone():kind!=='front'&&rig.wing?rig.wing.clone():null,nose=front?part(base,3,front).clone():null
  if(kind==='body'){
   // The whole vehicle with the kit on. Parts hang from the ground at rest.
   const o=mini.clone(),wing=o.getObjectByName('wing')
   if(rear){back.position.y=-standing(base);o.add(back);if(wing)wing.visible=rear===5}
   if(nose){nose.position.y=-standing(base);o.add(nose)}
   g.add(o);return [g,2.25,.2,size[0]*.5,size[1]/2-standing(base)+.06]
  }
  const o=back??nose
  if(!o)return null
  o.visible=true;g.add(o);return [g,back?.86:PI-.8,.34]
 }
 function picture(job){
  const {base,rig,kind,index,card,canvas}=job,c=canvas.getContext('2d')
  if(card.old&&kind!=='color'){
   // A build from the old garage: a bookmark, with the number of its slot.
   c.fillStyle='#ffb27d';c.beginPath();c.moveTo(44,22);c.lineTo(124,22);c.lineTo(124,146);c.lineTo(84,114);c.lineTo(44,146);c.fill()
   c.fillStyle='#16202a';c.font='900 56px Arial,sans-serif';c.textAlign='center';c.fillText(card.name.match(/\d/)?.[0]??'★',84,84);return
  }
  const found=subject(rig,base,kind,index,card.look)
  if(!found){
   c.strokeStyle='#9fb1bf';c.lineWidth=7;c.beginPath();c.arc(ICON/2,ICON/2,36,0,2*PI);c.moveTo(ICON/2-25,ICON/2+25);c.lineTo(ICON/2+25,ICON/2-25);c.stroke();return
  }
  const [o,angle,pitch,reach,height]=found;booth.environment=scene.environment;booth.add(o)
  const box=new T.Box3().setFromObject(o),mid=reach?new T.Vector3(0,height,0):box.getCenter(new T.Vector3()),r=reach??box.getSize(new T.Vector3()).length()/2
  lens.position.set(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch)).multiplyScalar(r/sin(11*PI/180)*(kind==='wheels'?.8:kind==='color'?.84:kind==='motor'?.96:kind==='setup'?1.14:reach?1:.7)).add(mid);lens.lookAt(mid)
  lens.near=r*.1;lens.far=r*20;lens.updateProjectionMatrix()
  snap(booth,lens,ICON,ICON,canvas,1.15);booth.remove(o);o.userData.dispose?.()
 }
 // Draws a scene into a small canvas by way of the main one.
 function snap(what,camera,w,h,canvas,exposure){
  const el=gl.domElement,fit=min(1,el.width/w,el.height/h)
  w=Math.floor(w*fit);h=Math.floor(h*fit)
  const ratio=gl.getPixelRatio(),before=gl.toneMappingExposure,W=w/ratio,H=h/ratio
  gl.setScissorTest(true);gl.setScissor(0,0,W,H);gl.setViewport(0,0,W,H);gl.setClearColor(0,0);gl.toneMappingExposure=exposure
  gl.clear();gl.render(what,camera)
  const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(el,0,el.height-h,w,h,0,0,canvas.width,canvas.height)
  gl.setScissorTest(false);const size=gl.getSize(new T.Vector2());gl.setViewport(0,0,size.x,size.y);gl.toneMappingExposure=before
 }
 function icon(kind,index,card){
  // Paint depends on nothing but its color; parts depend on the vehicle.
  const look=kind==='color'?card.look??model.base.color:card.look,key=kind==='color'?'paint:'+look.toString(16):[model.base.id,kind,card.old?card.name:index,kind==='body'?rig.model.pick.paint:''].join(':')
  if(!pictures.has(key)){
   const canvas=make('canvas');canvas.width=canvas.height=ICON;pictures.set(key,canvas)
   queue.push({base:model.base,rig,kind,index,card:{...card,look},canvas})
  }
  return pictures.get(key)
 }

 // ---- Controls ---------------------------------------------------------------------
 const view=make('div','bview'),title=make('h2'),label=make('p','bpart'),trade=make('p','btrade'),stats=make('div','bstats'),track=make('div','breels'),stamp=make('div','bstamp','Locked in')
 label.setAttribute('aria-live','polite')
 const act=(text,key,run,cls='')=>{const b=make('button',cls,text);b.dataset.key=key;b.onclick=run;return b}
 const back=act('Change car','back',()=>leave()),mix=act('Surprise me','mix',()=>shuffle()),done=act('Lock it in','confirm',()=>confirm(),'bgo')
 const head=make('small'),words=[back,mix,done].map(b=>b.firstChild)
 const hint=(b,key)=>{const k=make('kbd','bkey',key);k.setAttribute('aria-hidden','true');b.prepend(k)}
 hint(back,'B');hint(mix,'Y');hint(done,'A')
 stats.replaceChildren(...[0,1,2].map(()=>make('div','',make('span'),make('i','',...Array.from({length:5},()=>make('b'))),make('em'))))
 root.append(view,make('div','bhead',head,title),make('div','bpanel',make('div','bname',label,trade),stats,track),make('div','bfoot',back,mix,done),stamp)
 let rig,mini,model,plan,parts=[...FACTORY],focus=0,columns=[],visit=0,ready=false,finish=null,cancel=null,on=false
 function column(reel){
  const {kind,name:heading,cards}=plan.reels[reel],n=cards.length,window_=make('div','bwindow'),up=act('','up'+reel,()=>{aim(reel);step(-1)},'bstep'),down=act('','down'+reel,()=>{aim(reel);step(1)},'bstep down')
  up.setAttribute('aria-label','Previous '+heading.toLowerCase());down.setAttribute('aria-label','Next '+heading.toLowerCase());up.tabIndex=down.tabIndex=-1
  const el=make('div','breel',make('h3','',heading),up,window_,down),col={el,window_,n,at:parts[reel],speed:0,goal:parts[reel],drag:null,cards:[]}
  window_.tabIndex=0;window_.setAttribute('role','listbox');window_.setAttribute('aria-label',heading);window_.dataset.key='reel'+reel
  window_.onfocus=()=>aim(reel)
  col.cards=cards.map((c,i)=>{
   const card=make('div','bcard',icon(kind,i,c));card.setAttribute('role','option');card.setAttribute('aria-label',c.name)
   window_.append(card);return card
  })
  window_.append(make('div','bframe'))
  // Drag or flick to spin, tap a card to bring it round, or use the mouse wheel.
  window_.onpointerdown=e=>{if(leaving)return;aim(reel);window_.setPointerCapture(e.pointerId);col.drag={y:e.clientY,from:col.at,moved:0,t:performance.now(),v:0}}
  window_.onpointermove=e=>{
   const d=col.drag;if(!d)return
   const at=d.from-(e.clientY-d.y)/col.gap,now=performance.now();d.v=d.v*.6+.4*(at-col.at)/max(.004,(now-d.t)/1000);d.t=now
   d.moved=max(d.moved,abs(e.clientY-d.y));col.at=at
  }
  const release=e=>{
   const d=col.drag;if(!d)return;col.drag=null
   if(d.moved<7&&e.type==='pointerup'){
    const box=window_.getBoundingClientRect(),off=(e.clientY-box.top-box.height/2)/col.gap
    col.goal=round(col.at)+round(off)
   }else col.goal=round(col.at+clamp((performance.now()-d.t<80?d.v:0)*.14,-n/2,n/2))
   commit(reel)
  }
  window_.onpointerup=window_.onpointercancel=release
  let rest=0
  window_.onwheel=e=>{e.preventDefault();if(leaving)return;aim(reel);rest+=e.deltaY;if(abs(rest)>=40){step(Math.sign(rest));rest=0}}
  return col
 }
 function aim(reel){
  if(reel===focus&&columns[reel].el.classList.contains('on'))return
  focus=reel;orbit=0;tilt=0
  columns.forEach((c,i)=>c.el.classList.toggle('on',i===reel));say()
 }
 function step(by){
  const col=columns[focus];col.goal=round(col.goal)+by;commit(focus)
  sound.knock('crayon',1.6,0,0)
 }
 // The part under the frame goes onto the car.
 function commit(reel){
  const col=columns[reel],index=mod(round(col.goal),col.n)
  if(index===parts[reel])return
  const next=parts.slice();next[reel]=index;parts=next;swap(reel);say()
 }
 function say(){
  const card=plan.reels[focus].cards[parts[focus]],figures=plan.figures(parts)
  label.textContent=card.name
  trade.replaceChildren(...(plan.trade?.(parts,focus)??[make('span','',card.note)]))
  ;[...stats.children].forEach((row,i)=>{
   const {name,change:v,lit}=figures[i];row.firstChild.textContent=name;[...row.children[1].children].forEach((b,k)=>b.classList.toggle('lit',k<lit))
   const text=v?(v>0?'+':'−')+abs(v)+'%':plan.trade?'Base':''
   if(row.lastChild.textContent!==text){row.lastChild.textContent=text;row.classList.remove('bump');void row.offsetWidth;row.classList.add('bump')}
   row.dataset.sign=Math.sign(v)
  })
  columns.forEach((c,r)=>c.cards.forEach((card,i)=>card.setAttribute('aria-selected',String(i===parts[r]))))
 }
 function shuffle(){
  if(leaving)return
  const next=plan.remix(parts)
  next.forEach((index,reel)=>{
   const col=columns[reel],from=round(col.goal);if(index!==parts[reel]||plan.photo)col.goal=from+col.n+mod(index-from,col.n)
   if(index!==parts[reel]){parts=parts.slice();parts[reel]=index;swap(reel)}
  })
  say()
 }

 // ---- Motion -----------------------------------------------------------------------
 let time=0,orbit=0,tilt=0,drag=null,spin=0,turn=0,angle=2.36,pitch=.2,zoom=1,shift=0,size=[3.6,1.2,.55]
 let revs=0,wild=0,lift=0,rise=0,squat=0,squash=0,enter=0,leaving=0,moves=[],ghosts=[],roll=0,shot=null,wantShot=false,kick=0
 const hue=new T.Color()
 // The old part is thrown clear, the new one comes in from its own side.
 function toss(object,vx,vy,vz){
  if(!object)return
  object.updateWorldMatrix(true,false)
  const g=object.clone();object.matrixWorld.decompose(g.position,g.quaternion,g.scale);g.visible=true;scene.add(g)
  const holder=new T.Group();scene.add(holder)
  // Turn about the middle of the part, not the middle of the car.
  const mid=new T.Box3().setFromObject(g).getCenter(new T.Vector3());holder.position.copy(mid);holder.add(g);g.position.sub(mid)
  ghosts.push({g:holder,vx,vy,vz,rx:vz*2.2,rz:-vx*2.2,t:0})
 }
 function swap(reel){
  const race=rig.race,{kind}=plan.reels[reel]
  rig.p.updateWorldMatrix(true,true)
  const across=v=>new T.Vector3(v,0,0).applyQuaternion(rig.p.quaternion)
  if(kind==='wheels'){
   const seats=[...new Set(rig.wheels)]
   seats.forEach(({mount,tire},i)=>{const s=model.base.bike?(i?1:-1):Math.sign(mount.position.x),d=across(s*2.6);toss(race?.wheels?.[i]??tire,d.x,1.6+Math.random(),d.z)})
  }
  if(kind==='rear'||kind==='body')toss(race?.holders[2]??(rig.wing?.visible?rig.wing:null),0,3,2.4)
  if(kind==='front'||kind==='body')toss(race?.holders[3],0,2,-2.8)
  while(ghosts.length>10)drop(ghosts.shift())
  plan.fit(rig,plan.tune(parts),parts)
  // A body kit is a rear and a front at once.
  const added=kind==='body'?['rear','front']:kind==='motor'?[]:[kind]
  moves=moves.filter(m=>!added.includes(m.kind));for(const k of added)moves.push({kind:k,t:0,hit:false})
  if(kind==='color'){spin=7.5;rise=max(rise,.9)}
  if(kind==='wheels')rise=2.5
  // The new ride height shows as the car drops onto its springs.
  if(kind==='setup')rise=1.9
  if(kind==='motor'){
   // The motor drops in and the wheels spin up, longer for a wilder one.
   const card=plan.reels[reel].cards[parts[reel]],g=setupModel(card.look??'motor0').clone();scene.add(g)
   for(const m of moves)m.g?.removeFromParent()
   moves=moves.filter(m=>!m.g);moves.push({kind,t:0,hit:false,g});revs=0;wild=card.values[0]
  }
 }
 const drop=o=>o.g.removeFromParent()
 function land(power){squash=max(squash,power);kick=min(1,kick+power*.8);sound.knock('radio',5*power,0,0)}
 function animate(dt){
  for(const o of [...ghosts]){
   o.t+=dt;o.vy-=9*dt;o.g.position.x+=o.vx*dt;o.g.position.y+=o.vy*dt;o.g.position.z+=o.vz*dt;o.g.rotation.x+=o.rx*dt;o.g.rotation.z+=o.rz*dt
   o.g.scale.setScalar(max(.001,1-max(0,o.t-.18)/.42));if(o.t>.6){drop(o);ghosts.splice(ghosts.indexOf(o),1)}
  }
  for(const m of [...moves]){
   m.t+=dt
   if(m.kind==='wheels'){
    const seats=[...new Set(rig.wheels)]
    seats.forEach(({tire},i)=>{
     const w=rig.race?.wheels?.[i],list=w?[w]:tire.children,t=(m.t-.05-i*.045)/.3,k=over(t),side=model.base.bike?0:Math.sign(rig.wheels[i].mount.position.x)
     for(const o of list){o.userData.home??=o.position.clone();o.position.copy(o.userData.home);o.position.x+=(1-k)*(side||(i?1:-1))*1.5;o.userData.full??=o.scale.clone();o.scale.copy(o.userData.full).multiplyScalar(max(.01,min(1,.4+.6*k)))}
     tire.rotation.x=(1-ease(t))*-9
    })
    if(!m.hit&&m.t>.38){m.hit=true;sound.knock('tire',5,0,0)}
   }
   if(m.kind==='rear'||m.kind==='front'){
    const o=rig.race?.holders[m.kind==='rear'?2:3]??(m.kind==='rear'?rig.wing:null)
    if(o){
     o.userData.home??=o.position.clone();const t=(m.t-.06)/.3,k=over(t),far=1-k
     o.position.copy(o.userData.home);m.kind==='rear'?(o.position.y+=far*1.1,o.position.z+=far*.7):(o.position.y+=far*.25,o.position.z-=far*1.4)
     o.scale.setScalar(max(.01,.5+.5*min(1.04,k)))
     if(t>=1)o.scale.setScalar(1)
    }
    if(!m.hit&&m.t>.27){
     m.hit=true;if(o||m.kind==='rear')land(.75)
     if(o){const p=new T.Box3().setFromObject(o).getCenter(new T.Vector3());puff(p.x,p.y,p.z,9,true)}
    }
   }
   if(m.kind==='color'){
    // A light runs over the fresh paint.
    const t=m.t/.6;flash.intensity=t<1?38*sin(PI*t):0;flash.position.set(1.1,1.7,-2.4+4.8*t);if(!m.hit&&t>.2){m.hit=true;sound.knock('spray',3,0,0)}
   }
   if(m.kind==='motor'){
    const t=m.t/.34,k=ease(t);m.g.visible=t<1.15
    m.g.position.set(0,size[1]*.55+(1-k)*1.5,-size[0]*.1);m.g.rotation.set(0,3*(1-k),0);m.g.scale.setScalar(1.7*(t<1?1:max(.01,(1.15-t)/.15)))
    if(!m.hit&&t>=1){m.hit=true;land(.5);puff(0,size[1]*.55,-size[0]*.1,8,true);revs=.6+wild*.25}
   }
   if(m.t>.9){m.g?.removeFromParent();moves.splice(moves.indexOf(m),1)}
  }
  // The body hops off the ground for a wheel change and drops back on its springs.
  const falling=lift>0||rise>0
  if(falling){rise-=9.5*dt;lift+=rise*dt;if(lift<=0){const v=-rise;lift=rise=0;land(min(1,v*.32));for(const {mount} of new Set(rig.wheels)){const p=mount.getWorldPosition(new T.Vector3());puff(p.x,.03,p.z,5)}}}
  spring.v+=(-spring.x*260-spring.v*15)*dt
  if(squash){spring.v-=squash*1.7;squash=0}
  spring.x=clamp(spring.x+spring.v*dt,-.14,.14);kick*=exp(-dt*4)
 }
 const spring={x:0,v:0}
 function place(dt){
  const base=model.base,m=rig.model,ride=m.droop-9.81/(4*m.spring),q=new T.Quaternion(),stage=turn
  let z=0,dive=0,steer=.32*sin(time*.5)*(plan.reels[focus].kind==='wheels'?1.4:.8)
  if(enter<1){enter=min(1,enter+dt/.85);const k=ease(enter);z=(1-k)*7;roll-=dt*(1-k)*26;dive=sin(PI*min(1,enter*1.05))*-.05*(enter>.45?1:-.4);if(enter===1){land(.5);kick=.6}}
  if(revs>0){
   // A burnout on the spot, with the tail down.
   revs=max(0,revs-dt);const k=min(1,revs*3);roll-=dt*k*(22+wild*14);dive=.014*k*(1+wild*.4)
   for(const s of [-1,1])if(Math.random()<k*(.25+wild*.18)){const p=new T.Vector3(model.base.bike?0:s*model.base.track/2,0,base.wheelbase/2).applyAxisAngle(new T.Vector3(0,1,0),stage);puff(p.x,.05,p.z,1)}
  }
  if(leaving){
   const t=leaving-.32;roll-=dt*(26+leaving*20);dive=.05*min(1,leaving*5);steer=0
   if(t>0)z=-9*t*t*2.4
   if(leaving<.55){const back=new T.Vector3(0,0,base.wheelbase/2).applyAxisAngle(new T.Vector3(0,1,0),stage);puff(back.x+(Math.random()-.5)*.8,.06,back.z,2)}
  }
  const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),stage);q.setFromAxisAngle(new T.Vector3(1,0,0),dive).premultiply(yaw)
  const at=new T.Vector3(0,0,z).applyQuaternion(yaw),drop=lift>0?min(lift,.05):0
  at.y=ride+m.radius+spring.x+lift
  pose(rig,at,q,steer*m.drive.lock,roll,Array(4).fill(clamp(ride+spring.x+drop,m.bump,m.droop)))
  if(rig.whip)rig.whip.rotation.x=-spring.v*.22-(enter<1?.2*(1-enter):0)+(leaving?.35:0)
  return z
 }
 function aimCamera(dt,z){
  const W=root.clientWidth,H=root.clientHeight,r=view.getBoundingClientRect(),o=root.getBoundingClientRect(),cx=r.left-o.left+r.width/2,cy=r.top-o.top+r.height/2
  const [A,P,Z,S]=enter<1||leaving?views.color:views[plan.reels[focus].kind],k=1-exp(-dt*5.5)
  const sway=focus?.1*sin(time*.45):.28*sin(time*.32)
  angle+=(A+sway+orbit-angle)*k;pitch+=(clamp(P+tilt,.03,1.2)-pitch)*k;zoom+=(Z*(plan.zoom??1)-zoom)*k;shift+=(S*size[0]-shift)*k
  cam.aspect=W/H
  const half=Math.tan(cam.fov*PI/360),wide=size[0]*(.62+.38*abs(sin(angle)))+.25,high=size[1]+.75+.25*wide*sin(pitch)
  const d=max(wide*H/r.width,high*H/r.height)/(2*half)*zoom*(leaving?1+leaving*.05:1)+size[0]*.18
  const aim=size[1]*.46
  cam.position.set(d*sin(angle)*cos(pitch),aim+d*sin(pitch),shift+d*cos(angle)*cos(pitch));cam.lookAt(0,aim,shift+z*.1)
  cam.setViewOffset(W,H,W/2-cx,H/2-cy,W,H);cam.updateProjectionMatrix()
  const u=backdrop.material.uniforms;u.center.value.set(cx/W,1-cy/H);u.aspect.value=W/H;u.time.value=time;u.kick.value=kick
  hue.setHex(palette[rig.model.pick.paint]??model.base.color);u.accent.value.lerp(hue,1-exp(-dt*3));glow.material.color.copy(u.accent.value).lerp(hue.set(0xffb070),.35)
  cloud.material.uniforms.scale.value=H*gl.getPixelRatio()/(2*half)
 }
 function turnReels(dt){
  columns.forEach((c,reel)=>{
   const height=c.window_.clientHeight,size=min(c.window_.clientWidth-10,height*.4);c.gap=size*.93
   if(!c.drag){
    c.speed+=((c.goal-c.at)*190-c.speed*24)*dt;c.at+=c.speed*dt
    if(abs(c.goal-c.at)<.001&&abs(c.speed)<.01){c.at=c.goal=mod(c.goal,c.n);c.speed=0}
   }else{
    // Under the finger, parts go on as they pass the frame.
    c.speed=0;c.goal=round(c.at);const index=mod(c.goal,c.n);if(index!==parts[reel]){sound.knock('crayon',1.6,0,0);commit(reel)}
   }
   c.cards.forEach((card,i)=>{
    const d=mod(i-c.at+c.n/2,c.n)-c.n/2,far=abs(d)
    card.style.width=card.style.height=size+'px'
    card.style.transform=`translate(-50%,-50%) translateY(${d*c.gap}px) rotateX(${-d*24}deg) scale(${1-.17*min(far,2.4)})`
    card.style.opacity=clamp(1.15-far*.42,0,1)*clamp((c.n/2-far)*2.5,0,1);card.style.zIndex=20-round(far*4);card.classList.toggle('mid',far<.5)
   })
   c.el.style.setProperty('--card',size+'px')
  })
 }

 // ---- In and out -------------------------------------------------------------------
 const rigs=new Map()
 function measure(){
  const box=new T.Box3(),one=new T.Box3()
  rig.p.updateWorldMatrix(true,true)
  rig.p.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return
   for(let q=o;q&&q!==rig.p;q=q.parent)if(q===rig.whip)return
   o.geometry.boundingBox??(o.geometry.computeBoundingBox());box.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
  })
  const s=box.getSize(new T.Vector3());size=[s.z,s.y,s.x]
 }
 function open(options){
  light(gl,scene)
  model=options.model;plan=options.plan??racePlan(model);parts=options.parts.slice();finish=options.done;cancel=options.back
  if(rig)rig.p.visible=false
  const key=model.base.id
  const bare=plan.reels.map(()=>0),stock=plan.tune(bare)
  if(!rigs.has(key))rigs.set(key,buildVehicle(scene,stock))
  rig=rigs.get(key);rig.p.visible=true
  for(const o of ghosts)drop(o)
  for(const m of moves)m.g?.removeFromParent()
  revs=0;ghosts=[];moves=[];queue.length=0;leaving=0;enter=0;lift=rise=0;spin=turn=0;orbit=tilt=0;zoom=1.15;angle=2.7;shot=null;wantShot=false
  plan.fit(rig,stock,bare)
  pose(rig,new T.Vector3(),new T.Quaternion(),0,0,Array(4).fill(standing(model.base)-model.base.radius));measure()
  // A plain copy for the pictures of body kits.
  if(rig.wing)rig.wing.name='wing'
  mini=plan.reels.some(r=>r.kind==='body')?rig.p.clone():null
  // Unfinished pictures from the last visit are drawn again.
  for(const [k,c] of pictures)if(!c.done)pictures.delete(k)
  columns=plan.reels.map((_,reel)=>column(reel))
  track.replaceChildren(...columns.map(c=>c.el));track.style.setProperty('--reels',columns.length)
  // The first look has the factory parts and the build already on.
  plan.fit(rig,plan.tune(parts),parts)
  // The car waits in the wings until the graphics card is ready to draw it.
  const mine=visit=(visit+1)%1e6;ready=false
  const start=()=>{if(mine===visit)ready=true}
  gl.compileAsync(scene,cam).then(start,start);setTimeout(start,4000)
  title.textContent=options.title;head.textContent=plan.heading;stamp.textContent=plan.stamp;[plan.back,plan.other,plan.go].forEach((text,i)=>words[i].data=text)
  focus=-1;aim(plan.start);stamp.classList.remove('show')
  root.classList.toggle('garage',!!options.plan);root.hidden=false;root.classList.remove('leaving');on=true;document.body.classList.add('building');document.activeElement?.blur()
 }
 function close(){
  if(!on)return
  on=false;root.hidden=true;document.body.classList.remove('building');gl.setClearColor(0,1);cam.clearViewOffset()
 }
 function leave(){if(leaving)return;close();cancel?.(parts)}
 function confirm(){
  if(leaving||!on)return
  if(enter<1)enter=1
  ready=true
  wantShot=!!plan.photo;leaving=.001;root.classList.add('leaving');stamp.classList.add('show')
  sound.tone(880,.08);setTimeout(()=>sound.tone(1320,.22),110)
 }
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 view.onpointermove=e=>{if(drag){orbit-=(e.clientX-drag[0])*.009;tilt=clamp(tilt+(e.clientY-drag[1])*.006,-.3,1);drag=[e.clientX,e.clientY]}}
 view.onlostpointercapture=()=>drag=null
 function photo(){
  // The finished car for the lobby, at rest and three-quarter on.
  const lens=new T.PerspectiveCamera(24,1.6,.1,60),canvas=make('canvas');canvas.width=560;canvas.height=350
  const keep=[lift,spring.x,turn,roll];lift=0;spring.x=0;turn=0;const past=leaving;leaving=0;place(0);leaving=past
  for(const o of [backdrop,table,floor,cloud])o.visible=false
  const d=max(size[0]*1.0,size[1]*1.9)/(2*Math.tan(12*PI/180)*1.6)+size[0]*.1
  lens.position.set(d*sin(2.28)*cos(.24),size[1]*.52+d*sin(.24),d*cos(2.28)*cos(.24));lens.lookAt(0,size[1]*.52,0)
  snap(scene,lens,560,350,canvas,1.2)
  for(const o of [backdrop,table,floor,cloud])o.visible=true
  ;[lift,spring.x,turn,roll]=keep
  return canvas
 }
 // Once a frame while the screen is open.
 function render(dt){
  if(!on)return
  dt=min(dt,.05);time+=dt
  if(!ready){turnReels(dt);gl.setClearColor(0x0b2430,1);gl.clear();return}
  spin*=exp(-dt*2.6);turn+=spin*dt
  // Come to rest facing the same way as before.
  if(spin<.9){spin=0;const rest=round(turn/(2*PI))*2*PI;turn+=(rest-turn)*(1-exp(-dt*5))}
  if(wantShot){wantShot=false;moves=[];for(const o of ghosts)drop(o);ghosts=[];home();shot=photo()}
  for(let i=0;i<2&&queue.length;i++){const job=queue.shift();picture(job);job.canvas.done=true}
  if(leaving)leaving+=dt
  animate(dt);const z=place(dt);drift(dt);aimCamera(dt,z);turnReels(dt)
  const exposure=gl.toneMappingExposure;gl.setClearColor(0,1);gl.toneMappingExposure=1.12;gl.render(scene,cam);gl.toneMappingExposure=exposure
  if(leaving>1.05){const run=finish;close();run?.(parts.slice(),shot)}
 }
 // Everything that was still flying in is where it belongs.
 function home(){
  for(const o of [...(rig.race?.wheels??[]),...(rig.race?.stock??[]).flat(),...[...rig.wheels].flatMap(w=>w.tire.children),...Object.values(rig.race?.holders??{}),rig.wing]){
   if(o?.userData.home)o.position.copy(o.userData.home)
   if(o?.userData.full)o.scale.copy(o.userData.full)
  }
 }
 function key(k){
  if(leaving)return
  const by={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]}[k]
  if(by){if(by[0])aim(mod(focus+by[0],columns.length)),sound.knock('crayon',1,0,0);else step(by[1]);return}
  if(k==='enter'||k===' '){
   const b=document.activeElement
   b?.matches?.('#builder .bfoot button')&&b.matches(':focus-visible')?b.click():confirm()
  }
  if(k==='escape'||k==='backspace')leave()
  if(k==='r'||k==='y')shuffle()
 }
 return {scene,open,close,render,key,get on(){return on},get parts(){return parts},
  look(x,y,dt){if(on){orbit-=x*dt*3;tilt=clamp(tilt+y*dt*1.6,-.3,1)}}}
}
