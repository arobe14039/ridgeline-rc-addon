// The 2020 Gymkhana wrap: camouflage blocks and torn diagonal stripes, traced
// from photos of the car. Every area is drawn in inches on one sheet.
import {texture} from './vehicle.js'
const {PI,abs,min,max,sin,cos,hypot}=Math
export const K=18,SHEET=[4096,3104]
// Origin in pixels, then which way each area's own a and b axes run on the sheet.
// sides: a runs back along the car, b up. Flat areas: a to the viewer's right.
const areas={
 left:[0,684,1,0,0,-1,-113.5,3],right:[0,1368,1,0,0,-1,-115,3],
 glassLeft:[0,1764,1,0,0,-1,-46,35],glassRight:[0,2160,1,0,0,-1,-77,35],
 hood:[2220,2304,1,0,0,-1,-34,-92],roof:[0,2160,0,1,1,0,-26,-46],deck:[2220,2880,1,0,0,-1,-31,-90]
}
export function spot(area,a,b){
 const [x,y,aa,ab,ba,bb,a0,b0]=areas[area]
 return [(x+K*((a-a0)*aa+(b-b0)*ba))/SHEET[0],1-(y+K*((a-a0)*ab+(b-b0)*bb))/SHEET[1]]
}
export const ink={black:'#121219',plum:'#3f3b4c',navy:'#141b40',blue:'#0c5ae6',red:'#ec3226',white:'#efede8',gray:'#7f7d87',lime:'#dcf500'}
// A small stroked alphabet, 4 wide and 6 high. "~" rounds the corners.
const glyphs={
 A:'0,0 1.3,6 2.7,6 4,0|.5,1.8 3.5,1.8',B:'~0,6 3.7,6 3.7,3.1 0,3.1|~0,3.1 4,3.1 4,0 0,0|0,0 0,6',C:'~4,4.3 4,6 0,6 0,0 4,0 4,1.7',D:'~0,6 4,6 4,0 0,0|0,0 0,6',
 E:'4,6 0,6 0,0 4,0|0,3 3.5,3',F:'4,6 0,6 0,0|0,3 3.4,3',G:'~4,4.3 4,6 0,6 0,0 4,0 4,2.8 2.2,2.8',H:'0,0 0,6|4,0 4,6|0,3 4,3',I:'0,0 0,6',J:'~4,6 4,0 0,0 0,1.6',
 K:'0,0 0,6|4,6 .3,2.7|1.5,3.7 4,0',L:'0,6 0,0 3.6,0',M:'0,0 0,6 2.3,1.6 4.6,6 4.6,0',N:'0,0 0,6 4,0 4,6',O:'~2,6 4,6 4,0 0,0 0,6 2,6',P:'~0,6 4,6 4,2.6 0,2.6|0,0 0,6',
 R:'~0,6 4,6 4,2.6 0,2.6|0,0 0,6|2,2.6 4,0',S:'~4,4.7 4,6 0,6 0,3 4,3 4,0 0,0 0,1.3',T:'2,0 2,6|0,6 4,6',U:'~0,6 0,0 4,0 4,6',V:'0,6 2,0 4,6',W:'0,6 1.4,0 2.8,5 4.2,0 5.6,6',X:'0,0 4,6|0,6 4,0',
 Y:'0,6 2,2.8 4,6|2,2.8 2,0',Z:'0,6 4,6 0,0 4,0','0':'~2,6 4,6 4,0 0,0 0,6 2,6','1':'0,4.7 1.6,6 1.6,0','2':'~0,4.7 0,6 4,6 4,3 0,3 0,0 4,0','9':'~4,3 0,3 0,6 4,6 4,0 .3,0',
 '3':'~0,6 4,6 4,3.1 1.2,3.1|~1.2,3.1 4,3.1 4,0 0,0','4':'3,0 3,6 0,1.7 4.2,1.7','5':'~3.8,6 0,6 0,3.5 4,3.5 4,0 0,0','6':'~3.8,6 0,6 0,0 4,0 4,3.2 0,3.2','7':'0,6 4,6 1.4,0','8':'~2,3.1 .2,3.1 .2,6 3.8,6 3.8,3.1 2,3.1|~2,3.1 4,3.1 4,0 0,0 0,3.1 2,3.1',Q:'~2,6 4,6 4,0 0,0 0,6 2,6|2.4,1.8 4.2,-.4',
 '[':'1.5,7 0,7 0,-1 1.5,-1',']':'0,7 1.5,7 1.5,-1 0,-1','.':'0,0 .01,0','-':'0,3 2.6,3','+':'.4,2 .41,2'
}
const parsed=Object.fromEntries(Object.entries(glyphs).map(([k,v])=>[k,v.split('|').map(l=>({round:l[0]==='~',at:l.replace('~','').split(' ').map(p=>p.split(',').map(Number))}))]))
const breadth=k=>k===' '?2:max(...parsed[k].flatMap(l=>l.at.map(p=>p[0])))
// Fit a word into w by h with its lower left corner at x, y.
export function word(c,text,x,y,w,h,color,{weight=.2,lean=0,space=.45,curl=1.5}={}){
 const lw=h*weight,total=[...text].reduce((n,k)=>n+breadth(k),0)
 const gap=lw*(1+space),kx=(w-lw-abs(lean)*h-gap*(text.length-1))/total,ky=(h-lw)/6
 c.save();c.strokeStyle=color;c.lineWidth=lw;c.lineCap='butt';c.lineJoin='miter';c.miterLimit=2.5
 let at=0
 for(const k of text){
  if(k!==' ')for(const {round,at:line} of parsed[k]){
   const p=line.map(([u,v])=>[x+lw/2+at+u*kx+lean*v*ky,y+lw/2+v*ky])
   c.beginPath();c.moveTo(...p[0])
   for(let i=1;i<p.length-1;i++){
    const r=round?min(curl*min(kx*1.3,ky),hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])*.5,hypot(p[i][0]-p[i+1][0],p[i][1]-p[i+1][1])*.5):0
    r?c.arcTo(...p[i],...p[i+1],r):c.lineTo(...p[i])
   }
   if('.+'.includes(k)){c.fillStyle=color;c.fillRect(p[0][0]-lw/2,p[0][1]-lw/2,lw,lw);continue}
   // Square the open ends of straight strokes, so caps and feet line up.
   c.lineTo(...p.at(-1));c.lineCap=round&&'CGS29'.includes(k)?'butt':'square';c.stroke()
  }
  at+=breadth(k)*kx+gap
 }
 c.restore()
}
function path(c,points){c.beginPath();for(const p of points)c.lineTo(...p);c.closePath()}
export function pill(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
// The six stars in their silver ring.
export function stars(c,x,y,rx,ry,ring=.07){
 c.save();c.translate(x,y);c.scale(rx,ry)
 c.fillStyle='#d9dde2';c.beginPath();c.arc(0,0,1,0,2*PI);c.fill()
 const sky=c.createLinearGradient(0,1,0,-1);sky.addColorStop(0,'#0f1f62');sky.addColorStop(.45,'#2248b8');sky.addColorStop(1,'#122a86')
 c.fillStyle=sky;c.beginPath();c.arc(0,0,1-ring,0,2*PI);c.fill()
 c.fillStyle='#f3f4f6'
 for(const [u,v,r] of [[-.3,.2,.54],[.5,.24,.25],[.24,-.13,.25],[.66,-.14,.24],[-.05,-.52,.25],[.4,-.5,.24]]){
  c.beginPath()
  for(let i=0;i<4;i++){
   const a=i*PI/2,b=a+PI/2,k=r*(i%2?1.25:1.12),n=r*(i%2?1.12:1.25)
   if(!i)c.moveTo(u+k,v)
   c.quadraticCurveTo(u+.09*r*(cos(a)+cos(b)),v+.09*r*(sin(a)+sin(b)),u+n*cos(b),v+n*sin(b))
  }
  c.fill()
 }
 c.restore()
}
export function sti(c,x,y,w,h,color,weight=.17){
 word(c,'STI',x,y,w,h,color,{weight,lean:.42,curl:.9})
}
export function yokohama(c,x,y,w,h,back='#0b0b10'){
 if(back){c.fillStyle=back;c.fillRect(x,y,w,h)}
 const s=h*.5,b=y+h*.25
 c.strokeStyle=ink.red;c.lineWidth=s*.17
 for(let i=0;i<4;i++){c.beginPath();c.moveTo(x+h*.18+i*s*.24,b+s);c.lineTo(x+h*.18+s*.42+i*s*.24,b+s*.45);c.lineTo(x+h*.18+s*.3+i*s*.12,b);c.stroke()}
 word(c,'YOKOHAMA',x+h*.95,b,w-h*1.2,s,'#f4f4f4',{weight:.21})
}
export const hoonigan=(c,x,y,w,h,color='#f4f3ef')=>word(c,'[HOONIGAN]',x,y,w,h,color,{weight:.15,space:.5,curl:1.5})

// Stripes across a block, optionally over a solid color. The angle is in degrees.
function cut(c,points,base,stripe,angle,pitch=1.5,duty=.5,shift=0){
 c.save();path(c,points);c.clip()
 if(base){c.fillStyle=base;c.fillRect(-200,-200,400,400)}
 if(stripe){
  const cx=points.reduce((n,p)=>n+p[0],0)/points.length,cy=points.reduce((n,p)=>n+p[1],0)/points.length
  c.translate(cx,cy);c.rotate(angle*PI/180);c.fillStyle=stripe
  for(let i=-60;i<60;i++)c.fillRect(-90,i*pitch+shift,180,pitch*duty)
 }
 c.restore()
}
// Quiet plum plaid over black.
function plaid(c,a,b,w,h,seed){
 let n=seed
 const rand=()=>(n=n*48271%2147483647)/2147483647
 c.fillStyle=ink.black;c.fillRect(a,b,w,h)
 for(let i=0;i<w*h/62;i++){
  const x=a+rand()*w,y=b+rand()*h,u=4+rand()*8,v=2.6+rand()*3.6,k=rand()*2.4
  cut(c,[[x,y],[x+k,y+v],[x+k+u,y+v*.86],[x+u,y-v*.12]],rand()<.22?ink.plum:null,rand()<.8?ink.plum:null,60,1.25,.5)
 }
}
const {navy:N,blue:B,red:R,white:W,gray:G,black:X,plum:P}=ink
// Flank between the wheels, in inches: z along the car, y up. Drawn for the
// left side; the right side mirrors the blocks and keeps the words readable.
const flank=[
 // Front corner and wing.
 [[[-94,42],[-58,42],[-63,33],[-71.5,27],[-78,21.5],[-76,20],[-80,16],[-96,16.2],[-106,15.6],[-101.5,18.6],[-97,24]],B,N,18,1.7,.45],
 [[[-86,30],[-79,32],[-75,28],[-83,26.5]],B],[[[-78,34],[-70,34],[-68,31],[-74,29]],B],[[[-93,24],[-84,21],[-80,22],[-88,28]],N],
 [[[-78,20],[-74.5,19],[-75,9],[-79,10],[-82,14]],N],[[[-76.5,16.5],[-69.3,16],[-69.3,7],[-77,9]],B,N,4,1.45,.5],
 [[[-70,15.4],[-64,16],[-64,5],[-70,5]],R,X,80,1.7,.35],[[[-79,12.6],[-75,13],[-74.6,6],[-80,6]],X,R,80,1.3,.5],
 // Pale front wing.
 [[[-79,21.4],[-71.2,27.2],[-63,33],[-56,40],[-33.2,40],[-33.2,3],[-62,3],[-65,15.6],[-73,15.2],[-73.4,16.6],[-67,20]],G,W,-52,1.9,.36],
 [[[-79,21.4],[-71.2,27.2],[-63,33],[-59,34.5],[-61,30.5],[-69,24.4]],G,W,-52,1.5,.55],
 [[[-61,31],[-56,40],[-44,40],[-47,32.4],[-56,30]],W],[[[-60,33],[-54,38],[-51,35],[-56,31]],null,G,-55,1.4,.45],[[[-47,40],[-44,33],[-36,33],[-35,40]],G,W,62,1.7,.5],
 [[[-73.4,15],[-62.5,23],[-61,21.5],[-66,15.6]],W,G,-46,1.7,.4],[[[-46,33],[-33,33],[-33,22],[-40,29]],W,G,64,1.8,.42],[[[-37,24],[-33,24],[-33,9],[-37,9]],G,W,-30,1.7,.5],
 [[[-69,24],[-63,31],[-55,33.4],[-49,33],[-50,30],[-60,28],[-67,20]],X,P,58,1.8,.6],[[[-46,31],[-40,33],[-38,28],[-43,27]],W],
 // Front door.
 [[[-33,40],[15.2,40],[20,26.8],[11.1,19.7],[11.1,17],[-33,17]],N],
 [[[-33,36],[-27,36],[-26.5,29.7],[-27.2,24.2],[-29.6,14],[-33,14]],X,R,66,2.7,.52],[[[-24.6,33.4],[-22,38],[-13.6,38],[-11.8,33.4]],R],[[[-15,38],[-14.5,33],[-10,33],[-10,38]],null,X,68,1.3,.42],
 [[[-10.6,33.5],[-6,38],[-4.6,36.4],[-8.9,32.2],[-10.6,32.2]],W],
 [[[-6,38],[8.6,38],[7.3,33.4],[-.6,30.9],[-7.2,30.9],[-8.9,32.6]],B,N,56,1.55,.46],
 [[[-7.2,30.9],[-1,32.6],[-.6,28],[1.5,27],[-1,25.9],[-1,28.2],[-6.4,28.2]],B],[[[-20.2,29.5],[-7.2,30.4],[-6.4,28],[-20.2,28]],N,B,62,1.35,.55],
 [[[6.1,33],[16.1,33.5],[12.8,32.2],[9,32.2],[5.7,31.1]],B],[[[9,32.2],[13.4,32.2],[14.9,28.2],[14,24.2],[9.4,23.6],[6.9,28.2]],B,N,66,1.5,.45],
 [[[-.6,30.6],[8,32.4],[7,29],[2,28.2]],B,N,60,1.4,.5],[[[-1,28],[2.3,27.6],[1.9,23.4],[3.2,22.2],[-.6,19.7],[-1,21.3]],B,N,66,1.4,.45],
 [[[9.4,23.6],[15.7,25.9],[17.8,24.2],[11.1,19.7],[9.4,21.3]],B],[[[14.4,27.6],[19.6,28.4],[17.8,24.2],[15.7,25.9]],B,N,62,1.4,.45],
 [[[4,21.8],[9.4,23.6],[11.4,19.7],[11.4,17],[4,17]],B,N,64,1.5,.45],[[[-1,19.7],[4,20.5],[4.8,18],[1.1,16.6],[-2.2,18]],B],[[[-16,21.4],[-8.9,21.4],[-9.3,17],[-12.7,17]],B,N,60,1.45,.45],
 // Rear door.
 [[[7.8,33.4],[10.2,40],[17.4,40],[16.3,33.6]],G,W,76,1.7,.55],[[[16.5,40],[36,40],[36,36.8],[18.6,33.4]],R],[[[21.5,40],[34,40],[34,33],[21,33]],null,X,58,1.6,.42],
 [[[19.4,26.8],[24,23],[34.4,34.6],[34,27.2],[29,17.2],[13.6,16],[11.1,19.7]],G,W,-41,1.62,.5],[[[27.6,18],[32.6,11.8],[26.9,8.5],[11.1,8.5],[11.1,11.4],[27.3,11.4]],G,W,-44,1.6,.5],
 // Below the wordmark.
 [[[-33.2,17],[-27.7,15.5],[-26,18],[-26.8,20.7],[-16,20.8],[-12.7,19.7],[-17.7,8.5],[-33.2,8.5]],W],[[[-26.6,20.9],[-20,20.9],[-22,17],[-27,18]],null,G,40,1.7,.45],[[[-33.2,16],[-28,16],[-28,8.5],[-33.2,8.5]],null,G,24,1.7,.45],
 [[[-18,8.5],[-14.3,10.6],[-7.7,11],[-6,8.5]],B,N,42,1.5,.42],[[[-1.2,8.5],[-.6,11.4],[11.1,11.6],[11.1,8.5]],B,N,52,1.5,.45],[[[-7,8.5],[-2,11],[-.6,8.5]],W,G,36,1.6,.4],
 // Sill.
 [[[-37,8.5],[-17.7,8.5],[-14.8,3],[-37,3]],W,G,38,1.9,.38],[[[-17.7,8.5],[-6.4,8.5],[-7.2,3],[-14.8,3]],N,B,-52,1.7,.45],[[[-6.4,8.5],[1.5,8.5],[9,6.3],[11.1,3],[-7.2,3]],G,W,82,2.2,.5],
 [[[1.5,8.5],[11.9,8.5],[16.5,5.9],[19.4,3],[11.1,3],[9,6.3]],B,N,-38,1.9,.45],[[[11.9,8.5],[37,8.5],[37,3],[19.4,3],[16.5,5.9]],G,W,-30,1.7,.5],
 // Behind the rear door.
 [[[34,40],[30.6,29],[31.4,25.6],[34.2,23.6],[35.6,27],[38,33],[40,40]],R],[[[32,40],[31,31],[41,34],[44,40]],null,X,40,1.3,.35],
 [[[38,40],[37,35.4],[43,36.2],[49,38.4],[50,40]],X,R,48,1.7,.55],[[[49,35.6],[53.5,39],[57,38.4],[55,36.2]],R]
]
const flip=p=>p.map(([a,b])=>[-a,b])
function sheet(c){
 const use=(area,draw)=>{
  const [x,y,aa,ab,ba,bb,a0,b0]=areas[area]
  c.save();c.setTransform(K*aa,K*ab,K*ba,K*bb,x-K*(a0*aa+b0*ba),y-K*(a0*ab+b0*bb));draw();c.restore()
 }
 const clip=(a,b,w,h)=>{c.beginPath();c.rect(a,b,w,h);c.clip()}
 for(const s of [-1,1])use(s<0?'left':'right',()=>{
  clip(s<0?-113.5:-115,3,227.5,38);plaid(c,-116,2,232,40,s<0?77:991)
  // Rear quarter and the cool dark band ahead of the rear wheel.
  const at=s<0?p=>p:flip,lean=s<0?1:-1
  cut(c,at([[29,17.2],[34,27.2],[35,24],[37,8],[28,8],[32.6,11.8]]),N,X,40*lean,2,.5)
  for(const [points,base,stripe,angle=0,pitch,duty] of flank){
   // The far front corner stays dark, as on the car.
   if(s>0&&(base===B||base===N)&&points.reduce((n,p)=>n+p[0],0)<-74*points.length)continue
   cut(c,at(points),base,stripe,angle*lean,pitch,duty)
  }
  if(s<0){
   // Pale bar beside the intake, and the blue sweep under the headlamp.
   cut(c,[[-98,22],[-93,30],[-86,30],[-90,21]],N);cut(c,[[-104,16],[-92,16],[-90,20],[-99,20]],B,N,24,1.7,.42)
   cut(c,[[-96.6,16.8],[-91.3,16.8],[-86.4,7],[-94,7]],G,W,16,1.75,.55);cut(c,[[-91.8,16],[-90.2,16],[-84.8,7],[-87,7]],R)
  }
  // Words read from left to right on both sides, so x runs the other way there.
  const x=(z,w)=>s<0?z:-z-w
  yokohama(c,x(-93.4,12.4),18.4,12.4,2.7)
  // Start number, Hoonigan and the long Subaru panel.
  pill(c,x(-27,16.6),29.3,16.6,4.6,.2,W);pill(c,x(-26.6,15.8),29.65,15.8,3.9,.1,'#0b0b10')
  const plate=x(-26.6,15.8);word(c,'GYMKHANA',plate+.5,32.2,6.6,.95,W,{weight:.2});word(c,'GRID',plate+.5,30.1,6.6,1.75,R,{weight:.24});c.fillStyle=W;c.fillRect(plate+7.6,29.65,.25,3.9);word(c,'199',plate+8.3,30.1,6.9,3,W,{weight:.17})
  c.fillStyle='#0d0d13';c.fillRect(x(-28.2,27.3),20.9,27.3,7.3);hoonigan(c,x(-27.5,26),21.5,26,6.1)
  const panel=x(-29,57)
  c.fillStyle='#101018';c.beginPath();c.ellipse(panel+9.8,14,9.9,5.5,0,0,2*PI);c.fill();pill(c,panel+12,10.9,44.6,7.2,2,'#101018')
  stars(c,panel+9.8,14,8.2,4.1,.055);word(c,'SUBARU',panel+20.8,12,34,4.7,W,{weight:.235,curl:1.25})
  // Rear quarter sponsors.
  yokohama(c,x(54,14),35.4,14,2.6,null)
  const cafe=x(62.2,8.6);word(c,'BLACK RIFLE',cafe,30.4,8.6,1.9,W,{weight:.17});word(c,'- COFFEE COMPANY -',cafe,29.1,8.6,.85,W,{weight:.17})
  word(c,'STEEL-IT',x(78,7.4),24.4,7.4,1.1,'#b9b8c0',{weight:.2,lean:.2})
  // Omaze, in its own soft blue.
  word(c,'OMAZE',x(-74.6,6.8),8.6,6.8,1.6,'#8fe0f2',{weight:.16,lean:.25})
 })
 // Door frames stay black. The front pillars are torn red, the roof rail pale.
 for(const s of [-1,1])use(s<0?'glassLeft':'glassRight',()=>{
  clip(s<0?-46:-77,35,123,22);c.fillStyle='#131318';c.fillRect(-80,30,160,30)
  const at=s<0?p=>p:flip,l=s<0?1:-1
  cut(c,at([[-46,34],[-37,34],[-9,50.4],[-12,53]]),X,R,-18*l,2.1,.6);cut(c,at([[-32,38.6],[-24,43.4],[-27,46],[-36,41]]),R)
  cut(c,at([[-12,53],[-9.6,50],[-2,51.6],[16,53],[17,58],[-13,58]]),G,W,58*l,1.9,.5);cut(c,at([[-10,53],[-5,52],[0,54],[-4,57]]),W)
  cut(c,at([[25,58],[24,52.4],[31,52],[38,50],[41,53],[33,58]]),X,R,58*l,1.6,.55);cut(c,at([[43,52],[45,48],[54,43.6],[57,46],[48,52]]),X,R,-40*l,2.4,.55)
  cut(c,at([[56,35],[58,42],[68,38],[77,38],[77,35]]),X,P,60*l,1.5,.5)
 })
 use('hood',()=>{
  clip(-34,-92,68,52);plaid(c,-35,-93,70,54,4242)
  // Seen from the front, the blue corner is on the right.
  cut(c,[[7,-92],[9,-80],[13,-68],[24,-60],[29,-50],[36,-55],[36,-92]],N,B,24,2.3,.52)
  for(const p of [[[17,-79],[27,-71],[25,-65],[15,-69]],[[26,-60],[33,-57],[35,-68],[29,-70]],[[9,-90],[17,-84],[14,-81],[8,-85]]])cut(c,p,B)
  cut(c,[[10,-86],[16,-80],[12,-70],[8,-74]],N,B,60,1.5,.5)
  cut(c,[[13,-68],[23.6,-61.4],[27,-52],[36,-56],[36,-38],[8,-38],[9,-56]],G,W,-24,1.7,.52);cut(c,[[8,-56],[20,-53],[27,-40],[4,-38]],W)
  // Pale strip along the windscreen with the red tear.
  cut(c,[[-22,-56],[-12,-58],[9,-58],[14,-38],[-30,-38]],W);cut(c,[[-30,-52],[-20,-56],[-17,-46],[-27,-41]],G,W,50,1.6,.5)
  cut(c,[[-4,-62],[8,-62],[9.5,-54],[-2,-55]],R);cut(c,[[2,-62],[10,-63],[10,-53],[5,-53]],null,X,70,1.4,.4);cut(c,[[-24,-49],[-17,-51],[-15,-44],[-21,-42]],R)
  hoonigan(c,-14,-52.6,28,3.6,'#17171d')
  // Badge and wordmark above the grille.
  pill(c,-11.4,-85.6,22.8,3.9,1.6,'#101016');stars(c,-7.6,-83.65,3.1,1.6,.07);word(c,'SUBARU',-3.7,-84.7,14.2,2.1,W,{weight:.24,curl:1.2})
 })
 use('roof',()=>{
  // a to the viewer's right from the front, b back along the car.
  clip(-26,-46,52,123);plaid(c,-27,-47,54,125,1717)
  cut(c,[[-27,-14],[-6,-14],[4,2],[-10,12],[-27,8]],B,N,35,2.4,.4);cut(c,[[-27,8],[-10,12],[-4,26],[-27,22]],N,B,60,2,.5)
  cut(c,[[-6,-14],[27,-14],[27,16],[12,20],[4,2]],G,W,-28,2.3,.52);cut(c,[[6,-12],[20,-14],[18,-2],[9,0]],W);cut(c,[[-20,-13],[-10,-14],[-6,-6],[-16,-4]],W)
  cut(c,[[2,18],[12,20],[27,16],[27,34],[8,40]],X,R,40,2.3,.55);cut(c,[[-27,24],[-8,30],[-10,46],[-27,42]],G,W,34,2.2,.5)
  cut(c,[[-27,-46],[-19,-46],[-19,-13],[-27,-13]],X);cut(c,[[19,-46],[27,-46],[27,-13],[19,-13]],X,R,-32,2.3,.55)
 })
 use('deck',()=>{clip(-31,-90,62,32);plaid(c,-32,-91,64,34,313);cut(c,[[14,-90],[32,-90],[32,-70],[20,-74]],B,N,40,1.8,.45);cut(c,[[20,-76],[32,-72],[32,-56],[24,-58]],G,W,-40,1.7,.5)})
}
// Small phones and Low graphics share a half-size sheet.
export function wrap(small){
 const k=small?.5:1
 return texture(SHEET[0]*k,SHEET[1]*k,c=>{
  // use() sets absolute transforms, so scale by drawing into a full sheet first.
  if(!small)return sheet(c)
  const full=document.createElement('canvas');[full.width,full.height]=SHEET
  sheet(full.getContext('2d'));c.imageSmoothingQuality='high';c.drawImage(full,0,0,SHEET[0]*k,SHEET[1]*k);full.width=full.height=0
 })
}
