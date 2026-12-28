// What makes the trials look like somebody built them on a free afternoon:
// plywood with a big, clear grain, cardboard boxes and well-used cookbooks.
// All of it is drawn here, in few tones, so nothing has to be downloaded.
const {PI,sin,cos,abs,hypot,max,min}=Math

// Plywood, nearly white: the board's own color tints it. Grain runs along v
// and meets itself at both ends.
export function plywood(c,w,h){
 const image=c.createImageData(w,h),d=image.data
 const streak=Float32Array.from({length:w},(_,i)=>.5+.5*sin(i*1.7)*sin(i*.37+1)*sin(i*.091+2))
 for(let j=0;j<h;j++){
   const y=j/h*2*PI,drift=.05*sin(y)+.03*sin(2*y+1),arch=.5+.5*cos(y)
   for(let i=0;i<w;i++){
     const x=i/w*2-1,off=x-drift
     // Arches up the middle of a sheet, straighter lines at its sides.
     const s=sin(2*PI*(5.2*abs(off)**1.35+1.15*arch*max(0,1-abs(off)*1.3)))
     const line=max(0,(s-.45)/.55),tone=.965-.17*line*line-.05*streak[i]
     const k=(j*w+i)*4;d[k]=255*tone;d[k+1]=250*(tone-.035*line);d[k+2]=240*(tone-.09*line);d[k+3]=255
   }
 }
 c.putImageData(image,0,0)
}

// One side of a cardboard box.
export function cardboard(c,w,h){
 c.fillStyle='#c4915a';c.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=6){c.fillStyle='rgba(104,62,26,.09)';c.fillRect(x,0,3,h)}
 c.fillStyle='rgba(255,222,170,.22)';c.fillRect(0,0,w,h*.035);c.fillStyle='rgba(92,52,20,.28)';c.fillRect(0,h*.965,w,h*.035)
 // This way up.
 c.fillStyle='#7a3f22';for(const x of [.24,.42]){c.beginPath();c.moveTo(w*x,h*.36);c.lineTo(w*(x+.075),h*.5);c.lineTo(w*(x+.028),h*.5);c.lineTo(w*(x+.028),h*.72);c.lineTo(w*(x-.028),h*.72);c.lineTo(w*(x-.028),h*.5);c.lineTo(w*(x-.075),h*.5);c.fill()}
 c.fillRect(w*.16,h*.75,w*.35,h*.02)
}

// Four covers, two by two. Titles are made up.
export const COVERS=[
 {cloth:0x66753a,ink:'#f4e6bf',title:'PIES',line:'sweet & savoury'},
 {cloth:0xb95535,ink:'#fbe7c4',title:'SOUP',line:'one hundred pots'},
 {cloth:0x2f7478,ink:'#f6dfa8',title:'BREAD',line:'slow and easy'},
 {cloth:0xd19a35,ink:'#5a2c1c',title:'SPICE',line:'the hot chapters'}
]
export function covers(c,w,h){
 const W=w/2,H=h/2
 COVERS.forEach(({cloth,ink,title,line},i)=>{
   c.save();c.translate(i%2*W,(i>>1)*H);c.beginPath();c.rect(0,0,W,H);c.clip()
   c.fillStyle='#'+cloth.toString(16).padStart(6,'0');c.fillRect(0,0,W,H)
   c.fillStyle='rgba(255,255,255,.05)';for(let y=0;y<H;y+=6)c.fillRect(0,y,W,2)
   c.strokeStyle=c.fillStyle=ink;c.lineWidth=W*.012;c.strokeRect(W*.06,H*.08,W*.88,H*.84);c.lineWidth=W*.005;c.strokeRect(W*.08,H*.108,W*.84,H*.784)
   c.textAlign='center';c.textBaseline='middle';c.font=`900 ${H*.25}px Georgia,serif`;c.fillText(title,W/2,H*.7);c.font=`italic ${H*.075}px Georgia,serif`;c.fillText(line,W/2,H*.85)
   c.translate(W/2,H*.35);c.lineWidth=W*.014;c.lineCap='round'
   const ring=(r,a=0,b=2*PI,q=1)=>{c.beginPath();c.ellipse(0,0,r,r*q,0,a,b);c.stroke()}
   const s=H*.17
   if(i===0){ring(s*1.25);ring(s);for(let k=0;k<4;k++){const a=k*PI/4;c.beginPath();c.moveTo(cos(a)*s*.35,sin(a)*s*.35);c.lineTo(cos(a)*s*.72,sin(a)*s*.72);c.moveTo(-cos(a)*s*.35,-sin(a)*s*.35);c.lineTo(-cos(a)*s*.72,-sin(a)*s*.72);c.stroke()}}
   if(i===1){c.beginPath();c.moveTo(-s*1.5,0);c.lineTo(s*1.5,0);c.quadraticCurveTo(s*1.3,s*1.2,0,s*1.2);c.quadraticCurveTo(-s*1.3,s*1.2,-s*1.5,0);c.fill();for(const x of [-.6,0,.6]){c.beginPath();c.moveTo(x*s,-s*.3);c.bezierCurveTo(x*s-s*.35,-s*.6,x*s+s*.35,-s*.9,x*s,-s*1.25);c.stroke()}}
   if(i===2){c.beginPath();c.moveTo(-s*1.5,s*.8);c.lineTo(-s*1.5,-s*.1);c.quadraticCurveTo(-s*1.4,-s*1.1,0,-s*1.1);c.quadraticCurveTo(s*1.4,-s*1.1,s*1.5,-s*.1);c.lineTo(s*1.5,s*.8);c.closePath();c.stroke();for(const x of [-.7,0,.7]){c.beginPath();c.moveTo((x-.18)*s,s*.1);c.lineTo((x+.18)*s,-s*.6);c.stroke()}}
   if(i===3){for(const x of [-.75,.75]){c.save();c.translate(x*s,0);c.rotate(x*.35);c.beginPath();c.moveTo(0,-s);c.quadraticCurveTo(s*.75,-s*.6,s*.12,s*1.05);c.quadraticCurveTo(-s*.7,-s*.4,0,-s);c.fill();c.beginPath();c.moveTo(0,-s);c.quadraticCurveTo(0,-s*1.3,s*.25,-s*1.4);c.stroke();c.restore()}}
   c.restore()
 })
}
// START in the top half, FINISH in the bottom one.
export const CLOTH=[['#f1e2c2','#a5452b','#7a3320'],['#fbf3e2','#c43d2e','#2a5f63'],['#2f6fd0','#f7c62f','#ffffff'],['#2f7f78','#f3b52c','#fdf3da']]
export const banner=i=>(c,w,h)=>{
 const [cloth,trim,ink]=CLOTH[i],H=h/2,S=H/6
 ;['START','FINISH'].forEach((word,j)=>{
   c.save();c.translate(0,j*H);c.fillStyle=cloth;c.fillRect(0,0,w,H)
   for(let x=0;x<w/S;x++)for(const y of [0,5]){
     c.fillStyle=j?(x+y)%2?'#1c1f24':'#ffffff':trim
     if(j)c.fillRect(x*S,y*S,S,S);else if(x%2)c.fillRect(x*S,y*S,S,S)
   }
   c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font=`900 ${H*.56}px Arial Black,Arial,sans-serif`
   c.save();c.translate(w/2,H*.53);c.transform(1,0,-.16,1,0,0);c.fillText(word,0,0,w*.8);c.restore();c.restore()
 })
}
export const uvOfCover=(i,u,v)=>[(i%2+u)/2,1-((i>>1)+1-v)/2]
