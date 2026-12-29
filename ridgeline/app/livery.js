// The Gravel Hare's own wrap: a violet car with speed bands that lean back and
// break into checks at the tail. Every area is drawn in inches on one sheet.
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
export const ink={black:'#15121c',plum:'#2f2742',navy:'#2a1663',violet:'#5f33d6',orange:'#ff7418',white:'#f1ebdd',gray:'#8c8593',gold:'#ffc531'}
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
// The Gravel Hare mark: a long six-sided plate with two skid marks crossing it.
export function crest(c,x,y,rx,ry,ring=.07){
 const plate=k=>{c.beginPath();for(const [u,v] of [[-1,0],[-.62,.92],[.62,.92],[1,0],[.62,-.92],[-.62,-.92]])c.lineTo(u*k,v*k);c.closePath()}
 c.save();c.translate(x,y);c.scale(rx,ry)
 plate(1);c.fillStyle='#e4dfd2';c.fill();plate(1-ring);c.fillStyle='#1c1430';c.fill();c.clip()
 for(const [d,color] of [[-.3,ink.orange],[.14,ink.gold]]){
  c.strokeStyle=color;c.lineWidth=.24;c.beginPath();c.moveTo(-.95+d,-1);c.bezierCurveTo(-.5+d,.3,.1+d,-.5,.75+d,1);c.stroke()
 }
 c.restore()
}
export function number(c,x,y,w,h,color,weight=.17){
 word(c,'88',x,y,w,h,color,{weight,lean:.22,curl:1.1})
}
export function tumble(c,x,y,w,h,back='#0b0b10'){
 if(back){c.fillStyle=back;c.fillRect(x,y,w,h)}
 const s=h*.5,b=y+h*.25
 // A rolling tire: ring, hub and two speed lines.
 c.strokeStyle=ink.gold;c.lineWidth=s*.2;c.beginPath();c.arc(x+h*.55,b+s/2,s*.42,0,2*PI);c.stroke()
 c.lineWidth=s*.12;for(const k of [.2,.8]){c.beginPath();c.moveTo(x+h*.05,b+s*k);c.lineTo(x+h*.24,b+s*k);c.stroke()}
 word(c,'TUMBLE TIRES',x+h*.95,b,w-h*1.2,s,'#f4f4f4',{weight:.2})
}
export const honey=(c,x,y,w,h,color='#f4f3ef')=>word(c,'HONEY HUBS',x,y,w,h,color,{weight:.16,space:.5,curl:1.5})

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
const {navy:N,violet:V,orange:O,white:W,gold:Y,black:X,plum:P}=ink
// Flank in inches: a back along the car, y up. Drawn for the left side; the
// right side mirrors the bands and keeps the words readable. Each band runs
// from (from) at the sill to (from + 74) at the window line.
const band=(from,to,base,stripe,angle,pitch,duty)=>[[[from,3],[from+74,41],[to+74,41],[to,3]],base,stripe,angle,pitch,duty]
const flank=[
 [[[-116,3],[-76,3],[-2,41],[-116,41]],V],
 band(-116,-100,null,N,27.2,2.2,.45),band(-76,-50,O),band(-76,-64,null,'#e2560a',27.2,1.8,.4),
 band(-50,-46,W),band(-46,-41,X),band(-41,-24,V,N,27.2,2,.42),band(-24,-20,Y),band(-20,-9,X,P,27.2,1.7,.5),band(-9,-6.5,O)
]
// Checks that thin out toward the tail.
const checks=[];{let n=88;const rand=()=>(n=n*48271%2147483647)/2147483647
 for(let i=0;i<7;i++)for(let j=0;j<9;j++)if((i+j)%2===0&&rand()>i/9)checks.push([58+i*4.4,3.6+j*4.3,[W,V,O][Math.floor(rand()*2.99)]])}
const flip=p=>p.map(([a,b])=>[-a,b])
function sheet(c){
 const use=(area,draw)=>{
  const [x,y,aa,ab,ba,bb,a0,b0]=areas[area]
  c.save();c.setTransform(K*aa,K*ab,K*ba,K*bb,x-K*(a0*aa+b0*ba),y-K*(a0*ab+b0*bb));draw();c.restore()
 }
 const clip=(a,b,w,h)=>{c.beginPath();c.rect(a,b,w,h);c.clip()}
 for(const s of [-1,1])use(s<0?'left':'right',()=>{
  clip(s<0?-113.5:-115,3,227.5,38);plaid(c,-116,2,232,40,s<0?77:991)
  const at=s<0?p=>p:flip,lean=s<0?1:-1
  for(const [points,base,stripe,angle=0,pitch,duty] of flank)cut(c,at(points),base,stripe,angle*lean,pitch,duty)
  for(const [a,b,color] of checks){c.fillStyle=color;c.fillRect(s<0?a:-a-4.4,b,4.4,4.3)}
  // Words read from left to right on both sides, so x runs the other way there.
  const x=(z,w)=>s<0?z:-z-w
  tumble(c,x(-93.4,12.4),18.4,12.4,2.7)
  // Start number, hub maker and the long name panel.
  pill(c,x(-27,16.6),29.3,16.6,4.6,.2,W);pill(c,x(-26.6,15.8),29.65,15.8,3.9,.1,'#0b0b10')
  const plate=x(-26.6,15.8);word(c,'BACKYARD',plate+.5,32.2,6.6,.95,W,{weight:.2});word(c,'RALLY',plate+.5,30.1,6.6,1.75,O,{weight:.24});c.fillStyle=W;c.fillRect(plate+7.6,29.65,.25,3.9);word(c,'88',plate+9,30.1,5.4,3,W,{weight:.17})
  c.fillStyle='#0d0d13';c.fillRect(x(-28.2,27.3),21.9,27.3,5.6);honey(c,x(-27.2,25.3),22.9,25.3,3.6)
  const panel=x(-29,57)
  pill(c,panel,9.9,57,8.6,1.4,'#110e1a');crest(c,panel+8.6,14.2,7.2,3.4,.06);word(c,'GRAVEL HARE',panel+17.4,12,37.6,4.5,W,{weight:.235,curl:1.25})
  // Rear quarter sponsors.
  tumble(c,x(54,14),35.4,14,2.6,'#110e1a')
  const oil=x(62.2,9.4);pill(c,oil-.6,28.5,10.6,4.4,.3,'#110e1a');word(c,'OLD KETTLE',oil,30.4,9.4,1.8,W,{weight:.17});word(c,'- MOTOR OIL -',oil,29.1,9.4,.85,Y,{weight:.17})
  pill(c,x(77.4,10.6),23.8,10.6,2.3,.3,'#110e1a');word(c,'SIXPENNY',x(78,9.4),24.4,9.4,1.1,'#d9d4de',{weight:.2,lean:.2})
  word(c,'TRAIL CRISPS',x(-75,7.4),8.6,7.4,1.3,Y,{weight:.17,lean:.25})
 })
 // Door frames stay black. The front pillars are torn red, the roof rail pale.
 for(const s of [-1,1])use(s<0?'glassLeft':'glassRight',()=>{
  clip(s<0?-46:-77,35,123,22);c.fillStyle='#131318';c.fillRect(-80,30,160,30)
  const at=s<0?p=>p:flip,l=s<0?1:-1
  cut(c,at([[-46,34],[-37,34],[-9,50.4],[-12,53]]),O);cut(c,at([[-37,34],[-34.5,34],[-7,50],[-9,50.4]]),W)
  cut(c,at([[-12,53],[-9.6,50],[-2,51.6],[16,53],[17,58],[-13,58]]),V,N,58*l,1.9,.4)
  cut(c,at([[25,58],[24,52.4],[31,52],[38,50],[41,53],[33,58]]),X,O,58*l,1.6,.5);cut(c,at([[43,52],[45,48],[54,43.6],[57,46],[48,52]]),V,N,-40*l,2.4,.45)
  cut(c,at([[56,35],[58,42],[68,38],[77,38],[77,35]]),X,P,60*l,1.5,.5)
 })
 use('hood',()=>{
  clip(-34,-92,68,52);plaid(c,-35,-93,70,54,4242)
  // Bands from both front corners meet in a V below the windscreen.
  for(const e of [-1,1]){
   const v=(from,to,base,stripe)=>cut(c,[[e*35,from],[e*35,to],[0,to+36],[0,from+36]],base,stripe,-46*e,2,.42)
   v(-140,-92,V,N);v(-92,-78,V);v(-78,-66,O);v(-66,-63,W);v(-63,-59,X);v(-59,-56,Y)
  }
  honey(c,-14,-43.4,28,2.6,'#f1ebdd')
  // Badge and wordmark above the grille.
  pill(c,-12.4,-85.6,24.8,3.9,.7,'#110e1a');crest(c,-8.8,-83.65,3,1.5,.08);word(c,'GRAVEL HARE',-4.9,-84.7,16.2,2.1,W,{weight:.24,curl:1.2})
 })
 use('roof',()=>{
  // a to the viewer's right from the front, b back along the car.
  clip(-26,-46,52,123);plaid(c,-27,-47,54,125,1717)
  // The hood's V carries on over the roof.
  for(const e of [-1,1]){
   const v=(from,to,base,stripe)=>cut(c,[[e*27,from],[e*27,to],[0,to+24],[0,from+24]],base,stripe,-41.6*e,2.2,.42)
   v(-80,-14,V,N);v(-14,2,O);v(2,6,W);v(6,14,X);v(14,18,Y)
  }
 })
 use('deck',()=>{clip(-31,-90,62,32);plaid(c,-32,-91,64,34,313);for(let i=0;i<14;i++)for(let j=0;j<3;j++)if((i+j)%2){c.fillStyle=j===1?O:W;c.fillRect(-31+i*4.4,-64+j*2.2,4.4,2.2)}})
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
