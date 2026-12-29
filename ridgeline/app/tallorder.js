// Tall Order: a solid-axle monster truck of our own, painted like a roadside
// diner. The truck, its name and its markings belong to the game. Millimeters of
// the model; see rigkit.js.
import * as T from 'three'
import {tallorder as spec} from './models.js'
import {mat} from './vehicle.js'
import {curve,within,facet,rope,decal} from './whirligust.js'
import {word} from './livery.js'
import {finishes,smooth,range,group,mesh,box,sheet,bake,sweep,rod,bar,pair,hose,ball,lathe,barrel,screw,plate,tire,sidewall,turned,shock,shockLinks,link,linkRows,battery,motor,esc,servo,driver,panel,sheetOf,liveryPaint,stickers,small,key,area,assemble} from './rigkit.js'
const {PI,sin,cos,abs,min,max,hypot,sign,sqrt}=Math,tau=2*PI
const HUB=84,AXLE=171.5
const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2))

// ---- Body: a chopped shop truck ---------------------------------------------------
const NOSE=-246,TAIL=236,ARCH=[-AXLE,AXLE]
const hood=curve([[-250,238],[-225,246],[-180,254],[-120,260],[-60,264],[0,262],[62,258],[240,257]])
const fender=z=>max(236+13*bump(z,-AXLE+10,66),241+9*bump(z,AXLE-4,70))
const waist=z=>104+7*bump(z,-AXLE,58)+7*bump(z,AXLE,58)-2*bump(z,0,70)
const sill=curve([[-250,186],[-236,180],[-80,152],[-60,150],[60,150],[80,152],[225,178],[240,184]])
// Closes both ends with a rounded, almost flat face.
const close=z=>{const a=max(0,(-214-z)/32),b=max(0,(z-222)/14);return (1-min(1,a)**3.2)**(1/3.2)*(1-min(1,b)**5)**(1/5)}
const deck=(x,z)=>{
 const q=smooth(54,72,x),y=hood(z)*(1-q)+fender(z)*q
 return y-5.5*bump(x,63,6)*(1-smooth(-66,-50,z))+3.2*(1-(x/60)**2)*(1-q)
}
const RIM=13
function skin(e,z,c,lift=0){
 const k=close(z),w=waist(z),b=sill(z),edge=w-RIM,top=deck(edge,z)-RIM
 let x,y
 if(c<.5){const t=c*2,v=b+(top-b)*t;y=v;x=w-5*(1-t)**2.4-2.2*bump(v,b+(top-b)*.62,3.4)*(1-smooth(20,45,abs(abs(z)-AXLE)<72?45:0))}
 else if(c<.64){const a=(c-.5)/.14*PI/2;x=edge+RIM*cos(a);y=top+RIM*sin(a)}
 else{x=edge*(1-(c-.64)/.36);y=deck(x,z)}
 const mid=212
 return [e*(x*k+lift*(c<.64?1:0)),mid+(y-mid)*(k*.7+.3*k**.5)+lift*(c>.5?1:0),z]
}
// The place on a flank at a given height.
const on=(e,z,y,lift)=>{let a=0,b=.63;for(let i=0;i<20;i++){const c=(a+b)/2;skin(e,z,c)[1]<y?a=c:b=c}return skin(e,z,(a+b)/2,lift)}
const arch=(z,y)=>min(...ARCH.map(c=>hypot((z-c)/1.02,max(-20,y-104))-101))
const BED=[[-86,74],[86,74],[86,224],[-86,224]]
const MOUTH=range(0,tau,48).slice(0,-1).map(a=>[64*sign(cos(a))*abs(cos(a))**.5,205+19*sign(sin(a))*abs(sin(a))**.62])
const stations=[...range(0,1,14).map(t=>NOSE+34*(1-cos(t*PI/2))),...range(-210,220,86),...range(0,1,8).slice(1).map(t=>222+14*sin(t*PI/2))].map((z,i,a)=>i&&z<=a[i-1]?a[i-1]+.05:z)
const kinds={
 side:{x:[-250,250],y:[145,262]},top:{x:[-250,250],y:[-118,118]},roof:{x:[-75,75],y:[-90,90]}
}
function checks(c,x,y,w,h,n,color){c.fillStyle=color;const s=h/n;for(let i=0;i*s<w;i++)for(let j=0;j<n;j++)if((i+j)%2)c.fillRect(x+i*s,y+j*s,min(s,w-i*s),s)}
// Paper order slip on a spike, the truck's own badge.
function slip(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.09)
 area(c,key.second,[[0,0],[4,1.4],[8,0],[12,1.4],[16,0],[20,1.4],[24,0],[24,36],[0,36]])
 c.fillStyle=key.paint;c.fillRect(2,28,20,5);word(c,'ORDER',3.4,28.9,17,3.2,key.second,{weight:.22})
 for(const [i,w] of [[0,14],[1,17],[2,11],[3,15]]){c.fillStyle=key.black;c.fillRect(3,23.5-i*4,w,1.1)}
 word(c,'NO. 7',4,4.4,16,4.6,key.accent,{weight:.22});c.restore()
}
const sideArt=left=>c=>{
 c.fillStyle=key.paint;c.fillRect(-260,140,520,130)
 const S=left?1:-1
 // Cream sweep from the front fender along the sill, edged in the accent.
 area(c,key.accent,[[-262,176],[-120*1,176],[-70,196],[262,196],[262,140],[-262,140]].map(([x,y])=>[S*x,y]))
 area(c,key.second,[[-262,172.5],[-119,172.5],[-69,192.5],[262,192.5],[262,140],[-262,140]].map(([x,y])=>[S*x,y]))
 c.save();c.beginPath();for(const [x,y] of [[-60,172],[262,172],[262,140],[-92,140]])c.lineTo(S*x,y);c.clip();checks(c,-262,151,524,21,3,key.black);c.restore()
 word(c,'TALL ORDER',-104,210,208,24,key.second,{weight:.2,lean:.22,curl:1.7})
 stickers(c,left?-222:118,222,11,['HONEY HUBS'],100);stickers(c,left?-222:118,208,11,['BISCUIT AND BOLT'],100)
  word(c,'SERVED HOT SINCE 5 AM',-58,177,104,7.4,key.black,{weight:.17,lean:.12})
}
const topArt=c=>{
 // a runs along the car, b across it.
 c.fillStyle=key.paint;c.fillRect(-260,-130,520,260)
 c.fillStyle=key.second;c.fillRect(-250,-22,190,44);c.fillStyle=key.accent;c.fillRect(-250,-26,190,2);c.fillRect(-250,24,190,2)
}
const roofArt=c=>{
 // Seen from above with the nose up: a to the right, b forward.
 c.fillStyle=key.second;c.fillRect(-90,-100,180,200);slip(c,-18,-14,1.5)
}
const wrap=sheetOf({left:{...kinds.side,draw:sideArt(true)},right:{...kinds.side,draw:sideArt(false)},top:{...kinds.top,draw:topArt},roof:{...kinds.roof,draw:roofArt}},5)
const ends=(x,y)=>within(MOUTH,x,y)
function hull(p,m){
 for(const e of [-1,1]){
  const keep=(z,c,[x,y,Z])=>{
   let d=arch(Z,y)
   if(Z<-222)d=min(d,-ends(x,y))
   if(Z>60&&c>.6)d=min(d,-within(BED,x,Z))
   return d
  }
  const low=facet((z,c)=>skin(e,z,c),stations,[...range(0,.5,22),...range(.52,.64,6)],{keep,turn:e<0,uv:(z,c,[x,y])=>wrap.uv(e<0?'left':'right',e<0?z:-z,y)})
  const high=facet((z,c)=>skin(e,z,min(1,c)),stations,[.64,.645,...range(.66,1,26)],{keep,turn:e<0,uv:(z,c,[x])=>wrap.uv('top',z,x)})
  panel(p,m,low);panel(p,m,high)
  // Rolled lips of the wheel openings.
  for(const c0 of ARCH){
   const lip=[]
   for(const a of range(-.62,PI+.62,60)){
    const z=c0+101*1.02*cos(a),y=104+101*sin(a);if(y<sill(z)-1)continue
    lip.push(on(e,z,y,.2))
   }
   sweep(p,m.coat,1.5,lip,8)
  }
  rope(p,m.black,1.1,range(-66,66,20).map(z=>skin(e,z,0,.1)))
  // Doors: shut lines, handles, hinges.
  const line=(pts)=>sweep(p,m.dark,.4,pts.map(([z,y])=>on(e,z,y,.14)),6)
  line(range(236,158,14).map(y=>[-56,y]).concat(range(-52,46,12).map(z=>[z,156]),range(158,236,14).map(y=>[50,y])))
  const h=skin(e,36,.4,0);box(p,m.chrome,h[0]+e*2,h[1],36,2.4,3,15,1);box(p,m.chrome,h[0]+e*.6,h[1],30,2.4,4.4,4.4,1)
  for(const y of [178,214]){const q=skin(e,-59,(y-150)/170,0);barrel(p,m.chrome,[q[0]+e*.6,y,-59],[0,1,0],1.7,9,12)}
 }
 // Seams of the bonnet.
 for(const e of [-1,1])sweep(p,m.dark,.4,range(-226,-66,30).map(z=>[e*62.5,deck(62.5,z)*1+(close(z)-1)*20,z]),6)
}
// ---- Cab ----
const X=t=>93-15*t,LO=t=>[-66+44*t-4*t*t,62-14*t],RY=t=>252+72*t
function cab(a,t,lift=0){
 const s=min(1,t),[f,b]=LO(s),mid=(f+b)/2,half=(b-f)/2,n=2/6
 const u=sign(cos(a))*abs(cos(a))**n,v=sign(sin(a))*abs(sin(a))**n
 let shrink=1,y=RY(s)
 if(t>1){const q=(t-1);shrink=q<.12?1-.055*(1-cos(q/.12*PI/2)):.945*(1-(q-.12)/.88);y=RY(1)+(q<.12?5.5*sin(q/.12*PI/2):5.5+4*(1-shrink**2))}
 return [u*(X(s)+lift)*shrink,y+(t>1?lift:0),mid+v*(half+lift)*shrink]
}
const FRONT=[[-68,271],[68,271],[62,315],[-62,315]],SIDE=[[-36,272],[40,272],[36,315],[-10,315]],REAR=[[-54,276],[54,276],[48,313],[-48,313]]
function glass(a,[x,y,z]){
 const v=sin(a)
 if(abs(x)>62&&abs(cos(a))>.25&&within(SIDE,z,y)>-6)return within(SIDE,z,y)
 return v<0?within(FRONT,x,y):within(REAR,x,y)
}
function cabin(p,m){
 const around=range(0,tau,120),low=range(0,1,24),lid=[1,1.02,1.045,1.07,1.095,1.12,...range(1.2,2,7)]
 const near=(a,o)=>abs(cos(a))**.5>.6&&abs(o[0])>70
 const uv=(a,t,[x,y,z])=>wrap.uv(abs(x)>74-8*t?(x<0?'left':'right'):'top',x<0?z:-z,min(261,y))
 const walls=facet((a,t)=>cab(a,t),around,low,{turn:false,keep:(a,t,o)=>-glass(a,o),uv:()=>wrap.uv('top',150,100)})
 mesh(p,walls,m.paint);panel(p,m,facet((a,t)=>cab(a,min(t,1.999)),around,lid,{turn:false,uv:(a,t,[x,,z])=>wrap.uv('roof',x,-(z-14)*1.05)}))
 mesh(p,facet((a,t)=>cab(a,t,-1),around,low,{turn:false,keep:(a,t,o)=>glass(a,o)+1}),m.glass).castShadow=false
 mesh(p,facet((a,t)=>cab(a,t,-2.4),around,low,{turn:true,keep:(a,t,o)=>-glass(a,o)}),m.inside)
 // Rubber and a bright strip round each window.
 const find=(want,axis,side)=>{let best,d=1e9;for(const a of range(0,tau,240))for(const t of range(0,1,40)){const o=cab(a,t);if(side*o[axis===0?2:0]<0)continue;const q=hypot(o[axis]-want[0],o[1]-want[1]);if(q<d){d=q;best=[a,t]}}
  return best}
 const trace=(poly,axis,side)=>{
  const loop=[]
  poly.forEach((q,i)=>{const n=poly[(i+1)%poly.length];for(let k=0;k<8;k++){const w=[q[0]+(n[0]-q[0])*k/8,q[1]+(n[1]-q[1])*k/8],[a,t]=find(w,axis,side),o=cab(a,t,.2);o[axis]=w[0];o[1]=w[1];loop.push(o)}})
  return loop
 }
 for(const [poly,axis,side] of [[FRONT,0,-1],[REAR,0,1],[SIDE,2,-1],[SIDE,2,1]]){const l=trace(poly,axis,side);sweep(p,m.dark,1.7,l,8,true);sweep(p,m.chrome,.7,l.map(q=>{const o=[...q];o[axis===0?2:0]+=side*1.2;return o}),6,true)}
 // Sun visor over the windshield.
 sheet(p,m.paint,[[318,-26,66],[317,-40,69],[312,-50,70]].map(([y,z,w])=>range(-1,1,16).map(u=>[u*w,y-3*u*u,z+9*u*u]))).geometry.attributes.uv.array.fill(.5)
 // Five amber roof lamps.
 for(const x of [-56,-28,0,28,56]){lathe(p,m.chrome,[x,330.5-abs(x)*.045,-14+abs(x)*.06],[0,.5,-1],[[4.4,0],[4.8,3],[4,3.6]],18);lathe(p,mat(0xff9a2a,.05,.25,{emissive:0x7a3300}),[x,330.5-abs(x)*.045,-14+abs(x)*.06],[0,.5,-1],[[3.9,3.2],[3,6],[0,7.4]],16)}
}
function face(p,m){
 // Toaster grille: a dark slot full of chrome teeth.
 const z=x=>-243.5+5*(x/70)**2
 sheet(p,m.dark,[0,1].map(k=>MOUTH.concat([MOUTH[0]]).map(([x,y])=>[x*(1-k*.06),y,z(x)+k*20+2])));sheet(p,m.dark,[0,1].map(k=>MOUTH.concat([MOUTH[0]]).map(([x,y])=>[x*.94*k,205+(y-205)*k,-224])))
 sweep(p,m.chrome,2.6,MOUTH.map(([x,y])=>[x*1.015,205+(y-205)*1.05,z(x)-1.4]),10,true)
 for(let i=-6;i<=6;i++){const x=i*9.2,h=18*(1-(abs(x)/66)**6)**.5;sweep(p,m.chrome,t=>2.5+.9*sin(t*PI),[[x,205-h,z(x)+2],[x,205-h*.6,z(x)-2.4],[x,205,z(x)-3.6],[x,205+h*.6,z(x)-2.4],[x,205+h,z(x)+2]],10)}
 for(const s of [-1,1]){
  // Headlights in pods on the fenders.
  const at=[s*83,226,-242]
  lathe(p,m.chrome,at,[0,0,-1],[[0,-26],[8,-24],[14,-15],[16.4,-2],[16.6,9]],36);lathe(p,m.chrome,at,[0,0,-1],[[16.6,8],[18.4,9.4],[18.2,12.4],[15.8,13.4],[15,11.4]],40)
  lathe(p,m.chrome,at,[0,0,-1],[[15,11],[11,4],[4,1],[0,.6]],32);ball(p,m.beam,[at[0],at[1],at[2]-5],4,14)
  const lens=lathe(p,mat(0xdfeaf0,.1,.05,{transparent:true,opacity:.35}),at,[0,0,-1],[[15.4,11],[12,14.4],[6,16.6],[0,17.2]],32);lens.castShadow=false
  for(const y of [-9,-4.5,0,4.5,9])sweep(p,m.label,.24,range(-1,1,8).map(u=>{const w=sqrt(max(0,14.6**2-y*y))*u;return [at[0]+w,at[1]+y,at[2]-17+.03*(w*w+y*y)]}),4)
  // Tail lamps: stacked rounds in chrome.
  for(const [y,r] of [[232,7],[213,7]]){lathe(p,m.chrome,[s*90,y,232],[0,0,1],[[r+1.6,0],[r+1.8,4],[r,5]],24);lathe(p,m.lamp,[s*90,y,232],[0,0,1],[[r,3.6],[r*.7,6.4],[0,7.4]],20)}
 }
 // Nudge bar and tow hook.
 pair(p,m.chrome,3,[[0,178,-262],[52,178,-260],[78,184,-240],[78,190,-218]],16);for(const s of [-1,1])bar(p,m.chrome,2.4,[[s*30,178,-261],[s*30,200,-262],[s*34,212,-252]],10)
 // Tailgate.
 decal(p,(x,y)=>[x-62,192+y,236.8],124,50,c=>{c.fillStyle='#efe6cf';c.beginPath();c.roundRect(2,6,120,38,6);c.fill();c.strokeStyle='#c4161c';c.lineWidth=1.6;c.beginPath();c.roundRect(5,9,114,32,4);c.stroke();word(c,'ORDER UP',15,16,94,18,'#c4161c',{weight:.2,lean:.12})},{px:9,n:2,k:2})
 for(const s of [-1,1]){hose(p,m.steel,.7,[[s*78,246,226],[s*80,238,238],[s*80,226,237.6]]);box(p,m.chrome,s*80,226,237.4,6,4,3,1)}
 bar(p,m.chrome,3,[[-84,176,246],[84,176,246]],4);for(const s of [-1,1])rod(p,m.graphite,2.6,[s*50,176,246],[s*50,170,206])
}
// Supercharged V8 dress-up kit standing through the bonnet.
function engine(p,m){
 const z0=-128,y0=262
 box(p,m.graphite,0,y0+1,z0,62,6,92,3)
 for(const s of [-1,1]){const cover=box(p,m.red,s*28,y0+8,z0+4,20,12,72,4);cover.rotation.z=-s*.5;for(let i=0;i<4;i++)screw(p,m.chrome,[s*32,y0+14,z0-22+i*17],[s*.5,.85,0],2);for(let i=-3;i<=3;i++){const f=box(p,m.alloy,s*29.4,y0+13.4,z0+4+i*9.4,13,1.6,1.8,.4);f.rotation.z=-s*.5}}
 // Roots blower: ribbed case, end plates, snout and toothed belt.
 box(p,m.alloy,0,y0+18,z0+4,38,24,58,5);for(let i=0;i<10;i++){const a=box(p,m.alloy,0,y0+18,z0-20+i*5.4,41,26.4,1.6,3);a.receiveShadow=true}
 for(const z of [z0-27,z0+35])plate(p,m.gun,'z',[[-22,y0+4],[22,y0+4],[22,y0+28],[13,y0+34],[-13,y0+34],[-22,y0+28]],[0,0,z],4,{round:5,bevel:.6})
 for(const s of [-1,1])for(const y of [8,26])screw(p,m.chrome,[s*18,y0+y,z0-29.4],[0,0,-1],1.8)
 barrel(p,m.alloy,[0,y0+18,z0-36],[0,0,1],9,16,24)
 const pulley=(y,r)=>{lathe(p,m.chrome,[0,y,z0-54],[0,0,1],[[r*.3,1],[r*.85,2],[r+1.8,0],[r+1.8,1.4],[r,1.6],[r,11],[r+1.8,11.2],[r+1.8,12.6],[0,12.6]],32);for(let i=0;i<5;i++)barrel(p,m.dark,[r*.55*cos(i*tau/5),y+r*.55*sin(i*tau/5),z0-53],[0,0,1],r*.13,1.4,10)}
 pulley(y0+18,13);pulley(y0-10,9)
 const belt=[];for(const a of range(-.25,PI+.25,18))belt.push([15*cos(a),y0+18+15*sin(a)]);for(const a of range(PI+.2,tau-.2,12))belt.push([11*cos(a),y0-10+11*sin(a)]);belt.push(belt[0])
 sheet(p,mat(0x151517,0,.8,{side:T.DoubleSide}),[-52,-43].map(z=>belt.map(([x,y])=>[x,y,z0+z])));for(let i=0;i<belt.length-1;i++)if(i%2)box(p,m.dark,belt[i][0],belt[i][1],z0-47.5,1.6,1.6,9)
 // Injector hat with three butterflies.
 const hat=group(p,0,y0+31,z0+2)
 sheet(hat,m.alloy,[[-34,15,26,17],[-30,17,27,19],[-10,17,27,18],[14,14,24,14],[26,6,18,7],[28,2,14,2]].map(([z,h,w,b])=>range(-.15,PI+.15,22).map(a=>[w*sign(cos(a))*abs(cos(a))**.6,max(0,h*1.05*abs(sin(a))**.6*sign(sin(a))+1),z])))
 box(hat,m.alloy,0,1,-3,46,3,58,1);sheet(hat,m.dark,[0,1].map(k=>range(0,PI,20).map(a=>[24*k*sign(cos(a))*abs(cos(a))**.6,1+15*k*abs(sin(a))**.6,-29])))
 for(const x of [-15,0,15]){lathe(hat,m.chrome,[x,8.4,-34],[0,0,1],[[6.9,4],[6.9,-1],[5.8,-1.4],[5.6,5]],24);barrel(hat,m.red,[x,8.4,-33],[0,.3,1],5.6,.8,22);rod(hat,m.steel,.6,[x-6.4,8.4,-34],[x+6.4,8.4,-34],6)}
 // Eight open headers.
 for(const s of [-1,1])for(let i=0;i<4;i++){const z=z0-24+i*17
  sweep(p,m.chrome,3.6,[[s*32,y0+4,z],[s*42,y0+4,z+1],[s*49,y0+9,z+4],[s*53,y0+20,z+9],[s*56,y0+32,z+14]],14);barrel(p,m.dark,[s*56.05,y0+32.2,z+14.1],[s*.22,.88,.38],3,.6,14)}
 hose(p,m.wireRed,1.1,[[-12,y0+34,z0+30],[-20,y0+26,z0+44],[-24,y0+10,z0+46]]);hose(p,m.wire,1.1,[[10,y0+34,z0+30],[17,y0+28,z0+42],[24,y0+8,z0+46]])
}
function bed(p,m){
 const y=222
 box(p,m.graphite,0,y-1.5,149,176,3,154);for(let i=-9;i<=9;i++)box(p,m.alloy,i*9,y+1,149,3,2,150,.8)
 for(const s of [-1,1]){box(p,m.graphite,s*87,y+15,149,3,33,154);box(p,m.graphite,0,y+15,149+s*76,174,33,3)}
 // Hoop, down tubes and two pairs of lamps.
 pair(p,m.chrome,3.4,[[74,y,86],[74,300,84],[0,300,84]],16);pair(p,m.chrome,3,[[74,292,85],[78,240,206],[78,y,212]],18);bar(p,m.chrome,3,[[-74,262,84.6],[74,262,84.6]]);for(const s of [-1,1])rod(p,m.chrome,2.4,[s*70,262,85],[0,300,84])
 for(const x of [-48,-17,17,48]){lathe(p,m.black,[x,310,82],[0,.05,-1],[[0,-14],[8,-13],[13,-5],[13.4,5],[12,5.6]],28);lathe(p,m.chrome,[x,310,82],[0,.05,-1],[[12.6,4.6],[8,0],[0,-3]],24);lathe(p,m.beam,[x,310,82],[0,.05,-1],[[4,-1],[3,3],[0,4]],14);lathe(p,m.glass,[x,310,82],[0,.05,-1],[[12.4,5],[6,7],[0,7.6]],24).castShadow=false}
 // Fuel cell and a spare gas bottle strapped to the floor.
 box(p,m.alloy,-26,y+17,140,66,30,54,4);for(const z of [122,158])box(p,m.black,-26,y+17.4,z,68,31.6,5,1);lathe(p,m.red,[-26,y+32,140],[0,1,0],[[9,0],[9,4],[7,5.4],[0,5.4]],24)
 const b=[42,y+18,150];barrel(p,mat(0x2a63c4,.3,.3),b,[0,0,1],15,86,30,9);for(const z of [122,176])sweep(p,m.steel,1.4,range(0,tau,26).slice(0,-1).map(a=>[b[0]+15.6*cos(a),b[1]+15.6*sin(a),z]),6,true);barrel(p,m.brass,[b[0],b[1],103],[0,0,1],5,12,16);barrel(p,m.red,[b[0],b[1],95],[0,0,1],8,4,18)
 for(const s of [-1,1])box(p,m.graphite,b[0]+s*9,y+4,150,4,8,60,1)
}
// ---- Chassis ------------------------------------------------------------------------
function frame(p,m){
 const f=m.coat
 pair(p,f,4,[[50,108,-98],[50,108,98]],4);pair(p,f,4,[[50,108,-98],[52,152,-122],[52,186,-196],[52,186,-216]],14);pair(p,f,4,[[50,108,98],[52,152,122],[52,186,196],[52,186,216]],14)
 pair(p,f,4,[[52,154,-122],[52,154,122]],4)
 for(const s of [-1,1]){for(const [a,b] of [[-98,-50],[-50,0],[0,50],[50,98]]){const up=a%100===0||a===0;rod(p,f,2.8,[s*50,up?108:154,a],[s*50,up?154:108,b])}
  for(const e of [-1,1]){rod(p,f,3,[s*52,154,e*122],[s*52,200,e*140]);rod(p,f,3,[s*52,200,e*140],[s*52,186,e*196]);
   // Shock tower plates.
   plate(p,m.gun,'x',[[e*112,150],[e*150,164],[e*158,214],[e*132,220],[e*114,186]],[s*58,0,0],3,{round:5,holes:[[e*130,176,6],[e*138,196,5]]})
   for(const [z,y] of [[122,158],[146,170],[150,208],[134,213]])screw(p,m.steel,[s*59.6,y,e*z],[s,0,0],2.2)}
 }
 for(const [y,z] of [[108,-98],[108,-32],[108,32],[108,98],[154,-122],[154,122],[186,-210],[186,210],[154,0]])rod(p,f,3.4,[-51,y,z],[51,y,z])
 for(const e of [-1,1]){rod(p,f,2.6,[-51,154,e*122],[51,186,e*200]);rod(p,f,2.6,[51,154,e*122],[-51,186,e*200])}
 // Belly plate with slots, rock rails.
 plate(p,m.alloy,'y',[[-47,-92],[47,-92],[47,92],[-47,92]],[0,102.6,0],2,{round:8,holes:[-60,-30,0,30,60].flatMap(z=>[-24,24].map(x=>[[x-12,z-5],[x+12,z-5],[x+12,z+5],[x-12,z+5]]))})
 for(const z of [-84,-45,45,84])for(const s of [-1,1])screw(p,m.steel,[s*40,101.4,z],[0,-1,0],2.2)
 // Transfer case, motor, pack and speed controller.
 box(p,m.nylon,0,124,0,40,36,34,5);for(const z of [-18,18])barrel(p,m.gun,[0,118,z],[0,0,1],11,8,24)
 plate(p,m.gun,'z',[[-24,112],[30,112],[42,130],[24,146],[-20,144]],[0,0,20],3,{round:8});motor(p,m,[25,134,52],[0,0,-1],15,58)
 battery(p,m,[-26,107,-4],[30,28,128],0xe0a020);esc(p,m,[20,107,-52],[34,26,42]);box(p,m.black,22,118,-84,30,18,20,3)
 hose(p,m.wire,1.6,[[24,122,-74],[34,136,-50],[34,150,0],[26,150,30]]);hose(p,m.wireRed,1.6,[[-14,136,60],[0,148,40],[16,140,-30]])
}
function axle(m,front){
 const g=new T.Group(),e=front?1:-1
 // Housing: turned center, tapered tubes, bolted cover. z=e points at the middle of the truck.
 lathe(g,m.nylon,[0,0,0],[0,0,1],[[0,-22],[13,-21],[21,-14],[24,-4],[24,8],[18,16],[11,22]].map(([r,h])=>[r,h*e]).sort((a,b)=>a[1]-b[1]),30)
 lathe(g,m.alloy,[0,0,-e*19],[0,0,-e],[[17,0],[16,3],[9,6],[0,7]],28);for(let i=0;i<8;i++)screw(g,m.steel,[17.5*cos(i*tau/8+.2),17.5*sin(i*tau/8+.2),-e*17],[0,0,-e],1.8)
 for(const s of [-1,1]){
  lathe(g,m.nylon,[s*12,0,0],[s,0,0],[[19,0],[16,10],[11,22],[10,30],[10,66],[13,68],[13,76],[8,77]],26)
  // Truss over the tubes and brackets for links and shocks.
  sweep(g,m.gun,3,[[s*6,25,0],[s*30,25,0],[s*66,13,0]],10);for(const [a,b] of [[14,25],[34,24],[52,18]])rod(g,m.gun,2.2,[s*a,b,0],[s*(a+9),10,0],8)
  plate(g,m.gun,'x',[[e*-6,-13],[e*17,-15],[e*18,-3],[e*6,12],[e*-8,12]].map(q=>q),[s*56,0,0],3,{round:3});plate(g,m.gun,'x',[[e*-6,-13],[e*17,-15],[e*18,-3],[e*6,12],[e*-8,12]],[s*70,0,0],3,{round:3})
  screw(g,m.steel,[s*72,-8,e*12],[s,0,0],2.4);barrel(g,m.steel,[s*63,16,e*4],[1,0,0],2.6,18,12)
  plate(g,m.gun,'x',[[e*-4,20],[e*8,20],[e*10,33],[e*2,34]],[s*10,0,0],3,{round:2})
 }
 lathe(g,m.gun,[0,4,e*20],[0,0,e],[[9,0],[9,7],[6,8],[6,14]],20)
 if(front){servo(g,m,[-34,10,-14],[16,30,32]).rotation.y=PI/2;rod(g,m.steel,2,[-22,40,-22],[40,14,-26])}
 return bake(g)
}
// Knuckle and planetary hub, drawn for the right side with x outward.
function hub(m,front){
 const g=new T.Group()
 lathe(g,m.nylon,[-48,0,0],[1,0,0],[[14,0],[17,2],[17,12],[13,16],[13,34],[0,34]],26)
 for(const y of [-1,1]){box(g,m.nylon,-50,y*15,0,16,5,18,2);screw(g,m.steel,[-52,y*17.6,0],[0,y,0],2.8)}
 if(front){plate(g,m.nylon,'y',[[-56,0],[-40,0],[-46,34],[-54,34]],[0,-9,0],6,{round:3});barrel(g,m.steel,[-50,-9,30],[0,1,0],2.6,14,12)}
 return bake(g)
}
// Beadlock wheel, ring gear cover and a 66 in tractor tire.
const TIRE={R:HUB,W:96,rim:44,high:7.4,square:3.1}
function wheel(m){
 const g=new T.Group(),c=m.rim
 tire(g,m,TIRE,[-1,1].flatMap(s=>[{path:range(0,1,7).map(t=>[s*(.02+.86*t),(s>0?.5:0)+1.55*t**.9]),wide:[8.5,10.5],high:[7.4,7.4,7.4,7.2,6.6,5.4,3.6,1.6],taper:.74}]),22)
 sidewall(g,TIRE,'TALL ORDER',{from:.9,to:.965,color:'#b9b4a4',size:.74,turns:2,raise:.6})
 // Deep outer barrel, stamped center with round holes and a bolted ring.
 lathe(g,c,[0,0,0],[0,0,1],[[45,-44],[46,-41],[42,-38],[40,-20],[39,6],[40,22],[41,36],[43,41],[45,42]],64)
 lathe(g,c,[0,0,0],[0,0,1],[[40,8],[34,9],[31,12],[17,17],[15,16],[15,8]],56);lathe(g,c,[0,0,0],[0,0,-1],[[0,-8],[39.6,-7]],40)
 turned(g,10,q=>{barrel(q,m.dark,[25.5,0,14.4],[.36,0,1],4.6,1,20);lathe(q,c,[25.5,0,14.6],[.36,0,1],[[4.6,.2],[5.5,.9],[6,0]],20)})
 lathe(g,m.alloy,[0,0,0],[0,0,1],[[41,41],[41,45.6],[42,46.4],[48.6,46.4],[49.6,45],[49.4,42]],64);turned(g,20,q=>screw(q,m.steel,[45.4,0,46.4],[0,0,1],1.9))
 // Checkered ring painted inside the lip.
 for(let i=0;i<40;i++)if(i%2)sheet(g,m.red,[[41.2,38.6],[39.9,27]].map(([r,z])=>range(i*tau/40,(i+1)*tau/40,3).map(a=>[(r-.25)*cos(a),(r-.25)*sin(a),z])))
 lathe(g,m.gun,[0,0,16],[0,0,1],[[15,0],[15,8],[12.6,10],[12.6,17],[10,19],[0,19.6]],32);turned(g,8,q=>screw(q,m.chrome,[13.4,0,24],[0,0,1],1.5));lathe(g,m.red,[0,0,35],[0,0,1],[[6,0],[6,3],[4.6,4],[0,4]],6)
 lathe(g,m.graphite,[0,0,-20],[0,0,1],[[0,0],[39,0],[39,2],[0,2]],36)
 return bake(g)
}
let kit
function build(){
 if(kit)return kit
 const m=finishes(),body=new T.Group()
 hull(body,m);cabin(body,m);face(body,m);engine(body,m);bed(body,m);frame(body,m)
 // Bench, dash and the cook at the wheel.
 box(body,mat(0x8f1a1c,0,.6),0,240,30,140,12,34,4);const back=box(body,mat(0x8f1a1c,0,.6),0,262,44,140,40,9,4);back.rotation.x=.08
 box(body,m.graphite,0,262,-40,166,12,22,3);driver(body,[0,238,24],.76,{suit:0xe9e2d0,helmet:0xc4161c,stripe:0xf2ead6,wheel:[0,32,-46]})
 bake(body)
 const damper=shock(m,{r:9.5,long:46,coat:mat(0xf2c21a,.15,.4),turns:8}),lower=link(m,3.6,m.alloy),upper=link(m,3.1,m.alloy),tie=link(m,2.6,m.steel),shaft=link(m,5,m.gun,{ends:1.6})
 const E=e=>e?-1:1,both=f=>h=>[0,1].flatMap(e=>[-1,1].map(s=>f(h,e,s)))
 kit={unit:spec.unit,body,wheels:[wheel(m)],hubs:[hub(m,true),hub(m,false)],axles:[axle(m,true),axle(m,false)],rim:mat(0xf0e8d4,.05,.35),frame:0x1c1d20,
  antenna:{at:[-96,262,206],size:.8},livery:color=>liveryPaint(kit.map??=wrap.paint(small()),color,0xf0e6cd,0x1d8f94),
  moving:[
   ...shockLinks('shock',damper,both((h,e,s)=>[[s*66,208,-E(e)*140],h.axle(e,[s*63,16,E(e)*4]),[0,0,s]])),
   ...linkRows('low',lower,both((h,e,s)=>[[s*30,112,-E(e)*40],h.axle(e,[s*63,-8,E(e)*12]),[1,0,0]])),
   ...linkRows('high',upper,both((h,e,s)=>[[s*38,150,-E(e)*74],h.axle(e,[s*10,28,E(e)*5]),[1,0,0]])),
   ...linkRows('tie',tie,h=>[[h.hub(0,[-50,-9,30]),h.hub(2,[-50,-9,30]),[0,0,1]]]).map(r=>({...r,count:1})),
   ...linkRows('shaft',shaft,h=>[0,1].map(e=>[[0,118,-E(e)*22],h.axle(e,[0,4,E(e)*34]),[1,0,0]])).map(r=>({...r,count:2}))
  ]}
 kit.wheels.push(kit.wheels[0]);return kit
}
export const buildTallOrder=(scene,model)=>assemble(scene,model,build())
