// Clay Comet 14: a winged dirt sprint car of our own. A straight front axle, a
// live rear one, an open cockpit and a top wing the size of the car.
// Millimeters of the model; see rigkit.js.
import * as T from 'three'
import {comet as spec} from './models.js'
import {mat} from './vehicle.js'
import {word} from './livery.js'
import {finishes,smooth,range,group,mesh,box,sheet,bake,sweep,rod,bar,pair,hose,ball,lathe,barrel,screw,plate,tire,sidewall,turned,shock,shockLinks,link,linkRows,battery,motor,esc,servo,driver,loft,skinned,painted,sheetOf,liveryPaint,stickers,small,key,area,assemble} from './rigkit.js'
const {PI,sin,cos,abs,min,max}=Math,tau=2*PI
const HUB=45,AXLE=131
// ---- Skin: hood, flanks and tail tank --------------------------------------------
const hood=loft([
 [-158,[[7,44],[9,54],[7,61],[4,64],[0,65]]],
 [-140,[[13,38],[17,54],[13,66],[7,70],[0,71]]],
 [-100,[[22,30],[27,54],[21,76],[12,83],[0,84.5]]],
 [-60,[[29,27],[34,55],[28,88],[16,97],[0,99]]],
 [-24,[[34,26],[39,58],[35,99],[20,109],[0,111.5]]],
 [-14,[[35,26],[40,58],[36.5,98],[21,108],[0,111]]]
])
const flank=loft([[-14,[[35,26],[40,58],[36.5,98]]],[8,[[36,26],[41,56],[38,86]]],[40,[[36,26],[41,55],[38.5,82]]],[72,[[35,27],[40,56],[37,92]]],[96,[[31,30],[36,58],[33,100]]]])
const tank=loft([
 [92,[[20,38],[29,50],[31,70],[25,90],[13,99],[0,101]]],
 [118,[[23,34],[33,48],[35,68],[28,89],[14,97],[0,99]]],
 [150,[[20,36],[30,48],[31,64],[25,80],[12,87],[0,88.5]]],
 [178,[[13,42],[21,50],[22,61],[17,70],[8,75],[0,76]]],
 [194,[[5,50],[9,54],[9.5,60],[7,64],[3,66],[0,66.5]]]
])
const WY=z=>206+.17*(z+86)+.0011*(z+86)**2,SPAN=86
const BOARD=[[-104,184],[88,214],[98,288],[-94,246]]
// The car's own sign: a ball of clay with a burning tail.
function star(c,x,y,r,tail=1){
 c.save();c.translate(x,y)
 for(const [k,w,l] of [[key.accent,1.25,8.4],[key.second,.82,6.2],[key.paint,.42,4.2]]){c.fillStyle=k;c.beginPath();c.moveTo(0,r*w);c.bezierCurveTo(r*l*tail*.4,r*w*1.1,r*l*tail*.7,r*w*.5,r*l*tail,r*.2);c.bezierCurveTo(r*l*tail*.7,r*.1,r*l*tail*.45,-r*w*.5,0,-r*w);c.closePath();c.fill()}
 c.fillStyle=key.accent;c.beginPath();c.arc(0,0,r*1.25,0,tau);c.fill();c.fillStyle=key.second;c.beginPath();c.arc(0,0,r*.92,0,tau);c.fill()
 c.fillStyle=key.paint;for(const [u,v,q] of [[-.3,.25,.24],[.25,-.2,.3],[.1,.45,.14],[-.35,-.4,.15]]){c.beginPath();c.arc(u*r,v*r,q*r,0,tau);c.fill()}
 c.restore()
}
const streaks=(c,x0,x1,rows)=>{for(const [k,y0,h0,y1,h1] of rows)area(c,k,[[x0,y0],[x1,y1],[x1,y1+h1],[x0,y0+h0]])}
const hoodArt=left=>c=>{const s=left?1:-1,w=hood.reach;c.fillStyle=key.paint;c.fillRect(-170,-5,340,w[4]+20);c.save();c.scale(s,1)
 streaks(c,-160,-10,[[key.accent,w[2]-8,5,w[2]-18,16],[key.second,w[2]-5,3,w[2]-12,8]]);streaks(c,-160,-10,[[key.accent,w[4]-8,14,w[4]-22,30],[key.second,w[4]-5,14,w[4]-15,30]]);streaks(c,-160,-10,[[key.black,-5,8,-5,22]])
 c.restore()}
const flankArt=left=>c=>{const s=left?1:-1,w=flank.reach[2];c.fillStyle=key.paint;c.fillRect(-120,-5,240,w+20);c.save();c.scale(s,1);streaks(c,-16,100,[[key.black,-5,22,-5,24],[key.accent,22,3,30,3]]);c.restore();word(c,'CLAY COMET',left?0:-92,32,92,16,key.second,{weight:.17,lean:.18,curl:.8})}
const tankArt=left=>c=>{const s=left?1:-1;c.fillStyle=key.paint;c.fillRect(-200,-5,400,130);c.save();c.scale(s,1);streaks(c,90,196,[[key.black,-5,14,-5,12],[key.accent,12,4,20,2]]);c.restore();word(c,'14',s>0?108:-150,22,42,34,key.second,{weight:.24,lean:.14})}
const boardArt=left=>c=>{
 const s=left?1:-1;c.fillStyle=key.paint;c.fillRect(-110,180,220,115)
 c.save();c.scale(s,1);area(c,key.black,[[-110,180],[110,180],[110,222],[-110,190]]);star(c,-68,220,14,.62);c.restore()
 c.save();c.transform(1,s*.156,0,1,0,0);word(c,'14',left?26:-86,230,60,44,key.second,{weight:.25,lean:.14})
 word(c,'CLAY COMET',left?-22:-88,206,110,16,key.second,{weight:.17,lean:.16,curl:.8})
 stickers(c,left?-88:-16,250,9,['HONEY HUBS','SIXPENNY SHOCKS'],104);stickers(c,left?-60:-16,239.5,8,['TUMBLE TIRES','OLD KETTLE OIL'],76);c.restore()
 c.save();c.scale(s,1);c.lineWidth=3;c.strokeStyle=key.accent;c.beginPath();for(const p of BOARD)c.lineTo(...p);c.closePath();c.stroke();c.restore()
}
const topArt=c=>{ // a to the right with the nose up, b forward
 c.fillStyle=key.paint;c.fillRect(-90,-90,180,180);c.save();c.translate(0,6);c.rotate(-PI/2);star(c,-46,0,24,1);c.restore()
 c.fillStyle=key.black;c.fillRect(-90,-90,180,30);c.save();c.rotate(PI);word(c,'CLAY COMET',-74,66,148,17,key.second,{weight:.18,lean:.12,curl:.8});c.restore()
 c.fillStyle=key.accent;c.fillRect(-90,-60,180,3)
}
// The driver sees this side all race long: the number, upright from behind.
const underArt=c=>{c.fillStyle=key.second;c.fillRect(-90,-90,180,180);c.fillStyle=key.accent;c.fillRect(-90,52,180,38)
 word(c,'14',-60,-48,120,92,key.paint,{weight:.27,lean:.12})}
const noseArt=c=>{c.fillStyle=key.paint;c.fillRect(-60,-34,120,68);c.fillStyle=key.accent;c.fillRect(-60,-34,120,9);c.save();c.rotate(PI);word(c,'14',-19,-18,38,36,key.second,{weight:.24,lean:.1});c.restore()}
const twin=(x,y,draw)=>({left:{x,y,draw:draw(true)},right:{x,y,draw:draw(false)}})
const H=twin([-160,160],[0,hood.reach[4]],hoodArt),F=twin([-100,100],[0,flank.reach[2]],flankArt),K=twin([-200,200],[0,tank.reach[5]],tankArt),B=twin([-106,106],[182,290],boardArt)
const wrap=sheetOf({hoodleft:H.left,hoodright:H.right,flankleft:F.left,flankright:F.right,tankleft:K.left,tankright:K.right,boardleft:B.left,boardright:B.right,top:{x:[-SPAN,SPAN],y:[-86,86],draw:topArt},under:{x:[-SPAN,SPAN],y:[-86,86],draw:underArt},nose:{x:[-58,58],y:[-32,32],draw:noseArt}},5.4)
const uv=part=>(e,a,b)=>wrap.uv(part+e,a,b)
function bodywork(p,m){
 skinned(p,m,hood,{step:4,uv:uv('hood'),rim:.6});skinned(p,m,flank,{step:4,uv:uv('flank'),rim:.6});skinned(p,m,tank,{step:4,uv:uv('tank'),rim:.6})
 for(const e of [-1,1]){
  sweep(p,m.black,1.1,flank.rows(4).map(z=>flank.at(e,z,2)),8)
  // Rock shields beside the driver's head.
  plate(p,m.black,'x',[[52,84],[96,96],[104,150],[84,182],[66,184],[60,130]],[e*35,0,0],1.2,{round:6});for(const [z,y] of [[62,100],[92,104],[96,146],[76,176]])screw(p,m.steel,[e*35.8,y,z],[e,0,0],1.7)
  // Quarter-turn fasteners along the hood and flanks.
  for(const z of [-128,-92,-56,-22]){const o=hood.at(e,z,.75,.2);barrel(p,m.steel,o,[e,.1,0],2,.8,12)}for(const z of [8,40,84]){const o=flank.at(e,z,.5,.2);barrel(p,m.steel,o,[e,0,0],2,.8,12)}
 }
 // Cowl edge, dash and gauges, tank cap.
 sweep(p,m.black,1.2,[...hood.cols].reverse().map(c=>hood.at(-1,-14,c)).reverse().concat([...hood.cols].reverse().map(c=>hood.at(1,-14,c))),8)
 plate(p,m.black,'z',[[-34,60],[34,60],[36,97],[21,107],[-21,107],[-36,97]],[0,0,-15],2,{round:3});for(const x of [-15,0,15]){lathe(p,m.chrome,[x,92,-13.6],[0,0,1],[[6,0],[6,1.6],[5.2,2]],20);barrel(p,m.label,[x,92,-13],[0,0,1],5,1,18);rod(p,m.red,.4,[x,92,-11.8],[x+3,95,-11.8],5)}
 lathe(p,m.red,[0,97,120],[0,1,0],[[8,0],[8,4],[6,5.4],[0,5.4]],20)
}
// ---- Cage -------------------------------------------------------------------------
function cage(p,m){
 const f=m.coat
 pair(p,f,3,[[12,40,-150],[24,24,-112],[30,22,-20],[32,22,96],[18,34,128]],14);pair(p,f,3,[[9,58,-148],[22,72,-100],[33,94,-26],[34,88,20],[35,92,86],[20,64,132]],14)
 pair(p,f,3.2,[[34,94,-24],[31,150,-8],[29,186,10],[29,188,58],[32,140,82],[32,92,94]],16);for(const [y,z] of [[186,12],[188,58],[150,-8],[132,85],[92,90],[22,-20],[22,40],[24,-112],[72,-100]])rod(p,f,2.8,[-(y>140?29.5:y>80?32:y>60?22:30),y,z],[y>140?29.5:y>80?32:y>60?22:30,y,z])
 for(const s of [-1,1]){rod(p,f,2.6,[s*32,22,40],[s*35,91,84]);rod(p,f,2.6,[s*32,22,40],[s*34,90,4]);rod(p,f,2.6,[s*30,22,-20],[s*33,94,-26]);rod(p,f,2.6,[s*24,24,-108],[s*32,92,-30]);rod(p,f,2.6,[s*29,187,56],[0,132,86])}
 // Window net on the left, seat, belts and driver.
 for(let i=0;i<5;i++)rod(p,m.dark,.7,[-31.5+i*.3,112+i*13,-14+i*5],[-33,112+i*13,58+i*2],5);for(let i=0;i<6;i++)rod(p,m.dark,.7,[-33,108,0+i*10],[-31,170,6+i*9],5)
 box(p,m.black,0,54,48,48,30,44,8);const back=box(p,m.black,0,92,70,46,76,10,5);back.rotation.x=.12;for(const s of [-1,1])box(p,m.black,s*22,84,60,5,44,26,3)
 driver(p,[0,66,46],.93,{suit:0x1b2c6b,second:0xf0ede2,helmet:0xf0ede2,stripe:0xff9a1a,wheel:[0,33,-44]})
 // Floor, radio gear.
 plate(p,m.gun,'y',[[-26,-112],[26,-112],[32,-20],[33,98],[-33,98],[-32,-20]],[0,20,0],2,{round:6});for(const z of [-96,-40,20,80])for(const s of [-1,1])screw(p,m.steel,[s*20,18.8,z],[0,-1,0],2)
 battery(p,m,[-12,22,10],[34,20,96],0xd42a1c);esc(p,m,[18,22,-50],[24,22,34]);servo(p,m,[-10,24,-96],[15,28,30]);motor(p,m,[14,42,104],[-1,0,0],15,40,m.gun)
}
function engine(p,m){
 for(const s of [-1,1]){
  // Four headers sweep into one collector along the car.
  const join=[s*52,50,30]
  for(let i=0;i<4;i++){const z=-66+i*15;sweep(p,m.chrome,2.7,[...range(0,1,14).map(t=>{const a=[s*30,66,z],b=[s*52,68-i*.6,z+4],c1=[s*(54-i*.6),47+i*2.6,z+34],d=[join[0]+s*(i%2?2.2:-2.2),join[1]+(i<2?-2.4:2.4),join[2]-8],k=1-t;return a.map((v,j)=>k**3*v+3*k*k*t*b[j]+3*k*t*t*c1[j]+t**3*d[j])})],12);barrel(p,m.gun,[s*36,66.6,z+.6],[1,0,.1],4.6,2,16)}
  lathe(p,m.chrome,[join[0],join[1],20],[0,0,1],[[7,0],[7,8],[5.4,18],[5.4,56],[6,57],[6,59],[5,59],[5,40]],24)
  // Nerf bars.
  bar(p,m.chrome,2.5,[[s*31,30,-8],[s*66,34,-2],[s*70,36,34],[s*60,36,74],[s*33,32,84]],14);bar(p,m.chrome,2.2,[[s*34,58,2],[s*64,52,8],[s*68,38,24]],10);rod(p,m.chrome,2,[s*33,56,70],[s*62,37,66])
 }
 // Injector stacks through the hood.
 box(p,m.gun,0,100,-62,30,8,46,3);for(const s of [-1,1])for(let i=0;i<4;i++){const z=-79+i*11.4;lathe(p,m.chrome,[s*8,102,z],[s*.24,1,0],[[3.4,0],[3.4,14],[4.8,17.4],[4.5,17.6],[3,14],[3,4]],18);barrel(p,m.red,[s*11.4,114,z],[s*.24,1,0],3,1,14)}
 for(const s of [-1,1])rod(p,m.steel,1,[s*14,104,-84],[s*14,104,-40],8)
 // Bumpers.
 bar(p,m.chrome,2.4,[[-14,44,-150],[-26,42,-178],[26,42,-178],[14,44,-150]],10);bar(p,m.chrome,2.2,[[-14,58,-150],[-22,58,-172],[22,58,-172],[14,58,-150]],10);for(const s of [-1,1])rod(p,m.chrome,2,[s*18,42,-177.6],[s*17,58,-171.6])
 bar(p,m.chrome,2.5,[[-20,40,140],[-46,38,176],[-40,38,206],[40,38,206],[46,38,176],[20,40,140]],14);bar(p,m.chrome,2.2,[[-40,38,204],[-34,66,204],[34,66,204],[40,38,204]],10)
}
function wings(p,m){
 const skin=(z,l)=>WY(z)+l
 // Top wing: painted above, ribs and the number below, wicker bill behind.
 painted(p,m,wrap.uv,'top',[-SPAN,SPAN],[-86,86],(x,b)=>[x,skin(-b,1.4),-b],{n:8,k:22,turn:true})
 painted(p,m,wrap.uv,'under',[-SPAN,SPAN],[-86,86],(x,z)=>[x,skin(z,-5*(1-(z/90)**4)),z],{n:4,k:20,turn:true});sweep(p,m.black,1.6,[[-SPAN,skin(-86,.4),-86.4],[SPAN,skin(-86,.4),-86.4]],10);plate(p,m.plateTone,'z',[[-SPAN,skin(86,-1)],[SPAN,skin(86,-1)],[SPAN,skin(86,12)],[-SPAN,skin(86,12)]],[0,0,87],1.4)
 for(const x of [-52,-18,18,52])plate(p,m.gun,'x',range(-80,80,12).map(z=>[z,skin(z,0)]).concat(range(80,-80,12).map(z=>[z,skin(z,-7)])),[x,0,0],1.2)
 for(const e of [-1,1]){
  const name=e<0?'boardleft':'boardright',at=(u,v)=>{const lo=[BOARD[0][0]+(BOARD[1][0]-BOARD[0][0])*u,BOARD[0][1]+(BOARD[1][1]-BOARD[0][1])*u],hi=[BOARD[3][0]+(BOARD[2][0]-BOARD[3][0])*u,BOARD[3][1]+(BOARD[2][1]-BOARD[3][1])*u];return [lo[0]+(hi[0]-lo[0])*v,lo[1]+(hi[1]-lo[1])*v]}
  const X=e*(SPAN+1)
  painted(p,m,(n,u,v)=>{const [z,y]=at(u,v);return wrap.uv(name,e<0?z:-z,y)},name,[0,1],[0,1],(u,v)=>{const [z,y]=at(u,v);return [X+e*.8*sin(u*PI),y,z]},{n:10,k:4,turn:e<0})
  // Folded edges, stiffeners inside, bolts.
  const edge=[[0,0],[1,0],[1,1],[0,1],[0,0]].map(([u,v])=>{const [z,y]=at(u,v);return [X,y,z]});for(let i=1;i<5;i++)rod(p,m.alloy,1.1,edge[i-1],edge[i],8);for(const q of edge)ball(p,m.alloy,q,1.1,8)
  for(const u of [.25,.5,.75]){const a=at(u,.04),b=at(u,.96);rod(p,m.alloy,1.2,[X-e*1.6,a[1],a[0]],[X-e*1.6,b[1],b[0]],6)}
  for(const z of [-70,-25,20,65])screw(p,m.steel,[X+e*.9,skin(z,-1),z],[e,0,0],1.8)
  // Posts and the slider under the wing.
  rod(p,m.steel,2,[e*29,186,12],[e*34,skin(-30,-6),-30],10);rod(p,m.steel,2,[e*29,188,56],[e*34,skin(48,-6),48],10);rod(p,m.steel,1.8,[e*29,187,34],[e*34,skin(-30,-6),-30],10);rod(p,m.chrome,2.4,[e*34,skin(-46,-7),-46],[e*34,skin(60,-7),60],10);rod(p,m.steel,1.6,[e*29,188,56],[-e*34,skin(48,-6),48],8)
 }
 // Nose wing.
 const Y=z=>92+.24*(z+190)+.002*(z+190)**2
 painted(p,m,wrap.uv,'nose',[-58,58],[-32,32],(x,b)=>[x,Y(-155-b),-155-b],{n:6,k:12,turn:true});sheet(p,m.black,range(-187,-123,10).map(z=>[-58,58].map(x=>[x,Y(z)-2,z])))
 plate(p,m.black,'z',[[-58,Y(-123)-1],[58,Y(-123)-1],[58,Y(-123)+7],[-58,Y(-123)+7]],[0,0,-122.6],1.2)
 for(const e of [-1,1]){plate(p,m.black,'x',[[-194,84],[-114,98],[-116,130],[-192,108]],[e*59,0,0],1.6,{round:2});plate(p,m.plateTone,'x',[[-191,99],[-116,117],[-117,127],[-191,106.6]],[e*60,0,0],.6);for(const z of [-176,-134])screw(p,m.steel,[e*60,Y(z),z],[e,0,0],1.6);rod(p,m.steel,1.8,[e*10,62,-146],[e*16,Y(-160)-2,-160],8);rod(p,m.steel,1.8,[e*15,74,-112],[e*16,Y(-134)-2,-134],8)}
}
const FRONT={R:HUB,W:29,rim:27,high:2.2,square:3.4},REAR={R:HUB,W:46,rim:27,high:2.4,square:3.8}
function wheel(m,rear){
 const g=new T.Group(),t=rear?REAR:FRONT,h=t.W/2,rows=rear?[-.74,-.53,-.32,-.11,.11,.32,.53,.74]:[-.6,-.36,-.12,.12,.36,.6]
 tire(g,m,t,rows.map((q,i)=>({path:[[q-(rear?.078:.09),(i%2)*.5],[q+(rear?.078:.09),(i%2)*.5]],wide:rear?6.4:5,taper:.84})),rear?36:40)
 sidewall(g,t,'RIDGELINE',{from:.9,to:.97,color:'#e6e0cc',turns:2,raise:.4,size:.86})
 lathe(g,m.chrome,[0,0,0],[0,0,1],[[28,-h*.86],[28.6,-h*.7],[26.4,-h*.6],[26,-h*.2],[25.4,h*.2],[26.4,h*.62],[28.8,h*.72],[29.2,h*.9],[28,h*.92]],60)
 // Spun center with a ring of ovals and six studs.
 const z=rear?h*.16:h*.4
 lathe(g,m.rim,[0,0,z],[0,0,1],[[26,-3],[23,.6],[19,2.4],[14,.8],[9,3.6],[0,3.6]],56);turned(g,12,q=>{const o=barrel(q,m.dark,[19.6,0,z+2.4],[.1,0,1],2.6,.8,16);o.scale.x=1})
 turned(g,20,q=>screw(q,m.steel,[27.2,0,h*.9],[0,0,1],1.2));lathe(g,m.gun,[0,0,z+3],[0,0,1],[[8,0],[8,3],[5.4,4],[5.4,9],[4,10],[0,10]],24);turned(g,6,q=>screw(q,m.chrome,[6.6,0,z+6],[0,0,1],1.1));barrel(g,m.plateTone,[0,0,z+12],[0,0,1],3.6,4,6)
 lathe(g,m.gun,[0,0,-h*.5],[0,0,1],[[0,0],[25.6,0],[25.6,1.4],[0,1.4]],36)
 return bake(g)
}
function axle(m,front){
 const g=new T.Group()
 if(front){for(const s of [-1,1]){bar(g,m.steel,4,[[0,2,0],[s*50,2,0],[s*70,0,0]],20,14);lathe(g,m.gun,[s*66,0,0],[s,0,0],[[5,0],[7,1],[7,9],[5,10]],18);plate(g,m.gun,'x',[[-6,-10],[6,-10],[7,10],[-7,10]],[s*56,0,0],3,{round:3})}}
 else{
  rod(g,m.steel,5,[-86,0,0],[86,0,0],20);lathe(g,m.alloy,[-9,0,0],[1,0,0],[[6,0],[17,3],[20,9],[17,15],[6,18]],30);box(g,m.alloy,0,6,-14,20,22,24,5);
  for(const s of [-1,1]){lathe(g,m.gun,[s*48,0,0],[s,0,0],[[12,0],[14,2],[14,8],[12,10]],22);plate(g,m.gun,'x',[[-14,-16],[8,-16],[14,0],[6,18],[-10,18]],[s*58,0,0],4,{round:5})}
  barrel(g,m.steel,[-30,0,0],[1,0,0],22,2,36);for(let i=0;i<10;i++)barrel(g,m.dark,[-31.1,16*cos(i*PI/5),16*sin(i*PI/5)],[1,0,0],2,.6,10);box(g,m.red,-30,10,-18,10,14,14,2)
 }
 return bake(g)
}
function hub(m){
 const g=new T.Group();lathe(g,m.gun,[-26,0,0],[1,0,0],[[6,0],[9,2],[9,16],[5,18],[5,28]],20);for(const y of [-1,1])box(g,m.gun,-26,y*10,0,9,4,12,1.4)
 plate(g,m.steel,'y',[[-31,0],[-22,0],[-25,24],[-31,24]],[0,-8,0],3,{round:2});return bake(g)
}
let kit
function build(){
 if(kit)return kit
 const m={...finishes(),plateTone:mat(0xff9a1a,.05,.36,{side:T.DoubleSide})},body=new T.Group(),top=new T.Group()
 bodywork(body,m);cage(body,m);engine(body,m);wings(top,m);bake(body);bake(top)
 const damper=shock(m,{r:6.4,long:26,free:34,coat:mat(0xff9a1a,.15,.4),turns:7,wire:.18}),arm=link(m,2,m.alloy),tie=link(m,1.7,m.steel)
 const E=e=>e?1:-1,both=f=>h=>[0,1].flatMap(e=>[-1,1].map(s=>f(h,e,s))),X=[1,0,0]
 kit={unit:spec.unit,body,wing:top,wheels:[wheel(m,false),wheel(m,true)],hubs:[hub(m),null],axles:[axle(m,true),axle(m,false)],rim:mat(0xc9ced2,.92,.2),frame:0x15161a,
  antenna:{at:[-24,92,110],size:.62},livery:color=>liveryPaint(kit.map??=wrap.paint(small()),color,0xf3f0e6,0xff8f12),
  moving:[
   ...shockLinks('shock',damper,both((h,e,s)=>[[s*(e?34:24),e?98:84,E(e)*(e?104:112)],h.axle(e,[s*58,e?12:6,e?-6:0]),[0,0,s]])),
   ...linkRows('low',arm,both((h,e,s)=>[[s*34,30,E(e)*52],h.axle(e,[s*57,-7,0]),X])),
   ...linkRows('high',arm,both((h,e,s)=>[[s*35,50,E(e)*56],h.axle(e,[s*57,8,0]),X])),
   ...linkRows('tie',tie,h=>[[h.hub(0,[-27,-8,21]),h.hub(2,[-27,-8,21]),[0,0,1]],[[-34,54,-60],h.hub(0,[-27,-4,21]),X]]).map(r=>({...r,count:2}))
  ]}
 return kit
}
export const buildComet=(scene,model)=>assemble(scene,model,build())
