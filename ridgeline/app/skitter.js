// Skitter 8: a four-wheel-drive off-road race buggy of our own. Folded aluminum
// tub, long arms, big-bore shocks and a wing you can see from the far straight.
// Millimeters of the model; see rigkit.js.
import * as T from 'three'
import {skitter as spec} from './models.js'
import {mat} from './vehicle.js'
import {within} from './whirligust.js'
import {word} from './livery.js'
import {decal} from './whirligust.js'
import {finishes,range,group,mesh,box,bake,sweep,rod,bar,pair,hose,ball,lathe,barrel,screw,plate,tire,sidewall,turned,shock,shockLinks,link,linkRows,halfshaft,battery,motor,esc,servo,loft,skinned,aerofoil,sheetOf,liveryPaint,small,key,area,assemble} from './rigkit.js'
const {PI,sin,cos,abs,min,max,sign}=Math
const HUB=57,AXLE=162.5
// ---- Shell ------------------------------------------------------------------------
const shell=loft([
 [-134,[[15,52],[17,57],[16,63],[13,66],[10,68],[5,69],[0,69]]],
 [-108,[[21,42],[25,53],[23,63],[18,70],[13,76],[6,78],[0,78]]],
 [-72,[[34,35],[39,47],[36,59],[24,71],[18,88],[10,93],[0,94]]],
 [-38,[[51,31],[57,45],[53,59],[29,71],[22,104],[13,110],[0,111]]],
 [0,[[60,30],[67,45],[62,62],[31,75],[23,111],[14,118],[0,119]]],
 [38,[[62,30],[69,47],[64,67],[32,79],[23,110],[13,117],[0,118]]],
 [80,[[56,31],[61,51],[55,72],[30,82],[21,102],[11,108],[0,109]]],
 [116,[[38,36],[41,58],[36,80],[24,88],[16,98],[8,101],[0,102]]],
 [138,[[25,42],[27,62],[24,82],[18,90],[12,95],[6,97],[0,97]]]
])
const total=shell.reach.at(-1),R=shell.reach
const art=left=>c=>{
 const S=left?1:-1,poly=(k,...pts)=>area(c,k,pts.map(([x,y])=>[S*x,y]))
 c.fillStyle=key.paint;c.fillRect(-160,-5,320,total+10)
 // White pods with torn orange flashes, dark sill, black glass.
 poly(key.second,[-150,-5],[-150,14],[-92,R[2]+2],[-58,R[2]-4],[-30,R[2]+4],[10,R[2]-7],[34,R[2]+2],[62,R[2]-10],[86,R[2]],[150,14],[150,-5])
 for(const [a,b,w] of [[-104,R[2]+8,11],[-68,R[2]+4,13],[-26,R[2]+11,15],[16,R[2]+1,14],[54,R[2]+7,13],[88,R[2]-1,12]])poly(key.accent,[a,b],[a+w*1.5,b-3],[a+w*4.2,b-22],[a+w*2.1,b-14],[a+w*1.3,b-19])
 poly(key.black,[-140,-5],[-140,4],[-70,8],[70,8],[140,4],[140,-5])
 const y3=R[3],y4=R[4],y5=R[5]
 poly(key.black,[-66,y3+6],[-24,y3+6],[-22,y4-3],[-36,y4+1],[-60,y3+13]);poly(key.black,[-18,y3+6],[26,y3+7],[20,y4-3],[-16,y4-3])
 poly(key.second,[34,y3+4],[100,y3+3],[84,y3+12],[42,y4-6]);poly(key.accent,[44,y3+15],[110,y3+7],[96,y3+15],[48,y4-3])
 poly(key.second,[-66,14],[-60,R[2]+3],[64,R[2]+3],[72,14]);word(c,'SKITTER 8',-54,19.5,108,15,key.black,{weight:.22,lean:.25})
 // Center stripe over the roof.
 poly(key.second,[-160,y5+1],[-70,y5+3],[60,y5+3],[60,total+4],[-160,total+4]);poly(key.accent,[-160,y5-2.4],[-70,y5-.4],[60,y5-.4],[60,y5+1.2],[-70,y5+1.2],[-160,y5-.8])
}
const side={x:[-150,150],y:[0,total],}
const wrap=sheetOf({left:{...side,draw:art(true)},right:{...side,draw:art(false)}},6.4)
const PORT=[[46,-14],[92,-11],[98,0],[92,11],[46,14]],VENT=[[-60,-8],[-44,-11],[-40,0],[-44,11],[-60,8]]
function bodyShell(p,m){
 skinned(p,m,shell,{step:3.4,uv:wrap.uv,rim:.7,keep:(z,c,[x,y])=>{
  let d=99;if(c>3.6){d=min(d,-within(PORT,z,x));if(z<-30)d=min(d,-within(VENT,z,x))}
  return d
 }})
 for(const poly of [PORT,VENT]){const loop=poly.flatMap((a,i)=>{const b=poly[(i+1)%poly.length];return range(0,1,6).slice(0,-1).map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])})
  sweep(p,m.dark,.8,loop.map(([z,x])=>{let c=6;for(let i=0;i<30;i++)c=min(6,max(3.3,c-(abs(x)-abs(shell.at(1,z,c)[0]))*.04));const o=shell.at(sign(x)||1,z,c,.1);o[0]=x;return o}),6,true)}
 // Rolled air scoop on the roof, body posts with clips.
 for(const s of [-1,1])sweep(p,m.black,1.2,[[s*11,117.5,-20],[s*12,125,-22],[s*10,127,0],[s*7,119,26]],8)
 plate(p,m.black,'y',[[-11.5,-22],[11.5,-22],[8,25],[-8,25]],[0,0,0],1.4,{round:3}).position.y=124.6
 for(const [x,z,y] of [[0,-118,75],[0,112,102.4]]){barrel(p,m.nylon,[x,y+4,z],[0,1,0],2.6,16,12);sweep(p,m.steel,.55,[[-7,y+7,z+3],[4,y+7,z],[8,y+7,z],[9,y+7,z+2],[7,y+7,z+3.4],[-6,y+7,z]],6)}
}
// ---- Tub ----------------------------------------------------------------------------
function tub(p,m){
 plate(p,m.anod,'y',[[-24,-176],[24,-176],[30,-130],[62,-70],[66,30],[56,104],[26,140],[24,176],[-24,176],[-26,140],[-56,104],[-66,30],[-62,-70],[-30,-130]],[0,27,0],3,{round:14,bevel:.6,holes:[[0,-60,7],[0,0,7],[-34,-20,5],[-34,30,5]]})
 for(const s of [-1,1]){
  // Turned-up mud guards along the tub.
  const g=[-100,-70,-20,30,80,112].map(z=>shell.at(s,z,0));sweep(p,m.nylon,1.6,g.map(([x,y,z])=>[x*1.02,y-1,z]),8)
  plate(p,m.nylon,'x',[[-96,29],[108,29],[96,40],[60,46],[-50,46],[-84,40]],[s*60,0,0],1.6,{round:6}).rotation.z=-s*.18
  for(const z of [-160,-120,-60,0,60,120,160])screw(p,m.steel,[s*(abs(z)>110?16:44),25.4,z],[0,-1,0],2.4)
 }
 // Gearboxes, front bumper, rear skirt.
 for(const e of [-1,1]){
  const z=e*AXLE
  box(p,m.nylon,0,48,z,40,38,42,6);lathe(p,m.nylon,[0,50,z-e*20],[0,0,-e],[[17,0],[15,6],[10,10],[8,14]],24);for(const s of [-1,1]){lathe(p,m.nylon,[s*18,50,z],[s,0,0],[[17,0],[16,3],[10,5],[9,8]],24);for(const y of [33,66])screw(p,m.steel,[s*14,y,z+e*21.4],[0,0,e],2)}
  // Hinge pins in turned holders.
  for(const [k,q] of [[-1,-24],[1,24]]){box(p,m.anod,0,34,z+k*24,58,10,5,2);for(const s of [-1,1])screw(p,m.steel,[s*22,34,z+k*27],[0,0,k],2.2)}
  for(const s of [-1,1])rod(p,m.steel,1.7,[s*24,34,z-30],[s*24,34,z+30],10)
  // Shock tower: 4 mm plate with windows.
  const f=e<0,top=f?128:138
  plate(p,m.anod,'z',[[-22,58],[22,58],[27,84],[48,top-7],[46,top+4],[33,top+3],[14,f?100:112],[-14,f?100:112],[-33,top+3],[-46,top+4],[-48,top-7],[-27,84]],[0,0,z+e*(f?16:20)],4,{round:4,bevel:.5,holes:[[[-9,66],[9,66],[12,86],[-12,86]],[-30,103,4.5],[30,103,4.5],[-38,114,2],[38,114,2]]})
  for(const s of [-1,1])for(const [x,y] of [[16,63],[24,72]])screw(p,m.steel,[s*x,y,z+e*(f?18.6:22.6)],[0,0,e],2)
  // Sway bar.
  sweep(p,m.steel,1,[[-50,42,z+e*26],[-38,56,z+e*29],[-20,62,z+e*24],[20,62,z+e*24],[38,56,z+e*29],[50,42,z+e*26]],8)
 }
 plate(p,m.nylon,'y',[[-46,-206],[46,-206],[40,-184],[24,-172],[-24,-172],[-40,-184]],[0,31,0],7,{round:9,bevel:1.4});box(p,m.nylon,0,38,-203,78,14,6,2.6)
 // Center drive: spool, spur gear, motor, brakes.
 rod(p,m.gun,3.4,[0,50,-140],[0,50,142],14);barrel(p,m.nylon,[0,50,34],[0,0,1],26,8,48);turned(group(p,0,50,34),46,g=>box(g,m.nylon,26.6,0,0,2.4,1.7,8));barrel(p,m.anod,[0,50,28],[0,0,1],14,6,24)
 for(const z of [20,48])plate(p,m.nylon,'z',[[-20,28],[24,28],[22,62],[10,72],[-10,72],[-20,60]],[0,0,z],5,{round:6});motor(p,m,[27,56,74],[0,0,1],15,54,m.anod)
 battery(p,m,[-36,29,2],[42,30,132],0xef5a18);esc(p,m,[34,30,-10],[36,28,48],m.anod);servo(p,m,[17,30,-70],[17,28,32])
 // Finned cooler over the motor, up through the shell.
 for(let i=0;i<7;i++)plate(p,m.anod,'y',[[-10,50],[10,50],[10,90],[-10,90]],[1,0,0],1.3,{round:5}).position.y=79+i*4.6
 barrel(p,m.anod,[1,92,71],[0,1,0],6,28,24);screw(p,m.steel,[1,109,71],[0,1,0],4)
 // Wing posts and brace.
 for(const s of [-1,1])plate(p,m.nylon,'x',[[176,62],[190,62],[206,118],[228,140],[222,150],[196,150],[190,122]],[s*22,0,0],5,{round:4,holes:[[[186,76],[192,76],[202,114],[196,118]],[212,142,2.4]]})
 rod(p,m.nylon,2.6,[-22,100,196],[22,100,196]);rod(p,m.anod,2,[-17,128,182],[-22,132,206]);rod(p,m.anod,2,[17,128,182],[22,132,206])
}
function wing(m){
 const p=new T.Group(),skin=m.wingTone,span=196,at=(k,o,y,z,w=span)=>{const g=group(p,0,y,z);g.rotation.x=k;plate(g,skin,'x',o,[0,0,0],w,{bevel:0});return g}
 at(.2,aerofoil(74,5,7),152,178);at(.72,aerofoil(28,3,3),142,250)
 // The driver looks at this flap all day, so it wears the name.
 const flap=group(p,0,142,250);flap.rotation.x=.72
 decal(flap,(x,y)=>[x-92,2.4+.4*sin(y/28*PI),28-y],184,27,c=>{c.fillStyle='#0fb0ab';c.fillRect(0,0,184,3.2);c.fillStyle='#f0531a';c.fillRect(0,3.2,184,1.6);word(c,'SKITTER 8',34,8.5,116,15,'#141518',{weight:.22,lean:.25})},{px:9,n:12,k:6})
 for(let i=-4;i<=4;i++)if(abs(i)<4)plate(p,skin,'x',[[186,143],[212,136],[246,132],[250,144],[214,142]],[i*22,0,0],1.6,{round:1})
 for(const s of [-1,1]){
  plate(p,m.plateTone,'x',[[170,130],[246,120],[284,132],[284,172],[262,176],[176,160]],[s*(span/2+1.4),0,0],2.6,{round:7,bevel:.5});decal(p,(x,y)=>[s*(span/2+3.3),134+y,228-s*(x-32)],64,24,c=>{word(c,'TUMBLE TIRES',2,14.5,60,7.6,'#f1f0ea',{weight:.2,lean:.2})},{px:8,n:2,k:2});for(const [z,y] of [[190,147],[226,140],[258,143]])screw(p,m.steel,[s*(span/2+2.8),y,z],[s,0,0],2)
  box(p,m.anod,s*22,151,212,12,1.6,30,.6);for(const z of [204,220])screw(p,m.steel,[s*22,151.6,z],[0,1,0],2.4)
 }
 return bake(p)
}
const TIRE={R:HUB,W:43,rim:42,high:2.7,square:4}
function wheel(m){
 const g=new T.Group(),c=m.rim,rows=[-.62,-.44,-.27,-.09,.09,.27,.44,.62]
 tire(g,m,TIRE,[...rows.map((t,i)=>({path:[[t-.062,(i%2)*.5],[t+.062,(i%2)*.5]],wide:4.1,taper:.7})),...[-1,1].map(s=>({path:[[s*.72,.25],[s*.8,.25],[s*.87,.25]],wide:4.4,high:[2.7,2.4,1.2],taper:.75}))],44)
 sidewall(g,TIRE,'RIDGELINE',{from:.9,to:.975,color:'#cfcabb',turns:3,raise:.35,size:.8})
 // One-piece dish with a raised lip, vents and a serrated wheel nut.
 lathe(g,c,[0,0,0],[0,0,1],[[43,-20],[43.4,-17],[41,-14],[41,14],[43.4,17],[43.6,20],[42.6,21.4],[41.4,20.6],[39.6,15],[34,9.6],[24,7.4],[15,8.6],[13,10.6],[0,10.6]],72)
 turned(g,6,q=>barrel(q,m.dark,[30,0,8.7],[.16,0,1],2.3,.8,14));turned(g,24,q=>box(q,c,36.6,0,11.9,6,1,1.6).rotation.y=-.42)
 lathe(g,m.orange,[0,0,9],[0,0,1],[[10,0],[10,3],[8.4,4],[8.4,12],[7,13.4],[4.4,13.4],[4.4,9],[0,9]],17);turned(g,17,q=>box(q,m.orange,8.7,0,18,1.4,1.5,6,.3));barrel(g,m.steel,[0,0,20],[0,0,1],3.6,6,16)
 lathe(g,m.nylon,[0,0,-4],[0,0,1],[[0,0],[40,0],[40,2],[0,2]],36);return bake(g)
}
// Hub carrier and knuckle for the right side, x outward from the middle of the wheel.
function hub(m,front){
 const g=new T.Group()
 lathe(g,m.nylon,[-34,0,0],[1,0,0],[[8,0],[11,2],[11,12],[8,14],[8,28],[0,28]],22)
 for(const y of [-1,1]){box(g,m.nylon,-32,y*17,0,12,7,16,2.4);screw(g,m.steel,[-32,y*21,0],[0,y,0],2.4)}
 plate(g,m.nylon,'x',[[-8,-20],[8,-20],[12,0],[8,20],[-8,20],[-12,0]],[-37,0,0],5,{round:4,holes:[[0,0,7]]})
 plate(g,m.anod,'y',front?[[-40,0],[-28,0],[-34,28],[-42,28]]:[[-44,-6],[-30,-6],[-30,6],[-44,6]],[0,front?-8:19,0],4,{round:2.4})
 return bake(g)
}
// Molded lower arm, drawn along +z from its hinge pin.
function arm(m,L){
 const g=new T.Group()
 plate(g,m.nylon,'y',[[-27,-4],[27,-4],[25,8],[16,L*.55],[9,L-2],[-9,L-2],[-16,L*.55],[-25,8]],[0,0,0],6,{round:4,bevel:1,holes:[[[-15,12],[-3,14],[-3,L*.42],[-10,L*.44]],[[3,14],[15,12],[10,L*.44],[3,L*.42]],[[-7,L*.56],[7,L*.56],[5,L*.8],[-5,L*.8]]]})
 for(const s of [-1,1])barrel(g,m.nylon,[s*20,0,0],[1,0,0],5,13,18);barrel(g,m.steel,[0,0,L-2],[1,0,0],2,26,10);box(g,m.nylon,0,4,L*.66,8,6,8,1.6);return bake(g)
}
let kit
function build(){
 if(kit)return kit
 const m={...finishes(),anod:mat(0x666c76,.86,.31,{side:T.DoubleSide}),wingTone:mat(0xf1f0ea,.02,.38,{side:T.DoubleSide}),plateTone:mat(0xf0531a,.05,.36,{side:T.DoubleSide})},body=new T.Group()
 tub(body,m);bodyShell(body,m);bake(body)
 const damper=shock(m,{r:9,long:40,free:46,coat:mat(0xf0531a,.15,.4),body:m.gold,cap:m.anod,turns:6,wire:.17}),low=arm(m,68),camber=link(m,2.1,m.anod),steer=link(m,1.9,m.anod),shaft=halfshaft(m,2.8)
 const E=i=>i%2?1:-1,S=i=>i<2?-1:1,each=f=>h=>[0,1,2,3].map(i=>f(h,i,S(i),E(i)*AXLE,E(i)))
 kit={unit:spec.unit,body,wing:wing(m),wheels:[wheel(m)],hubs:[hub(m,true),hub(m,false)],rim:mat(0xf3f1e6,.03,.36),
  antenna:{at:[-46,60,96],size:.62},livery:color=>liveryPaint(kit.map??=wrap.paint(small()),color,0xf1f0ea,0xf0531a),
  moving:[
   {part:low,fit:'span',size:68,list:each((h,i,s,z)=>{const a=h.at[i];return [[s*24,34,z],[a.x-s*36,a.y-20,z],[0,0,s]]})},
   ...linkRows('camber',camber,each((h,i,s,z,e)=>{const a=h.at[i];return [[s*17,72,z+e*(i%2?8:4)],[a.x-s*33,a.y+22,z],[0,0,1]]})),
   ...linkRows('tie',steer,h=>[0,2].map(i=>[[S(i)*14,44,-AXLE+30],h.hub(i,[-38,-6,26]),[0,0,1]])).map(r=>({...r,count:2})),
   {part:shaft.rod,fit:'span',from:3,trim:3,list:each((h,i,s,z)=>{const a=h.at[i];return [[s*24,50,z],[a.x-s*34,a.y,z]]})},
   {part:shaft.end,fit:'head',list:each((h,i,s,z)=>{const a=h.at[i];return [[s*27,50,z],[a.x-s*34,a.y,z]]})},
   ...shockLinks('shock',damper,each((h,i,s,z,e)=>{const a=h.at[i],q=e*(i%2?28:24),k=.64,x=s*24+(a.x-s*60)*k,y=34+(a.y-54)*k+7;return [[s*40,i%2?138:128,z+q],[x,y,z+q*.5],[0,0,s]]}))
  ]}
 kit.wheels.push(kit.wheels[0]);return kit
}
export const buildSkitter=(scene,model)=>assemble(scene,model,build())
