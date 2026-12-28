// The floors of Red Rock Canyon Run. Every surface is drawn twice from the same plan: once
// in color, once as heights, which floor.js turns into real depth under the wheels.
import {relief,block,stud,groove,swell,wrapped,lucky} from './floor.js'
const {min,max,cos,sin,PI,hypot,round,abs}=Math
const gray=v=>{const k=round(max(0,min(1,v))*255);return `rgb(${k},${k},${k})`}
// Plates that fit together like dried mud: corners [x, y] of each, `gap` apart. They repeat without a seam.
function plates(s,n,rand,gap,loose=.42){
 const at=Array.from({length:n*n},(_,i)=>[(i%n+.5+(rand()-.5)*2*loose)*s/n,((i/n|0)+.5+(rand()-.5)*2*loose)*s/n])
 return at.map(([x,y],i)=>{
   let poly=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*s/n*2,y+v*s/n*2])
   at.forEach(([a,b],j)=>{for(const u of [-s,0,s])for(const v of [-s,0,s]){
     const dx=a+u-x,dy=b+v-y,far=hypot(dx,dy);if(i===j&&!u&&!v||far>s/n*4)continue
     const nx=dx/far,ny=dy/far,line=far/2-gap/2,side=([p,q])=>(p-x)*nx+(q-y)*ny-line,out=[]
     poly.forEach((p,k)=>{const q=poly[(k+1)%poly.length],d0=side(p),d1=side(q);if(d0<=0)out.push(p);if(d0*d1<0){const t=d0/(d0-d1);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}})
     poly=out
   }})
   return {x,y,poly}
 })
}
// A plate with round corners, drawn `k` times its size.
function shape(c,{x,y,poly},k=1){
 const at=i=>{const [u,v]=poly[(i+poly.length)%poly.length];return [x+(u-x)*k,y+(v-y)*k]},mid=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
 c.beginPath()
 poly.forEach((_,i)=>{const p=at(i-1),q=at(i),r=at(i+1),a=mid(q,p,.32),b=mid(q,r,.32);i?c.lineTo(...a):c.moveTo(...a);c.quadraticCurveTo(...q,...b)})
 c.closePath()
}
// Heights of a plate: up from `foot` at its edge to `top`.
const rise=(c,plate,foot,top,edge=.16)=>{for(let i=0;i<=22;i++){const t=i/22;c.fillStyle=gray(foot+(top-foot)*Math.sqrt(1-(1-t)**2));shape(c,plate,1-edge*t);c.fill()}}
const pebble=(c,x,y,r,a,high,color,foot=.25,top=1)=>{
 c.save();c.translate(x,y);c.rotate(a);c.scale(1,.74)
 if(high)stud(c,0,0,r,foot,top)
 else{c.fillStyle='#3a1d1470';c.beginPath();c.arc(0,0,r*1.1,0,7);c.fill();c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle='#fff0d830';c.beginPath();c.ellipse(-r*.22,-r*.26,r*.6,r*.42,0,0,7);c.fill()}
 c.restore()
}
const line=(c,color,wide,points)=>{c.strokeStyle=color;c.lineWidth=wide;c.lineCap=c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
const wavy=(s,x,by,k)=>Array.from({length:35},(_,i)=>{const y=(i-1)*s/32;return [x+by*sin(y/s*2*PI+k)+by*.4*sin(y/s*4*PI+k*2),y]})

// Packed sand: wheel ruts along the road, slabs of sandstone that show through, loose stones.
function dust(c,s,high,rand){
 const u=s/1024
 c.fillStyle=high?'#d8d8d8':'#ece4da';c.fillRect(0,0,s,s)
 if(high)swell(c,s,lucky(3),46,.2,.05,.15)
 else for(let i=0;i<26;i++){const x=rand()*s,y=rand()*s,r=(80+rand()*120)*u;wrapped(c,s,()=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#fff6e238':'#8c583c2c');g.addColorStop(1,'#fff6e200');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)})}
 const own=lucky(12)
 for(const [x,by,k] of [[150,30,0],[520,42,2],[850,26,4]])for(const side of [-34,34]){
   const path=wavy(s,(x+side)*u,by*u,k)
   if(high){groove(c,path,20*u,.18,4);for(const e of [-20,20])line(c,'rgba(255,255,255,.55)',7*u,path.map(([a,b])=>[a+e*u,b]))}
   else{line(c,'#7a4a3048',26*u,path);line(c,'#5a301c40',14*u,path);for(const [,y] of path)line(c,'#4a281830',4*u,[[x*u+side*u-8*u+by*u*sin(y/s*2*PI+k)+by*.4*u*sin(y/s*4*PI+k*2),y],[x*u+side*u+8*u+by*u*sin(y/s*2*PI+k)+by*.4*u*sin(y/s*4*PI+k*2),y+5*u]])}
 }
 const slabs=plates(s,6,lucky(8),10*u)
 slabs.forEach((p,i)=>{if(i%5!==1&&i%7!==3)return;const tone=['#fbe6cf','#eccdb4','#fff2dc','#e6c0a6'][i%4];wrapped(c,s,()=>{if(high)rise(c,p,.12,1,.14);else{c.fillStyle='#6b3a2478';shape(c,p,1.05);c.fill();c.fillStyle=tone;shape(c,p,.98);c.fill();c.save();shape(c,p,.98);c.clip();for(let k=-2;k<3;k++)line(c,k%2?'#fff4dc50':'#8c503838',5*u,[[p.x-90*u,p.y+k*24*u+8*u],[p.x,p.y+k*24*u-5*u],[p.x+90*u,p.y+k*24*u+4*u]]);c.restore()}})})
 for(let i=0;i<54;i++){const x=own()*s,y=own()*s,n=1+(own()*3|0);for(let k=0;k<n;k++){const r=(i%6?7+own()*9:17+own()*11)*u,a=own()*3,X=x+(own()-.5)*60*u*(k>0),Y=y+(own()-.5)*60*u*(k>0);wrapped(c,s,()=>pebble(c,X,Y,r,a,high,['#fbe3c4','#d9a684','#c98f70','#f0c79c'][(i+k)%4],.3))}}
}
// The mine: a narrow railway let into the floor, sleepers and all, in broken stone.
function mine(c,s,high,rand){
 const u=s/24
 c.fillStyle=high?'#4a4a4a':'#cbb9ac';c.fillRect(0,0,s,s)
 plates(s,17,rand,.16*u,.46).forEach((p,i)=>wrapped(c,s,()=>{if(high)rise(c,p,.15,.5+.3*((i*.618)%1),.4);else{c.fillStyle=['#efe0d2','#c9b2a2','#dccabb','#b39a8a'][i%4];shape(c,p,.98);c.fill();c.fillStyle='#ffffff28';shape(c,{...p,x:p.x-.1*u,y:p.y-.1*u},.6);c.fill()}}))
 for(const mid of [6,18]){
   for(let k=0;k<12;k++){const x=(mid-2.7)*u,y=(k*2+.55)*u;if(high)block(c,x,y,5.4*u,.95*u,.88,.16*u,.1*u);else{c.fillStyle='#3a1f1690';c.fillRect(x-.1*u,y-.1*u,5.6*u,1.15*u);c.fillStyle=k%2?'#c98f5e':'#b67d50';c.fillRect(x,y,5.4*u,.95*u);for(const v of [.25,.5,.72])line(c,'#6b3d2468',.07*u,[[x+.2*u,y+v*u],[x+2.6*u,y+(v+.05*sin(k+v*9))*u],[x+5.2*u,y+v*u]])}}
   for(const e of [-1.6,1.6]){const x=(mid+e)*u;if(high){c.fillStyle='#202020';c.fillRect(x-.36*u,0,.72*u,s);c.fillStyle='#fff';c.fillRect(x-.19*u,0,.38*u,s)}else{c.fillStyle='#2c1c1ab0';c.fillRect(x-.36*u,0,.72*u,s);c.fillStyle='#8a8790';c.fillRect(x-.19*u,0,.38*u,s);c.fillStyle='#e8e2e0';c.fillRect(x-.08*u,0,.13*u,s)}
     for(let k=0;k<12;k++)for(const w of [-.5,.5])wrapped(c,s,()=>pebble(c,x+w*u,(k*2+1.02)*u,.15*u,0,high,'#6a6068',.8))}
 }
}
// Slickrock: layers worn back one behind the other, each with a lip.
function rock(c,s,high){
 const u=s/1024,own=lucky(31),N=11,flow=(y,x)=>y+(52*sin(x/s*2*PI+y/s*5)+22*sin(x/s*4*PI+y/s*11)+9*sin(x/s*10*PI+y/s*17))*u
 c.fillStyle=high?'#999':'#b06c4e';c.fillRect(0,0,s,s)
 const rows=Array.from({length:N},(_,i)=>(i+.55*own())*s/N),tones=['#b87455','#a5604a','#c98465','#9a5644','#d49a72']
 for(let i=0;i<=N+1;i++){
   const k=i%N,y0=rows[k]+(i>=N?s:0)-s/N,y1=rows[(k+1)%N]+(k+1>=N?s:0)+(i>=N?s:0)-s/N
   // Each layer climbs towards its lip and drops there.
   const Q=high?44:9;for(let q=0;q<Q;q++){
     const a=y0+(y1-y0)*q/Q,b=y1+2
     const area=()=>{c.beginPath();for(let x=-8*u;x<=s+8*u;x+=4*u)c.lineTo(x,flow(((a%s)+s)%s,x)+a-((a%s)+s)%s);c.lineTo(s+9*u,b+130*u);c.lineTo(-9*u,b+130*u);c.fill()}
     if(high){const top=j=>.12+.88*(.75+.25*((j*.618)%1)),t=q/(Q-1),f=t/.17;c.fillStyle=gray(f<1?top((k+N-1)%N)+(.12-top((k+N-1)%N))*f*f*(3-2*f):.12+(top(k)-.12)*(1-(1-(t-.17)/.83)**1.7))}else c.fillStyle=q<1?'#5e2c2490':q===8?'#f0bd9070':q%4===2?'#8a463820':tones[k%5]+(q===1?'':'00')
     area()
   }
 }
 // Kettles that the rain has ground out, some with a stone left in them.
 for(let i=0;i<13;i++){const x=own()*s,y=own()*s,r=(22+own()*30)*u,a=own()*3;wrapped(c,s,()=>{c.save();c.translate(x,y);c.rotate(a);c.scale(1,.7);for(let k=0;k<(high?20:6);k++){c.fillStyle=high?gray(.68-.034*k):['#d9926c','#94503e','#87473a','#7d4036','#743a32','#6c342e'][k];c.beginPath();c.arc(0,0,r*(1-k*(high?.027:.09)),0,7);c.fill()}c.restore();if(i%3===0)pebble(c,x+r*.1,y+r*.08,r*.36,a,high,'#e0a27c',.1,.8)})}
}
// The ford: a bed of round stones, large ones with small ones between them.
function wet(c,s,high){
 const u=s/1024,own=lucky(44)
 c.fillStyle=high?'#101010':'#5f4436';c.fillRect(0,0,s,s)
 for(let i=0;i<620;i++){const x=own()*s,y=own()*s,r=(9+own()*13)*u;wrapped(c,s,()=>pebble(c,x,y,r,i,high,['#a5815e','#92725a','#b8946c','#7f6a60'][i%4],.05,.5))}
 plates(s,11,own,5*u,.36).forEach(({x,y,poly},i)=>{if(i%6===0)return;const r=min(...poly.map((p,k)=>{const q=poly[(k+1)%poly.length],l=hypot(q[0]-p[0],q[1]-p[1])||1;return abs((q[0]-p[0])*(p[1]-y)-(p[0]-x)*(q[1]-p[1]))/l}))*1.14;wrapped(c,s,()=>pebble(c,x,y,r,i,high,['#c19a72','#a17d64','#d3ae84','#8d786c','#b5775a','#8fa39a'][(i*7)%6],.08,.78+.22*((i*.618)%1)))})
}
// Lime of the geysers: plates with curled rims, open cracks between them.
function salt(c,s,high){
 const u=s/1024,own=lucky(57)
 c.fillStyle=high?'#000':'#a8763f';c.fillRect(0,0,s,s)
 plates(s,8,own,15*u,.44).forEach((p,i)=>wrapped(c,s,()=>{
   if(high){rise(c,p,.2,1,.15);for(let k=0;k<18;k++){c.fillStyle=gray(1-.016*(k+1));shape(c,p,.8-k*.025);c.fill()}}
   else{c.fillStyle='#5fa39a';shape(c,p,1.05);c.fill();c.fillStyle='#fff3da';shape(c,p,.99);c.fill();c.fillStyle=['#d9c199','#e6d0a8','#cdb48b','#dcc7a4'][i%4];shape(c,p,.88);c.fill();c.fillStyle='#fff8e440';shape(c,p,.56);c.fill()}
 }))
 for(let i=0;i<40;i++){const x=own()*s,y=own()*s,r=(5+own()*8)*u;wrapped(c,s,()=>pebble(c,x,y,r,i,high,'#fff2dc',.5))}
}
// The deck: thick planks across, cut to length, with rounded edges, gaps and nails.
function timber(c,s,high){
 const u=s/1024,own=lucky(68),w=s/8
 c.fillStyle=high?'#000':'#24110a';c.fillRect(0,0,s,s)
 for(let i=0;i<8;i++){
   const cut=(.2+.6*own())*s,k=own()*7,tilt=own()
   for(const [y,h] of [[cut-s,s],[cut,s]]){
     const x=i*w+5*u,b=w-10*u,Y=y+4*u,H=h-8*u
     if(high){block(c,x,Y,b,H,.84+.16*tilt,11*u,7*u)}
     else{c.fillStyle=['#aa7340','#976336','#b98149','#a26a3a'][i%4];c.beginPath();c.roundRect(x,Y,b,H,7*u);c.fill();c.fillStyle='#ffd9a030';c.fillRect(x+3*u,Y+3*u,6*u,H-6*u)}
     c.save();c.beginPath();c.rect(x+10*u,Y+8*u,b-20*u,H-16*u);c.clip()
     for(let j=0;j<6;j++){const o=x+(j+.5)*b/6,run=Array.from({length:44},(_,q)=>{const v=Y+q*H/42;return [o+7*u*sin(v/s*4*PI+k+j*.5),v]});high?line(c,j%2?'rgba(0,0,0,.42)':'rgba(0,0,0,.2)',(j%2?5:3)*u,run):line(c,j%2?'#5a311670':'#e0ae7048',(4+j%3*2)*u,run)}
     c.restore()
     for(const v of [Y+22*u,Y+H-22*u])for(const q of [.24,.76]){const X=x+q*b;high?(stud(c,X,v,6*u,.7,1)):pebble(c,X,v,6*u,0,false,'#6a626a')}
   }
   for(const v of [.1,.35,.6,.85])for(const q of [.24,.76]){const X=i*w+5*u+q*(w-10*u);high?(stud(c,X,v*s,6*u,.7,1)):pebble(c,X,v*s,6*u,0,false,'#6a626a')}
 }
}
// Broken ore on the way through the Stamp Mill, with gold and turquoise in it.
function ore(c,s,high){
 const own=lucky(79),u=s/512
 c.fillStyle=high?'#000':'#35221c';c.fillRect(0,0,s,s)
 plates(s,11,own,5*u,.46).forEach((p,i)=>wrapped(c,s,()=>{
   if(high)rise(c,p,.12,.6+.4*((i*.618)%1),.3)
   else{c.fillStyle=i%17===5?'#efb544':i%23===9?'#5fd0c6':['#8a604a','#a07258','#76503e','#b08468'][i%4];shape(c,p,.98);c.fill();c.fillStyle='#ffe9cc2c';shape(c,{...p,poly:p.poly.map(([x,y])=>[x-3*u,y-4*u])},.6);c.fill()}
 }))
}
// Kerb: stones in turn cream and rust, set beside the road. One pair for each picture.
function kerb(c,s,high){
 c.fillStyle=high?'#000':'#6a3f2a';c.fillRect(0,0,s,s)
 for(const [i,y] of [0,s/2].entries())if(high)block(c,s*.04,y+s*.02,s*.92,s*.46,1,s*.1,s*.09);else{c.fillStyle=i?'#f4e4c6':'#c4553a';c.beginPath();c.roundRect(s*.04,y+s*.02,s*.92,s*.46,s*.09);c.fill();c.fillStyle='#ffffff30';c.beginPath();c.roundRect(s*.14,y+s*.08,s*.5,s*.1,s*.05);c.fill();for(const [q,v] of [[.3,.3],[.72,.24],[.55,.38]]){c.fillStyle='#5a2c1e2c';c.beginPath();c.arc(s*q,y+s*v,s*.03,0,7);c.fill()}}
}
// Every floor as a material. `vertexColors` where the road gives the color.
export function floors({mat,paint}){
 const make=(draw,{deep,size=512,wide=1024,seed=1,shade=.5,...look})=>relief(mat(0xffffff,{map:paint(wide,wide,(c,w)=>draw(c,w,false,lucky(seed))),...look}),(c,s)=>draw(c,s,true,lucky(seed)),{deep,size,shade})
 return {
   dust:make(dust,{deep:.2,roughness:.95,vertexColors:true}),mine:make(mine,{deep:.24,size:1024,roughness:.9,vertexColors:true}),
   rock:make(rock,{deep:.24,size:1024,shade:.42,roughness:.72}),wet:make(wet,{deep:.26,size:1024,roughness:.6}),salt:make(salt,{deep:.24,roughness:.84,vertexColors:true}),
   timber:make(timber,{deep:.24,size:1024,roughness:.66,vertexColors:true}),ore:make(ore,{deep:.24,wide:512,roughness:.82}),kerb:make(kerb,{deep:.16,size:128,wide:256,shade:.4,roughness:.8})
 }
}
