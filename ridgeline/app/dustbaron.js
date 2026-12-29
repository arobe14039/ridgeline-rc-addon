// Dust Baron 52: a long-travel desert race truck of our own. Arms in front, a live
// axle on trailing links behind, and an open bed full of shocks and spares.
// Millimeters of the model; see rigkit.js.
import * as T from 'three'
import {baron as spec} from './models.js'
import {mat} from './vehicle.js'
import {within} from './whirligust.js'
import {word} from './livery.js'
import {finishes,range,group,mesh,box,sheet,bake,sweep,rod,bar,pair,hose,ball,lathe,barrel,screw,plate,tire,sidewall,turned,shock,shockLinks,link,linkRows,halfshaft,battery,motor,esc,servo,driver,loft,skinned,painted,sheetOf,liveryPaint,stickers,small,key,area,assemble} from './rigkit.js'
const {PI,sin,cos,abs,min,max,hypot}=Math,tau=2*PI
const HUB=58,AXLE=165
// ---- Shell ------------------------------------------------------------------------
const hull=loft([
 [-268,[[104,116],[114,130],[112,150],[98,162],[62,167],[30,169],[0,170]]],
 [-248,[[120,104],[131,128],[128,161],[109,177],[67,180],[32,182],[0,183]]],
 [-206,[[130,99],[142,131],[138,177],[115,194],[75,191],[36,193],[0,194]]],
 [-165,[[130,102],[144,135],[140,185],[116,203],[77,197],[38,200],[0,201]]],
 [-118,[[122,92],[136,125],[132,181],[108,199],[77,202],[38,206],[0,207]]],
 [-80,[[106,82],[114,110],[111,172],[98,195],[76,206],[38,210],[0,211]]],
 [0,[[103,80],[109,108],[107,168],[97,193],[76,206],[38,210],[0,211]]],
 [76,[[105,82],[113,110],[110,170],[99,195],[78,206],[38,208],[0,208]]],
 [118,[[121,92],[135,124],[131,181],[110,201],[86,208],[38,210],[0,210]]],
 [165,[[129,104],[144,136],[141,189],[118,210],[90,214],[40,214],[0,214]]],
 [225,[[126,106],[141,134],[138,189],[118,210],[90,214],[40,214],[0,214]]],
 [272,[[118,120],[131,139],[129,187],[112,205],[88,210],[40,210],[0,210]]]
])
const R=hull.reach,total=R.at(-1)
const cab=loft([
 [-80,[[87,203],[82,205],[62,207],[31,209.5],[0,210.5]]],
 [-50,[[87,201],[81,215],[64,234],[32,238],[0,239]]],
 [-22,[[87,200],[80,222],[66,258],[34,264],[0,265.5]]],
 [50,[[87,198],[80,222],[67,257],[34,263],[0,264]]],
 [76,[[86,198],[79,220],[64,250],[34,255],[0,256]]],
 [92,[[84,198],[77,212],[60,226],[32,229],[0,230]]]
])
const ARCH=(z,y)=>min(hypot(z+AXLE,(y-64)*1.0)-79,hypot(z-AXLE,(y-64)*1.0)-79)
const BED=[[88,-86],[290,-84],[290,84],[88,86]],TUB=[[-72,-72],[84,-72],[84,72],[-72,72]]
const SIDE=[[-50,209],[2,209],[2,249],[-19,249]],QUARTER=[[12,209],[42,209],[39,249],[12,249]],SCREEN=[[-69,-66],[-29,-57],[-29,57],[-69,66]]
// ---- Livery -------------------------------------------------------------------------
// A dust devil: long ragged tongues thrown back along the truck.
const tongues=(c,k,list)=>{c.fillStyle=k;for(const [x,y,l,h] of list){c.beginPath();c.moveTo(x,y-h/2);c.bezierCurveTo(x+l*.4,y-h*.6,x+l*.7,y-h*.1,x+l,y+h*.35);c.bezierCurveTo(x+l*.65,y+h*.3,x+l*.35,y+h*.7,x,y+h/2);c.closePath();c.fill()}}
const sideArt=left=>c=>{
 const S=left?1:-1;c.fillStyle=key.paint;c.fillRect(-300,-5,600,total+12);c.save();c.scale(S,1)
 area(c,key.black,[[-300,-5],[300,-5],[300,30],[110,20],[-90,10],[-300,34]])
 tongues(c,key.second,[[-270,46,150,18],[-240,64,150,14],[-100,22,240,17],[-70,84,150,9],[82,34,180,22],[82,60,180,15],[-60,84,120,8]])
 tongues(c,key.accent,[[-262,33,120,10],[-120,12,220,8],[82,20,170,10],[110,74,150,6],[-190,76,110,6]])
 tongues(c,key.black,[[-280,R[3]+4,240,13],[60,R[3]-2,250,14]])
 area(c,key.black,[[-90,R[3]-3],[96,R[3]-3],[96,total+8],[-90,total+8]]);area(c,key.accent,[[-88,R[3]-6],[92,R[3]-6],[92,R[3]-3.4],[-88,R[3]-3.4]])
 c.restore();word(c,'DUST BARON',left?-72:-14,49,88,18,key.second,{weight:.145,lean:.14,curl:.5});word(c,'52',left?28:-78,39,50,38,key.second,{weight:.2,lean:.12,curl:.2})
 // Sponsors on the bedside and the front fender.
 stickers(c,left?-210:124,R[3]-14,11,['SIXPENNY SHOCKS'],86);stickers(c,left?-210:124,R[3]-27,11,['OLD KETTLE OIL'],86);stickers(c,left?112:-196,R[3]-17,10,['TUMBLE TIRES'],84)
 word(c,'SAND AND MANNERS',left?-68:-12,38,76,5.6,key.second,{weight:.17,lean:.12})
}
// The Baron: a top hat, an eyeglass and a very good mustache.
function baronHead(c,x,y,s,k){
 c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=k
 for(const q of [-1,1]){c.beginPath();c.moveTo(0,1.6);c.bezierCurveTo(q*3,5,q*9,3.6,q*12,.4);c.bezierCurveTo(q*14.5,-2,q*18,-.6,q*17,3);c.bezierCurveTo(q*21,-1,q*18.5,-6.4,q*13,-5.6);c.bezierCurveTo(q*8,-5,q*3,-3.4,0,-.8);c.closePath();c.fill()}
 c.lineWidth=1.3;c.strokeStyle=k;c.beginPath();c.arc(5.6,9.4,3.6,0,tau);c.stroke();c.beginPath();c.moveTo(9.2,9);c.quadraticCurveTo(13,4,11,-3);c.lineWidth=.6;c.stroke();c.beginPath();c.arc(-5.6,9.4,1.5,0,tau);c.fill()
 c.beginPath();c.moveTo(-14,15);c.quadraticCurveTo(0,12.4,14,15);c.lineTo(14,17);c.lineTo(8.6,17);c.lineTo(9.6,30);c.quadraticCurveTo(0,28,-9.6,30);c.lineTo(-8.6,17);c.lineTo(-14,17);c.closePath();c.fill();c.fillStyle=key.accent;c.fillRect(-8.8,18,17.6,3);c.restore()
}
const hoodArt=c=>{c.fillStyle=key.black;c.fillRect(-70,-90,140,180);area(c,key.paint,[[-70,-90],[70,-90],[46,20],[24,90],[-24,90],[-46,20]]);area(c,key.accent,[[-51,-10],[-46,20],[-24,90],[-28,90],[-50,20]]);area(c,key.accent,[[51,-10],[46,20],[24,90],[28,90],[50,20]]);baronHead(c,0,-28,1.75,key.second);word(c,'DUST BARON',-40,-60,80,14,key.second,{weight:.16,lean:0,curl:.5})}
const roofArt=c=>{c.fillStyle=key.black;c.fillRect(-60,-50,120,100);word(c,'52',-34,-28,68,46,key.second,{weight:.2,lean:.1,curl:.2})}
const wrap=sheetOf({left:{x:[-275,275],y:[0,total],draw:sideArt(true)},right:{x:[-275,275],y:[0,total],draw:sideArt(false)},hood:{x:[-60,60],y:[-80,80],draw:hoodArt},roof:{x:[-56,56],y:[-40,40],draw:roofArt}},4.7)
const across=(body,lo,hi)=>(x,z,lift)=>{let a=lo,b=hi;for(let i=0;i<22;i++){const c=(a+b)/2;body.at(1,z,c)[0]>abs(x)?a=c:b=c}const o=body.at(x<0?-1:1,z,(a+b)/2,lift);o[0]=x;return o}
const onHood=across(hull,3,6),onRoof=across(cab,2,4)
function shellwork(p,m){
 skinned(p,m,hull,{step:3.6,uv:wrap.uv,keep:(z,c,[x,y])=>{let d=c<5?ARCH(z,y):99;if(c>2.6){d=min(d,-within(BED,z,x));d=min(d,-within(TUB,z,x))}return d}})
 skinned(p,m,cab,{step:2.6,uv:(name,a)=>wrap.uv(name,min(80,max(-80,a)),R[4]+14),keep:(z,c,[x,y])=>{let d=99;if(c<2.4)d=min(-within(SIDE,z,y),-within(QUARTER,z,y));if(c>1.6&&z<-20)d=min(d,-within(SCREEN,z,x));return d}})
 painted(p,m,wrap.uv,'hood',[-54,54],[-78,78],(x,b)=>onHood(x,-164-b*.98,.5),{n:26,k:24,turn:true});painted(p,m,wrap.uv,'roof',[-52,52],[-36,36],(x,b)=>onRoof(x,14-b,.5),{n:20,k:10,turn:true})
 for(const e of [-1,1]){
  // Rolled arch lips, sills, bed rails.
  for(const c0 of [-AXLE,AXLE]){const lip=[];for(const a of range(-.5,PI+.5,64)){const z=c0+79*cos(a),y=64+79*sin(a);if(z<-266||z>270)continue;let lo=0,hi=2.6;if(y<hull.at(1,z,0)[1])continue;for(let i=0;i<20;i++){const k=(lo+hi)/2;hull.at(1,z,k)[1]<y?lo=k:hi=k}lip.push(hull.at(e,z,(lo+hi)/2,.3))}sweep(p,m.dark,1.7,lip,8)}
  sweep(p,m.dark,1.2,range(-84,84,24).map(z=>hull.at(e,z,0)),8);sweep(p,m.dark,1.5,range(90,271,24).map(z=>{const o=hull.at(1,z,4);return [e*(z<100?86:85),o[1]+.2,z]}),8)
  // Door seams and quarter-turn fasteners.
  const down=z=>range(.25,2.7,20).map(c=>hull.at(e,z,c,.15));sweep(p,m.dark,.45,down(-74),6);sweep(p,m.dark,.45,down(79),6)
  for(const [z,c] of [[-66,.7],[-66,1.8],[70,.7],[70,1.8],[2,.45],[-238,1.4],[-104,1.5],[104,1.6],[258,1.4],[-206,2.7],[-118,2.7],[210,2.8]]){const o=hull.at(e,z,c,.5);barrel(p,m.black,o,[e,c>2?1.2:.05,0],3.2,1.4,16);screw(p,m.steel,hull.at(e,z,c,1.1),[e,c>2?1.2:.05,0],1.5)}
  // Rubber round the window openings.
  for(const poly of [SIDE,QUARTER]){const loop=poly.flatMap((a,i)=>{const b=poly[(i+1)%poly.length];return range(0,1,8).slice(0,-1).map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}).map(([z,y])=>{let lo=0,hi=2.3;for(let i=0;i<20;i++){const k=(lo+hi)/2;cab.at(1,z,k)[1]<y?lo=k:hi=k}return cab.at(e,z,(lo+hi)/2,.2)});sweep(p,m.dark,1.2,loop,7,true)}
  // Mirror on a stalk, tail lamps on the ends of the bed.
  rod(p,m.black,1.2,[e*84,212,-50],[e*106,222,-54]);const mirror=box(p,m.black,e*110,224,-55,15,10,5,2);mirror.rotation.y=e*.2
  plate(p,m.black,'z',[[e*92,118],[e*128,124],[e*127,186],[e*111,202],[e*92,205]],[0,0,270],2,{round:3});for(const [y,h,t] of [[178,16,m.lamp],[160,14,m.lamp],[145,9,m.orange]])box(p,t,e*114,y,272,20,h,2,2)
 }
 const screen=SCREEN.flatMap((a,i)=>{const b=SCREEN[(i+1)%4];return range(0,1,12).slice(0,-1).map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}).map(([z,x])=>onRoof(x,z,.2));sweep(p,m.dark,1.3,screen,7,true)
 // Bulkhead behind the cab.
 plate(p,m.graphite,'z',[[-84,110],[84,110],[84,198],[76,212],[59,225],[-59,225],[-76,212],[-84,198]],[0,0,90],2)
 // Nose: a dark mesh mouth between two banks of round lamps, over a long skid.
 const z=x=>-265+.0011*x*x;const mouth=[...hull.cols].map(c=>hull.at(-1,-267,c)).concat([...hull.cols].reverse().slice(1).map(c=>hull.at(1,-267,c)));sheet(p,m.dark,[mouth,mouth.map(([x,y])=>[x*.9,min(y,164),-256]),mouth.map(([x,y])=>[x*.85,118,-250])])
 plate(p,m.dark,'z',mouth.map(([x,y])=>[x,y]),[0,0,-262],1.6);for(let i=-11;i<=11;i++){if(abs(i)>6)continue;rod(p,m.gun,.9,[i*8-16,124,-264.4],[i*8+16,160,-264.4],6);rod(p,m.gun,.9,[i*8+16,124,-264.4],[i*8-16,160,-264.4],6)}
 for(const s of [-1,1])for(const [x,r] of [[90,12],[66,9.5]]){const at=[s*x,143,-262];lathe(p,m.black,at,[0,0,-1],[[r+2,0],[r+2,5],[r,6]],30);lathe(p,m.chrome,at,[0,0,-1],[[r,5.4],[r*.6,1.6],[0,.6]],26);ball(p,m.beam,[at[0],at[1],at[2]-3],r*.34,12);lathe(p,m.glass,at,[0,0,-1],[[r,5.6],[r*.55,7.4],[0,8]],24).castShadow=false}
 sweep(p,m.coat,2,mouth.map(([x,y])=>[x,y,-267.6]),8);bar(p,m.coat,2.6,[[-104,116,-262],[-58,112,-276],[58,112,-276],[104,116,-262]],12)
 const skid=group(p,0,86,-232);skid.rotation.x=.62;plate(skid,m.alloy,'y',[[-52,-46],[52,-46],[40,44],[-40,44]],[0,0,0],2.6,{round:6,holes:range(-28,28,3).flatMap(x=>[[x,-22,6],[x,8,6]])})
 // Light bar on the roof.
 box(p,m.black,0,270,-27,104,9,10,2);for(let i=-8;i<=8;i++){box(p,m.chrome,i*6,270,-32,5,7,1,.3);box(p,m.beam,i*6,270,-32.7,2.6,3.6,.6,.2)}for(const s of [-1,1])box(p,m.black,s*46,265,-24,6,8,8,1)
}
function cage(p,m){
 const f=m.coat
 pair(p,f,3.4,[[76,84,-70],[78,204,-66],[60,252,-20],[61,252,54],[70,204,84],[58,204,150],[60,196,236],[60,124,258]],14);pair(p,f,3.2,[[76,84,-70],[78,84,84],[58,118,160],[60,124,258]],14);pair(p,f,3,[[78,84,84],[70,204,84]],0);pair(p,f,3,[[61,252,54],[58,204,150]],0)
 for(const [x,y,z] of [[78,204,-66],[60,252,-20],[61,252,54],[70,204,84],[58,204,150],[60,196,236],[60,124,258],[78,84,84],[58,118,160]])rod(p,f,3,[-x,y,z],[x,y,z])
 rod(p,f,2.6,[-58,204,150],[60,196,236]);rod(p,f,2.6,[58,204,150],[-60,196,236]);rod(p,f,2.6,[-61,252,54],[70,204,84]);for(const s of [-1,1]){rod(p,f,2.6,[s*78,86,-60],[s*78,200,-20]);rod(p,f,2.6,[s*58,118,160],[s*58,204,150]);rod(p,f,2.6,[s*58,118,160],[s*60,196,236]);rod(p,f,2.6,[s*60,252,-20],[s*78,206,40])
  // Rear bumper and shock mounts.
  rod(p,f,2.6,[s*58,204,150],[s*92,196,152]);plate(p,m.gun,'x',[[104,186],[134,186],[130,204],[112,204]],[s*70,0,0],3,{round:4});plate(p,m.gun,'x',[[104,186],[134,186],[130,204],[112,204]],[s*50,0,0],3,{round:4})}
 rod(p,f,3,[-72,200,118],[72,200,118]);bar(p,f,3.2,[[-92,150,268],[-88,124,280],[88,124,280],[92,150,268]],12);for(const s of [-1,1])rod(p,f,2.6,[s*60,124,258],[s*60,124,280])
 // Front frame under the hood with shock hoops.
 pair(p,f,3.2,[[40,72,-90],[34,82,-210],[34,118,-244]],12);pair(p,f,3,[[76,150,-70],[58,178,-128],[56,180,-186],[34,118,-244]],14);rod(p,f,3,[-57,180,-165],[57,180,-165]);rod(p,f,3,[-34,118,-244],[34,118,-244])
}
function insides(p,m){
 plate(p,m.graphite,'y',[[-40,-214],[40,-214],[76,-76],[78,86],[-78,86],[-76,-76]],[0,70,0],3,{round:10,bevel:.6});for(const x of [-26,26])for(const z of [-190,-130,-50,10,70])screw(p,m.steel,[x,68,z],[0,-1,0],2.4)
 box(p,m.black,0,166,-66,150,26,18,5);for(const x of [-34,-14,28,46]){lathe(p,m.chrome,[x,170,-57],[0,.1,1],[[7,0],[7,1.6],[6,2]],22);barrel(p,m.label,[x,170,-56],[0,.1,1],5.8,1,20)}
 for(const s of [-1,1]){box(p,m.black,s*34,128,30,46,34,46,8);const b=box(p,m.black,s*34,176,54,46,86,11,6);b.rotation.x=.1;box(p,m.black,s*34,222,58,26,16,10,4)}
 driver(p,[-34,146,28],.92,{suit:0xe2d5b6,second:0x22252a,helmet:0xf2ecdd,stripe:0xd9601a,wheel:[0,30,-46]});driver(p,[34,146,28],.92,{suit:0xe2d5b6,second:0x22252a,helmet:0x24272c,stripe:0xf2ecdd,wheel:[0,10,-32]})
 battery(p,m,[-44,73,-6],[40,28,120],0x2b6fb3);motor(p,m,[30,96,-20],[0,0,-1],19,66,m.orange);esc(p,m,[34,73,48],[36,26,46]);box(p,m.nylon,0,94,-165,36,40,54,6)
 // Bed: spare on a stand, two jugs of fuel, tools, fans.
 const spare=group(p,0,176,214);spare.rotation.set(PI/2-.32,0,0);spare.rotation.order='XYZ';const w=wheel(m);w.rotation.x=PI;spare.add(w);rod(p,m.gun,4,[0,130,212],[0,214,199],14);barrel(p,m.red,[0,206,200],[0,.95,-.31],8,4,6)
 const fan=group(p,0,160,96);for(const s of [-1,1]){box(fan,m.black,s*26,0,0,48,48,8,3);lathe(fan,m.gun,[s*26,0,4],[0,0,1],[[21,0],[21,5],[20,5]],34);turned(group(fan,s*26,0,7),7,q=>box(q,m.nylon,10.5,0,0,17,6,.9,.3).rotation.x=.5);barrel(fan,m.nylon,[s*26,0,8],[0,0,1],6,4,18)}
 for(const s of [-1,1]){lathe(p,m.red,[s*76,128,196],[0,1,0],[[0,0],[8,0],[9,2],[9,40],[6,46],[3,48],[3,52],[0,52]],24)}
}
const TIRE={R:HUB,W:42,rim:33,high:3.4,square:3.6}
let spun
function wheel(m){
 if(spun)return spun.clone()
 const g=new T.Group(),c=m.rim
 tire(g,m,TIRE,[...[-.5,-.17,.17,.5].map((t,i)=>({path:[[t-.12,(i%2)*.5+.06],[t+.02,(i%2)*.5-.06],[t+.12,(i%2)*.5+.06]],wide:[6.4,6.4],taper:.84})),...[-1,1].map(s=>({path:[[s*.68,s>0?.5:0],[s*.8,s>0?.5:0],[s*.9,s>0?.5:0]],wide:6.6,high:[3.4,2.9,1.1],taper:.82}))],34)
 sidewall(g,TIRE,'RIDGELINE',{from:.9,to:.965,color:'#d8d2c0',size:.86,turns:2,raise:.4})
 lathe(g,m.gun,[0,0,0],[0,0,1],[[34,-19],[35,-17],[31,-14],[30,-4],[30,10],[32,16],[34,18]],56);lathe(g,m.dark,[0,0,-3],[0,0,1],[[0,0],[30,0]],36)
 turned(g,10,q=>{plate(q,c,'z',[[7,-2.4],[18,-2],[31,-4],[31,4],[18,2],[7,2.4]],[0,0,9],4.4,{round:1,bevel:.6})})
 lathe(g,m.accentTone,[0,0,0],[0,0,1],[[30.6,17],[30.6,20],[31.4,21],[37.4,21],[38.2,20],[38,17.4]],60);turned(g,20,q=>screw(q,m.steel,[34.4,0,21],[0,0,1],1.4))
 lathe(g,c,[0,0,7],[0,0,1],[[11,0],[11,6],[8,8],[8,10],[0,10]],28);turned(g,6,q=>screw(q,m.steel,[8.6,0,12.6],[0,0,1],1.2));barrel(g,m.accentTone,[0,0,19],[0,0,1],4.4,5,6)
 spun=bake(g);return spun
}
function hub(m,front){
 const g=new T.Group();lathe(g,m.gun,[-32,0,0],[1,0,0],[[8,0],[12,2],[12,12],[8,14],[8,28],[0,28]],22)
 if(front){plate(g,m.gun,'x',[[-8,-24],[8,-24],[13,0],[8,26],[-8,26],[-13,0]],[-35,0,0],6,{round:5});for(const y of [-1,1])screw(g,m.steel,[-35,y*27,0],[0,y,0],3.4);plate(g,m.gun,'y',[[-42,-2],[-30,-2],[-36,30],[-42,30]],[0,-10,0],4,{round:3})}
 lathe(g,m.steel,[-14,0,0],[1,0,0],[[26,0],[26,2],[12,2],[12,0]],30);box(g,m.accentTone,-14,17,12,10,14,16,3);return bake(g)
}
function axle(m){
 const g=new T.Group()
 lathe(g,m.gun,[0,0,0],[0,0,1],[[9,-24],[14,-20],[22,-13],[25,-3],[25,6],[18,15],[0,18]],30);for(let i=0;i<8;i++)screw(g,m.steel,[19*cos(i*tau/8),19*sin(i*tau/8),14.6],[0,0,1],1.8)
 for(const s of [-1,1]){lathe(g,m.gun,[s*14,0,0],[s,0,0],[[19,0],[15,10],[11,24],[10,34],[10,74],[13,76],[13,82]],26);sweep(g,m.gun,3.2,[[s*8,-22,2],[s*34,-20,2],[s*80,-7,2]],10);for(const x of [62,78])plate(g,m.gun,'x',[[-18,-12],[8,-12],[10,10],[-6,20],[-18,8]],[s*x,0,0],3,{round:4});plate(g,m.gun,'x',[[-6,20],[8,20],[6,36],[-4,36]],[s*12,0,0],3,{round:3})}
 return bake(g)
}
let kit
function build(){
 if(kit)return kit
 const m={...finishes(),accentTone:mat(0xe8b23a,.6,.34,{side:T.DoubleSide})},body=new T.Group()
 shellwork(body,m);cage(body,m);insides(body,m);bake(body)
 const front=shock(m,{r:8.6,long:40,free:48,coat:mat(0xe8b23a,.15,.4),body:m.alloy,cap:m.gun,turns:8}),rear=shock(m,{r:9.4,long:62,free:70,coat:mat(0xe8b23a,.15,.4),body:m.alloy,cap:m.gun,turns:11})
 const armLow=link(m,3.2,m.gun),armHigh=link(m,2.6,m.gun),trail=link(m,4.4,m.gun),tie=link(m,2,m.steel),shaft=halfshaft(m,3),prop=link(m,4.8,m.steel,{ends:1.6})
 const S=[-1,1],wheelsF=f=>h=>[0,2].flatMap((i,k)=>f(h,i,S[k]))
 const one=(rows,count)=>rows.map(r=>({...r,count}))
 kit={unit:spec.unit,body,wheels:[wheel(m)],hubs:[hub(m,true),hub(m,false)],axles:[null,axle(m)],rim:mat(0xb9bec2,.85,.3),frame:0x17181b,
  antenna:{at:[-70,208,86],size:.8},livery:color=>liveryPaint(kit.map??=wrap.paint(small()),color,0xf2ecdd,0xe8b23a),
  moving:[
   ...linkRows('low',armLow,wheelsF((h,i,s)=>[-1,1].map(k=>[[s*30,72,-AXLE+k*26],[h.at[i].x-s*36,h.at[i].y-24,-AXLE],[0,1,0]]))),
   ...linkRows('high',armHigh,wheelsF((h,i,s)=>[-1,1].map(k=>[[s*42,108,-AXLE+k*20],[h.at[i].x-s*36,h.at[i].y+26,-AXLE],[0,1,0]]))),
   ...one(linkRows('tie',tie,wheelsF((h,i,s)=>[[[s*24,84,-AXLE+34],h.hub(i,[-40,-10,28]),[0,1,0]]])),2),
   ...one([{part:shaft.rod,fit:'span',from:3,trim:3,list:wheelsF((h,i,s)=>[[[s*22,92,-AXLE],[h.at[i].x-s*32,h.at[i].y,-AXLE]]])},{part:shaft.end,fit:'head',list:wheelsF((h,i,s)=>[[[s*24,92,-AXLE],[h.at[i].x-s*32,h.at[i].y,-AXLE]]])}],2),
   ...one(shockLinks('front',front,wheelsF((h,i,s)=>{const a=h.at[i],k=.68;return [[[s*60,176,-AXLE],[s*30+(a.x-s*66)*k,72+(a.y-96)*k+8,-AXLE],[0,0,s]]]})),2),
   ...one(shockLinks('rear',rear,h=>S.map(s=>[[s*60,198,119],h.axle(1,[s*70,12,-10]),[0,0,s]])),2),
   ...one(linkRows('trail',trail,h=>S.map(s=>[[s*56,82,40],h.axle(1,[s*70,-6,-10]),[1,0,0]])),2),
   ...one(linkRows('top',armHigh,h=>S.map(s=>[[s*46,122,70],h.axle(1,[s*12,30,1]),[1,0,0]])),2),
   ...one(linkRows('prop',prop,h=>[[[0,92,24],h.axle(1,[0,0,-26]),[1,0,0]]]),1)
  ]}
 kit.wheels.push(kit.wheels[0]);return kit
}
export const buildBaron=(scene,model)=>assemble(scene,model,build())
