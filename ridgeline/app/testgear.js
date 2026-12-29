// Draws the rest of the Proving Ground's test gear: the washboard, the quarter
// pipe, the carton to drive through, the speed board and the loose things.
// Shapes and places come from lab.js and props.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {washboard,quarter,quarterTop,tunnel,board,jumpBoard,net,createTrap,createJumps} from './lab.js'
import {debris} from './props.js'
import {trafficCone} from './pantry.js'
import {drawDebris} from './debris.js'
import {grain} from './surface.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {speedText,speedUnit,lengthText} from './units.js'
const {PI,sin,cos,min,max,sqrt,hypot,floor}=Math
export function testGear({scene,mat,paint,rand,add,shade,strip,arrow,tape,yellow,ply,wood,white,sides,paints,steel,iron,kraft,cream}){
 const box=(m,x,y,z,w,h,d,r=.05,rx=0,ry=0,rz=0)=>add(new RoundedBoxGeometry(w,h,d,2,min(r,w/2.1,h/2.1,d/2.1)),m,x,y,z,rx,ry,rz)
 const quad=(m,uv,...p)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>p[i]),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>uv[i]),2));g.computeVertexNormals();add(g,m)}

 // ---- Washboard: rods held by a strip of tape on each side ----------------------------------
 {
   const {x,half,z,step,count,rod}=washboard
   for(let i=0;i<count;i++){
     const r=rod(i),Z=z-i*step
     add(new T.CylinderGeometry(r,r,half*2,14).rotateZ(PI/2),i%2?wood:paints[[4,1,0][(i>>1)%3]],x,0,Z)
     for(const s of [-1,1]){add(new T.SphereGeometry(r,14,8),steel,x+s*half,0,Z);box(tape,x+s*(half-.7),r*.55,Z,.5,r*1.02+.03,r*2+.9,.03)}
   }
   shade(x,z-count*step/2,half*2+1.6,count*step+3,.014)
 }

 // ---- Quarter pipe: bent plywood on ribs, a steel edge, a deck on top ---------------------------
 {
   const {x0,x1,z,run,R,back}=quarter,w=x1-x0,xm=(x0+x1)/2,h=quarterTop,at=d=>R-sqrt(R*R-d*d),n=18
   for(let k=0;k<4;k++){
     const a=x0+k*w/4,b=a+w/4-.06
     for(let i=0;i<n;i++){const d=i/n*run,e=(i+1)/n*run,y=at(d)+.012,Y=at(e)+.012,t=v=>R*Math.asin(v/R)/52+k*.31;quad(ply,[[a/15,t(d)],[a/15,t(e)],[b/15,t(e)],[b/15,t(d)]].map(([u,v])=>[u,v]),[a,y,z+d],[a,Y,z+e],[b,Y,z+e],[b,y,z+d])}
   }
   box(wood,xm,h-.13,(z+run+back)/2,w,.28,back-z-run,.06);box(sides[4],xm,h/2-.15,back-.2,w-.2,h-.3,.3)
   add(new T.CylinderGeometry(.16,.16,w+.3,14).rotateZ(PI/2),steel,xm,h+.02,z+run)
   // Painted cheeks with a stripe that follows the bend.
   for(const s of [-1,1]){
     const X=s<0?x0:x1,shape=new T.Shape([[0,0],...Array.from({length:n},(_,i)=>{const d=(i+1)/n*run;return [d,at(d)]}),[back-z,h],[back-z,0]].map(p=>new T.Vector2(...p)))
     add(new T.ExtrudeGeometry(shape,{depth:.3,bevelEnabled:false}).rotateY(-PI/2),sides[2],X+(s<0?0:.3),0,z)
     const out=X+s*.03+(s>0?.3:-.3);for(let i=3;i<n;i++){const d=i/n*run,e=(i+1)/n*run,p=[[out,at(d)*.72,z+d+.3],[out,at(e)*.72,z+e+.3],[out,at(e)*.72+.3,z+e+.3],[out,at(d)*.72+.3,z+d+.3]];quad(white,[[0,0],[1,0],[1,1],[0,1]],...(s>0?[p[1],p[0],p[3],p[2]]:p))}
   }
   // Tape along the joints, arrows up the bend, a dashed line where it begins.
   const on=(m,X,W,d,e,lift=.03)=>{const c=max(2,Math.ceil((e-d)*2));for(let i=0;i<c;i++){const a=d+(e-d)*i/c,b=d+(e-d)*(i+1)/c;quad(m,[[0,0],[0,1],[1,1],[1,0]],[X-W/2,at(a)+lift,z+a],[X-W/2,at(b)+lift,z+b],[X+W/2,at(b)+lift,z+b],[X+W/2,at(a)+lift,z+a])}}
   for(let k=1;k<4;k++)on(tape,x0+k*w/4,.42,.1,run-.25)
   for(const X of [x0+.3,x1-.3])on(tape,X,.4,.1,run-.25)
   for(const k of [.125,.375,.625,.875])for(const d of [2.4,3.7,4.9])for(const s of [-1,1]){
     const X=x0+k*w,y=v=>at(v)+.035,p=[[X+s*1.5,y(d),z+d],[X,y(d+.9),z+d+.9],[X,y(d+1.35),z+d+1.35],[X+s*1.5,y(d+.45),z+d+.45]];quad(yellow,[[0,0],[1,0],[1,1],[0,1]],...(s<0?p:[p[1],p[0],p[3],p[2]]))
   }
   for(let X=x0+1;X<x1;X+=2.2)strip(tape,X,z-.7,X+1.2,z-.7)
   for(const s of [-.25,.25])for(const v of [3,4.6])arrow(xm+s*w,z-v,PI/2)
   shade(xm,z+3,w+3,run+5,.014)
   // Cones and crates of the crew up on the deck stand behind the edge.
   box(kraft,x0+2.4,h+.8,back-1,2.4,1.6,1.7,.06,0,.1);box(tape,x0+2.4,h+1.61,back-1,.5,.04,1.72,.01,0,.1);box(paints[0],x1-2.2,h+.6,back-1,2,1.2,1.4,.12,0,-.15);box(steel,x1-2.2,h+1.32,back-1,.9,.14,.2,.05,0,-.15)
 }

 // ---- The net behind it: string between poles, hung from a rope --------------------------------------
 {
   const {x0,x1,z,top}=net,low=1.3,cord=mat(cream,{roughness:.9}),sag=(x,y)=>.35*sin((x-x0)/(x1-x0)*PI*4)**2*sin((y-low)/(top-low)*PI)
   const line=(m,a,b,r)=>{const d=new T.Vector3().subVectors(b,a);const o=new T.CylinderGeometry(r,r,d.length(),4,1,true);o.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));add(o,m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)}
   const at=(x,y)=>new T.Vector3(x,y,z+.1+sag(x,y)),N=40,M=12
   for(let i=0;i<=N;i++)for(let j=0;j<M;j++){
     const x=x0+(x1-x0)*i/N,y=low+(top-low)*j/M,up=low+(top-low)*(j+1)/M
     line(cord,at(x,y),at(x,up),.035)
     if(i<N)line(cord,at(x,up),at(x0+(x1-x0)*(i+1)/N,up),j===M-1?.08:.035)
   }
   for(let i=0;i<5;i++){const x=x0+(x1-x0)*i/4;add(new T.CylinderGeometry(.2,.24,top+.6,14),i%2?wood:paints[1],x,(top+.6)/2,z+.55);add(new T.SphereGeometry(.34,14,10),paints[0],x,top+.7,z+.55)}
 }

 // ---- A carton without ends ------------------------------------------------------------------------
 {
   const {x,z,half,wall,long,h}=tunnel,W=half+wall
   const print=paint(1024,440,(c,w,H)=>{
     c.fillStyle='#c08c54';c.fillRect(0,0,w,H);for(let i=0;i<w;i+=14){c.fillStyle='rgba(112,68,30,.10)';c.fillRect(i,0,7,H)}
     for(let i=0;i<24;i++){c.fillStyle=i%2?'rgba(255,226,176,.06)':'rgba(96,54,22,.06)';c.beginPath();c.ellipse(rand()*w,rand()*H,60+rand()*120,14+rand()*36,rand(),0,7);c.fill()}
     const ink='#7a3d22';c.fillStyle=c.strokeStyle=ink;c.textAlign='center';c.textBaseline='middle'
     c.font='900 128px sans-serif';c.fillText('1:10 SCALE',w*.42,H*.36,640);c.font='800 52px sans-serif';c.fillText('HANDLE WITH THROTTLE',w*.42,H*.62,640)
     c.lineWidth=9;c.strokeRect(w*.42-350,H*.17,700,H*.6)
     for(const k of [.84,.93]){const X=w*k;c.beginPath();c.moveTo(X,H*.2);c.lineTo(X+34,H*.38);c.lineTo(X+12,H*.38);c.lineTo(X+12,H*.7);c.lineTo(X-12,H*.7);c.lineTo(X-12,H*.38);c.lineTo(X-34,H*.38);c.fill()}
     c.fillRect(w*.8,H*.77,w*.17,9)
   })
   print.wrapS=print.wrapT=T.ClampToEdgeWrapping
   const face=mat(0xffffff,{map:print,roughness:.9}),dark=mat(0x8c6238,{roughness:.95})
   for(const s of [-1,1]){
     box(kraft,x+s*(half+wall/2),h/2,z,wall,h,long,.04);add(new T.PlaneGeometry(long-.1,h-.1),face,x+s*(W+.012),h/2,z,0,s*PI/2)
     // The flaps: two folded back along the sides, one up, one down as a sill.
     for(const e of [-1,1]){box(dark,x+s*(W+.55),h/2,z+e*(long/2-.35),1.5,h-.5,.1,.02,0,s*e*1.05)}
   }
   box(kraft,x,h-.15,z,W*2,.3,long,.04)
   for(const e of [-1,1]){box(kraft,x,h+.75,z+e*(long/2+.42),W*2-.3,1.8,.1,.02,e*.5);box(kraft,x,.03,z+e*(long/2+.8),half*2-.2,.05,1.6,.01)}
   // Tape along the seam of the lid, and lights hung inside.
   box(tape,x,h+.012,z,1.1,.03,long+.1,.01);for(const e of [-1,1])for(const q of [-.36,0,.36])arrow(x,z+q*long,-PI/2)
   const bulb=mat(0xffe0a8,{emissive:0xffb050,emissiveIntensity:2.6})
   for(let i=0;i<9;i++)for(const s of [-1,1]){const v=(i-4)*1.35;add(new T.SphereGeometry(.17,10,8),bulb,x+s*(half-.35),h-.75-.14*sin(i*2.1),z+v);if(i<8)box(iron,x+s*(half-.32),h-.6,z+v+.67,.05,.05,1.36,.02)}
   shade(x,z,W*2+3,long+3,.014)
 }

 // ---- Two boards of lamps: speed on the Brake lane, distance by the cardboard jumps -------------------
 function lampBoard({x,z,w,h,foot},trim){
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=384
   const screen=new T.CanvasTexture(canvas),c=canvas.getContext('2d'),y=foot+h/2;screen.colorSpace=T.SRGBColorSpace;screen.anisotropy=4
   for(const s of [-2,2]){box(steel,x+s,(foot+h)/2,z,.26,foot+h,.26,.08);box(iron,x+s,.1,z,1.2,.2,1.6,.08)}
   box(iron,x,y,z,w,h,.42,.14);box(trim,x,y+h/2+.12,z,w+.2,.24,.6,.08);box(trim,x,y-h/2-.02,z,w+.2,.18,.6,.08)
   // Lit by itself, so it reads the same on every graphics level.
   const glass=new T.Mesh(new T.PlaneGeometry(w-.36,(w-.36)*.6),new T.MeshBasicMaterial({map:screen,toneMapped:true}));glass.position.set(x,y,z+.225);scene.add(glass)
   shade(x,z,w+2,3,.014)
   let wrote=''
   // A title, a large value with its unit, a line below, and the color of both.
   return (title,big,unit,lower,color)=>{
     const key=[title,big,unit,lower].join('|');if(key===wrote)return
     wrote=key;c.fillStyle='#17131a';c.fillRect(0,0,640,384)
     c.textBaseline='middle';c.textAlign='center';c.fillStyle='#8f8596';c.font='800 34px sans-serif';c.fillText(title,320,40,600)
     c.fillStyle=color;c.font='900 190px sans-serif'
     if(!unit)c.fillText(big,320,170,600);else{c.textAlign='right';c.fillText(big,400,170,370);c.textAlign='left';c.font='900 64px sans-serif';c.fillText(unit,424,206,200)}
     c.textAlign='center';c.font='900 58px sans-serif';c.fillText(lower,320,322,604)
     // Rows of lamps rather than a smooth picture.
     c.fillStyle='rgba(23,19,26,.34)';for(let i=0;i<384;i+=8)c.fillRect(0,i,640,2);for(let i=0;i<640;i+=8)c.fillRect(i,0,2,384)
     screen.needsUpdate=true
   }
 }
 const AMBER='#ffc24a',GREEN='#7fe39a',RED='#ff7a4f'
 const speeds=lampBoard(board,paints[1]),trap=createTrap()
 function write(){
   const {mode,speed,stop}=trap.shown,live=mode==='live'
   const lower=mode==='ready'||live?'BRAKE AT THE LINE':mode==='braking'?'STOP!':mode==='missed'?'NO STOP':'STOPPED IN '+lengthText(stop).toUpperCase()
   if(mode==='ready')speeds('BRAKE TEST','GO','',lower,AMBER)
   else speeds(live?'SPEED':'SPEED OVER THE LINE',speedText(speed),speedUnit(),lower,mode==='done'?GREEN:live?AMBER:RED)
 }
 const far=lampBoard(jumpBoard,paints[0]),KEY='ridgeline.jump'
 let kept=0;try{kept=Math.max(0,+localStorage.getItem(KEY)||0)}catch{}
 const jumps=createJumps(kept)
 function measure(){
   const {mode,far:d,best,record}=jumps.shown,[value,unit]=lengthText(d).toUpperCase().split(' ')
   if(mode==='ready')far('JUMP DISTANCE','JUMP','',best?'BEST '+lengthText(best).toUpperCase():'HOW FAR CAN YOU GO?',AMBER)
   else far(mode==='air'?'IN THE AIR':'LAST JUMP',value,unit,mode==='done'&&record?'NEW BEST!':'BEST '+lengthText(Math.max(best,mode==='air'?d:0)).toUpperCase(),mode==='done'?GREEN:AMBER)
 }
 // `movers` are the vehicles near; only your own says whether it is in the air.
 function touch(dt,movers,answer){
   const me=movers.find(m=>m.own&&m.air!==undefined);if(!me)return
   const was=jumps.shown.mode;jumps.step(dt,me.p.x,me.p.z,me.air);measure()
   if(was==='air'&&jumps.shown.mode==='done'&&jumps.shown.record){
     try{localStorage.setItem(KEY,jumps.shown.best)}catch{}
     answer.notify('Longest jump: '+lengthText(jumps.shown.best),me.p);answer.cheer(me.p)
   }
 }
 write();measure()
 // Asks for the unit itself: a listener in units.js would keep the whole course in
 // memory after it closes.
 let unit=speedUnit()

 // ---- Loose things --------------------------------------------------------------------------------------
 const rubber=mat(0x2c2a31,{roughness:.85}),foam=[2,0,1,3].map(i=>mat(['#2f9a92','#e0a02e','#d9583a','#6f9f77'][i],{roughness:.95})),lids=[0,2,1,4].map(i=>paints[i])
 const turned=(points,n=28)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),part=(geometry,material)=>({geometry:geometry.index?geometry.toNonIndexed():geometry,material})
 // The Kitchen's cone, drawn piece by piece.
 const drawn=make=>{const parts=[];make({mat,paint,rand,add:(g,material,x=0,y=0,z=0)=>parts.push(part(g.translate(x,y,z),material))})();return parts}
 // A box whose six sides each have their own field of one picture: +x -x, +y -y, +z -z.
 const sixfold=box=>{const g=box.index?box.toNonIndexed():box,uv=g.attributes.uv,per=uv.count/6;for(let i=0;i<uv.count;i++){const f=floor(i/per);uv.setXY(i,(f%3+uv.getX(i))/3,(1-floor(f/3)+uv.getY(i))/2)}return g}
 const sheetOf=draw=>paint(768,512,c=>{for(let f=0;f<6;f++){c.save();c.beginPath();c.rect(f%3*256,floor(f/3)*256,256,256);c.clip();c.translate(f%3*256,floor(f/3)*256);draw(c,f);c.restore()}})
 const models={
   cone:()=>drawn(trafficCone),
   slick:({tint})=>{
     const tread=[];for(let i=0;i<=8;i++)tread.push([1.25-(i===0||i===8?.12:0),-.45+i*.1125])
     return [part(turned([[.74,-.4],[1.1,-.45],...tread,[1.1,.45],[.74,.4]],36),rubber),part(turned([[.2,-.12],[.72,-.3],[.78,-.38],[.78,.38],[.72,.3],[.2,.2],[.2,-.12]],28),tint?paints[1]:white)]
   },
   pot:({tint})=>[part(turned([[0,0],[.76,0],[.8,.05],[.8,.16],[.77,.2],[.77,1.12],[.8,1.16],[.8,1.3]]),steel),part(turned([[.785,.28],[.785,1.02]]),lids[tint]),part(turned([[.8,1.3],[.74,1.38],[.68,1.36],[.62,1.3],[0,1.3]]),lids[tint]),part(new RoundedBoxGeometry(.7,.42,.04,1,.015).translate(0,.66,.785),white)],
   foam:({tint})=>[part(new RoundedBoxGeometry(2.1,2.1,2.1,3,.22),foam[tint])],
   // The Physics Lab's, sizes from data/physics-lab.json.
   'lab-box':()=>[part(sixfold(new RoundedBoxGeometry(1,1,1,3,.035).translate(0,.5,0)),mat(0xffffff,{roughness:.9,map:sheetOf((c,f)=>{
     c.fillStyle=f===3?'#a8743c':'#c08c54';c.fillRect(0,0,256,256);for(let i=0;i<256;i+=8){c.fillStyle='rgba(112,68,30,.10)';c.fillRect(i,0,4,256)}
     for(let i=0;i<8;i++){c.fillStyle=i%2?'rgba(255,226,176,.07)':'rgba(96,54,22,.07)';c.beginPath();c.ellipse(rand()*256,rand()*256,30+rand()*50,8+rand()*20,rand(),0,7);c.fill()}
     // Tape over the flaps and a little way down the ends, print on the sides.
     const tape=(x,y,w,h)=>{c.fillStyle='rgba(70,34,12,.35)';c.fillRect(x-2,y-2,w+4,h+4);c.fillStyle='#2a6fd0';c.fillRect(x,y,w,h);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x,y,w*.4,h)}
     if(f===2||f===3){c.fillStyle='rgba(70,34,12,.5)';c.fillRect(126,0,4,256);tape(104,0,48,256)}
     else if(f>3)tape(104,0,48,74)
     if(f===2||f===3)return
     c.fillStyle='#7a3d22';c.textAlign='center';c.textBaseline='middle';c.font='900 44px sans-serif';c.fillText('TEST BOX',128,f>3?120:84,214);c.font='800 24px sans-serif';c.fillText('0.4 KG',128,f>3?156:122,200)
     for(const x of [96,160]){c.beginPath();c.moveTo(x,172);c.lineTo(x+18,196);c.lineTo(x+6,196);c.lineTo(x+6,228);c.lineTo(x-6,228);c.lineTo(x-6,196);c.lineTo(x-18,196);c.fill()}
   })}))],
   // Six sewn panels and a cap at each end.
   'lab-ball':()=>[part(new T.SphereGeometry(.5,48,28),mat(0xffffff,{roughness:.42,map:paint(768,384,(c,w,h)=>{
     ;['#d9583a',cream,'#e0a02e',cream,'#2f9a92',cream].forEach((color,i)=>{c.fillStyle=color;c.fillRect(i*w/6,0,w/6,h);c.fillStyle='rgba(60,26,30,.10)';c.fillRect(i*w/6,0,w/40,h)})
     for(let i=0;i<=6;i++){c.fillStyle='rgba(60,30,30,.55)';c.fillRect(i*w/6-1.5,0,3,h)}
     for(const [y,t] of [[0,1],[h,-1]]){c.fillStyle='#2a3442';c.fillRect(0,min(y,y+t*30),w,30);c.fillStyle='rgba(60,30,30,.55)';c.fillRect(0,y+t*30-1.5,w,3)}
   })}))],
   'lab-cone':()=>drawn(trafficCone),
// Cast iron: a pocket near each end goes in to the core, with a steel bar to lift it by.
   'lab-block':()=>{
     const slab=(x,y,w,h,r,Path)=>{const o=new Path();[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([s,t,q])=>o.absarc(x+s*(w/2-r),y+t*(h/2-r),r,q*PI/2,(q+1)*PI/2,false));return o}
     const b=.04,body=slab(0,.5,1.6-2*b,1-2*b,.05,T.Shape),pockets=[-.56,.56];for(const x of pockets)body.holes.push(slab(x,.5,.26+2*b,.52+2*b,.1+b,T.Path))
     const cast=grain(mat(0x4b4d5c,{roughness:.55,metalness:.25}),{scale:3.2,tone:.12,bump:.01,gloss:.2}),pit=mat(0x23212a,{roughness:.9})
     const out=[part(new T.ExtrudeGeometry(body,{depth:1-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:8}).translate(0,0,b-.5),cast)]
     const join=(list,m)=>out.push(part(mergeGeometries(list.map(g=>{const n=g.index?g.toNonIndexed():g;for(const k of Object.keys(n.attributes))if(!['position','normal','uv'].includes(k))n.deleteAttribute(k);return n})),m))
     join(pockets.map(x=>new T.BoxGeometry(.4,.7,.5).translate(x,.5,0)),pit)
     join(pockets.flatMap(x=>[-1,1].map(k=>new T.CylinderGeometry(.045,.045,.6,18).translate(x,.5,k*.4))),steel)
     // Its weight on both faces, in paint that has worn a little.
     const sign=mat(0xffffff,{roughness:.6,map:paint(512,512,(c,w,h)=>{
       c.fillStyle='#e0a02e';c.fillRect(0,0,w,h);c.fillStyle='rgba(120,50,20,.25)';for(let i=0;i<40;i++)c.fillRect(rand()*w,rand()*h,2+rand()*26,2+rand()*4)
       c.strokeStyle=c.fillStyle='#2a2832';c.lineWidth=16;c.strokeRect(26,26,w-52,h-52);c.textAlign='center';c.textBaseline='middle';c.font='900 270px sans-serif';c.fillText('2',w/2,h*.4);c.font='900 120px sans-serif';c.fillText('KG',w/2,h*.76)
     })})
     join([-1,1].map(k=>new RoundedBoxGeometry(.62,.62,.012,2,.005).rotateY(k<0?PI:0).translate(0,.5,k*.5)),sign)
     return out
   },
   ball:({tint})=>[part(new T.SphereGeometry(1,28,18),[paints[1],paints[0],paints[2]][tint]),part(new T.TorusGeometry(1.002,.05,6,40).rotateX(tint),white)]
 }
 const props=drawDebris(scene,debris[3],spec=>models[spec.kind](spec))
 for(const s of debris[3])if(!s.lift||s.kind==='lab-ball'||s.kind==='slick'&&s.lift<.5)shade(s.x,s.z,s.kind==='slick'?3.8:2.4,s.kind==='slick'?3.8:2.4,.014)
 return {props,touch,update(dt,x,z){trap.step(dt,x,z);write();if(unit!==speedUnit()){unit=speedUnit();measure()}}}
}
