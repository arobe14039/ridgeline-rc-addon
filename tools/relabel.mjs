// Takes real brands off the Kitchen's scans: draws the made-up packaging in
// label-art.js around the same shapes and clears logos off toys, tape and the
// undersides of crockery. Also relabels the coffee cans and the Backyard's
// lubricant can. build-larder.mjs runs it, because the scans come with their
// real labels. Run it again after tools/build-kitchen-props.py too.
//   npm i sharp playwright
//   node tools/relabel.mjs <cache folder>
// Run it from a folder with those packages.
import {createRequire} from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
const from=createRequire(process.cwd()+'/x.js'),sharp=from('sharp'),{chromium}=from('playwright')
const cache=process.argv[2]||'scans',root=new URL('../',import.meta.url),app=new URL('ridgeline/app/',root),file=n=>new URL(n,app).pathname
const {PI,sin,cos,min,max,abs,hypot,atan2,floor,round}=Math,D=PI/180
const pixels=async f=>{const {data,info}=await sharp(f,{limitInputPixels:false}).removeAlpha().raw().toBuffer({resolveWithObject:true});return {data,W:info.width,H:info.height}}
if(!fs.existsSync(cache+'/larder-color.png'))throw Error('Run tools/build-larder.mjs first')
const {data:color,W,H}=await pixels(cache+'/larder-color.png')
const bin=fs.readFileSync(file('scans-larder.bin')),headSize=bin.readUInt32LE(0),head=JSON.parse(bin.subarray(4,4+headSize)),start=4+headSize
let seed=5
const rand=()=>{seed=seed*48271%2147483647;return seed/2147483647}

// ---- What each object gets ---------------------------------------------------------------------
// box: which way the front looks, turn in degrees, and the drawing for each side.
const both={front:'front',back:'front',left:'left',right:'right',top:'top',bottom:'bottom'},one={...both,back:'back'},pack={...both,top:'front',bottom:'front',left:'right'}
const box=(front,sides,more={})=>({front,sides,...more})
const boxes={
 honey:box('+z',one),crackers:box('+z',one),cakemix:box('+z',one),fruitsnacks:box('+z',both),tea:box('+z',both),cocoa:box('+z',both),
 cupcakes:box('+z',one),donutsticks:box('+z',one),raisins:box('+z',one),sugar:box('+x',one,{turn:-2}),gelatin:box('+y',one,{turn:13}),
 cola:box('+z',pack),soda:box('+z',pack),crayons:box('+z',one,{flap:.84})
}
// wrap: from and to are heights as shares of the whole; face is where the front looks.
const wraps={
 soup:{from:.045,to:.955,face:180},tuna:{from:.09,to:.91,face:180},meat:{from:.05,to:.935,face:183},cocoamix:{from:.01,to:.875,face:-90},
 instant:{from:0,to:.8,face:0},sprinkles:{from:.24,to:.64,face:0},sauce:{from:.05,to:.61,face:0},mustard:{from:.06,to:.78,face:154,over:true}
}
const light=(r,g,b)=>.3*r+.59*g+.11*b
// Texels to clear: (position, normal, colour, size of the object).
const under=share=>(p,n,c,s)=>n[1]<-.75&&hypot(p[0]/s[0],p[2]/s[2])<share
const clear={
 plate:[under(.62)],blueplate:[under(.62)],cup:[(p,n)=>n[1]<-.6&&hypot(p[0]+.55,p[2])<.83&&p[1]<.35],tealbowl:[under(.4)],patternbowl:[under(.38)],
 sunbowl:[under(.4)],sprinkles:[under(.7)],
 woodplane:[(p,n,[r,g,b])=>n[1]<-.8&&r-g>12&&r<205&&hypot(p[0],p[2])<1.1],
 mustard:[(p,n,[r,g,b])=>p[1]<4.3&&(!(r-b>95&&g/r>.74&&g/r<.91)||light(r,g,b)<136),4],
 clock:[(p,n)=>n[2]>.7&&abs(p[0])<.62&&p[1]>1.34&&p[1]<1.6],
 redplane:[(p,n,[r,g,b])=>(n[1]>.35&&abs(p[0])>.5||p[2]<-1.8)&&(g>74||b>88||r<180),4],
 tender:[(p,n,[r,g,b],s)=>abs(n[2])>.6&&abs(p[0]+.05)<.36&&p[1]>.62&&p[1]<1.1||n[1]<-.6&&abs(p[0]/s[0])<.72&&light(r,g,b)>48&&max(r,g,b)-min(r,g,b)<45],
 spatula:[(p,n,[r,g])=>r>90&&g<70&&r-g>50&&p[0]<0],
 pencilcase:[(p,n,[r,g,b])=>p[1]>2.2&&abs(p[2])<.24?r-b>25:b-r<48||b-g<28||g>125||r>112]
}
// Undersides with a name on them, made one colour again: the size of the area.
const plainUnder={mug:(p,n)=>n[1]<-.6&&hypot(p[0]+.52,p[2])<.95&&p[1]<.4,ramekin:under(.72),butterdish:under(.5),bus:under(.85),taxi:under(.95),police:under(.95),cargreen:under(.95),carred:under(.95),caryellow:under(.95),wagonred:under(.7),wagonblue:under(.7),engine:(p,n,c,s)=>n[1]<-.75&&abs(p[2]/s[2])<.42}
const paint={ // One flat colour, with the grain of what was there.
 cocoamix:[(p,n)=>n[1]>.6&&p[1]>3.7,[190,190,190]],instant:[(p,n)=>n[1]>.6&&p[1]>4.9,[52,48,46]],
 gaffer:[(p,n)=>hypot(p[0],p[2])<1.25&&(n[0]*p[0]+n[2]*p[2])<.2&&abs(n[1])<.7,[176,140,98]],
 greentape:[(p,n)=>hypot(p[0],p[2])<1.22&&(n[0]*p[0]+n[2]*p[2])<.2&&abs(n[1])<.7,[186,152,110]]
}
// Each side of the cube has one colour; what else shows there is a gap between its pieces.
const cubes=[[[255,205,40],[132,196,60]],[[30,95,195],[52,52,60]],[[235,235,225],[126,196,222]],[[20,130,60],[118,70,160]],[[165,10,15],[214,62,122]],[[255,110,15],[22,150,140]]]
const recolor={
 cube([r,g,b]){const v=max(r,g,b)||1;if(v<95)return [v*.35,v*.35,v*.38];let best=9,to;for(const [a,z] of cubes){const w=max(...a),d=abs(r/v-a[0]/w)+abs(g/v-a[1]/w)+abs(b/v-a[2]/w);if(d<best){best=d;to=[z,v/w]}}return to[0].map(k=>k*min(1.15,to[1]))},
 engine:([r,g,b])=>{const k=min(1,max(0,(g-max(r,b))/70)),v=g/205;return [r+(232*v-r)*k,g+(150*v-g)*k,b+(34*v-b)*k]},
 // What is left on lids: bare metal.
 soup:([r,g,b])=>r-max(g,b)>20?[max(g,b)*1.6+18,max(g,b)*1.6+19,max(g,b)*1.6+18]:[r,g,b],
 // The rest of some packs, in the colours of their new labels.
 cocoamix:([r,g,b])=>{const v=max(.42,light(r,g,b)/200);return [112*v,59*v,33*v]},
 instant:([r,g,b])=>g>r+8&&g>b+4?[g*1.05,g*.38,g*.26]:[r,g,b],
 meat:([r,g,b],p)=>b>r+15?[r+30,r+24,r]:[r,g,b],
 bee:([r,g,b],p)=>b>r+45&&b>110?[r*1.1,min(255,g*1.02),b*.42]:[r,g,b]
}
recolor.tender=recolor.engine
// Flat drawings on one side of a toy: where they go, seen from outside.
const decals=[
 {id:'redplane',art:'wing',look:'+y',x:[-3.83,3.83],y:[-2.35,-.1],when:(p,n)=>n[1]>.35&&abs(p[0])>.45},
 {id:'tender',art:'number',look:'+z',x:[-.33,.23],y:[.58,1.14],when:(p,n)=>n[2]>.6},
 {id:'tender',art:'number',look:'-z',x:[-.33,.23],y:[.58,1.14],when:(p,n)=>n[2]<-.6},
 {id:'engine',art:'smokebox',look:'+x',x:[-.255,.345],y:[.74,1.34],opaque:true,when:(p,n)=>p[0]>1.345&&p[1]>.77},
 {id:'bee',art:'beeside',look:'side',when:(p,n)=>n[2]>.6},
 {id:'bee',art:'beeside',look:'side',when:(p,n)=>n[2]<-.6},
 {id:'bee',art:'beetop',look:'top',when:(p,n)=>n[1]>.3||abs(n[2])<=.6}
]

// ---- Geometry -----------------------------------------------------------------------------------
const sub=(a,b)=>a.map((v,k)=>v-b[k]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}
function shape(id){
 const m=head[id],p=[],uv=[],tri=[]
 for(let i=0;i<m.vertices;i++){p.push([0,1,2].map(k=>bin.readInt16LE(start+m.p+(3*i+k)*2)/32767*m.size[k]));uv.push([bin.readUInt16LE(start+m.u+4*i)/65535*W,bin.readUInt16LE(start+m.u+4*i+2)/65535*H])}
 for(let i=0;i<m.indices;i+=3)tri.push([0,1,2].map(k=>bin.readUInt16LE(start+m.i+2*(i+k))))
 return {p,uv,tri,size:m.size}
}
// The front of the engine is a face. Make it the flat end of a boiler.
{
 const m=head.engine
 for(let i=0;i<m.vertices;i++){
   const at=start+m.p+6*i,[x,y]=[0,1].map(k=>bin.readInt16LE(at+2*k)/32767*m.size[k])
   if(y<.78||x<1.34)continue
   bin.writeInt16LE(round(1.4/m.size[0]*32767),at)
   if(bin.readInt8(start+m.n+3*i)>50)[127,0,0].forEach((v,k)=>bin.writeInt8(v,start+m.n+3*i+k))
 }
}
const names=[...new Set([...Object.keys(boxes),...Object.keys(wraps),...Object.keys(clear),...Object.keys(plainUnder),...Object.keys(paint),...Object.keys(recolor),...decals.map(d=>d.id)])]
const shapes=new Map(names.map(id=>[id,shape(id)])),owner=new Int32Array(W*H).fill(-1),texels=new Map()
// Every pixel an object uses: its place and the way it faces. First the pixels
// inside its triangles, then a rim around them that nobody else needs.
const everyone=Object.keys(head)
for(const rim of [0,1.6])for(const id of everyone){
 const k=everyone.indexOf(id),mine=shapes.has(id),s=shapes.get(id)??shape(id)
 if(!texels.has(id))texels.set(id,[])
 const list=texels.get(id)
 for(const t of s.tri){
   const [A,B,C]=t.map(i=>s.uv[i]),den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1])
   if(abs(den)<1e-9)continue
   const [a,b,c]=t.map(i=>s.p[i]),n=unit(cross(sub(b,a),sub(c,a))),slack=rim?rim/max(1,abs(den)/max(hypot(...sub(A,B)),hypot(...sub(B,C)),hypot(...sub(C,A)))):1e-6
   for(let y=max(0,floor(min(A[1],B[1],C[1])-rim));y<=min(H-1,max(A[1],B[1],C[1])+rim);y++)for(let x=max(0,floor(min(A[0],B[0],C[0])-rim));x<=min(W-1,max(A[0],B[0],C[0])+rim);x++){
     const X=x+.5,Y=y+.5,u=((B[1]-C[1])*(X-C[0])+(C[0]-B[0])*(Y-C[1]))/den,v=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/den,w=1-u-v
     if(min(u,v,w)<-slack||owner[y*W+x]!==-1)continue
     owner[y*W+x]=k
     if(mine)list.push({i:y*W+x,p:[0,1,2].map(j=>u*a[j]+v*b[j]+w*c[j]),n})
   }
 }
}
// ---- Drawings ------------------------------------------------------------------------------------
const axes={'+x':[1,0,0],'-x':[-1,0,0],'+y':[0,1,0],'-y':[0,-1,0],'+z':[0,0,1],'-z':[0,0,-1]}
const turned=(v,a)=>[v[0]*cos(a)+v[2]*sin(a),v[1],v[2]*cos(a)-v[0]*sin(a)]
// Pixels of the atlas for one unit of the object.
const density=id=>{const s=shapes.get(id);let a=0,b=0;for(const t of s.tri){const [A,B,C]=t.map(i=>s.uv[i]),[p,q,r]=t.map(i=>s.p[i]);a+=abs((B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]));b+=hypot(...cross(sub(q,p),sub(r,p)))}return Math.sqrt(a/b)}
const jobs=[],plans=[]
const job=j=>{jobs.push(j);return jobs.length-1}
const extent=(s,v)=>{let a=1e9,b=-1e9;for(const p of s.p){const d=dot(p,v);a=min(a,d);b=max(b,d)}return [a,b]}
for(const [id,{front,sides,turn=0,flap=1}] of Object.entries(boxes)){
 const s=shapes.get(id),f=turned(axes[front],turn*D),u=front[1]==='y'?turned([0,0,-1],turn*D):[0,1,0],r=cross(u,f),neg=v=>v.map(k=>-k),scale=density(id)*1.5
 const looks={front:[f,r,u],back:[neg(f),neg(r),u],right:[r,neg(f),u],left:[neg(r),f,u],top:[u,r,neg(f)],bottom:[neg(u),r,f]}
 const faces=Object.entries(looks).map(([side,[n,right,up]])=>{const X=extent(s,right),Y=extent(s,up);if(flap<1&&(side==='left'||side==='right'))Y[1]*=flap;return {n,right,up,X,Y,job:job({kind:'box',id,face:sides[side],w:X[1]-X[0],h:Y[1]-Y[0],scale})}})
 plans.push({id,put(t,art){let best=faces[0];for(const q of faces)if(dot(q.n,t.n)>dot(best.n,t.n))best=q;return art(best.job,(dot(t.p,best.right)-best.X[0])/(best.X[1]-best.X[0]),1-(dot(t.p,best.up)-best.Y[0])/(best.Y[1]-best.Y[0]))}})
}
for(const [id,{from,to,face,over}] of Object.entries(wraps)){
 const s=shapes.get(id),tall=max(...s.p.map(p=>p[1])),N=360,reach=new Float64Array(N).fill(0),y0=from*tall,y1=to*tall
 // Outline of the middle of the label, seen from above.
 for(const t of texels.get(id))if(t.p[1]>y0+.25*(y1-y0)&&t.p[1]<y1-.25*(y1-y0)&&abs(t.n[1])<.7){const k=floor((atan2(t.p[0],t.p[2])/PI/2+1)%1*N);reach[k]=max(reach[k],hypot(t.p[0],t.p[2]))}
 for(let k=0;k<N;k++)if(!reach[k])reach[k]=reach[(k+N-1)%N]
 const along=[0];for(let k=0;k<N;k++){const a=reach[k],b=reach[(k+1)%N];along.push(along[k]+Math.sqrt(a*a+b*b-2*a*b*cos(2*PI/N)))}
 const at=a=>{const q=((a/PI/2)%1+1)%1*N,k=min(N-1,floor(q));return (along[k]+(along[k+1]-along[k])*(q-k))/along[N]},middle=at(face*D)
 const j=job({kind:'wrap',id,w:along[N],h:y1-y0,scale:density(id)*1.5})
 plans.push({id,over,put(t,art){if(t.p[1]<y0||t.p[1]>y1||abs(t.n[1])>.78||t.n[0]*t.p[0]+t.n[2]*t.p[2]<0)return;return art(j,((at(atan2(t.p[0],t.p[2]))-middle+.5)%1+1)%1,1-(t.p[1]-y0)/(y1-y0))}})
}
// The bee stands askew. Its orange underside tells how much and where.
const beeBody=(()=>{
 const under=texels.get('bee').filter(({n,i})=>n[1]<-.85&&color[i*3]>200&&color[i*3+1]>50&&color[i*3+1]<140&&color[i*3+2]<90);let best={w:9}
 for(let d=-45;d<=45;d++){const a=d*D,f=turned([1,0,0],a),r=turned([0,0,1],a),X=[9,-9],Z=[9,-9];for(const {p} of under){const u=dot(p,f),v=dot(p,r);X[0]=min(X[0],u);X[1]=max(X[1],u);Z[0]=min(Z[0],v);Z[1]=max(Z[1],v)}if(Z[1]-Z[0]<best.w)best={w:Z[1]-Z[0],a,X,Z}}
 return best
})()
console.log('bee',beeBody)
for(const {id,art,look,x,y,when} of decals){
 const s=shapes.get(id),scale=density(id)*2
 if(id==='bee'){
   // Only the wooden body. Wings, wheels and string keep the scan.
   const {a,X,Z}=beeBody,Y=[.62,2.55],f=turned([1,0,0],a),r=turned([0,0,1],a),body=t=>{const u=dot(t.p,f),v=dot(t.p,r);return u>X[0]-.6&&u<X[1]+.45&&v>Z[0]-.1&&v<Z[1]+.1}
   const flat=look==='top',j=job({kind:'decal',id:art,w:X[1]-X[0],h:flat?Z[1]-Z[0]:Y[1]-Y[0],scale})
   plans.push({id,put(t,draw){const n=[dot(t.n,f),t.n[1],dot(t.n,r)];if(!body(t)||!when(t.p,n)||t.p[1]>2.62)return
    const c=get(t.i)
    if(flat&&n[1]<.3)return n[1]>-.7&&(max(...c)>70||dot(t.p,f)<X[1]+.12||t.p[1]>1.5)?(n[0]>0?[246,172,22,1]:[52,30,18,1]):null // nose and tail
    if(!flat&&(c[1]>c[0]+30||c[2]>c[0]+30))return // wheels
    return draw(j,(dot(t.p,f)-X[0])/(X[1]-X[0]),flat?(dot(t.p,r)-Z[0])/(Z[1]-Z[0]):1-(t.p[1]-Y[0])/(Y[1]-Y[0]))}})
   continue
 }
 const n=axes[look],up=look[1]==='y'?[0,0,-1]:[0,1,0],right=cross(up,n),j=job({kind:'decal',id:art,w:x[1]-x[0],h:y[1]-y[0],scale})
 // x runs along the axis itself, so mirror it where "right" points the other way.
 const flip=right.some(v=>v<-.5),U=right.map(abs),V=look[1]==='y'?[0,0,-1]:up
 plans.push({id,over:true,put(t,draw){if(!when(t.p,t.n))return;let u=(dot(t.p,U)-x[0])/(x[1]-x[0]);if(flip)u=1-u;const v=1-(dot(t.p,V)-y[0])/(y[1]-y[0]);if(min(u,v,1-u,1-v)<0)return;return draw(j,u,v)}})
}
const coffee=job({kind:'wrap',id:'coffee',w:9.1,h:3.66,scale:2048/9.1}),oil=job({kind:'badge',id:'lubricant',w:1,h:1,scale:512})
const page=`<!doctype html><style>@font-face{font-family:'Barlow Condensed';font-weight:800;font-style:italic;src:url(/ridgeline/app/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2)}</style><script type="importmap">{"imports":{"three":"/ridgeline/app/node_modules/three/build/three.module.js"}}</script><script type="module">import {drawLabels} from '/tools/label-art.js';window.draw=drawLabels</script>`
const types={js:'text/javascript',html:'text/html',webp:'image/webp',woff2:'font/woff2'}
const server=http.createServer((q,r)=>{if(q.url==='/'){r.setHeader('content-type','text/html');return r.end(page)}fs.readFile(new URL('.'+q.url.split('?')[0],root),(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',types[q.url.split('.').pop()]??'application/octet-stream');r.end(d)})}).listen(0,'127.0.0.1')
await new Promise(r=>server.once('listening',r))
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']}),tab=await browser.newPage();tab.setDefaultTimeout(240000)
tab.on('pageerror',e=>console.error(e))
await tab.goto(`http://127.0.0.1:${server.address().port}/`);await tab.waitForFunction('window.draw')
const drawn=await tab.evaluate(j=>draw(j),jobs);await browser.close();server.close()
const art=await Promise.all(drawn.map(async url=>{const {data,info}=await sharp(Buffer.from(url.slice(22),'base64')).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height}}))
if(process.env.SHEETS)drawn.forEach((u,i)=>fs.writeFileSync(`${process.env.SHEETS}/${jobs[i].id}-${jobs[i].face??''}-${i}.png`,Buffer.from(u.slice(22),'base64')))
const sample=(j,u,v)=>{
 const {data,w,h}=art[j],x=min(w-1,max(0,u*w-.5)),y=min(h-1,max(0,v*h-.5)),x0=floor(x),y0=floor(y),x1=min(w-1,x0+1),y1=min(h-1,y0+1),a=x-x0,b=y-y0,out=[0,0,0,0]
 for(const [X,Y,k] of [[x0,y0,(1-a)*(1-b)],[x1,y0,a*(1-b)],[x0,y1,(1-a)*b],[x1,y1,a*b]]){const q=(Y*w+X)*4,z=data[q+3]/255*k;for(let c=0;c<3;c++)out[c]+=data[q+c]*z;out[3]+=z}
 return out[3]?[out[0]/out[3],out[1]/out[3],out[2]/out[3],out[3]]:null
}
// ---- Onto the scans ------------------------------------------------------------------------------
const get=i=>[color[i*3],color[i*3+1],color[i*3+2]],set=(i,c)=>{for(let k=0;k<3;k++)color[i*3+k]=min(255,max(0,round(c[k])))}
// Fills pixels from what surrounds them, ring by ring, then smooths the result.
function mend(id,test,soft=2){
 const list=texels.get(id),k=everyone.indexOf(id),size=shapes.get(id).size,holes=new Set()
 for(const t of list)if(test(t.p,t.n,get(t.i),size))holes.add(t.i)
 // Soft edges of print belong to it.
 for(let n=0;n<soft;n++)for(const i of [...holes])for(const j of [i-1,i+1,i-W,i+W])if(owner[j]===k)holes.add(j)
 const all=[...holes];let left=new Set(holes)
 while(left.size){
   const done=[]
   for(const i of left){let n=0;const s=[0,0,0];for(const j of [i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1])if(owner[j]===k&&!left.has(j)){n++;for(let c=0;c<3;c++)s[c]+=color[j*3+c]}if(n)done.push([i,s.map(v=>v/n)])}
   if(!done.length)break
   for(const [i,c] of done){set(i,c);left.delete(i)}
 }
 for(let n=0;n<40;n++)for(const i of all){if(left.has(i))continue;const s=[0,0,0];let q=0;for(const j of [i-1,i+1,i-W,i+W])if(owner[j]===k){q++;for(let c=0;c<3;c++)s[c]+=color[j*3+c]}if(q)set(i,s.map(v=>v/q))}
 for(const i of all){const d=rand()*5-2.5;set(i,get(i).map(v=>v+d))}
 return all.length
}
for(const [id,[test,soft]] of Object.entries(clear))console.log('cleared',id,mend(id,test,soft))
for(const [id,test] of Object.entries(plainUnder)){
 const size=shapes.get(id).size,mid=l=>l.sort((a,b)=>a-b)[l.length>>1],all=texels.get(id).filter(t=>test(t.p,t.n,null,size)),level=mid(all.map(t=>t.p[1])),flat=all.filter(t=>abs(t.p[1]-level)<.12),c=[0,1,2].map(k=>mid(flat.map(t=>color[t.i*3+k])))
 // A name is thin print on a light floor. Wide dark patches are tyres.
 const tyre=({i})=>{let n=0,q=0;for(let y=-9;y<=9;y+=3)for(let x=-9;x<=9;x+=3){const j=i+y*W+x;if(owner[j]===owner[i]){n++;q+=max(...get(j))<105}}return q>n*.55}
 const paintable=max(...c)>110?flat.filter(t=>!tyre(t)):flat
 for(const t of paintable){const d=rand()*6-3;set(t.i,c.map(v=>v+d))}
 console.log('plain',id,flat.length,c)
}
// Little stars in place of the printed pattern of the pencil case.
{
 const k=everyone.indexOf('pencilcase'),mine=texels.get('pencilcase').filter(t=>!(t.p[1]>2.1&&abs(t.p[2])<.45)),spots=[],inks=[[246,196,60],[236,240,246],[240,110,84],[90,200,190]]
 for(let n=0;n<4000&&spots.length<90;n++){const i=mine[floor(rand()*mine.length)].i,x=i%W,y=floor(i/W);if(spots.every(q=>hypot(q[0]-x,q[1]-y)>38))spots.push([x,y,8+rand()*9,rand()*7,inks[spots.length%4]])}
 for(const [x,y,r,a,ink] of spots)for(let v=-r-1;v<=r+1;v++)for(let u=-r-1;u<=r+1;u++){
   const i=(y+round(v))*W+x+round(u);if(owner[i]!==k)continue
   const q=((atan2(v,u)+a)/(2*PI/5)%1+1)%1,edge=r*(.45+.55*abs(q*2-1)**1.4),c=min(1,max(0,edge-hypot(u,v)+.5)),was=get(i),shade=light(...was)/85
   set(i,was.map((w,j)=>w+(ink[j]*min(1.1,shade)-w)*c))
 }
}
for(const [id,[test,c]] of Object.entries(paint)){const l=texels.get(id).filter(t=>test(t.p,t.n,shapes.get(id).size));for(const t of l){const d=rand()*12-6;set(t.i,c.map(v=>v+d))}console.log('painted',id,l.length)}
{
 const list=texels.get('cube'),sides=[],kind=c=>{let best=9,at=0;const v=max(...c)||1;cubes.forEach(([a],k)=>{const w=max(...a),d=abs(c[0]/v-a[0]/w)+abs(c[1]/v-a[1]/w)+abs(c[2]/v-a[2]/w);if(d<best){best=d;at=k}});return at}
 for(const t of list){let s=sides.find(s=>dot(s.n,t.n)>.93);if(!s)sides.push(s={n:t.n,count:0,kinds:cubes.map(()=>0)});s.count++;s.kinds[kind(get(t.i))]++}
 const six=sides.sort((a,b)=>b.count-a.count).slice(0,6)
 for(const t of list){const s=six.reduce((a,b)=>dot(b.n,t.n)>dot(a.n,t.n)?b:a);if(kind(get(t.i))!==s.kinds.indexOf(max(...s.kinds)))set(t.i,[70,70,74])}
}
for(const [id,change] of Object.entries(recolor))for(const t of texels.get(id))set(t.i,change(get(t.i),t.p))
for(const {id,over,put} of plans){
 let n=0
 for(const t of texels.get(id)){const c=put(t,sample);if(!c)continue;n++;const was=get(t.i),grain=over?0:rand()*4-2;set(t.i,was.map((w,k)=>w+(c[k]+grain-w)*c[3]))}
 console.log('printed',id,n)
}
// Carry the new colours into the gaps between pieces, which small sizes blend in.
{
 const touched=new Set(names.map(id=>everyone.indexOf(id))),grown=Int32Array.from(owner);let front=[]
 for(let i=0;i<W*H;i++)if(touched.has(owner[i]))front.push(i)
 for(let ring=0;ring<14;ring++){
   const next=[]
   for(const i of front)for(const j of [i-1,i+1,i-W,i+W])if(j>=0&&j<W*H&&grown[j]===-1){grown[j]=grown[i];for(let k=0;k<3;k++)color[j*3+k]=color[i*3+k];next.push(j)}
   front=next
 }
}
await sharp(color,{raw:{width:W,height:H,channels:3}}).webp({quality:84,effort:5}).toFile(file('scan-larder-color.webp'))
fs.writeFileSync(file('scans-larder.bin'),bin)
// ---- Coffee cans: their label is a plain strip of the picture -------------------------------------
{
 const {data,W:w,H:h}=await pixels(fs.readFileSync(file('scan-pantry-color.webp'))),top=57,low=992
 for(let y=top;y<low;y++)for(let x=0;x<w;x++){const c=sample(coffee,(x+.5)/w,(y+.5-top)/(low-top)),d=rand()*4-2;for(let k=0;k<3;k++)data[(y*w+x)*3+k]=min(255,max(0,c[k]+d))}
 await sharp(data,{raw:{width:w,height:h,channels:3}}).webp({quality:86,effort:5}).toFile(file('scan-pantry-color.webp'))
}
// ---- The Backyard's lubricant can: green and orange, with a name of its own -------------------------
{
 const {data,W:w,H:h}=await pixels(fs.readFileSync(file('scan-lubricant-spray.webp')))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*3,[r,g,b]=[data[i],data[i+1],data[i+2]];let c=[r,g,b]
   if(b-max(r,g)>30){const k=min(1,(b-max(r,g))/110),v=b/205;c=[r+(26*v-r)*k,g+(104*v-g)*k,b+(78*v-b)*k]}
   else if(min(r,g)-b>60&&g/r>.7)c=[r*1.02,g*.68,b]
   else if(r-max(g,b)>60)c=[r*.28,r*.3,r*.31]
   const s=sample(oil,(x+.5)/w,(y+.5)/h);if(s)c=c.map((v,k)=>v+(s[k]-v)*s[3])
   for(let k=0;k<3;k++)data[i+k]=min(255,max(0,c[k]))
 }
 await sharp(data,{raw:{width:w,height:h,channels:3}}).webp({quality:88,effort:5}).toFile(file('scan-lubricant-spray.webp'))
}
