// The 2026 Red Bull RB22, car 6, as a 1:10 RC car: wheelbase 340, 190 wide, 540
// long. Millimeters of the model, measured from photos of the car seen from the side
// and from above; see rigkit.js. The marks on it are outlines in rb22art.js.
import * as T from 'three'
import {rb22 as spec} from './models.js'
import {mat,texture} from './vehicle.js'
import {facet} from './gymkhana.js'
import {art} from './rb22art.js'
import {finishes,smooth,range,group,mesh,box,sheet,bake,sweep,rod,ball,lathe,barrel,screw,plate,turned,driver,panel,outline,linkRows,small,assemble} from './rigkit.js'
const {PI,sin,cos,abs,min,max,hypot,floor}=Math,tau=2*PI
const HUB=35.4,AXLE=170
const tone={blue:'#112a8c',deep:'#0a1a58',night:'#070b1e',black:'#08090c',yellow:'#fdb515',red:'#e2142d',white:'#f3f4f6'}

// ---- Body shells ------------------------------------------------------------------
// Stations are [z, [[x,y], ...]], every one with the same corners from the lower edge
// up to the middle of the roof (x 0) or, on a sidepod, in to the engine cover.
function hull(stations){
 const n=stations[0][1].length,zs=stations.map(s=>s[0])
 const lines=range(0,n-1,n-1).map(k=>[0,1].map(j=>{
  // Monotone cubic along the car, so nothing overshoots.
  const v=stations.map(s=>s[1][k][j]),d=v.slice(1).map((q,i)=>(q-v[i])/(zs[i+1]-zs[i])),t=v.map((_,i)=>!i?d[0]:i===v.length-1?d.at(-1):d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
  return z=>{let i=0;while(i<zs.length-2&&z>zs[i+1])i++;const h=zs[i+1]-zs[i],u=min(1,max(0,(z-zs[i])/h));return (2*u**3-3*u*u+1)*v[i]+(u**3-2*u*u+u)*h*t[i]+(3*u*u-2*u**3)*v[i+1]+(u**3-u*u)*h*t[i+1]}
 }))
 const corner=(k,z)=>{
  if(k<0){const a=corner(0,z),b=corner(1,z);return [2*a[0]-b[0],2*a[1]-b[1]]}
  // Past the roof line comes the other half of the car.
  if(k>=n){const a=corner(n-1,z),b=corner(n-2,z);return a[0]<.01?[-b[0],b[1]]:[2*a[0]-b[0],2*a[1]-b[1]]}
  return lines[k].map(f=>f(z))
 }
 const at=(e,z,c,lift=0)=>{
  c=min(n-1,max(0,c));const k=min(n-2,floor(c)),t=c-k,p=[-1,0,1,2].map(i=>corner(k+i,z))
  const [x,y]=[0,1].map(j=>.5*(2*p[1][j]+(p[2][j]-p[0][j])*t+(2*p[0][j]-5*p[1][j]+4*p[2][j]-p[3][j])*t*t+(3*p[1][j]-p[0][j]-3*p[2][j]+p[3][j])*t**3))
  if(!lift)return [e*max(0,x),y,z]
  const a=at(1,z,c-.03),b=at(1,z,c+.03),l=hypot(b[0]-a[0],b[1]-a[1])||1
  return [e*(x+(b[1]-a[1])/l*lift),y-(b[0]-a[0])/l*lift,z]
 }
 return {at,from:zs[0],to:zs.at(-1),n}
}
const tub=hull([
 [-283,[[0,21.5],[5,21.5],[8.4,23.4],[7.4,26.4],[4,28],[0,28.4]]],
 [-279,[[0,20.6],[7,20.4],[11,23.8],[9.8,28.6],[5.4,31],[0,31.6]]],
 [-268,[[0,20.6],[9,20.4],[12.8,25],[11.6,31.8],[6.2,34.8],[0,35.6]]],
 [-232,[[0,26],[10,25.6],[13.4,31.4],[12.6,41],[7,44.6],[0,45.4]]],
 [-200,[[0,31],[12,30.6],[14.8,37.6],[13.9,48],[8,51.6],[0,52.4]]],
 [-170,[[0,33],[13.4,32.4],[16.8,41],[15.8,53],[9.4,56.8],[0,57.6]]],
 [-120,[[0,30],[16,29.4],[21.4,41],[20.2,56.6],[12,61.4],[0,62.4]]],
 [-80,[[0,22],[20,21.6],[27,38],[26.4,59],[17,66],[0,67.4]]],
 [-40,[[0,13],[23,13],[30,34],[30,57],[24,66.4],[0,68]]],
 [6,[[0,13],[23,13],[30,34],[30,56],[24,66.4],[0,68]]]
])
const cover=hull([
 [2,[[30,40],[30,56],[25.6,66],[14,71.4],[11.6,82],[8.4,92.4],[0,95.4]]],
 [20,[[29,40],[29.4,56],[24.6,66],[13.6,72.6],[10.8,85],[6.8,93.6],[0,96]]],
 [46,[[28,38],[27.6,54],[22.4,65],[12.8,73.6],[8.8,85],[4.8,92.4],[0,94.8]]],
 [62,[[27.4,37],[26.6,52],[21.2,63],[11.8,72.4],[7.4,82.4],[3.4,88.6],[0,90.6]]],
 [84,[[26.4,36],[25.2,49],[19.8,59.4],[10.8,68.4],[6,76.6],[2.4,81.4],[0,83]]],
 [104,[[25.6,34],[24.4,45.6],[19.2,55],[10.4,62.6],[5.2,69],[1.8,72.4],[0,73.6]]],
 [130,[[24.6,31],[23.4,42],[18.6,50],[10.4,56],[5,60],[1.6,62.4],[0,63.4]]],
 [168,[[20,30],[19,38],[15.6,44],[9.8,48],[5,50.4],[1.6,51.6],[0,52]]]
])
const pod=hull([
 [-66,[[34,25],[46,28],[56,36],[60.5,47],[57,59],[43,65.6],[29,66.8]]],
 [-46,[[35,15],[47,22],[60,33],[65.6,46],[61.6,58],[45,65.4],[29,67]]],
 [-16,[[36,12.6],[48,19],[63,30],[69.6,43],[66,55],[48,63.4],[28.4,66.6]]],
 [14,[[36,12.6],[47,18],[61,28],[68.6,41],[65,52.6],[47,61.6],[27.4,65.6]]],
 [42,[[34,12.6],[42.4,17],[54,26],[60.6,37.6],[58.4,51],[44,59],[25.6,63]]],
 [72,[[31,12.6],[36,16],[43.4,24],[48.6,35],[47.4,48.4],[38,55.4],[23.6,59.8]]],
 [102,[[28,12.6],[30.6,15.4],[34.4,22],[37.4,31],[36.4,42.6],[31.2,49],[21,53.4]]],
 [130,[[25,12.6],[26.4,15],[28.4,20.6],[30,28.6],[29.2,36.6],[26.4,42.6],[19.6,48]]],
 [158,[[21,15],[21.6,17],[22.6,21],[23.2,26.6],[22.8,32.6],[21,37],[16.6,41.6]]]
])
const COCKPIT=[[-10,-73],[-15,-66],[-19.4,-50],[-20.4,-24],[-18,-4],[-15,4],[15,4],[18,-4],[20.4,-24],[19.4,-50],[15,-66],[10,-73]]
const inside=(poly,x,y)=>{let d=1e9,i=false;for(let k=0,j=poly.length-1;k<poly.length;j=k++){const [a,b]=poly[k],[c,e]=poly[j],u=c-a,v=e-b,t=min(1,max(0,((x-a)*u+(y-b)*v)/(u*u+v*v)));d=min(d,hypot(x-a-u*t,y-b-v*t));if(b>y!==e>y&&x<(c-a)*(y-b)/(e-b)+a)i=!i}return i?d:-d}

// ---- Livery -----------------------------------------------------------------------
// Areas in millimeters with y up, packed in rows on one sheet. Flanks run from nose to
// tail; what is seen from above is drawn as it reads from in front of the car.
function pack(rows,scale){
 const place={};let wide=0,tall=0
 for(const row of rows){
  let x=0,h=0
  for(const [name,a] of Object.entries(row)){const w=(a.x[1]-a.x[0])*scale;place[name]={...a,left:x,top:tall,w,h:(a.y[1]-a.y[0])*scale};x+=w+8;h=max(h,place[name].h)}
  wide=max(wide,x);tall+=h+8
 }
 wide=Math.ceil(wide);tall=Math.ceil(tall)
 return {
  uv:(name,a,b)=>{const r=place[name];return [(r.left+(a-r.x[0])*scale)/wide,1-(r.top+r.h-(b-r.y[0])*scale)/tall]},
  paint:half=>{const k=half?.5:1;return texture(Math.round(wide*k),Math.round(tall*k),c=>{
   for(const r of Object.values(place)){
    c.setTransform(k,0,0,k,0,0);c.save();c.beginPath();c.rect(r.left-3,r.top-3,r.w+6,r.h+6);c.clip()
    c.transform(scale,0,0,-scale,r.left-r.x[0]*scale,r.top+r.h+r.y[0]*scale);r.draw(c);c.restore()
   }
  })}
 }
}
const paths=new Map(),pathOf=name=>{if(!paths.has(name))paths.set(name,new Path2D(art[name][2]));return paths.get(name)}
// One mark, `w` wide with its lower left corner at x, y. `turn` in radians.
// `flip` mirrors it left to right.
function mark(c,name,x,y,w,color,{turn=0,flip=false,line,edge=0,rule='nonzero',as=name}={}){
 const [W,H]=art[as],k=w/W,h=H*k
 c.save();c.translate(x+w/2,y+h/2);c.rotate(turn);c.scale(flip?-k:k,-k);c.translate(-W/2,-H/2)
 const p=pathOf(name)
 if(line){c.strokeStyle=line;c.lineWidth=edge/k;c.lineJoin='round';c.stroke(p)}
 c.fillStyle=color;c.fill(p,rule);c.restore();return h
}
const fill=(c,color,points)=>{c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill()}
function redbull(c,x,y,w,o={}){mark(c,'redbullLine',x,y,w,tone.white,{...o,as:'redbull'});mark(c,'redbull',x,y,w,tone.red,o)}
function mobil(c,x,y,w,o={}){mark(c,'mobil',x,y,w,tone.white,o);mark(c,'mobilO',x,y,w,tone.red,{...o,as:'mobil'})}
function ford(c,x,y,w,{turn=0}={}){
 c.save();c.translate(x,y);c.rotate(turn);const oval=(r,k)=>{c.fillStyle=k;c.beginPath();c.ellipse(0,0,w/2*r,w*.188*r,0,0,tau);c.fill()};oval(1,tone.white);oval(.93,'#17409f')
 // Only the script of the sign, in white.
 const k=w/24;c.scale(k,-k);c.translate(-12,-12);c.fillStyle=tone.white;c.beginPath();c.ellipse(12,12,10.7,3.5,0,0,tau);c.clip();c.fill(pathOf('ford'),'evenodd');c.restore()
}
// The squared number of the car, in a white border.
function six(c,x,y,h){
 c.save();c.translate(x,y);c.scale(h,h);c.fillStyle=tone.white
 c.fillRect(-.09,-.09,1.08,1);c.fillRect(.14,.6,.85,.49);c.fillStyle=tone.red
 c.fillRect(0,0,.9,.62);c.fillRect(0,.5,.24,.32);c.fillRect(.22,.82,.68,.18);c.fillStyle=tone.white;c.fillRect(.24,.2,.44,.2);c.restore()
}
// Pixels of a darker blue in drifts, as on the real paint.
function drift(c,[x0,x1],[y0,y1],amount=.2,cell=.9){
 let n=11;const rand=()=>(n=n*48271%2147483647)/2147483647
 c.fillStyle=tone.deep
 for(let i=0,all=(x1-x0)*(y1-y0)/cell/cell*amount/9;i<all;i++){
  let x=x0+floor(rand()*(x1-x0)/cell)*cell,y=y0+floor(rand()*(y1-y0)/cell)*cell;const long=4+rand()*12
  c.globalAlpha=.3+.6*rand();for(let k=0;k<long;k++){c.fillRect(x,y,cell*1.02,cell*1.02);if(rand()<.6)x+=rand()<.5?cell:-cell;else y+=rand()<.5?cell:-cell}
 }
 c.globalAlpha=1
}
const night=(c,x0,x1,y0,y1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,tone.black);g.addColorStop(1,'#08090c00');c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0)}
// Both flanks are drawn as the left one. On the right one everything is mirrored and
// the words are turned back.
const flank=draw=>left=>c=>{
 c.save();if(!left)c.scale(-1,1)
 const say=(f,name,x,y,w,o={},...more)=>{c.save();if(!left){c.translate(2*x+w,0);c.scale(-1,1);o={...o,turn:-(o.turn??0)}}f(c,...name?[name]:[],x,y,w,...more,o);c.restore()}
 draw(c,(name,x,y,w,color=tone.white,o)=>say(mark,name,x,y,w,o,color),(f,x,y,w,o)=>say(f,null,x,y,w,o));c.restore()
}
const sideArt=flank((c,word,sign)=>{
 c.fillStyle=tone.blue;c.fillRect(-300,0,500,120);drift(c,[-215,168],[36,74],.3)
 night(c,-215,0,34,60);c.fillStyle=tone.black;c.fillRect(-215,0,400,34.5);night(c,0,170,34,56)
 // Nose: yellow tip and the charging bull.
 c.fillStyle=tone.yellow;c.beginPath();c.moveTo(-300,0);c.lineTo(-238,0);c.quadraticCurveTo(-226,32,-233,70);c.lineTo(-300,70);c.closePath();c.fill()
 for(const [k,o] of [[tone.white,{line:tone.white,edge:1.7}],[tone.red,{}]])mark(c,'charge',-241,27.6,35,k,{...o,turn:.27})
 word('carlyle',-117,50.6,33);word('onepassword',-117,42.4,33);word('hardrock',-74,42,14)
 // Engine cover: yellow airbox, bull, black spine.
 c.fillStyle=tone.yellow;c.beginPath();c.moveTo(-4,64.6);c.lineTo(-4,110);c.lineTo(70,110);c.lineTo(50,74);c.quadraticCurveTo(46,66.6,34,65);c.lineTo(8,64.6);c.closePath();c.fill()
 mark(c,'bullLine',14.9,64.9,98.6,tone.white);mark(c,'bullRed',14.9,64.9,98.6,tone.red)
 fill(c,tone.black,[[51,110],[51,94.4],[60,92],[73,87.7],[84,83.4],[95,78.2],[103,74.6],[112,70.5],[122,66.6],[134,63.4],[134,110]])
 sign((k,x,y,w)=>ford(k,x+w/2,y,w),107,58.4,17);word('racing',107.6,51.8,15.6)
 // Panel gaps and fasteners.
 c.strokeStyle='#04050a';c.lineWidth=.35;for(const l of [[[-230,20],[-229,60]],[[-96,30],[-94,66]],[[26,40],[27,66]],[[106,30],[104,62]]]){c.beginPath();for(const p of l)c.lineTo(...p);c.stroke()}
 c.fillStyle='#30343c';for(const [x,y] of [[-228,33],[-228,40],[-92,36],[-92,56],[29,44],[29,60],[102,36],[102,50]]){c.beginPath();c.arc(x,y,.5,0,tau);c.fill()}
})
const podArt=flank((c,word)=>{
 c.fillStyle=tone.blue;c.fillRect(-90,0,280,80);drift(c,[-66,158],[30,66],.34)
 night(c,-90,190,25,43);c.fillStyle=tone.black;c.fillRect(-90,0,280,25.4)
 word('oracle',-28,32.4,103)
 word('clear',27,17.4,14,'#cfd3d8');word('hexagon',47,17.6,15,'#cfd3d8');word('siemens',68,18,14,'#cfd3d8')
 c.strokeStyle='#04050a';c.lineWidth=.35;c.beginPath();c.moveTo(-46,20);c.lineTo(-44,70);c.stroke();c.beginPath();c.moveTo(88,20);c.lineTo(86,60);c.stroke()
})
// Top of a sidepod: b is the way over the skin, 0 at the engine cover and 44 outside.
const lidArt=flank((c,word,sign)=>{
 c.save();c.scale(1,-1);c.fillStyle=tone.blue;c.fillRect(-90,-10,280,70);drift(c,[-66,158],[0,44],.4);c.restore()
 const shade=c.createLinearGradient(0,-2,0,-9);shade.addColorStop(0,tone.deep);shade.addColorStop(1,'#0a1a5c00');c.fillStyle=shade;c.fillRect(-90,-9,280,14)
 word('rokt',-15,-13,21);sign(redbull,44,-17.4,52,{turn:.03})
 c.strokeStyle=tone.red;c.lineWidth=.55;c.beginPath();c.arc(36,-8.6,3.6,0,tau);c.stroke();c.lineWidth=.8;c.beginPath();for(const l of [[[37.4,-6.6],[34.8,-6.6],[34.8,-10.6],[37.4,-10.6]],[[34.8,-8.6],[37,-8.6]]])l.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()
 c.save();c.translate(-50,-22);c.rotate(PI/2);word('pepe',-15,-4,30);c.restore()
 c.strokeStyle='#070c2a';c.lineWidth=.35;c.beginPath();c.moveTo(-34,0);c.lineTo(-36,-44);c.stroke();c.beginPath();c.moveTo(26,0);c.lineTo(30,-44);c.stroke()
})
// Nose and chassis from above: a to the car's left, b to the rear.
const deckArt=c=>{
 c.fillStyle=tone.blue;c.fillRect(-40,-300,80,310);drift(c,[-30,30],[-210,-72],.3)
 const g=c.createLinearGradient(-15,0,15,0);g.addColorStop(0,'#070b1e00');g.addColorStop(.2,tone.night);g.addColorStop(.8,tone.night);g.addColorStop(1,'#070b1e00');c.fillStyle=g;c.fillRect(-15,-236,30,170)
 c.fillStyle=tone.yellow;c.fillRect(-40,-300,80,66)
 ford(c,0,-272.5,8.6);mark(c,'racing',-4,-277.6,8,tone.black)
 const line=(name,b,w)=>mark(c,name,-w/2,b,w,tone.white)
 mobil(c,-6.5,-231,13);line('irelli',-226,12);line('carlyle',-221.4,14);line('siemens',-216.6,11);line('att',-211.6,8);line('gate',-206.8,13);line('visa',-201.8,11)
 c.strokeStyle=tone.white;c.lineWidth=.75;c.beginPath();c.arc(0,-176,11.4,0,tau);c.stroke();six(c,-5.4,-182.4,12)
 // The watchmaker's shield.
 fill(c,tone.white,[[-10.6,-139.6],[10.6,-139.6],[10.6,-147.4],[0,-157.4],[-10.6,-147.4]]);fill(c,tone.red,[[-9.8,-146.6],[9.8,-146.6],[0,-156]]);c.fillStyle=tone.red;c.fillRect(-9.8,-148.4,19.6,3.2);c.fillStyle='#0a9a55';c.fillRect(-9.8,-144.8,19.6,4.6)
 mark(c,'tag',-6,-144.4,12,tone.white);mark(c,'heuer',-7.6,-149.4,15.2,tone.white)
 mark(c,'oracle',-17,-122,34,tone.white)
 // The sign with the sun, the right way up for the driver.
 c.save();c.translate(0,-88);c.rotate(PI);c.fillStyle='#fdc21a';c.beginPath();c.arc(0,3.6,5.4,0,tau);c.fill()
 for(const f of [false,true])for(const [k,o] of [[tone.white,{line:tone.white,edge:.7}],[tone.red,{}]])mark(c,'charge',f?.6:-16.6,-1.6,16,k,{...o,flip:!f})
 redbull(c,-17,-11.6,34);c.restore()
}
const finArt=flank((c)=>{c.fillStyle=tone.black;c.fillRect(20,40,140,70);c.save();c.transform(1,0,-.22,1,0,0);six(c,131.5,72.5,12);c.restore()})
const plateF=flank((c,word,sign)=>{
 c.fillStyle='#1636b4';c.fillRect(-290,0,90,50);drift(c,[-275,-205],[4,36],.3);sign(mobil,-246,20,28);word('pegasus',-236,11.4,13,tone.red)
 c.strokeStyle='#0a0f2c';c.lineWidth=.8;c.beginPath();c.moveTo(-266,11);c.bezierCurveTo(-250,12,-242,14,-228,20);c.stroke()
})
const plateR=flank((c,word,sign)=>{const g=c.createLinearGradient(0,58,0,94);g.addColorStop(0,tone.night);g.addColorStop(.45,tone.blue);c.fillStyle=g;c.fillRect(180,50,90,50);drift(c,[190,256],[70,94],.3);sign(mobil,200,77.4,46)})
const wingF=c=>{
 c.fillStyle='#101115';c.fillRect(-70,-4,140,60);weave(c,-70,-4,140,60)
 const half=(x,w,first)=>{c.save();c.beginPath();const k=w/900,X=x;if(first)for(const p of [[X-5,-20],[X+478*k,-20],[X+424*k,60],[X-5,60]])c.lineTo(...p);else for(const p of [[X+478*k,-20],[X+w+5,-20],[X+w+5,60],[X+424*k,60]])c.lineTo(...p);c.clip();redbull(c,x,2.4,w);c.restore()}
 half(-65,99,true);half(-34.5,99,false)
 mark(c,'visa',-46,37.4,25,tone.white,{turn:.05});mark(c,'visa',21,37.4,25,tone.white,{turn:-.05})
}
function weave(c,x,y,w,h,s=1.1){c.fillStyle='#1b1d22';for(let i=0;i*s<w;i++)for(let j=i%2;j*s<h;j+=2)c.fillRect(x+i*s,y+j*s,s,s)}
const wingR=c=>{c.fillStyle='#101115';c.fillRect(-64,-6,128,80);weave(c,-64,-6,128,80);mark(c,'gate',-47,32.5,94,tone.white)}
// What follows the driver all the time: the back of the flap.
const backR=c=>{c.fillStyle=tone.night;c.fillRect(-64,-6,128,40);mark(c,'oracle',-43,6.6,86,tone.white)}
const both=(name,x,y,draw)=>({[name+'L']:{x,y,draw:draw(true)},[name+'R']:{x:[-x[1],-x[0]],y,draw:draw(false)}})
const {sideL,sideR}=both('side',[-284,169],[12,97],sideArt)
const wrap=pack([{sideL},{sideR},both('pod',[-67,159],[12,60],podArt),both('lid',[-67,159],[-45,1],lidArt),
 {...both('plateF',[-274,-208],[4,36],plateF),...both('plateR',[190,256],[56,96],plateR),back:{x:[-60,60],y:[0,28],draw:backR}},{wingF:{x:[-66,66],y:[0,52],draw:wingF},wingR:{x:[-60,60],y:[0,64],draw:wingR},...both('fin',[28,150],[50,98],finArt)},{deck:{x:[-31,31],y:[-284,8],draw:deckArt}}],8.6)
const L=e=>e<0?'L':'R',flat=(name,e,z,b)=>wrap.uv(name+L(e),e<0?z:-z,b)

// ---- Bodywork ---------------------------------------------------------------------
const fine=(a,b,n)=>range(a,b,n)
function skin(p,m,body,rows,cols,uv,keep){for(const e of [-1,1])panel(p,m,facet((z,c)=>body.at(e,z,c),rows,cols,{turn:e<0,keep:keep&&((z,c,o)=>keep(z,c,o)),uv:(z,c,o)=>uv(e,z,c,o)}))}
const way=new Map()
// How far a column of the sidepod's top is from its inner edge, over the skin.
function over(z,c){
 const key=z.toFixed(1);if(!way.has(key)){const s=[0];let q=pod.at(1,z,6);for(let i=1;i<=30;i++){const r=pod.at(1,z,6-i*2/30);s.push(s[i-1]+hypot(r[0]-q[0],r[1]-q[1]));q=r}way.set(key,s)}
 const s=way.get(key),t=min(30,max(0,(6-c)*15)),i=min(29,floor(t));return s[i]+(s[i+1]-s[i])*(t-i)
}
function bodywork(p,m){
 const hole=(z,c,[x,y])=>y>50?-inside(COCKPIT,x,z):9
 const rows=[-283,-282.4,-281.4,-280,-278,...fine(-275,6,88)],split=3.35
 skin(p,m,tub,rows,fine(0,split,20),(e,z,c,o)=>flat('side',e,z,o[1]),hole)
 skin(p,m,tub,rows,fine(split,5,14),(e,z,c,o)=>wrap.uv('deck',-o[0],z),hole)
 sheet(p,m.paint,[0,1].map(t=>range(0,tau,24).map(a=>{const u=(a<PI?a:tau-a)/PI*5,q=tub.at(a<PI?1:-1,-283,u);return [q[0]*t,24.6+(q[1]-24.6)*t,-283.2-.9*(1-t)]}))).geometry.attributes.uv.array.fill(0)
 const tip=p.children.at(-1),[tu,tv]=wrap.uv('deck',0,-282);for(let i=0;i<tip.geometry.attributes.uv.count;i++)tip.geometry.attributes.uv.setXY(i,tu,tv)
 skin(p,m,cover,fine(2,168,70),fine(0,6,44),(e,z,c,o)=>flat('side',e,z,o[1]))
 skin(p,m,pod,[-66,-65.4,-64,...fine(-61,158,64)],fine(0,4,26),(e,z,c,o)=>flat('pod',e,z,o[1]))
 skin(p,m,pod,[-66,-65.4,-64,...fine(-61,158,64)],fine(4,6,14),(e,z,c)=>flat('lid',e,z,-over(z,c)))
 // Cockpit rim, headrest and the inside.
 const rim=[...COCKPIT,COCKPIT[0]].flatMap(([x,z],i,a)=>i?fine(0,1,6).slice(1).map(t=>[a[i-1][0]+(x-a[i-1][0])*t,a[i-1][1]+(z-a[i-1][1])*t]):[[x,z]]),level=([x,z])=>{let lo=3,hi=5;for(let i=0;i<14;i++){const c=(lo+hi)/2;tub.at(1,z,c)[0]>abs(x)?lo=c:hi=c}return tub.at(1,z,lo)[1]}
 sweep(p,m.black,1,rim.map(q=>[q[0],level(q)+.1,q[1]]),8)
 sheet(p,m.dark,[rim.map(q=>[q[0],level(q),q[1]]),rim.map(q=>[q[0]*.96,40,q[1]*.98]),rim.map(q=>[q[0]*.7,24,q[1]*.9])]);plate(p,m.dark,'y',[[-18,-70],[18,-70],[18,2],[-18,2]],[0,25,0],1)
 for(const s of [-1,1]){const pad=box(p,m.black,s*14.6,64,-12,6,8,24,2.6);pad.rotation.z=s*.08}
 box(p,m.black,0,63,2.5,28,14,5,2.2)
 // Bulkhead under the airbox; the intake above it stays open.
 plate(p,m.carbon,'z',[[-25,56],[25,56],[24,66],[13,72.6],[-13,72.6],[-24,66]],[0,0,3.4],1.2)
 const mouth=c=>[-1,1].map(s=>cover.at(s,2,c));const lip=[...fine(3.1,6,14).map(c=>mouth(c)[1]),...fine(6,3.1,14).slice(1).map(c=>mouth(c)[0])]
 sweep(p,m.black,.8,[...lip,lip[0]].map(([x,y])=>[x,y,1.9]),8);sheet(p,m.dark,[lip.map(([x,y])=>[x,y,2]),lip.map(([x,y])=>[x*.72,82+(y-82)*.72,24])]);plate(p,m.dark,'z',lip.map(([x,y])=>[x*.74,82+(y-82)*.74]),[0,0,24],.6)
 rod(p,m.black,.9,[0,72,3],[0,95,3],8)
 for(const s of [-1,1]){
  // Ear of the airbox, sidepod inlet and the wing that wraps it.
  const ear=ball(p,m.black,[s*9.6,87,18],1,18);ear.scale.set(3.4,2.3,9);const hollow=ball(p,m.dark,[s*10.4,87,10.6],1,12);hollow.scale.set(2,1.5,2.6)
  const ring=fine(0,6,30).map(c=>pod.at(s,-66,c)),mid=[s*45,46]
  sweep(p,m.black,.7,[...ring,ring[0]],8);sheet(p,m.dark,[1,.86,.4,0].map((k,i)=>[...ring,ring[0]].map(([x,y])=>[mid[0]+(x-mid[0])*k,mid[1]+(y-mid[1])*k,-66+[0,9,14,14][i]])))
  const wing=new T.CatmullRomCurve3([[27,62],[38,67.6],[54,67.6],[66,61.6],[72,49],[74,31],[73,13]].map(([x,y])=>new T.Vector3(s*x,y,0))).getPoints(34)
  for(const l of [0,.9])sheet(p,m.carbon,[-75,-73.4,-69,-64].map((z,i)=>wing.map((q,k)=>[q.x*(1-(i===3?.012:0)),q.y+(k<20?1:0)*[-.6,.2,.5,0][i]+l*(k<16?1:0),z+(k>18?2*smooth(18,30,k):0)])))
  // Mirror on its stalk.
  rod(p,m.carbon,.8,[s*26,63,-58],[s*38,70.4,-60],8);rod(p,m.carbon,.6,[s*27,65,-50],[s*37,71,-59],8);box(p,m.black,s*41.5,72.4,-60,12,6,6,2.4);box(p,m.chrome,s*41.5,72.4,-56.9,10,4.4,.4,1)
 }
 // Fin with the number.
 const top=z=>95.6-.00125*(z-34)**2,foot=z=>cover.at(1,z,6)[1]-1
 for(const e of [-1,1])panel(p,m,facet((z,t)=>[e*(.7+.8*(1-t)**3),foot(z)+(max(foot(z)+.4,z<36?foot(z)+.6:top(z))-foot(z))*t,z+(z>90?7*(1-t)*smooth(90,146,z)*1.2:0)],fine(34,134,44),fine(0,1,8),{turn:e<0,uv:(z,t,o)=>flat('fin',e,o[2],max(51,o[1]))}))
 sheet(p,m.carbon,[-.7,.7].map(x=>fine(36,134,30).map(z=>[x,top(z),z])));sheet(p,m.carbon,[-.7,.7].map(x=>[[x,top(134),134],[x*1.8,foot(134),142.4]]))
 // Camera pod on the airbox in the second car's yellow.
 box(p,m.black,0,97,24,5,4,13,1.4);box(p,m.neon,0,99.8,24,17,3.4,11,1.5);for(const s of [-1,1])box(p,m.neon,s*8.6,100.4,25,3.4,2.2,15,1);box(p,m.black,0,100,17.8,6,2.4,2,.8);for(const s of [-1,1])box(p,m.black,s*3.6,102,25,.9,1.4,3.4,.3)
 // Halo.
 for(const s of [-1,1])sweep(p,m.halo,t=>2.5+.5*sin(PI*min(1,t*1.4)),new T.CatmullRomCurve3([[0,85,-60],[s*6,85.6,-58.4],[s*15,86,-50],[s*23.6,85.4,-38],[s*28,83,-22],[s*28.4,79,-6],[s*27,73,6],[s*25,66,13]].map(v=>new T.Vector3(...v)),false,'centripetal').getPoints(40).map(v=>v.toArray()),14)
 for(const [k,w] of [[-1,1],[1,1]])sweep(p,m.halo,t=>1.5+1.1*t,[[k*.7*w,64.6,-79],[k*.5,74,-71],[0,81.6,-63.6],[0,85,-59.4]],12)
 ball(p,m.halo,[0,85.1,-59.6],2.95,16)
 // Sensors on the chassis top.
 rod(p,m.steel,.35,[0,59,-150],[0,66,-150],6);box(p,m.black,0,66,-150,7,.6,2,.2);for(const x of [-3,3])rod(p,m.steel,.25,[x,66,-150],[x,66,-154],6);rod(p,m.steel,.28,[6,62,-104],[6,77,-103],6)
 for(const s of [-1,1])for(const z of [-228,-206,-96])screw(p,m.steel,tub.at(s,z,4.2),[s*.3,1,0],.55)
}
function under(p,m){
 const side=[[-20,-92],[-30,-84],[-40,-74],[-68,-50],[-74,-34],[-74,96],[-73,104],[-73,132],[-52,138],[-48,176],[-40,184]]
 plate(p,m.carbon,'y',[...side,...side.map(([x,z])=>[-x,z]).reverse()],[0,11,0],1.6);plate(p,m.dark,'y',[[-14,-96],[14,-96],[16,160],[-16,160]],[0,8.8,0],2.4)
 for(const s of [-1,1]){
  // Rolled edge, the row of slots by the rear wheel and the fins on it.
  sweep(p,m.carbon,.9,[[s*68,11.4,-50],[s*74,12.4,-32],[s*75,13,20],[s*75,13,90]],8);sweep(p,m.blueEdge,.35,[[s*68.6,12.6,-49],[s*74.4,13.6,-31],[s*75.4,14.2,20],[s*75.4,14.2,88]],6)
  for(let i=0;i<5;i++)sheet(p,m.black,[0,1].map(t=>[0,1].map(u=>[s*(52+u*19),12.4+t*3.4,102+i*6+t*4+u*2])))
  sheet(p,m.carbon,[0,.5,1].map(t=>range(0,1,8).map(u=>[s*(74-2*t),12+t*5*u**2,60+u*42])))
  // Louvred board ahead of the sidepod.
  sheet(p,m.carbon,range(0,1,6).map(t=>range(0,1,10).map(u=>[s*(87-1.5*t-3*u*t),8.4+27*t,-104+u*(12-2*t)+2*t])));sheet(p,m.carbon,[0,1].map(t=>range(0,1,16).map(u=>[s*(87-20*u**1.6)*(1-t*.2),8.6+.6*u,-104+66*u])))
  for(let i=0;i<4;i++)sheet(p,i%2?m.black:m.carbon,range(0,1,5).map(t=>range(0,1,16).map(u=>[s*(86.6-16*u**1.7-4.6*t),10.4+i*6.6+5.7*t+2.6*u,-94+u*(51-i*2.4)])))
  rod(p,m.carbon,.7,[s*66,22,-58],[s*30,24,-64],8);rod(p,m.carbon,.7,[s*66,32,-60],[s*30,38,-66],8)
 }
 // Diffuser, its fences, the crash structure with the rain light and the exhaust.
 const D=(x,t)=>[x,11.4+18*t**1.5,150+48*t];sheet(p,m.carbon,range(0,1,10).map(t=>range(-46,46,16).map(x=>D(x,t))));for(const x of [-46,-30,-14,14,30,46])sheet(p,m.carbon,[0,1].map(k=>range(0,1,8).map(t=>{const q=D(x,t);return [x,k?q[1]+.4:9.6+5*t,q[2]]})))
 lathe(p,m.carbon,[0,40,158],[0,.04,1],[[13,0],[11.4,16],[8,38],[6.4,58],[6,72],[4.6,74],[0,74]],24);box(p,m.black,0,43,232.6,7,9,1.6,.6);box(p,m.lamp,0,43,233.4,4.6,7,1,.4)
 lathe(p,m.well,[0,51,176],[0,.05,1],[[0,0],[5,0]],24);lathe(p,m.titan,[0,51,166],[0,.05,1],[[5.4,0],[5.4,30],[4.7,30.4],[4.5,4],[0,4]],24)
 for(const s of [-1,1])plate(p,m.carbon,'z',[[s*8,34],[s*40,30],[s*40,32.4],[s*8,37]],[0,0,186],8)
}
// ---- Wings ------------------------------------------------------------------------
function foil(p,m,name,xs,ts,at,uv,thick,{turn=true}={}){
 const lift=(x,t)=>thick*sin(PI*((t-ts[0])/(ts.at(-1)-ts[0]))**.7)
 const g=facet((x,t)=>{const q=at(-x,t);return [q[0],q[1]+lift(x,t),q[2]]},xs,ts,{turn,uv:(x,t)=>wrap.uv(name,...uv(x,t))});panel(p,m,g)
 sheet(p,m.carbon,ts.map(t=>xs.map(x=>{const q=at(-x,t);return [q[0],q[1]-.7*lift(x,t),q[2]]})));for(const t of [ts[0],ts.at(-1)])sweep(p,m.carbon,.45,xs.map(x=>at(-x,t)),6)
}
function front(p,m){
 const SPAN=63,front=x=>-287+17*(abs(x)/SPAN)**1.3,rear=x=>-236+14*(abs(x)/SPAN),high=x=>7+13*smooth(8,28,abs(x))-2.4*smooth(46,63,abs(x))
 const at=k=>(x,t)=>[x,11.6-2.8*smooth(10,40,abs(x))+high(x)*t**1.6+k*1.3,front(x)+(rear(x)-front(x))*t+k*.6],xs=fine(-SPAN,SPAN,48)
 ;[[0,.41],[.425,.7],[.715,1]].forEach(([a,b],k)=>foil(p,m,'wingF',xs,fine(a,b,7),at(k),(x,t)=>[x,t*50+.6],1.1))
 for(const s of [-1,1]){
  // Two pylons carry the wing from the nose.
  sheet(p,m.black,range(0,1,4).map(t=>range(0,1,8).map(u=>[s*(6.4+1.6*sin(PI*u)),12.6+10*t,-281+u*24+t*3])));sheet(p,m.black,range(0,1,4).map(t=>range(0,1,8).map(u=>[s*(6.4-1*sin(PI*u)),12.6+10*t,-281+u*24+t*3])))
  // Blue endplate leaning out, with a blade on it and the footplate below.
  const low=u=>7.4,up=u=>13+20.5*smooth(0,.78,u)-1.2*smooth(.8,1,u),P=(u,t)=>[s*(63.4+3.6*t+2.4*u*(1-t)),low(u)+(up(u)-low(u))*t,-272+u*(61-9*t)+t*3]
  panel(p,m,facet((u,t)=>P(u,t),fine(0,1,24),fine(0,1,8),{turn:s<0,uv:(u,t,o)=>flat('plateF',s,o[2],o[1])}));sweep(p,m.carbon,.55,fine(0,1,20).map(u=>P(u,1)),6);sweep(p,m.carbon,.55,fine(0,1,6).map(t=>P(1,t)),6)
  sheet(p,m.graphite,[0,1].map(k=>range(0,1,14).map(u=>{const q=P(.1+u*.68,.2+.2*u*u);return [q[0]+s*k*4.6*sin(PI*min(1,u*.8+.12)),q[1]+k*.8,q[2]]})))
  const F=(u,k)=>[s*(64+24*k),7.6+(k>.86?(k-.86)*16:0)+1.4*sin(PI*u)*k,-268+7*k+u*(60-3*k)];sheet(p,m.carbon,range(0,1,8).map(k=>range(0,1,14).map(u=>F(u,k))));sweep(p,m.carbon,.6,range(0,1,14).map(u=>F(u,1)),6);sweep(p,m.carbon,.6,range(0,1,6).map(k=>F(0,k)),6)
  sheet(p,m.carbon,[0,1].map(k=>range(0,1,10).map(u=>[s*(70+4*u+k*2),8+k*(2+7*u*u),-246+u*36])))
 }
 for(const s of [-1,1])for(const x of [18,40])rod(p,m.carbon,.5,[s*x,at(0)(x,.36)[1]-1,at(0)(x,.36)[2]],[s*x,at(1)(x,.5)[1],at(1)(x,.5)[2]],6)
}
function rearWing(p,m){
 const SPAN=58,xs=fine(-SPAN,SPAN,36),bow=x=>3*smooth(20,56,abs(x))
 const main=(x,t)=>[x,75.6+bow(x)+3.4*t*t-1.6*sin(PI*t),193+t*29],flap=(x,t)=>[x,81.4+bow(x)*.5+10.4*t**1.15,219.6+t*24-1.4*t*t],tab=(x,t)=>[x,90+bow(x)*.2+4*t,240+t*10.4-3*t*t]
 foil(p,m,'wingR',xs,fine(0,1,8),main,(x,t)=>[x,1+t*29],1.5);foil(p,m,'wingR',xs,fine(0,1,8),flap,(x,t)=>[x,31+t*23],.9)
 // Its back: the last element, seen by whoever drives.
 const back=x=>t=>{const q=flap(x,t);return [q[0],q[1]-.8-1.1*sin(PI*t),q[2]+.5]};panel(p,m,facet((x,t)=>back(x)(t),xs,fine(0,1,8),{turn:true,uv:(x,t)=>wrap.uv('back',x,1+t*26)}))
 sheet(p,m.carbon,fine(0,1,4).map(t=>xs.map(x=>{const q=tab(x,t);return [q[0],q[1]+.4,q[2]]})))
 for(const s of [-1,1]){
  const X=t=>s*(58.6+1.6*t)
  const low=z=>z<206?79-13*smooth(193,206,z):z<220?66-6*smooth(206,220,z):z<232?60+.6*smooth(220,232,z):z<243?60.6+5.4*smooth(232,243,z):66+18*smooth(243,254,z),up=z=>z<203?80+15*Math.sqrt(max(0,1-((203-z)/10)**2)):95-3*smooth(251,254,z)
  const zs=[193,193.6,194.6,196,198,200,203,...fine(207,251,16),253,254]
  panel(p,m,facet((z,t)=>[X(t),low(z)+(max(low(z)+.2,up(z))-low(z))*t,z],zs,fine(0,1,10),{turn:s<0,uv:(z,t,o)=>flat('plateR',s,o[2],o[1])}))
  sweep(p,m.carbon,.6,[...zs.map(z=>[z,up(z),1]),...zs.toReversed().map(z=>[z,low(z),0]),[193,up(193),1]].map(([z,y,t])=>[X(t),y,z]),6)
  // Swan necks.
  for(const k of [0,1])sheet(p,m.carbon,range(0,1,10).map(t=>range(0,1,6).map(u=>[s*(7.4+.9*(k?1:-1)*sin(PI*u)),44+36*t,184+u*(17-4*t)+15*t**1.6])))
  plate(p,m.carbon,'z',[[s*46,30],[s*47.2,30],[s*47.2,18],[s*46,18]],[0,0,184],20)
 }
 // Flap actuator.
 box(p,m.black,0,88.4,214,5,4.4,20,2);rod(p,m.steel,.7,[0,88,222],[0,90.6,236],8)
}
// ---- Wheels -----------------------------------------------------------------------
const FRONT={R:HUB,W:28,rim:24,high:0,square:5},REAR={R:HUB,W:37.5,rim:24,high:0,square:5.4}
let words
function lettering(){
 return words??=mat(0xffffff,0,.62,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide,map:texture(1024,1024,c=>{
  c.setTransform(512/HUB,0,0,-512/HUB,512,512)
  const ringed=(name,at,r,h,turn=0)=>{const [W,H]=art[name],w=h*W/H;c.save();c.rotate(-at);c.translate(0,r);c.rotate(turn);mark(c,name,-w/2,-h/2,w,tone.white);c.restore();return w}
  for(const top of [0,PI]){
   // The maker's name under the long bow of its first letter.
   if(!top){c.save();c.translate(0,30.2);mark(c,'irelli',-3.6,-1.5,9.4,tone.white);fill(c,tone.white,[[-7.4,2.6],[7,2.6],[6.6,1.7],[-3.6,1.7],[-3.6,.9],[-4.2,.3],[-5,.3],[-5.2,-1.5],[-7,-1.5]]);c.fillStyle='#17181a';c.fillRect(-5.1,1,1,.7);c.restore()}
   else{let a=PI+.36;for(const l of ['zP','','zZ','zE','zR','zO']){if(!l){a-=.09;continue}ringed(l,a,30.2,3.5,PI);a-=.128}}
   // Bars and checkers either side.
   c.save();c.rotate(top?PI/2:-PI/2);c.strokeStyle=tone.white
   c.lineWidth=.95;c.beginPath();c.arc(0,0,32.2,PI/2-.52,PI/2+.52);c.stroke()
   for(let i=0;i<13;i++)for(let k=0;k<3;k++)if((i+k)%2===0||i>3&&i<9&&k===0){const a=PI/2-.5+i*1/13;c.lineWidth=1;c.beginPath();c.arc(0,0,31.1-k*1.05,a,a+1/13);c.stroke()}
   c.restore()
  }
 })})
}
function wheel(m,shape){
 const g=new T.Group(),h=shape.W/2,at=outline(shape),R=HUB
 lathe(g,m.slick,[0,0,0],[0,0,1],range(-1,1,60).map(at),96)
 const rows=range(.6,.985,12).map(t=>range(0,tau,72).map(a=>{const [r,z]=at(t);return [r*cos(a),r*sin(a),z+.12]})),o=sheet(g,lettering(),rows),uv=o.geometry.attributes.uv,xyz=o.geometry.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+xyz.getX(i)/R/2,.5+xyz.getY(i)/R/2)
 o.castShadow=false
 lathe(g,m.rim,[0,0,0],[0,0,1],[[24.2,-h*.86],[23,-h*.8],[21.6,-h*.5],[21.4,h*.3],[22.4,h*.7],[23.4,h*.84],[24.4,h*.88],[24.8,h*.8]],72)
 lathe(g,m.well,[0,0,0],[0,0,1],[[24.8,-h*.99],[22.6,-h*.8],[21,-h*.5],[21,h*.6],[24.4,h*.8]],48);for(const q of [.1,-.6])lathe(g,m.well,[0,0,0],[0,0,1],[[0,h*q],[24,h*q]],40)
 // A smooth cover fills the outer half of the wheel.
 lathe(g,m.rim,[0,0,0],[0,0,1],[[24.6,h*.8],[21,h*.76],[17.2,h*.64],[16.6,h*.56],[16.6,h*.1]],72);lathe(g,m.band,[0,0,0],[0,0,1],[[26.5,h+.02],[26,h+.3],[25.2,h+.3],[24.4,h*.86]],72)
 // Ten spokes that fork twice, like a net.
 const z=h*.62,spoke=(q,a,b,wide)=>{const [x0,y0,z0]=a,[x1,y1,z1]=b,l=hypot(x1-x0,y1-y0),s=box(q,m.rim,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,wide,l*1.03,1.5,.3);s.rotation.order='ZXY';s.rotation.z=-Math.atan2(x1-x0,y1-y0);s.rotation.x=Math.atan2(z1-z0,l)}
 turned(g,10,q=>{spoke(q,[0,5,z-3],[0,10.4,z-2.2],1.9);for(const s of [-1,1])spoke(q,[0,10,z-2.2],[s*2.7,16.8,z-.6],1.5)})
 lathe(g,m.rim,[0,0,z-5],[0,0,1],[[7.4,0],[7,3],[4.6,4.2],[4.2,2]],30);lathe(g,m.gun,[0,0,z-4],[0,0,1],[[4.2,0],[4,4],[3,5.4],[2.2,5.6],[2,3],[0,3]],18);turned(g,6,q=>screw(q,m.steel,[5.8,0,z-1.2],[0,0,1],.5))
 return bake(g)
}
// Brake drum with its cooling scoop, just inside the wheel.
function drum(m,shape){
 const g=new T.Group(),h=shape.W/2
 lathe(g,m.carbon,[-h*.95,0,0],[1,0,0],[[0,0],[15,0],[20.4,2],[20.8,5],[20.8,h*.7]],36);box(g,m.carbon,-h*.95-1.4,3,-13,5,15,9,1.6);box(g,m.dark,-h*.95-1.4,3,-17.4,3.6,12,.6,.2)
 sheet(g,m.black,[0,1].map(t=>range(0,1,8).map(u=>[-h*.95-2-t*3.4,-13+u*3,-16+u*32])));return bake(g)
}
let kit
function build(){
 if(kit)return kit
 const f=finishes(),m={...f,carbon:mat(0x101115,.05,.82,{side:T.DoubleSide,envMapIntensity:.4}),halo:mat(0x17181c,.4,.36),neon:mat(0xd4ec1e,.02,.42),slick:mat(0x1a1a1c,0,.7),blueEdge:mat(0x1c44d4,.2,.4),band:mat(0x1d49cf,.1,.45),well:mat(0x070809,0,.9,{side:T.DoubleSide}),titan:mat(0x8e857c,.9,.34,{side:T.DoubleSide})},body=new T.Group(),wing=new T.Group()
 bodywork(body,m);under(body,m);front(body,m);rearWing(wing,m)
 driver(body,[0,30,-14],.53,{suit:0x101a44,second:0xf0ede2,helmet:0x14246e,stripe:0xfdb515,wheel:[0,41,-44]})
 bake(body);bake(wing)
 const blade=new T.Group(),round=new T.Group(),bar=rod(blade,m.carbon,1,[0,0,0],[0,0,10],12);bar.scale.set(2.5,.75,1);rod(round,m.gun,1.7,[0,0,0],[0,0,10],14)
 const Z=[0,0,1],end=(e,s)=>i=>[s*i[0],i[1],i[2]+e],arms=(e,h)=>[-1,1].flatMap(s=>{
  const w=(e<0?0:1)+(s<0?0:2),A=end(e,s)
  return (e<0?[[[15,50,-13],[-9,11,-1]],[[19,55,32],[-9,11,1]],[[14,35,-13],[-9,-11,-1]],[[19,33,34],[-9,-11,1]],[[15,53,6],[-10,-8,0]],[[15,43,-15],[-9,0,-13]]]
   :[[[18,43,-6],[-13,12,0]],[[22,46,-52],[-13,12,-1]],[[21,22,-6],[-13,-12,0]],[[25,20,-54],[-13,-12,-1]],[[19,46,-26],[-14,-8,0]],[[10,30,18],[-13,-2,13]]]).map(([a,b])=>[A(a),h.hub(w,b),Z])
 })
 const row=(part,list,count)=>({...linkRows('arm',{rod:bake(part),end:part},list)[0],count})
 kit={unit:spec.unit,body,wing,wheels:[wheel(m,FRONT),wheel(m,REAR)],hubs:[drum(m,FRONT),drum(m,REAR)],rim:mat(0x141518,.55,.36),frame:0x15161a,
  antenna:{at:[-15,60,92],size:.62},
  livery:()=>{const a=new T.MeshPhysicalMaterial({color:0xffffff,map:kit.map??=wrap.paint(small()),metalness:.12,roughness:.3,clearcoat:1,clearcoatRoughness:.04});a.userData.tones={first:{value:new T.Color()}};return a},
  moving:[row(blade,h=>[...arms(-AXLE,h),...arms(AXLE,h)],24),row(round,h=>[-1,1].map(s=>[[s*12,34,AXLE-2],h.hub(s<0?1:3,[-12,0,0]),Z]),2)]}
 return kit
}
export const buildRb22=(scene,model)=>assemble(scene,model,build())
