// Cragjack 4: a rear-engined tube rock bouncer of our own, on portal axles that
// both steer. Millimeters of the model; see rigkit.js.
import * as T from 'three'
import {cragjack as spec} from './models.js'
import {mat} from './vehicle.js'
import {word} from './livery.js'
import {finishes,range,group,box,bake,sweep,rod,bar,pair,hose,ball,lathe,barrel,screw,plate,tire,sidewall,turned,shock,shockLinks,link,linkRows,battery,motor,esc,servo,driver,sheetOf,liveryPaint,stickers,small,key,area,assemble} from './rigkit.js'
const {PI,sin,cos,abs,hypot,atan2}=Math,tau=2*PI
const HUB=70,AXLE=177
// ---- Skins: folded sheet panels bolted to the cage ------------------------------
const DOOR=[[-96,2],[62,2],[78,44],[60,68],[-6,54],[-74,86],[-112,82]],HOOD=[[-32,-66],[32,-66],[47,56],[-47,56]],ROOF=[[-41,-42],[41,-42],[44,38],[-44,38]],TAIL=[[-38,0],[38,0],[34,42],[-34,42]]
// Splintered rock: shards of dark and light breaking out of the paint.
const shards=(c,k,list)=>{for(const s of list)area(c,k,s)}
const doorArt=left=>c=>{
 const S=left?1:-1;c.fillStyle=key.black;c.fillRect(-125,-6,250,104);c.save();c.scale(S,1)
 shards(c,key.paint,[[[-120,-6],[-120,98],[-70,98],[-78,60],[-52,66],[-58,38],[-24,44],[-40,20],[-2,22],[-18,-6]]])
 shards(c,key.accent,[[[-78,60],[-52,66],[-58,38],[-24,44],[-40,20],[-2,22],[-18,-6],[-9,-6],[10,27],[-29,25],[-12,50],[-50,46],[-43,74],[-70,69],[-62,98],[-70,98]]])
 shards(c,key.second,[[[-112,8],[-84,14],[-98,22]],[[-104,62],[-92,40],[-88,56]],[[-66,10],[-48,8],[-56,18]]]);shards(c,key.paint,[[[58,60],[80,40],[86,58],[70,74]],[[66,-2],[84,14],[80,-4]]])
 c.restore();c.save();c.rotate(-S*.085);word(c,'CRAGJACK',left?-52:-54,13,106,24,key.second,{weight:.2,lean:.16,curl:.8});stickers(c,left?-37:-6,3.5,7,['TUMBLE TIRES'],62);c.restore()
}
const hoodArt=c=>{
 c.fillStyle=key.paint;c.fillRect(-60,-70,120,140);shards(c,key.black,[[[-60,70],[60,70],[60,30],[34,44],[26,18],[8,40],[-6,14],[-20,42],[-34,22],[-60,36]]]);shards(c,key.accent,[[[-60,36],[-34,22],[-20,42],[-6,14],[8,40],[26,18],[34,44],[60,30],[60,24],[36,36],[26,10],[8,32],[-6,6],[-20,34],[-36,15],[-60,30]]])
 word(c,'4',-17,-52,36,46,key.second,{weight:.17,lean:.1})
}
const roofArt=c=>{c.fillStyle=key.black;c.fillRect(-50,-50,100,100);shards(c,key.paint,[[[-50,50],[50,50],[50,22],[22,30],[10,8],[-10,28],[-26,12],[-50,24]]]);word(c,'CRAGJACK',-35,-24,70,13,key.second,{weight:.22,lean:.15})}
const tailArt=c=>{c.fillStyle=key.black;c.fillRect(-45,-5,90,60);word(c,'EAT ROCKS',-31,14,62,13,key.accent,{weight:.22,lean:.15})}
const wrap=sheetOf({left:{x:[-122,122],y:[-4,96],draw:doorArt(true)},right:{x:[-122,122],y:[-4,96],draw:doorArt(false)},hood:{x:[-52,52],y:[-68,60],draw:hoodArt},roof:{x:[-48,48],y:[-46,42],draw:roofArt},tail:{x:[-42,42],y:[-4,50],draw:tailArt}},7)
// Bolts a flat painted panel in place: its outline becomes its picture.
function skin(p,m,name,outline,thick=1.6){
 const o=plate(p,m.paint,'z',outline,[0,0,0],thick,{round:4,bevel:.3}),uv=o.geometry.attributes.uv,xyz=o.geometry.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,...wrap.uv(name,xyz.getX(i),xyz.getY(i)))
 return o
}
function panels(p,m){
 for(const s of [-1,1]){
  const tilt=group(p,s*51,101,0);tilt.rotation.z=-s*.17;const g=group(tilt);g.rotation.y=s*PI/2;const face=DOOR.map(([z,y])=>[-s*z,y]);if(s<0)skin(g,m,'left',face);else skin(g,m,'right',[...face].reverse())
  for(const [z,y] of [[-104,76],[-90,10],[-40,7],[10,7],[56,9],[70,44],[56,60],[0,50],[-70,78]])screw(tilt,m.steel,[s*1.1,y,z],[s,0,0],2.2)
 }
 const hood=group(p,0,198,-144);hood.rotation.x=-PI/2-.24;skin(hood,m,'hood',HOOD.map(([x,y])=>[x,-y]).reverse());for(const [x,y] of [[-28,62],[28,62],[-42,-50],[42,-50],[-36,6],[36,6]])screw(hood,m.steel,[x,y,1],[0,0,1],2.2)
 const roof=group(p,0,274.5,12);roof.rotation.x=-PI/2+.03;skin(roof,m,'roof',ROOF.map(([x,y])=>[x,-y]).reverse());for(const x of [-37,37])for(const y of [-32,0,36])screw(roof,m.steel,[x,y,1],[0,0,1],2.2)
}
// ---- Cage -------------------------------------------------------------------------
function cage(p,m){
 const f=m.coat,r=4.2
 pair(p,f,r,[[49,98,68],[49,98,-88],[44,128,-150],[35,152,-212],[35,176,-216],[48,206,-92]],12);pair(p,f,r,[[48,206,-92],[62,186,-72],[60,156,-6],[62,170,60]],10)
 pair(p,f,r,[[48,206,-92],[43,268,-34],[45,272,50],[45,250,86],[37,204,206],[37,146,212],[44,128,150],[49,98,68]],16)
 pair(p,f,3.8,[[62,170,60],[45,270,54]],0);pair(p,f,3.8,[[49,98,68],[62,170,60],[41,205,170]],10);pair(p,f,3.6,[[49,98,-88],[60,190,-76]],0);pair(p,f,3.4,[[44,128,-150],[46,200,-118]],0);pair(p,f,3.4,[[35,152,-208],[46,200,-118]],0)
 for(const s of [-1,1]){rod(p,f,3.4,[s*44,128,150],[s*45,262,72]);rod(p,f,3.4,[s*44,128,150],[s*37,202,204]);
  // Gussets with a hole where the tubes meet.
  plate(p,f,'x',[[-90,206],[-70,206],[-62,188],[-76,188]],[s*52,0,0],2);plate(p,f,'x',[[44,266],[66,262],[52,244]],[s*46.5,0,0],2);for(const [x,y,z] of [[62,170,60],[60,156,-6],[45,270,50],[44,268,-34],[48,206,-92]])barrel(p,m.dark,[s*(x+2.4),y,z],[s,0,0],3,4,12)}
 for(const [x,y,z] of [[35,152,-212],[35,176,-216],[47,205,-94],[43.5,268,-33],[45,272,50],[45,250,86],[37,204,206],[37,146,212],[44,128,150],[49,98,68],[49,98,-88],[49,98,-10],[44,128,-150],[60,168,60]])rod(p,f,r*.92,[-x,y,z],[x,y,z])
 rod(p,f,3.4,[-43,268,-32],[45,272,48]);rod(p,f,3.4,[43,268,-32],[-45,272,48]);rod(p,f,3.2,[-60,170,60],[45,262,72]);rod(p,f,3.2,[60,170,60],[-45,262,72])
 // Belly skid, bent up at both ends.
 plate(p,m.alloy,'y',[[-46,-88],[46,-88],[46,68],[-46,68]],[0,92.6,0],2.4,{round:6,holes:[-60,-25,10,45].flatMap(z=>[-22,22].map(x=>[x,z,6]))});for(const z of [-80,-45,20,60])for(const s of [-1,1])screw(p,m.steel,[s*38,91,z],[0,-1,0],2.4)
 for(const e of [-1,1]){const g=group(p,0,108,e<0?-116:106);g.rotation.x=e<0?.46:-.38;plate(g,m.alloy,'y',[[-43,-32],[43,-32],[43,32],[-43,32]],[0,-8,0],2.4,{round:4,holes:[[-18,0,8],[18,0,8]]})}
 // Shock hoops.
 for(const s of [-1,1])for(const z of [-168,-150,150,168])if(abs(z)>0)plate(p,m.gun,'x',[[z-9,190],[z+9,190],[z+6,206],[z-6,206]],[s*(z<0?46:43),0,0],3,{round:4,holes:[[z,199,2.4]]})
}
function cabin(p,m){
 plate(p,m.graphite,'y',[[-47,-84],[47,-84],[47,66],[-47,66]],[0,103,0],2);box(p,m.black,0,120,38,48,32,46,9);const back=box(p,m.black,0,164,60,48,84,11,6);back.rotation.x=.12;for(const s of [-1,1]){box(p,m.black,s*23,150,48,6,50,26,3);sweep(p,m.red,1.8,[[s*8,204,58],[s*8,190,50]],4)}box(p,m.black,0,212,64,30,22,10,5)
 driver(p,[0,136,38],.86,{suit:0x2b2e33,second:0xe8e4d6,helmet:0x1b1c1f,stripe:0xb7e021,wheel:[0,32,-46]})
 // Dash with switches and gauges, two levers.
 box(p,m.black,0,180,-66,106,16,20,4);for(const x of [-32,-14,30]){lathe(p,m.chrome,[x,181,-55.6],[0,.15,1],[[6.6,0],[6.6,1.6],[5.6,2]],22);barrel(p,m.label,[x,181,-55],[0,.15,1],5.4,1,20);rod(p,m.red,.45,[x,181,-54],[x-3,184,-54.4],5)}for(let i=0;i<5;i++)rod(p,i%2?m.red:m.chrome,1,[4+i*4,183,-55],[4+i*4,187,-52],6)
 for(const x of [24,30]){rod(p,m.steel,1.6,[x,104,10],[x,148,4]);ball(p,x>25?m.red:m.dark,[x,150,4],4.4)}
 // Radio gear low in the nose, behind the winch.
 box(p,m.graphite,0,120,-120,72,3,64,1);battery(p,m,[0,122,-116],[58,30,62],0x9bc81a);esc(p,m,[-26,150,-108],[32,24,38]);box(p,m.black,24,158,-108,26,14,30,3)
 hose(p,m.wireRed,1.7,[[20,140,-84],[34,150,-70],[36,120,-50],[20,110,0],[14,122,84]]);hose(p,m.wire,1.7,[[12,140,-84],[26,150,-66],[30,118,-40],[12,110,10],[6,122,84]])
 // Winch with a rope and a hook on the front tube.
 for(const s of [-1,1])box(p,m.black,s*23,160,-186,12,22,24,3);barrel(p,m.gun,[0,160,-186],[1,0,0],9,36,24);for(let i=-8;i<=8;i++)sweep(p,m.orange,1.1,range(0,tau,18).slice(0,-1).map(a=>[i*2.05,160+10*cos(a),-186+10*sin(a)]),5,true);plate(p,m.alloy,'z',[[-22,152],[22,152],[22,168],[-22,168]],[0,0,-220],3,{round:5,holes:[[[-13,157],[13,157],[13,163],[-13,163]]]})
 rod(p,m.orange,1.2,[0,168,-192],[0,160,-222],7);sweep(p,m.red,1.9,[[0,160,-223],[0,153,-226],[4,147,-227],[8,150,-227],[7,155,-227]],8)
 // Lights: four across the brow, two in the nose.
 for(const x of [-31,-10.5,10.5,31])lamp(p,m,[x,279,-40],8.6);for(const s of [-1,1])lamp(p,m,[s*24,185,-212],8.6)
}
function lamp(p,m,at,r){const d=[0,-.04,-1];lathe(p,m.black,at,d,[[0,-r*.8],[r*.6,-r*.75],[r,-r*.1],[r*1.06,r*.5],[r*.95,r*.55]],24);lathe(p,m.chrome,at,d,[[r*.95,r*.45],[r*.5,r*.05],[0,-r*.1]],22);ball(p,m.beam,[at[0],at[1],at[2]-r*.18],r*.36,12);lathe(p,m.glass,at,d,[[r*.95,r*.48],[r*.5,r*.62],[0,r*.66]],20).castShadow=false;rod(p,m.black,1.8,[at[0],at[1]-r,at[2]+r*.2],[at[0],at[1]-r*1.5,at[2]+r*.3])}
function engine(p,m){
 // V8 over the rear axle, belts forward, with stacks and two upswept pipes.
 box(p,m.gun,0,146,120,40,40,72,5);box(p,m.black,0,122,120,34,14,66,5)
 for(const s of [-1,1]){
  const head=group(p,s*22,166,120);head.rotation.z=-s*.75;box(head,m.gun,0,0,0,26,18,70,2);box(head,m.red,0,14,0,20,12,68,4);for(let i=-2;i<=2;i++)box(head,m.red,0,20.4,i*12,16,1.6,3,.6);for(const z of [-26,26])screw(head,m.chrome,[0,20,z],[0,1,0],2.2);box(head,m.chrome,0,20.6,0,8,.8,16,.2)
  for(let i=0;i<4;i++){const z=94+i*17;sweep(p,m.chrome,3.1,range(0,1,12).map(t=>[s*(30+14*sin(t*PI*.75)),158-24*t+t*t*8,z+t*(172-z)*.85]),12);lathe(p,m.chrome,[s*8,178,z],[s*.16,1,0],[[4,0],[4,16],[6,21],[5.6,21.2],[3.4,16],[3.4,4]],20);barrel(p,m.red,[s*10,190,z],[s*.16,1,0],4.4,1.6,16)}
  const pipe=[[s*41,142,168],[s*38,142,190],[s*30,158,226],[s*28,188,240]];sweep(p,m.chrome,4.8,through(pipe),16)
 }
 box(p,m.gun,0,176,120,30,6,66,2)
 for(const [x,y,r] of [[0,136,13],[-20,160,8],[19,164,7]]){lathe(p,m.chrome,[x,y,76],[0,0,1],[[0,0],[r*.8,0],[r+1,-1],[r+1,.4],[r,.8],[r,6],[r+1,6.4],[r+1,8],[0,8]],26);for(let i=0;i<4;i++)barrel(p,m.dark,[x+r*.55*cos(i*PI/2+.4),y+r*.55*sin(i*PI/2+.4),75.6],[0,0,1],r*.16,1.2,10)}
 sweep(p,m.dark,1.8,[[13,131,79],[27,160,79],[19,172,79],[-20,169,79],[-28,160,79],[-13,131,79],[0,122,79]],6,true)
 // The electric motor that does the work, and the radiator with two fans.
 motor(p,m,[0,116,60],[0,0,1],15,54,m.red);box(p,m.nylon,0,114,20,38,30,30,5);barrel(p,m.gun,[0,112,-2],[0,0,1],9,16,20)
 const g=group(p,0,176,204);g.rotation.x=-.03;box(g,m.black,0,0,0,68,48,9,2);for(let i=-10;i<=10;i++)box(g,m.gun,i*3,0,4.8,.8,42,1.2,.1)
 for(const s of [-1,1]){lathe(g,m.black,[s*17,0,5],[0,0,1],[[15.6,0],[15.6,6],[14.6,6]],32);turned(group(g,s*17,0,9),7,q=>box(q,m.nylon,7.5,0,0,12,4.6,.9,.3).rotation.x=.5);barrel(g,m.black,[s*17,0,9],[0,0,1],4.6,4,18);for(const a of range(0,PI,4).slice(0,-1))rod(g,m.steel,.6,[s*17+15*cos(a),15*sin(a),11.4],[s*17-15*cos(a),-15*sin(a),11.4],5)}
 for(const s of [-1,1]){box(p,m.black,s*30,212,206,14,8,8,1.6);box(p,m.lamp,s*30,212,210.6,12,6,1.6,.6)}
 hose(p,m.rubber,3.4,[[24,192,200],[20,204,170],[8,200,100],[0,184,90]])
}
// Smooth pipe through four points.
const through=points=>new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))).getPoints(24).map(v=>v.toArray())
// ---- Axles ----------------------------------------------------------------------------
const RISE=17
function axle(m,front){
 const g=new T.Group(),e=front?1:-1,y=RISE
 lathe(g,m.gun,[-8,y,0],[0,0,1],[[0,-20],[12,-19],[19,-13],[21,-3],[21,7],[15,15],[9,20]].map(([r,h])=>[r,h*e]).sort((a,b)=>a[1]-b[1]),28);lathe(g,m.alloy,[-8,y,-e*17],[0,0,-e],[[16,0],[15,3],[8,6],[0,7]],26);for(let i=0;i<8;i++)screw(g,m.steel,[-8+16*cos(i*tau/8+.2),y+16*sin(i*tau/8+.2),-e*15.4],[0,0,-e],1.7)
 rod(g,m.gun,8.5,[-92,y,0],[92,y,0],22)
 for(const s of [-1,1]){
  lathe(g,m.gun,[s*80,y,0],[s,0,0],[[8,0],[14,3],[16,9],[15,14],[10,16]],24)
  plate(g,m.gun,'x',[[-e*8,y-12],[e*14,y-14],[e*17,y-3],[e*7,y+10],[-e*8,y+10]],[s*62,0,0],3,{round:3});plate(g,m.gun,'x',[[-e*8,y-12],[e*14,y-14],[e*17,y-3],[e*7,y+10],[-e*8,y+10]],[s*74,0,0],3,{round:3});plate(g,m.gun,'x',[[-6,y+6],[6,y+6],[5,y+19],[-5,y+19]],[s*52,0,0],3,{round:2})
  plate(g,m.gun,'x',[[-e*4,y+16],[e*8,y+16],[e*10,y+30],[e*2,y+31]],[s*13-6,0,0],3,{round:2})
 }
 lathe(g,m.gun,[-8,y,e*18],[0,0,e],[[9,0],[9,7],[6,8],[6,14]],20);const sv=servo(g,m,[26,y+6,-e*13],[15,28,30]);sv.rotation.y=PI/2;rod(g,m.steel,2,[18,y+33,-e*17],[-30,y-2,-e*34])
 return bake(g)
}
// Portal box: the drive comes in high and leaves low, for the right side.
function hub(m){
 const g=new T.Group();
 plate(g,m.alloy,'x',[[-13,-12],[13,-12],[17,0],[14,RISE+10],[-14,RISE+10],[-17,0]],[-30,0,0],14,{round:9,bevel:.8});plate(g,m.gun,'x',[[-10,-9],[10,-9],[13,0],[11,RISE+7],[-11,RISE+7],[-13,0]],[-38,0,0],3,{round:7});for(const [z,y] of [[-11,-6],[11,-6],[-11,RISE+6],[11,RISE+6]])screw(g,m.steel,[-40,y,z],[-1,0,0],2)
 barrel(g,m.gun,[-14,0,0],[1,0,0],9,24,24);barrel(g,m.nylon,[-42,RISE,0],[1,0,0],12,10,22);for(const y of [-1,1])screw(g,m.steel,[-42,RISE+y*12,0],[0,y,0],3)
 plate(g,m.alloy,'y',[[-46,-4],[-30,-4],[-36,36],[-46,36]],[0,RISE-8,0],5,{round:3});return bake(g)
}
const TIRE={R:HUB,W:52,rim:34,high:5.6,square:3}
function wheel(m){
 const g=new T.Group(),c=m.rim
 // Sticky competition tread: staggered center blocks and long shoulder claws.
 tire(g,m,TIRE,[-1,1].flatMap(s=>{const q=s>0?.5:0;return [{path:[[s*.05,q+.1],[s*.2,q+.24],[s*.33,q+.28]],wide:[7,8],taper:.8},{path:range(.46,.94,5).map((t,i)=>[s*t,q-.06+.05*i]),wide:[8.6,7],high:[5.6,5.6,5.2,4,2.4,.9],taper:.78},{path:[[s*.4,q+.62],[s*.56,q+.55],[s*.68,q+.53]],wide:5,high:[5.4,5,4],taper:.74}]}),21)
 sidewall(g,TIRE,'CRAGJACK',{from:.9,to:.965,color:'#bdb9aa',size:.8,turns:2,raise:.5})
 lathe(g,m.black,[0,0,0],[0,0,1],[[35,-24],[36,-21],[32,-18],[31,-6],[31,12],[33,20],[35,23]],56);lathe(g,m.dark,[0,0,-4],[0,0,1],[[0,0],[31,0]],36)
 turned(g,8,q=>{plate(q,c,'z',[[9,-5.4],[20,-3.4],[31,-5.2],[31,5.2],[20,3.4],[9,5.4]],[0,0,10],5,{round:1.6,bevel:.6});box(q,m.dark,20,0,12.9,9,2.4,.6,.2)})
 lathe(g,m.accentTone,[0,0,0],[0,0,1],[[32,21],[32,25],[33,26],[38.6,26],[39.6,24.6],[39.4,21.6]],60);turned(g,16,q=>screw(q,m.steel,[35.8,0,26],[0,0,1],1.7))
 lathe(g,c,[0,0,8],[0,0,1],[[12,0],[12,6],[9,8],[9,11],[0,11]],28);turned(g,6,q=>screw(q,m.steel,[10,0,14.6],[0,0,1],1.3));barrel(g,m.accentTone,[0,0,21],[0,0,1],4.6,5,6)
 return bake(g)
}
let kit
function build(){
 if(kit)return kit
 const m={...finishes(),accentTone:mat(0xf0711c,.5,.34,{side:T.DoubleSide})},body=new T.Group()
 cage(body,m);cabin(body,m);engine(body,m);panels(body,m);bake(body)
 const damper=shock(m,{r:8.4,long:50,free:62,coat:mat(0xe9e6da,.1,.4),body:m.alloy,cap:m.accentTone,turns:10}),lower=link(m,3.3,m.alloy),upper=link(m,2.8,m.alloy),tie=link(m,2.4,m.accentTone),shaft=link(m,4.4,m.gun,{ends:1.6})
 const E=e=>e?-1:1,both=f=>h=>[0,1].flatMap(e=>[-1,1].map(s=>f(h,e,s)))
 kit={unit:spec.unit,body,wheels:[wheel(m)],hubs:[hub(m)],axles:[axle(m,true),axle(m,false)],rim:mat(0x25272a,.5,.4),
  antenna:{at:[-41,250,92],size:.7},livery:color=>liveryPaint(kit.map??=wrap.paint(small()),color,0xeeebe0,0xf0711c),
  moving:[
   ...shockLinks('shock',damper,both((h,e,s)=>[[s*(e?39:42),198,-E(e)*159],h.axle(e,[s*52,RISE+15,0]),[0,0,s]])),
   ...linkRows('low',lower,both((h,e,s)=>[[s*34,98,-E(e)*52],h.axle(e,[s*68,RISE-6,E(e)*11]),[1,0,0]])),
   ...linkRows('high',upper,both((h,e,s)=>[[s*36,126,-E(e)*82],h.axle(e,[s*13-3,RISE+26,E(e)*5]),[1,0,0]])),
   ...linkRows('tie',tie,h=>[0,1].map(e=>[h.hub(e,[-41,RISE-8,31]),h.hub(e+2,[-41,RISE-8,31]),[0,0,1]])).map(r=>({...r,count:2})),
   ...linkRows('shaft',shaft,h=>[0,1].map(e=>[[0,112,e?34:-10],h.axle(e,[-8,RISE,E(e)*32]),[1,0,0]])).map(r=>({...r,count:2}))
  ]}
 kit.wheels.push(kit.wheels[0]);kit.hubs.push(kit.hubs[0]);return kit
}
export const buildCragjack=(scene,model)=>assemble(scene,model,build())
