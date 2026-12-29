// The floors of the Toybox Grand Prix, all with real depth: knitted wool on the city rug,
// boards with gaps, embossed book covers, a stuffed quilt, a plastic track with ribs,
// foam puzzle mats, a plate with studs and separate piano keys. Every floor is painted
// twice from the same shapes: once in color and once as heights, see floor.js.
import {relief,block,stud,groove,lucky} from './floor.js'
const {sin,cos,abs,PI,round}=Math
const gray=v=>{const k=round(v*255);return `rgb(${k},${k},${k})`}
const star=(c,x,y,r,a=0)=>{c.beginPath();for(let k=0;k<10;k++){const q=a+k*PI/5,s=k%2?r*.47:r;c.lineTo(x+s*sin(q),y-s*cos(q))}c.closePath()}
// Every spot of a height picture from a function of 0..1.
const field=(c,s,f)=>{const d=c.createImageData(s,s);for(let y=0,i=0;y<s;y++)for(let x=0;x<s;x++,i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=f((x+.5)/s,(y+.5)/s)*255;d.data[i+3]=255}c.putImageData(d,0,0)}
const puff=(u,v,n,k=.42)=>(abs(sin(u*n*PI))*abs(sin(v*n*PI)))**k

export function floors({mat,paint,covers,words}){
 const full=(...a)=>mat(0xffffff,...a)
 // ---- Knitted wool: columns of stitches, each a pair of fat leaves that meet in a V
 const knit=(cols,rows,leaf)=>(c,w,h)=>{
   const a=w/cols,b=h/rows
   for(let j=-1;j<=rows;j++)for(let i=0;i<cols;i++)for(const s of [-1,1]){c.save();c.translate((i+.5+s*.24)*a,(j+.5)*b);c.rotate(-s*.5);c.scale(a*.25,b*.82);leaf(c,i,(j+rows)%rows,s);c.restore()}
 }
 const wool=(base,tones,size,o)=>{
   const m=full({roughness:.97,map:paint(size,size,(c,w,h)=>{
     c.fillStyle=base;c.fillRect(0,0,w,h)
     const luck=lucky(11),mix=Array.from({length:16*20},()=>luck())
     knit(16,20,(c,i,j)=>{const g=c.createRadialGradient(-.2,-.25,.05,0,0,1),t=tones[mix[(j*16+i)%320]*tones.length|0];g.addColorStop(0,t[0]);g.addColorStop(1,t[1]);c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,7);c.fill()})(c,w,h)
   })})
   return relief(m,(c,s)=>{c.fillStyle=gray(.12);c.fillRect(0,0,s,s);knit(16,20,c=>stud(c,0,0,1,.2,1))(c,s,s)},{size,shade:.42,...o})
 }
 const rug=wool('#363b56',[['#626b90','#4b5273'],['#5d668a','#474e6e'],['#6a7398','#505879']],1024,{deep:.2})
 // ---- Floorboards: eight across each picture, with an end joint here and there
 const boards=(c,w,h,draw)=>{for(let i=0;i<8;i++){const at=((i*.381)%1)*w;for(const [k,from] of [at-w,at-w*.45,at,at+w*.55].entries())draw(c,from,i*h/8,(k%2?.45:.55)*w,h/8,i,k%2)}}
 const planks=relief(full({roughness:.6,map:paint(1024,1024,(c,w,h)=>{
   const luck=lucky(3),k=Array.from({length:16},()=>luck()*7)
   c.fillStyle='#5a3418';c.fillRect(0,0,w,h)
   boards(c,w,h,(c,x,y,l,b,i,e)=>{
     c.save();c.beginPath();c.roundRect(x+5,y+5,l-10,b-10,9);c.clip();c.fillStyle=['#c8965a','#b5814a','#d3a266','#ad7a45','#bf8c52'][(i*2+e*3)%5];c.fillRect(x,y,l,b)
     for(let j=0;j<6;j++){const v=y+(j+.5)*b/6;c.strokeStyle=j%2?'#8a5a2a38':'#fff0d03c';c.lineWidth=4+(k[(i+j)%16]%6);c.beginPath();for(let u=x;u<=x+l+12;u+=12)c.lineTo(u,v+7*sin((u-x)*4*PI/w+k[i*2+e]+j*.4));c.stroke()}
     c.fillStyle='#6b431f';for(const u of [x+24,x+l-24])for(const v of [y+b*.27,y+b*.73]){c.beginPath();c.arc(u,v,6,0,7);c.fill()}
     c.restore()
   })
 })}),(c,s)=>{c.fillStyle='#000';c.fillRect(0,0,s,s);boards(c,s,s,(c,x,y,l,b,i,e)=>{block(c,x+4,y+4,l-8,b-8,[1,.88,.95,.84,.92][(i*2+e*3)%5],9,8);for(const u of [x+24,x+l-24])for(const v of [y+b*.27,y+b*.73]){c.fillStyle=gray(.6);c.beginPath();c.arc(u,v,6,0,7);c.fill()}})},{deep:.24,size:1024})
 // ---- Book covers: a sunk panel, raised frames and letters, brass corners
 const corner=(c,x,y,sx,sy,r)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x+sx*r,y);c.quadraticCurveTo(x+sx*r*.35,y+sy*r*.35,x,y+sy*r);c.closePath();c.fill()}
 const corners=(c,r)=>{for(const x of [0,1])for(const y of [0,1])corner(c,x*1024,y*512,x?-1:1,y?-1:1,r)}
 const title=(c,k,line)=>{c.font='800 118px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c[line?'strokeText':'fillText'](words[k],512,250,760)}
 const cover=covers.map(([a,b],k)=>relief(full({roughness:.6,map:paint(1024,512,(c,w,h)=>{
   c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle='#00000024';c.beginPath();c.roundRect(84,72,w-168,h-144,18);c.fill()
   const luck=lucky(k+20);for(let i=0;i<60;i++){c.fillStyle=i%2?'#ffffff0c':'#00000010';c.beginPath();c.ellipse(luck()*w,luck()*h,30+luck()*90,4+luck()*9,0,0,7);c.fill()}
   c.strokeStyle=b;c.lineWidth=14;c.beginPath();c.roundRect(62,50,w-124,h-100,20);c.stroke();c.fillStyle='#e0b04a';corners(c,96);c.fillStyle='#f6dc94';corners(c,58);c.fillStyle=b;title(c,k)
 })}),(c,s)=>{
   c.save();c.scale(s/1024,s/512);block(c,0,0,1024,512,.8,14,10);block(c,84,72,856,368,.8,1,18);c.fillStyle=gray(.46);c.beginPath();c.roundRect(84,72,856,368,18);c.fill()
   for(let i=0;i<=5;i++){c.strokeStyle=gray(.8+.04*i);c.lineWidth=22-3*i;c.beginPath();c.roundRect(62,50,900,412,20);c.stroke()}c.fillStyle='#fff';corners(c,96);c.fillStyle='#ddd';corners(c,58);// Letters with sloping sides: steep ones look torn from low down.
   c.lineJoin='round';for(let i=0;i<=8;i++){c.strokeStyle=gray(.46+.54*(i/8)**1.4);c.lineWidth=20*(1-i/8)+.5;title(c,k,true)}c.fillStyle='#fff';title(c,k)
   c.restore();groove(c,[[0,s*.985],[s,s*.985]],s*.02,0,3)
 },{deep:.2,size:1024}))
 // ---- The quilt: stuffed squares with stars sewn on
 const stars=draw=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)draw((i+.5)/4,(j+.5)/4,.068,.2*(i-j),(i*3+j)%4===1)}
 const quilt=relief(full({roughness:.95,map:paint(1024,1024,(c,w,h)=>{
   const pair=['#3a61a0','#4a78b8','#345691','#5684c2'],q=w/4
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const x=i*q,y=j*q;c.fillStyle=pair[(i+j*3)%4];c.fillRect(x,y,q,q)
     const g=c.createRadialGradient(x+q*.4,y+q*.4,10,x+q/2,y+q/2,q*.72);g.addColorStop(0,'#ffffff24');g.addColorStop(1,'#0a103050');c.fillStyle=g;c.fillRect(x,y,q,q)
     c.strokeStyle='#e6edff90';c.lineWidth=5;c.setLineDash([16,12]);c.strokeRect(x+17,y+17,q-34,q-34);c.setLineDash([])
   }
   stars((x,y,r,a,gold)=>{c.fillStyle=gold?'#f2a63c':'#f3e4c0';star(c,x*w,y*w,r*w,a);c.fill();c.strokeStyle=gold?'#a8641c':'#b39a68';c.lineWidth=4;c.setLineDash([11,8]);star(c,x*w,y*w,r*w*.86,a);c.stroke();c.setLineDash([])})
 })}),(c,s)=>{field(c,s,(u,v)=>.92*puff(u,v,4,.72));stars((x,y,r,a)=>{c.fillStyle='rgba(255,255,255,.55)';star(c,x*s,y*s,r*s,a);c.fill()})},{deep:.62,shade:.4,far:46})
 // ---- Orange track: raised bands with ribs between them, and arrows that stand up
 const arrows=(c,w,h)=>{c.lineJoin='round';for(let j=0;j<2;j++){const y=j*h/2+h*.2;c.beginPath();c.moveTo(w/2-70,y+60);c.lineTo(w/2,y);c.lineTo(w/2+70,y+60);c.stroke()}}
 const orange=relief(full({roughness:.42,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#e2701c';c.fillRect(0,0,w,h)
   for(let j=0;j<16;j++){c.fillStyle='#f0832c';c.fillRect(0,j*h/16+10,w,h/16-20)}
   for(const [x,b,color] of [[0,84,'#d25c16'],[w-84,84,'#d25c16'],[w/2-120,240,'#f8973a']]){c.fillStyle=color;c.fillRect(x,0,b,h)}
   c.strokeStyle='#fff0d4';c.lineWidth=30;arrows(c,w,h);c.fillStyle='#8f4410a0';c.fillRect(0,h-5,w,10);c.fillRect(0,0,w,5)
 })}),(c,s)=>{
   const k=s/1024;c.save();c.scale(k,k);c.fillStyle=gray(.34);c.fillRect(0,0,1024,1024);for(let j=0;j<16;j++)block(c,-20,j*64+6,1064,52,.68,14,8)
   for(const [x,b] of [[-20,104],[940,104],[392,240]])block(c,x,-40,b,1104,.86,16,0);c.strokeStyle='#fff';c.lineWidth=30;arrows(c,1024,1024);c.restore();groove(c,[[0,0],[s,0]],s*.012,0);groove(c,[[0,s],[s,s]],s*.012,0)
 },{deep:.24,shade:.42})
 // ---- Space fort: foam mats that lock together like a puzzle
 const line=(i,j)=>{const way=(i+j)%2?1:-1,out=[[0,0]],r=.125,a=.75;for(let k=0;k<=14;k++){const q=way>0?-(PI-a)+k/14*2*(PI-a):-a-k/14*2*(PI-a);out.push([way*r*.73+r*cos(q),.5+r*sin(q)])}return [...out,[0,1]]}
 const joints=(c,s,wide,level,soft)=>{const q=s/8;for(let i=0;i<=8;i++)for(let j=0;j<8;j++){const l=line(i%8,j);groove(c,l.map(([x,y])=>[(i+x)*q,(j+y)*q]),wide,level,soft);groove(c,l.map(([x,y])=>[(j+y)*q,(i+x)*q]),wide,level,soft)}}
 const sky=[];{const luck=lucky(41);for(let i=0;i<8;i++)for(let j=0;j<8;j++)if(luck()<.4)sky.push([(i+.5)/8,(j+.5)/8,.026+luck()*.012,luck()*7,sky.length%3])}
 const card=relief(full({roughness:.9,map:paint(1024,1024,(c,w)=>{
   const q=w/8,tone=(i,j)=>['#4a5fb8','#6a55b6','#3f74b8','#5a4aa4'][((i%8)*3+(j%8)*5+((i*j)%8))%4]
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){c.fillStyle=tone(i,j);c.fillRect(i*q,j*q,q+1,q+1)}
   // The knob of one mat reaches into the next.
   for(let i=0;i<=8;i++)for(let j=0;j<8;j++){const way=((i%8)+j)%2?1:-1,o=way>0?i+7:i;c.fillStyle=tone(o%8,j);c.beginPath();c.arc((i+way*.091)*q,(j+.5)*q,.125*q,0,7);c.fill();c.fillStyle=tone(j,o%8);c.beginPath();c.arc((j+.5)*q,(i+way*.091)*q,.125*q,0,7);c.fill()}
   const luck=lucky(8);for(let i=0;i<900;i++){c.fillStyle=i%2?'#ffffff12':'#0a0a3014';c.beginPath();c.arc(luck()*w,luck()*w,2+luck()*5,0,7);c.fill()}
   joints(c,w,6,.1,1)
   for(const [x,y,r,a,k] of sky){c.fillStyle='#20205a90';star(c,x*w,y*w,r*w*1.16,a);c.fill();c.fillStyle=['#f8e08a','#e8efff','#f5b566'][k];star(c,x*w,y*w,r*w,a);c.fill()}
 })}),(c,s)=>{c.fillStyle=gray(.94);c.fillRect(0,0,s,s);joints(c,s,11,0,4);for(const [x,y,r,a] of sky){for(let k=0;k<=6;k++){c.fillStyle=gray(.3+.7*k/6);star(c,x*s,y*s,r*s*(1.2-.24*k/6),a);c.fill()}}},{deep:.2,size:1024})
 // ---- Building plate: every stud stands up
 const studs=(n,base,top,size=1024)=>paint(size,size,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h);const q=w/n
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=(i+.5)*q,y=(j+.5)*q;c.fillStyle=top[0];c.beginPath();c.arc(x,y,q*.33,0,7);c.fill();c.fillStyle=top[1];c.beginPath();c.arc(x,y,q*.25,0,7);c.fill()}
 }),knobs=n=>(c,s)=>{c.fillStyle=gray(.3);c.fillRect(0,0,s,s);const q=s/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=(i+.5)*q,y=(j+.5)*q,r=q*.34;for(let k=0;k<=5;k++){c.fillStyle=gray(.3+.7*(1-(1-k/5)**3));c.beginPath();c.arc(x,y,r*(1-.16*k/5),0,7);c.fill()}}groove(c,[[0,0],[s,0]],s*.01,0);groove(c,[[0,0],[0,s]],s*.01,0)}
 const brick=relief(full({roughness:.38,map:studs(8,'#3f8d50',['#58ad66','#66ba72'])}),knobs(8),{deep:.3,shade:.46})
 // ---- Beside the road
 const plain=(color,draw)=>paint(256,256,(c,w,h)=>{c.fillStyle=color;c.fillRect(0,0,w,h);draw?.(c,w,h)})
 const verge={
   rug:wool('#48682f',[['#86b45c','#6a9648'],['#7eaa55','#628c42'],['#91bd66','#74a050']],512,{deep:.2}),
   quilt:relief(full({roughness:.95,map:plain('#5078b4')}),(c,s)=>field(c,s,(u,v)=>puff(u,v,5)),{deep:.3,size:256}),
   books:relief(full({roughness:.8,map:plain('#a54c36')}),(c,s)=>{c.fillStyle='#000';c.fillRect(0,0,s,s);for(let i=0;i<8;i++)block(c,-9,i*s/8+2,s+18,s/8-4,1,6,0)},{deep:.18,size:256}),
   orange:relief(full({roughness:.4,map:plain('#d9641c')}),(c,s)=>{c.fillStyle=gray(.3);c.fillRect(0,0,s,s);for(let i=0;i<16;i++)block(c,-9,i*s/16+2,s+18,s/16-4,1,4,0)},{deep:.18,size:256}),
   brick:relief(full({roughness:.38,map:studs(13,'#2862a4',['#3a7cc2','#4a8ace'],512)}),knobs(13),{deep:.28,shade:.46}),
   piano:relief(full({roughness:.34,map:plain('#bb4030')}),(c,s)=>{c.fillStyle='#000';c.fillRect(0,0,s,s);for(let i=0;i<4;i++)block(c,-9,i*s/4+2,s+18,s/4-4,1,8,0)},{deep:.2,size:256})
 }
 return {surfaces:{rug,planks,quilt,orange,card,brick},cover,verge}
}
// The same for the piano, whose picture runs once along the whole of it: see playshow.js.
// `whites` and `blacks` are [x, y, w, h] in parts of the picture.
export const pianoKeys=(face,whites,blacks)=>relief(face,(c,s)=>{
 c.fillStyle='#000';c.fillRect(0,0,s,s)
 for(const [x,y,w,h] of whites)block(c,x*s,y*s,w*s,h*s,.74,2,2)
 for(const [x,y,w,h] of blacks){c.fillStyle='#000';c.fillRect(x*s,y*s-2,w*s+5,h*s+4);block(c,x*s,y*s,w*s,h*s,1,2,2)}
},{deep:.3,size:1024,shade:.5})
