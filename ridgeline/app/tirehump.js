// The tractor tire dug into the infield of the Backyard's circuit. Its crown is
// the surface in yard.js, and the lugs end on it.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,max,min,hypot,atan2}=Math
const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)}
// A sheet over (i, j), each corner from at(u, v).
function sheet(n,m,at){
 const xyz=[],ix=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   xyz.push(...at(i/n,j/m))
   if(i<n&&j<m){const a=i*(m+1)+j,b=a+m+1;ix.push(a,b,a+1,b,b+1,a+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);return g
}
// r: outer radius, w: width of the tread, sink: how far the hub lies under the
// ground. Drawn from the ground up only.
export function tireHump({mat,r,w,sink}){
 const arc=Math.acos(sink/r)+.16,DEEP=.52,half=w/2
 // Radius of the crown at v across, the same dip as underfoot.
 const crown=v=>r-.02-.3*ease((abs(v)-half+.9)/.9)
 const put=(a,v,R)=>[R*sin(a),R*cos(a),v]
 // From the bead up one sidewall, over the tread and down the other. Ribs run
 // round the sidewall.
 const side=[[half-.55,r*.56],[half-.3,r*.58],[half-.12,r*.62],[half+.12,r*.66],[half+.2,r*.7],[half+.32,r*.715],[half+.34,r*.735],[half+.26,r*.75],[half+.3,r*.8],[half+.36,r*.805],[half+.36,r*.825],[half+.28,r*.835],[half+.16,r*.87],[half-.02,crown(half)-DEEP]]
 const line=[...side,...[.75,.5,.25,0,-.25,-.5,-.75].map(k=>[k*half,crown(k*half)-DEEP]),...side.map(([v,R])=>[-v,R]).reverse()]
 const carcass=sheet(72,line.length-1,(u,t)=>{const [v,R]=line[Math.round(t*(line.length-1))];return put((u*2-1)*arc,v,R)})
 const parts=[carcass],STEP=.235
 // Bars lean forward from the middle to the shoulder, left and right in turn.
 for(let k=-12;k<=12;k++)for(const s of [-1,1]){
   const middle=(k+(s>0?.5:0))*STEP
   if(abs(middle)>arc+.1)continue
   const bar=(e,q)=>{
     // e: 0 to 1 from the middle outward, q: across the bar and down its flanks.
     const v=s*(-.12+e*(half+.3)),a0=middle+.3*e**1.15-.1,wide=(.34+.12*e)/r
     const [side,drop]=[[-1.32,1],[-1.06,.16],[-.9,.02],[0,0],[.9,.02],[1.06,.16],[1.32,1]][q],R=crown(v)
     return [a0+side*wide,v,R-drop*(DEEP+.05)-(e>.93?(e-.93)*3:0)]
   }
   const face=sheet(9,6,(u,t)=>put(...bar(u,Math.round(t*6))))
   parts.push(face)
   for(const e of [0,1]){
     const rim=[0,1,2,3,4,5,6].map(q=>bar(e,q)),g=sheet(6,1,(u,t)=>{const [a,v,R]=rim[Math.round(u*6)];return put(a,v+(t?0:0),t?r*.72+(crown(v)-DEEP-r*.72)*.9:R)})
     parts.push(g)
   }
 }
 const g=mergeGeometries(parts.map(p=>p.toNonIndexed())),p=g.attributes.position
 // Flat facets on the bars' edges, round everywhere else.
 g.computeVertexNormals()
 const smooth=carcass.clone();smooth.computeVertexNormals();const n=smooth.toNonIndexed().attributes.normal;for(let i=0;i<n.count;i++)g.attributes.normal.setXYZ(i,n.getX(i),n.getY(i),n.getZ(i))
 for(let i=n.count;i<p.count;i+=3)if([0,1,2].every(k=>crown(p.getZ(i+k))-hypot(p.getX(i+k),p.getY(i+k))<.1)){
   // Bars on the other half are mirrored, so their corners run the wrong way round.
   if(g.attributes.normal.getX(i)*p.getX(i)+g.attributes.normal.getY(i)*p.getY(i)<0){
     const [x,y,z]=[p.getX(i),p.getY(i),p.getZ(i)];p.setXYZ(i,p.getX(i+1),p.getY(i+1),p.getZ(i+1));p.setXYZ(i+1,x,y,z)
   }
   for(let k=i;k<i+3;k++){
     const x=p.getX(k),y=p.getY(k),z=p.getZ(k),R=hypot(x,y),tilt=(crown(z-.05)-crown(z+.05))/.1,L=hypot(1,tilt)
     g.attributes.normal.setXYZ(k,x/R/L,y/R/L,tilt/L)
   }
 }
 const rgb=new Float32Array(p.count*3),c=new T.Color(),rubber=new T.Color(0x34322f),worn=new T.Color(0x5b564f),soil=new T.Color(0x8a5c38)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),R=hypot(x,y),a=atan2(x,y),low=crown(z)-R
   // Scuffed on top, mud between the bars and where it meets the ground.
   c.copy(rubber).lerp(worn,ease(1-low/.12)*(.75+.2*sin(a*31+z*4)))
   const mud=ease((low-.3)/.25)*(abs(z)<half?.55:.14)+ease(1-(y-sink)/.7)*.6
   c.lerp(soil,min(.85,mud*(.8+.35*sin(a*17+z*5)*sin(z*7-a*9)))).toArray(rgb,i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3))
 const o=new T.Mesh(g,mat(0xffffff,{vertexColors:true,roughness:.86,side:T.DoubleSide}));o.castShadow=o.receiveShadow=true
 return o
}
// A coir mat with a painted border. Read from the lawn.
export function doormat({paint,mat,w,d,rand}){
 const map=paint(1024,Math.round(1024*d/w),(c,W,H)=>{
   c.fillStyle='#a9743f';c.fillRect(0,0,W,H)
   for(let i=0;i<5200;i++){const x=rand()*W,y=rand()*H,a=rand()*7;c.strokeStyle=['#c08d53','#8d5d30','#b98249','#7b4f29'][i%4];c.globalAlpha=.5;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(a)*13,y+sin(a)*13);c.stroke()}
   c.globalAlpha=.9;c.strokeStyle=c.fillStyle='#3a2a22';c.lineWidth=H*.035;c.strokeRect(H*.1,H*.1,W-H*.2,H*.8);c.lineWidth=H*.012;c.strokeRect(H*.15,H*.15,W-H*.3,H*.7)
   c.textAlign='center';c.textBaseline='middle';c.font=`800 ${H*.36}px B, sans-serif`;c.fillText('WIPE YOUR TIRES',W/2,H*.52,W*.68)
   // A tire print at each end.
   for(const x of [W*.095,W*.905])for(let i=0;i<7;i++){c.save();c.translate(x,H*(.23+i*.09));for(const s of [-1,1]){c.beginPath();c.moveTo(0,0);c.lineTo(s*W*.028,-H*.045);c.lineTo(s*W*.028,-H*.005);c.lineTo(0,H*.04);c.fill()}c.restore()}
   // The bristles show through the paint.
   for(let i=0;i<2600;i++){const x=rand()*W,y=rand()*H,a=rand()*7;c.strokeStyle='#a9743f';c.globalAlpha=.45;c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(a)*9,y+sin(a)*9);c.stroke()}
   c.globalAlpha=1
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=8
 return new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-PI/2).rotateY(PI),mat(0xffffff,{map,roughness:1,envMapIntensity:.4}))
}
// The enamel badge on the toolbox: a gear with a tire inside.
export function badge({paint,mat,r}){
 const map=paint(256,256,c=>{
   const ring=(q,color)=>{c.fillStyle=color;c.beginPath();c.arc(128,128,q,0,7);c.fill()}
   ring(127,'#e8d9b4');ring(118,'#b63a26')
   c.fillStyle='#f3e6c6';for(let i=0;i<12;i++){c.save();c.translate(128,118);c.rotate(i*PI/6);c.beginPath();c.moveTo(-10,-50);c.lineTo(-7,-64);c.lineTo(7,-64);c.lineTo(10,-50);c.fill();c.restore()}
   c.beginPath();c.arc(128,118,52,0,7);c.fill();c.fillStyle='#b63a26';c.beginPath();c.arc(128,118,36,0,7);c.fill();c.fillStyle='#f3e6c6';c.beginPath();c.arc(128,118,13,0,7);c.fill()
   for(let i=0;i<5;i++){c.save();c.translate(128,118);c.rotate(i*2*PI/5);c.fillRect(-5,-38,10,30);c.restore()}
   c.fillStyle='#2b2522';c.fillRect(24,164,208,40);c.fillStyle='#f3e6c6';c.textAlign='center';c.textBaseline='middle';c.font='800 32px B, sans-serif';c.fillText('RIDGE TOOLS',128,186,190)
   // Chipped at the rim.
   for(const [a,q] of [[.4,8],[2.2,6],[3.9,10],[5.3,5]]){c.fillStyle='#6b6660';c.beginPath();c.arc(128+cos(a)*124,128+sin(a)*124,q,0,7);c.fill()}
 })
 map.anisotropy=8
 return new T.Mesh(new T.CircleGeometry(r,40),mat(0xffffff,{map,roughness:.38,polygonOffset:true,polygonOffsetFactor:-2}))
}
