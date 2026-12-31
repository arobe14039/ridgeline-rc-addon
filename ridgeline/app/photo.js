// Photo mode: a free camera around the vehicle, looks for the picture, and saving it.
// Alone the game stands still, with others it goes on.
// The live picture gets its look from the page (filters and layers over the canvas).
// `develop` does the same sums on the saved picture, because Safari has no filters there.
const {min,max,hypot,sin,cos,asin,atan2,PI,round}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
// color, contrast, tint (each channel times this), dark corners, grain
export const styles=[
 {name:'Natural',color:1,contrast:1,tint:[1,1,1],corners:0,grain:0},
 {name:'Toy box',color:1.32,contrast:1.05,tint:[1,.99,.95],corners:.4,grain:0},
 {name:'Golden',color:1.12,contrast:1.02,tint:[1,.93,.78],corners:.45,grain:0},
 {name:'Cool',color:.95,contrast:1.05,tint:[.86,.95,1],corners:.35,grain:0},
 {name:'Old film',color:.68,contrast:1.12,tint:[1,.93,.82],corners:.7,grain:.16},
 {name:'Black and white',color:0,contrast:1.16,tint:[1,1,1],corners:.55,grain:.1}
]
// Blur in pixels at 800 lines, see render.js.
export const blurs=[0,3,6,10,15]
// How dark a place is, from its distance to the middle (1 is the corner).
const shade=(r,k)=>1-k*clamp((r-.45)/.55,0,1)**1.6
// The look on raw pixels, the same sums as the page's own saturate and contrast.
export function develop(data,width,height,{color:s,contrast:c,tint,corners,grain},random=Math.random){
 const m=[.213+.787*s,.715-.715*s,.072-.072*s,.213-.213*s,.715+.285*s,.072-.072*s,.213-.213*s,.715-.715*s,.072+.928*s],far=hypot(width,height)/2
 for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i+=4){
   const r=data[i],g=data[i+1],b=data[i+2],k=corners?shade(hypot(x-width/2,y-height/2)/far,corners):1,noise=grain?(random()-.5)*255*grain:0
   for(let n=0;n<3;n++)data[i+n]=((clamp(m[n*3]*r+m[n*3+1]*g+m[n*3+2]*b,0,255)-127.5)*c+127.5)*tint[n]*k+noise
 }
 return data
}
// Where the lens is: around a point that can be moved off the vehicle.
export function createLens({solid=()=>false,body=()=>false}={}){
 const s={x:0,y:0,z:0,yaw:0,pitch:.2,far:5,fov:55}
 return {state:s,
   start(cam,p,fov){
     const dx=cam.x-p.x,dy=cam.y-p.y,dz=cam.z-p.z
     s.x=s.y=s.z=0;s.far=clamp(hypot(dx,dy,dz),.6,30);s.yaw=atan2(dx,dz);s.pitch=asin(clamp(dy/hypot(dx,dy,dz),-1,1));s.fov=fov
   },
   orbit(dx,dy){s.yaw-=dx;s.pitch=clamp(s.pitch+dy,-.45,1.45)},
   // Sideways and up as the picture sees it, at most 9 m from the vehicle.
   move(dx,dy){
     s.x+=dx*cos(s.yaw)-dy*sin(s.pitch)*sin(s.yaw);s.z-=dx*sin(s.yaw)+dy*sin(s.pitch)*cos(s.yaw);s.y+=dy*cos(s.pitch)
     const d=hypot(s.x,s.y,s.z);if(d>9){s.x*=9/d;s.y*=9/d;s.z*=9/d}
     s.y=max(-.6,s.y)
   },
   dolly(k){s.far=clamp(s.far*k,.6,30)},
   zoom(by){s.fov=clamp(s.fov+by,10,80)},
   // The place of the lens and what it looks at. Something solid in between pulls it closer.
   at(p){
     const tx=p.x+s.x,ty=p.y+s.y,tz=p.z+s.z,flat=cos(s.pitch),ux=sin(s.yaw)*flat,uy=sin(s.pitch),uz=cos(s.yaw)*flat
     let far=s.far,out=false
     for(let d=0;d<=max(s.far,out?0:12)+.12;d+=.12){
       const at=[tx+ux*d,ty+uy*d,tz+uz*d],own=body(...at)
       // The way out of the vehicle comes first, then it is solid as well.
       if(own&&!out)continue
       if(!out){out=true;far=max(far,d+.15)}
       if(own||solid(...at)){far=max(.3,d-.24);break}
     }
     return {x:tx+ux*far,y:ty+uy*far,z:tz+uz*far,target:[tx,ty,tz],far:hypot(s.x+ux*far,s.y+uy*far,s.z+uz*far)}
   }}
}
export function createPhoto({solid,body,capture,blurry,opened=()=>{},closed=()=>{},notice=()=>{}}){
 const $=id=>document.getElementById(id),root=$('photo'),lens=createLens({solid,body}),held={},touches=new Map()
 let on=false,style=0,blur=1,wanted=false,busy=false,pinch=0,clean=false
 const label=()=>{
   $('photoStyle').querySelector('b').textContent=styles[style].name
   $('photoBlur').querySelector('b').textContent=blur?blur+' of 4':'Off'
   $('photoBlur').hidden=!blurry()
   const {color,contrast,tint,corners,grain}=styles[style],canvas=document.querySelector('body>canvas'),layer=$('photoLook')
   canvas.style.filter=on&&style?`saturate(${color}) contrast(${contrast})`:''
   layer.hidden=!on||!style
   const stops=[.45,.6,.75,.9,1].map(r=>{const v=round(255*shade(r,corners));return `rgb(${v},${v},${v}) ${round(r*100)}%`})
   // Two layers that multiply: the tint and the corners.
   layer.style.background=`rgb(${tint.map(v=>round(v*255)).join()})`
   layer.firstElementChild.style.background=corners?`radial-gradient(ellipse 70.8% 70.8% at 50% 50%,${stops.join()})`:'none'
   layer.lastElementChild.style.opacity=grain*2.2
 }
 const rest=()=>{for(const k in held)delete held[k];touches.clear()}
 const turn=by=>{style=(style+by+styles.length)%styles.length;label()}
 const soft=by=>{if(blurry())blur=clamp(blur+by,0,blurs.length-1);label()}
 function hide(){clean=!clean;root.classList.toggle('clean',clean)}
 function open(cam,p){
   if(on)return
   on=true;clean=false;root.hidden=false;root.classList.remove('clean')
   lens.start(cam.position,p,cam.fov);rest()
   document.body.classList.add('photo');label();opened()
 }
 function close(){
   if(!on)return
   on=wanted=false;root.hidden=true;$('photoDone').hidden=true
   document.body.classList.remove('photo');label();closed()
 }
 const take=()=>{if(!busy)wanted=true}
 async function save(){
   busy=true
   try{
     const canvas=capture(),g=canvas.getContext('2d'),look=styles[style]
     if(style){const image=g.getImageData(0,0,canvas.width,canvas.height);develop(image.data,canvas.width,canvas.height,look);g.putImageData(image,0,0)}
     root.classList.remove('flash');void root.offsetWidth;root.classList.add('flash')
     const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.93)),name='Ridgeline RC '+new Date().toISOString().slice(0,19).replace('T',' ').replaceAll(':','.')+'.jpg'
     canvas.width=canvas.height=1
     if(!blob)throw Error('No picture')
     await give(blob,name)
   }catch(e){console.error(e);notice('The photo could not be saved')}
   finally{busy=false}
 }
 let link=null
 async function give(blob,name){
   const file=new File([blob],name,{type:'image/jpeg'}),{classList}=document.body
   if(link)URL.revokeObjectURL(link)
   link=URL.createObjectURL(blob)
   // Phones and tablets have a sheet of their own for this, with "Save image" in it.
   if(classList.contains('touch')&&!classList.contains('controller')){
     if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
     $('photoDone').querySelector('img').src=link;$('photoDone').hidden=false
     return
   }
   const a=document.createElement('a')
   a.href=link;a.download=name;document.body.append(a);a.click();a.remove()
   notice('Photo saved to your downloads')
 }
 $('photoStyle').onclick=e=>turn(+e.target.dataset?.by||1)
 $('photoBlur').onclick=e=>{const by=+e.target.dataset?.by;by?soft(by):(blur=(blur+1)%blurs.length,label())}
 $('photoTake').onclick=take;$('photoClose').onclick=close
 $('photoDone').onclick=e=>{if(e.target.tagName!=='IMG')$('photoDone').hidden=true}
 // One finger or the mouse turns, two fingers move, and pinch to go closer.
 const area=$('photoArea'),middle=()=>{const [a,b]=[...touches.values()];return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,hypot(a[0]-b[0],a[1]-b[1])]:[...a,0]}
 area.onpointerdown=e=>{area.setPointerCapture(e.pointerId);if(touches.size<2)touches.set(e.pointerId,[e.clientX,e.clientY])}
 area.onpointermove=e=>{
   if(!touches.has(e.pointerId))return
   const was=middle();touches.set(e.pointerId,[e.clientX,e.clientY]);const now=middle(),dx=now[0]-was[0],dy=now[1]-was[1]
   if(touches.size>1||e.buttons===2||e.shiftKey){
     const step=lens.state.far*2*Math.tan(lens.state.fov*PI/360)/area.clientHeight
     lens.move(-dx*step,dy*step);if(was[2]&&now[2])lens.dolly(was[2]/now[2])
   }else lens.orbit(dx*.006,dy*.005)
 }
 area.onpointerup=area.onpointercancel=e=>{touches.delete(e.pointerId)}
 area.oncontextmenu=e=>e.preventDefault()
 area.addEventListener('wheel',e=>{e.preventDefault();lens.dolly(1.0012**clamp(e.deltaY,-200,200))},{passive:false})
 const dead=(v=0,d=.17)=>Math.sign(v)*max(0,(Math.abs(v)-d)/(1-d))
 const keysOf={x:hide,h:hide,' ':take,enter:take,escape:close,p:close,'[':()=>turn(-1),']':()=>turn(1),'-':()=>soft(-1),'=':()=>soft(1),'+':()=>soft(1)}
 return {open,close,take,lens,rest,
   get on(){return on},get clean(){return clean},get blur(){return blurs[blur]},get wanted(){const w=wanted;wanted=false;return w},save,
   key(k,down){
     if(down&&keysOf[k]&&!held[k])keysOf[k]()
     held[k]=down
   },
   pad(pad,hit,dt){
     const [lx,ly,rx,ry]=[0,1,2,3].map(i=>dead(pad.axes[i])),t=i=>pad.buttons[i]?.value||0
     lens.orbit(rx*dt*2.2,ry*dt*1.6);lens.move(lx*dt*2.4,-ly*dt*2.4)
     lens.dolly(1.9**((t(6)-t(7))*dt));lens.zoom((t(4)-t(5))*dt*26)
     if(hit(0))$('photoDone').hidden?take():$('photoDone').hidden=true
     else if(hit(1)||hit(9))close()
     else if(hit(2))hide()
     else if(hit(14)||hit(15))turn(hit(15)?1:-1)
     else if(hit(12)||hit(13))soft(hit(12)?1:-1)
   },
   // Every frame, after the driving camera had its say.
   film(cam,p,dt){
     const k=n=>+!!held[n]
     lens.orbit((k('arrowright')-k('arrowleft'))*dt*1.6,(k('arrowup')-k('arrowdown'))*dt*1.1)
     lens.move((k('d')-k('a'))*dt*2.4,(k('w')-k('s'))*dt*2.4);lens.zoom((k('q')-k('e'))*dt*26)
     const spot=lens.at(p)
     cam.position.set(spot.x,spot.y,spot.z);cam.lookAt(...spot.target)
     if(cam.fov!==lens.state.fov){cam.fov=lens.state.fov;cam.updateProjectionMatrix()}
     return spot.far
   },
   legend:()=>({only:[[['rs'],'Turn'],['ls','Move'],[['lt','rt'],'Distance'],[['lb','rb'],'Zoom'],[['left','right'],'Look'],...blurry()?[[['up','down'],'Blur']]:[],['a','Take photo'],['x','Hide'],['b','Back']],
    keys:[[['←','→','↑','↓'],'Turn'],['WASD','Move'],['Wheel','Distance'],['Q / E','Zoom'],['[ ]','Look'],...blurry()?[['- +','Blur']]:[],['Space','Take photo'],['H','Hide'],['Esc','Back']]})}
}
