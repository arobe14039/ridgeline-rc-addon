// The fairytale castle of toybox.js. Its gate looks toward +z, and a way for
// vehicles leads through the gate, the yard and the keep.
import * as T from './node_modules/three/build/three.module.js'
import {castlePlan} from './standing.js'
const {PI,sin,cos,abs,round,max}=Math,{way}=castlePlan
const pair=f=>{f(-1);f(1)}
// Half a circle on a rectangle, from the ground.
function arch(w,h,path=new T.Shape()){path.moveTo(-w,0);path.lineTo(w,0);path.lineTo(w,h-w);path.absarc(0,h-w,w,0,PI,false);path.lineTo(-w,0);return path}
export function castle(k){
 const {box,turned,rod,add}=k
 const slab=(shape,d,round=0,curve=10)=>new T.ExtrudeGeometry(shape,{depth:d-2*round,bevelEnabled:round>0,bevelSize:round,bevelThickness:round,bevelOffset:-round,bevelSegments:1,curveSegments:curve}).translate(0,0,-d/2+round)
 // An arched window with a frame, a sill and light behind it, looking along `a`.
 const pane=(x,y,z,a,w,h,lit=true)=>{
   const on=(g,paint,out)=>{g.translate(0,0,out).rotateY(a);add(g,paint,x,y,z)}
   on(slab(arch(w*1.32,h+w*.32),.05,.015,5),'cream',.01);on(slab(arch(w,h),.03,0,5),lit?'glow':'night',.03)
   on(new T.BoxGeometry(w*.16,h*.94,.02).translate(0,h*.47,0),'door',.05);on(new T.BoxGeometry(w*1.9,w*.16,.02).translate(0,h*.5,0),'door',.05);on(new T.BoxGeometry(w*3.1,w*.3,.09).translate(0,-w*.12,0),'shade',.03)
 }
 // Stones that stand out a little here and there.
 const stones=(r,x,z,list)=>{for(const [a,y,w=.2] of list){const g=new T.BoxGeometry(w,.1,.05).translate(0,0,r).rotateY(a);add(g,'shade',x,y,z)}}
 // Slim, with a collar under a tall pointed roof. The roof has rows of tiles.
 function tower(x,z,r,h,tall,{y=0,paint='roof',flag=0,windows=[],balcony=0,collar=true}={}){
   turned('stone',[[0,0],[r*1.14,0],[r*1.14,.12],[r*1.02,.22],[r*.95,h*.6],[r*.95,h-.34],[r*1.2,h-.12],[r*1.2,h],[0,h]],x,y,z,18)
   if(!y)turned('shade',[[r*1.16,.0],[r*1.2,.02],[r*1.2,.16],[r*1.1,.2]],x,y,z,18)
   turned('gold',[[r*.97,h-.42],[r*1.03,h-.4],[r*1.03,h-.35],[r*.97,h-.33]],x,y,z,18)
   if(collar)for(let i=0;i<10;i++){const a=i*PI/5;add(new T.BoxGeometry(r*.34,.13,.09).translate(0,0,r*1.15).rotateY(a),'cream',x,y+h+.05,z)}
   const rows=max(5,round(tall/.24)),line=[[0,0],[r*1.32,-.03]]
   for(let i=0;i<rows;i++){const u=i/rows,v=(i+1)/rows,q=t=>r*1.3*(1-t)**1.18;line.push([q(u)+.0,u*tall],[q(v)+r*.055*(1-v),v*tall-.012])}
   line.push([0,tall]);const g=new T.LatheGeometry(line.map(p=>new T.Vector2(...p)),18);add(g.toNonIndexed(),paint,x,y+h+.02,z)
   turned('gold',[[r*1.3,-.05],[r*1.37,-.02],[r*1.33,.03]],x,y+h+.02,z,18)
   const tip=y+h+tall;turned('gold',[[0,-.06],[.05,-.04],[.022,.04],[.06,.1],[.06,.15],[.02,.2],[0,.34]],x,tip,z,10)
   if(flag){rod('gold',x,tip+.45,z,.014,.5,0,0,.014,6);const s=new T.Shape([[0,0],[.5,.05],[.36,.14],[.5,.25],[0,.3]].map(p=>new T.Vector2(...p)));add(slab(s,.02),flag,x+.01,tip+.4,z,0,.35)}
   for(const [a,v,w=.09,t=.34] of windows)pane(x+sin(a)*r*.95,y+v,z+cos(a)*r*.95,a,w,t)
   if(balcony){
     turned('shade',[[r*.9,-.3],[r*1.05,-.22],[r*1.5,-.05],[r*1.55,0],[r*.9,0]],x,y+balcony,z,18);turned('cream',[[r*1.5,.24],[r*1.58,.24],[r*1.58,.3],[r*1.5,.3],[r*1.5,.24]],x,y+balcony,z,18)
     for(let i=0;i<16;i++){const a=i*PI/8;rod('cream',x+sin(a)*r*1.54,y+balcony+.12,z+cos(a)*r*1.54,.022,.26,0,0,.022,6)}
   }
 }
 // A straight wall between two points, with a walk and teeth on top.
 function wall(x0,z0,x1,z1,h,d=.34){
   const long=Math.hypot(x1-x0,z1-z0),a=-Math.atan2(z1-z0,x1-x0),x=(x0+x1)/2,z=(z0+z1)/2,put=(paint,u,y,w,l,t,b,r=.02)=>box(paint,x+cos(a)*u+sin(a)*w,y,z-sin(a)*u+cos(a)*w,l,t,b,r,0,a)
   put('stone',0,h/2,0,long,h,d);put('shade',0,.09,0,long,.18,d+.1);put('cream',0,h-.04,0,long,.1,d+.12)
   const n=round(long/.34);for(let i=0;i<n;i++)if(i%2===0||n<3)for(const s of [-1,1])put('cream',(i+.5)/n*long-long/2,h+.1,s*(d/2-.0),long/n*.95,.2,.1)
   return put
 }
 // ---- Outer walls and the four corner towers
 const X=3.72,Z=2.3,H=1.5
 pair(s=>{wall(s*1.4,Z,s*(X-.4),Z,H);wall(s*1.25,-Z,s*(X-.4),-Z,H);wall(s*X,-Z+.4,s*X,Z-.4,H)
   for(const u of [2.05,2.87])pair(e=>pane(s*u,.62,e*(Z+.17),e>0?0:PI,.1,.42));for(const v of [-.9,0,.9])pane(s*(X+.17),.62,v,s*PI/2,.1,.42)
   // Long banners.
   const cloth=new T.Shape([[-.17,0],[.17,0],[.17,-.82],[0,-.66],[-.17,-.82]].map(p=>new T.Vector2(...p)));add(slab(cloth,.02),s>0?'rose':'lilac',s*2.46,1.36,Z+.22);box('gold',s*2.46,1.37,Z+.23,.42,.04,.04,.01);add(new T.CylinderGeometry(.085,.085,.02,5).rotateX(PI/2),'gold',s*2.46,.98,Z+.235)
   tower(s*X,Z,.54,2.35,1.75,{flag:s>0?'rose':'sun',windows:[[0,1.25],[s*PI/2,1.55],[s*.8,.55,.07,.26]]})
   tower(s*X,-Z,.54,2.75,1.85,{paint:'roof',flag:s>0?'sun':'rose',windows:[[PI,1.5],[s*PI/2,1.75],[0,2.0,.07,.26]]})
   stones(.55,s*X,Z,[[s*.35,.9],[s*1.1,1.2],[-s*.3,.5]]);stones(.55,s*X,-Z,[[PI-s*.4,1.0],[s*1.9,1.35],[s*1.2,.6]])})
 // ---- Gatehouse: an open arch between two slim towers
 const {half:g,high:q}=way
 function portal(z,w,h,d){const s=new T.Shape([[-w,0],[-g,0],[-g,q-g]].map(p=>new T.Vector2(...p)));s.absarc(0,q-g,g,PI,0,true);for(const p of [[g,0],[w,0],[w,h],[-w,h]])s.lineTo(...p);s.closePath();add(slab(s,d,.0,14),'stone',0,0,z)}
 function rim(z,s){for(let i=0;i<=12;i++){const a=PI*i/12;box(i%2?'cream':'shade',cos(a)*(g+.09),q-g+sin(a)*(g+.09),z+s*.02,.2,.21,.08,.02,0,0,a)}for(let y=.12;y<q-g;y+=.22)pair(e=>box(round(y/.22)%2?'cream':'shade',e*(g+.09),y,z+s*.02,.2,.2,.08,.02))}
 portal(Z,1.25,2.32,.62);rim(Z+.32,1);rim(Z-.32,-1);box('cream',0,2.34,Z,2.6,.1,.76,.02);for(let i=0;i<5;i++)pair(s=>box('cream',(i-2)*.48,2.48,Z+s*.33,.23,.2,.1,.02))
 // Gable with a round golden sign, and the raised bars of the gate.
 for(let i=-3;i<=3;i++)rod('steel',i*.21,q-.13-abs(i)*.05,Z,.02,.3,0,0,.02,6);box('steel',0,q-.16,Z,1.3,.03,.03)
 add(new T.CylinderGeometry(.18,.18,.05,20).rotateX(PI/2),'gold',0,2.03,Z+.33);add(new T.CylinderGeometry(.13,.13,.05,5).rotateX(PI/2).rotateZ(PI/2),'rose',0,2.03,Z+.35)
 pair(s=>{tower(s*1.36,Z+.12,.34,2.95,1.5,{paint:'ridge',flag:0,windows:[[0,2.05],[0,.95,.07,.28]]})
   // The doors stand open, flat against the towers.
   const a=s*1.5,W=.62;box('door',s*(g+.05),.5,Z+.62,.07,1.0,W,.02,0,s*.12);for(const y of [.22,.78])box('gold',s*(g+.02),y,Z+.62,.09,.06,W*.96,.01,0,s*.12);rod('gold',s*(g-.02),.52,Z+.82,.04,.03,0,PI/2,.04,10)})
 // ---- The keep, with the way through it
 const kz=-1.0,D=1.9
 portal(kz,1.8,3.0,D);rim(kz+D/2+.01,1);rim(kz-D/2-.01,-1)
 box('cream',0,2.98,kz,3.76,.12,D+.16,.03);for(let i=0;i<8;i++)pair(s=>box('cream',(i-3.5)*.47,3.13,kz+s*(D/2+.02),.24,.2,.1,.02));for(let i=0;i<4;i++)pair(s=>box('cream',s*1.82,3.13,kz+(i-1.5)*.46,.1,.2,.26,.02))
 box('shade',0,1.9,kz,3.68,.07,D+.08,.02)
 pair(e=>{for(const u of [-1.34,1.34])pane(u,.55,kz+e*D/2,e>0?0:PI,.13,.56);for(const u of [-1.2,-.4,.4,1.2])pane(u,2.2,kz+e*D/2,e>0?0:PI,.13,.62)});pair(s=>{for(const v of [-.45,.45])for(const y of [.6,2.2])pane(s*1.8,y,kz+v,s*PI/2,.12,.55)})
 // A balcony over the way through the keep.
 box('shade',0,1.95,kz+D/2+.2,1.3,.09,.44,.03);box('cream',0,2.23,kz+D/2+.39,1.3,.05,.05,.01);for(let i=0;i<9;i++)rod('cream',(i-4)*.155,2.1,kz+D/2+.39,.018,.24,0,0,.018,6);pair(s=>add(new T.CylinderGeometry(.03,.09,.26,8).translate(0,-.13,0),'shade',s*.5,1.92,kz+D/2+.14))
 // Towers that grow out of the keep, each of another height.
 tower(0,kz-.1,.62,2.5,2.35,{y:2.98,flag:'rose',balcony:1.32,windows:[[0,.5,.12,.46],[0,1.5,.12,.46],[PI,1.5,.12,.46],[PI/2,1.5,.1,.4],[-PI/2,1.5,.1,.4]]})
 tower(-1.5,kz+.62,.36,3.9,1.6,{paint:'ridge',flag:'sun',windows:[[0,3.05],[-1.2,3.05]]});tower(1.5,kz+.62,.36,3.5,1.5,{paint:'ridge',windows:[[0,2.7,.08,.3],[1.2,2.7,.08,.3]]})
 tower(1.46,kz-.66,.4,4.5,1.8,{flag:'lilac',windows:[[PI,3.6],[PI/2,3.6],[.3,3.75]]});tower(-1.46,kz-.66,.36,3.6,1.5,{windows:[[PI,2.8,.08,.3]]})
 // A small turret that hangs on the great tower.
 turned('shade',[[0,-.5],[.07,-.42],[.24,-.06],[.26,0],[0,0]],.62,4.55,kz+.32,16);tower(.62,kz+.32,.22,.75,.95,{y:4.55,paint:'ridge',collar:false,windows:[[.6,.24,.06,.24]]})
 // Planks over the threshold.
 for(let i=0;i<5;i++)box('pale',0,.012,Z+.42+i*.17,1.62,.024,.155,.008)
 return 1
}
