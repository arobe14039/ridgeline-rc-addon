// Draws what playthings.js places on the Playroom floor: the blanket fort, the
// parking garage, the marble run, the fire engine, the children's drawings and
// the mobile under the ceiling.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {festoon,halos} from './evening.js'
import {fort,hem,cushions,mat as foam,garage,ramp,columns,lift,lodgers,rails,run,runPosts,chutes,marbleAt,marblesOn,SCREW,drawings,mobile} from './playthings.js'
const {sin,cos,PI,abs,min,max,hypot,atan2,floor}=Math
export function playthings({scene,put,add,box,cylinder,ball,mat,paint,shade,rand,plateText,RoundedBoxGeometry,timber,honey,walnut,larder,
 white,cream,dark,red,blue,yellow,green,steel,wood}){
 const teal=mat(0x2f8a86,{roughness:.6}),coral=mat(0xd9583a,{roughness:.6}),rubber=mat(0x2b2a30,{roughness:.85})
 const glassy=mat(0x24485a,{roughness:.12,metalness:.35}),lamp=color=>mat(color,{emissive:color,emissiveIntensity:1.7})
 const amber=lamp(0xffb84a),sky=lamp(0x4aa8ff)
 const turned=(m,points,x,y,z,n=24,rx=0,ry=0,rz=0)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m,x,y,z,rx,ry,rz)
 // A round stick from one point to another.
 const stick=(m,a,b,r,n=12)=>{
   const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),long=d.length()
   put(new T.CylinderGeometry(r,r,long,n).translate(0,long/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...a),m)
 }
 const star=(c,x,y,r)=>{c.beginPath();for(let k=0;k<10;k++){const a=k*PI/5,q=k%2?r*.46:r;c.lineTo(x+q*sin(a),y-q*cos(a))}c.closePath();c.fill()}
 const wheel=(c,x,y,r,hub)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill();const f=c.fillStyle;c.fillStyle=hub;c.beginPath();c.arc(x,y,r*.45,0,7);c.fill();c.fillStyle=f}
 const truck=(c,x,y,s,body,tire,hub)=>{
   c.fillStyle=body;c.beginPath();c.roundRect(x-s,y-s*.35,s*2,s*.5,s*.1);c.fill();c.beginPath();c.roundRect(x-s*.55,y-s*.8,s*.95,s*.55,s*.12);c.fill()
   c.fillStyle=tire;for(const k of [-.6,.6])wheel(c,x+k*s,y+s*.2,s*.32,hub)
 }

 // ---- The foam mat: tiles that lock together, each with a shape to press out ---------------------
 {
   const {across,along,size}=foam,px=170,tones=['#2f7f83','#d8603d','#e2a636','#33588f','#6f9f77'],pale=['#7fb9b2','#f0a27c','#f6d583','#7f9fcb','#b9d6ae']
   const map=paint(across*px,along*px,(c,w,h)=>{
     const tone=(i,j)=>(i*2+j*3)%5
     for(let j=0;j<along;j++)for(let i=0;i<across;i++){c.fillStyle=tones[tone(i,j)];c.fillRect(i*px,j*px,px,px)}
     // Knobs reach into the neighbor by turns.
     for(let j=0;j<along;j++)for(let i=0;i<across;i++)for(let k=0;k<4;k++){
       const v=(k+.5)/4*px,s=k%2?1:-1,r=px*.075
       if(i){c.fillStyle=tones[tone(s>0?i-1:i,j)];c.beginPath();c.arc(i*px+s*r*.7,j*px+v,r,0,7);c.fill()}
       if(j){c.fillStyle=tones[tone(i,s>0?j-1:j)];c.beginPath();c.arc(i*px+v,j*px+s*r*.7,r,0,7);c.fill()}
     }
     for(let j=0;j<along;j++)for(let i=0;i<across;i++){
       const t=tone(i,j),x=(i+.5)*px,y=(j+.5)*px,kind=(i+j*2)%5
       c.strokeStyle='rgba(30,20,50,.28)';c.lineWidth=7;c.beginPath();c.arc(x,y,px*.31,0,7);c.stroke()
       c.fillStyle=pale[t];c.beginPath();c.arc(x,y,px*.3,0,7);c.fill();c.fillStyle=tones[(t+2)%5]
       if(kind===0)star(c,x,y+4,px*.22)
       else if(kind===1)truck(c,x,y+8,px*.19,tones[(t+1)%5],'#2b2a30',pale[t])
       else if(kind===2){c.beginPath();c.moveTo(x,y-px*.2);c.lineTo(x+px*.19,y+px*.04);c.lineTo(x+px*.08,y+px*.04);c.lineTo(x+px*.08,y+px*.2);c.lineTo(x-px*.08,y+px*.2);c.lineTo(x-px*.08,y+px*.04);c.lineTo(x-px*.19,y+px*.04);c.fill()}
       else if(kind===3)wheel(c,x,y,px*.2,pale[t])
       else{c.font='800 '+px*.42+'px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(1+(i+j)%9,x,y+4)}
     }
     // Pressed foam: a soft dark edge round the whole mat.
     c.strokeStyle='rgba(30,20,50,.3)';c.lineWidth=10;c.strokeRect(5,5,w-10,h-10)
   })
   map.wrapS=map.wrapT=T.ClampToEdgeWrapping
   add(new T.PlaneGeometry(across*size,along*size),mat(0xffffff,{map,roughness:.95}),foam.x,.045,foam.z,-PI/2)
   shade(foam.x,foam.z,across*size+2.4,along*size+2.4,.012)
 }

 // ---- The blanket fort -----------------------------------------------------------------------------
 {
   const {x,z,half,ridge,long}=fort
   const cloth=mat(0xffffff,{side:T.DoubleSide,roughness:.95,map:paint(1024,1024,(c,w,h)=>{
     c.fillStyle='#f0e2c4';c.fillRect(0,0,w,h)
     // Across the sheet: broad stripes, a row of stars, a band at the hem.
     for(let i=0;i<4;i++){c.fillStyle=i%2?'#d9583a':'#2f8a86';c.fillRect(0,h*(.13+i*.2),w,h*.075)}
     for(let i=0;i<4;i++)for(let k=0;k<8;k++){c.fillStyle=['#e0a02e','#33588f','#d9583a','#2f8a86'][(i+k)%4];star(c,(k+.5+(i%2)*.5)%8*w/8,h*(.068+i*.2+(i>2?.02:0)),40)}
     c.fillStyle='#33588f';c.fillRect(0,h*.94,w,h*.06);c.strokeStyle='#f0e2c4';c.lineWidth=5;c.setLineDash([22,14]);c.beginPath();c.moveTo(0,h*.955);c.lineTo(w,h*.955);c.stroke()
   })})
   // Hangs a little between ridge and hem, with folds that grow downwards.
   for(const s of [-1,1]){
     const g=new T.PlaneGeometry(1,1,72,28),p=g.attributes.position,uv=g.attributes.uv
     for(let i=0;i<p.count;i++){
       const v=p.getX(i)+.5,t=.5-p.getY(i),edge=abs(v-.5)*2,fold=t*(.24*sin(v*41+s)+.15*sin(v*23+2*s))*(t<.96?1:.4)
       const out=half*t+fold*.8+.35*sin(PI*t)*-1*.5,y=ridge*(1-t)-.42*sin(PI*t)+fold*.35+.18
       p.setXYZ(i,x+s*out,max(.06,y),z+(v-.5)*(long+.7*t*edge));uv.setXY(i,v*2,1-t)
     }
     if(s>0)g.index.array.reverse()
     g.computeVertexNormals();put(g,cloth)
   }
   // Broomsticks: one along the ridge, two crossed at each end.
   stick(honey,[x,ridge+.02,z-long/2-2.2],[x,ridge+.02,z+long/2+2.2],.3);for(const e of [-1,1])ball(red,x,ridge+.02,z+e*(long/2+2.2),.42)
   for(const e of [-1,1])for(const s of [-1,1]){
     const Z=z+e*(long/2+.5+(s>0?.32:-.32)),k=1.24
     stick(walnut,[x+s*(half-.5),0,Z],[x+s*(half-.5)*(1-k),ridge*k,Z],.27);ball(e*s>0?teal:yellow,x+s*(half-.5)*(1-k),ridge*k,Z,.5)
   }
   for(const e of [-1,1])for(const u of [0,.3,.6])add(new T.TorusGeometry(.62,.16,8,18),cream,x,ridge-.05+u*.5,z+e*(long/2+.5),0,.3*u)
   // Pegs along the ridge.
   for(let i=0;i<9;i++)for(const s of [-1,1])box(honey,x+s*.2,ridge+.12,z+(i-4)*2.5,.16,1.3,.42,.05,0,0,s*.24)
   // Books and tins on the hem.
   hem.forEach(([X,Z,r,h],i)=>{
     const m=[blue,coral,teal,yellow,green][i%5]
     if(h>2){turned(m,[[0,0],[.95,0],[1,.1],[1,h-.1],[.95,h],[0,h]],X,0,Z);turned(cream,[[1.02,h*.3],[1.02,h*.7]],X,0,Z);turned(steel,[[1.03,h-.12],[1.05,h],[.8,h+.04]],X,0,Z);return}
     const n=h>1.6?3:2,each=h/n
     for(let k=0;k<n;k++){const a=(rand()-.5)*.5,c=[coral,blue,yellow,teal,green][(i+k*2)%5],y=each*(k+.5);box(cream,X,y,Z,1.74,each*.7,1.9,.03,0,a);for(const d of [-1,1])box(c,X,y+d*each*.42,Z,1.9,each*.16,2.04,.03,0,a);box(c,X-.93*cos(a),y,Z+.93*sin(a),.12,each*.94,2.04,.04,0,a)}
   })
   for(const [i,[X,Z,r,h]] of cushions.entries()){
     const g=new RoundedBoxGeometry(3.6,h,3.6,9,h*.48),p=g.attributes.position;for(let k=0;k<p.count;k++){const a=p.getX(k)/1.8,b=p.getZ(k)/1.8;p.setY(k,p.getY(k)*(1-.3*max(a*a,b*b))*(1-.22*Math.exp(-(a*a+b*b)*12)))}
     g.computeVertexNormals();add(g,[coral,yellow,teal,blue][i],X,h*.47,Z,0,i*.7);shade(X,Z,5,5,.055)
   }
   // Lights inside and a lantern on the ridge.
   const lights=[];for(let i=0;i<=6;i++)lights.push([x+(i%2?1:-1)*3.4,ridge*.62,z+(i-3)*long/6.6])
   festoon(scene,[lights],{gap:1.9,bulb:.42,glow:1.3,sag:.12})
   stick(dark,[x,ridge,z],[x,ridge-2,z],.05,6);turned(yellow,[[0,2.5],[.3,2.4],[.9,1.9],[.9,1.75],[.2,1.7]],x,ridge-4.3,z);turned(amber,[[.62,0],[.62,1.75]],x,ridge-4.3,z);turned(yellow,[[0,-.25],[.9,-.25],[.9,0],[0,0]],x,ridge-4.3,z)
   halos(scene,[[x,ridge-3.4,z]],{size:7,strength:.22})
   // A board over the north way in, for people who can read.
   const Z=z-long/2-1.7,Y=9.1;box(honey,x,Y,Z,6.6,2.5,.3,.1)
   add(new T.PlaneGeometry(6.2,2.1),plateText('PIT TENT',6.2,2.1,'#2f8a86','#fff1d4','DRIVERS ONLY'),x,Y,Z-.17,0,PI)
   for(const s of [-1,1])stick(cream,[x+s*2.6,Y+1.2,Z],[x+s*.2,ridge+.3,Z],.06,6)
   for(const e of [-1,1])shade(x+e*half,z,3.6,long+3,.05)
 }

 // ---- The parking garage -----------------------------------------------------------------------------
 {
   const {x,z,w,d,h,thick,rail}=garage,deep=mat(0x2b4a78,{roughness:.55})
   const face=(W,D,draw)=>{const map=paint(W*40,Math.round(D*40),c=>{c.scale(40,40);c.fillStyle='#5d6684';c.fillRect(0,0,W,D);draw(c)});map.wrapS=map.wrapT=T.ClampToEdgeWrapping;return mat(0xffffff,{map,roughness:.7})}
   const arrow=(c,X,Y,s,a)=>{c.save();c.translate(X,Y);c.rotate(a);c.scale(s,s);c.beginPath();c.moveTo(0,-1.5);c.lineTo(1,-.2);c.lineTo(.38,-.2);c.lineTo(.38,1.5);c.lineTo(-.38,1.5);c.lineTo(-.38,-.2);c.lineTo(-1,-.2);c.fill();c.restore()}
   // Canvas down is +z.
   const top=face(w,d,c=>{
     c.strokeStyle='#f6efdc';c.lineWidth=.22;for(let i=0;i<4;i++){c.beginPath();c.moveTo(w-.6,d-1-i*4.2);c.lineTo(w-6.4,d-1-i*4.2);c.stroke()}
     c.fillStyle='#f6efdc';c.font='800 1.7px B, sans-serif';c.textAlign='center';for(let i=0;i<3;i++)c.fillText(i+1,w-7.3,d-2.5-i*4.2)
     c.fillStyle='#f0b33a';arrow(c,ramp.x-x+w/2,4,1.2,PI);arrow(c,3,d/2+1,1.2,-PI/2);arrow(c,3,d/2+5,1.2,-PI/2)
     // Hazard band along the way down.
     for(let i=0;i<d/.8;i++){c.fillStyle=i%2?'#23282e':'#f0b33a';c.fillRect(0,i*.8,.8,.8)}
   }),up=face(ramp.w,16,c=>{c.fillStyle='#f0b33a';for(const v of [3,7.4,11.8])arrow(c,ramp.w/2,v,1.1,PI);c.fillStyle='#f6efdc';for(const u of [.12,ramp.w-.34])c.fillRect(u,0,.22,16)})
   add(new T.PlaneGeometry(w,d),top,x,h+.012,z,-PI/2)
   box(deep,x,h-thick/2,z,w+.3,thick-.02,d+.3,.12)
   for(const s of [-1,1])timber(honey,x+s*(w/2-.7),h-thick-.4,z,.9,.8,d-.6,.15)
   const pitch=Math.atan(h/ramp.long),slope=hypot(h,ramp.long),mid=ramp.from-ramp.long/2
   add(new T.PlaneGeometry(ramp.w,slope),up,ramp.x,h/2+.02,mid,-PI/2-pitch);box(deep,ramp.x,h/2-thick/2-.01,mid,ramp.w+.1,thick-.05,slope,.08,-pitch)
   for(const s of [-1,1])box(coral,ramp.x+s*(ramp.w/2+.06),h/2+.06,mid,.24,.5,slope,.08,-pitch)
   for(const [X,Z,r] of columns){turned(yellow,[[0,0],[r+.25,0],[r+.25,.3],[r,.5],[r,h-thick-.9],[r+.2,h-thick-.5],[r+.2,h-thick]],X,0,Z,20);turned(dark,[[r+.02,1.1],[r+.03,1.15],[r+.03,2],[r+.02,2.05]],X,0,Z,20);shade(X,Z,3,3,.03)}
   for(const [X,Z,W,D] of rails){
     const L=max(W,D),n=Math.round(L/2.6)
     for(let i=0;i<=n;i++){const t=(i/n-.5)*(L-.5);box(coral,X+(W>D?t:0),h+rail/2,Z+(W>D?0:t),.34,rail+.1,.34,.06)}
     for(const y of [.42,.92])box(cream,X,h+rail*y,Z,W>D?L:.18,.2,W>D?.18:L,.06)
   }
   shade(x,z,w+4,d+4,.018);shade(ramp.x,ramp.from-3,ramp.w+2,9,.02)
   for(const [i,[X,Z,a]] of lodgers.entries())larder.stand(['taxi','cargreen'][i],X,h+.02,Z,a,[1.75,1.75,1.75])
   // The lift: a tower with an open front and a platform that comes and goes.
   const {x:X,z:Z,half:q,h:H}=lift
   for(const a of [-1,1])for(const b of [-1,1])box(coral,X+a*(q-.3),H/2,Z+b*(q-.3),.6,H,.6,.12)
   box(teal,X,H/2+.2,Z+q-.35,q*2-.8,H-1,.3,.05);for(const s of [-1,1])for(let k=0;k<3;k++)box(k%2?cream:teal,X+s*(q-.3),1.7+k*3.7,Z,.26,2.6,q*2-1,.08)
   for(const y of [.2,H-1.6])box(coral,X,y+.1,Z,q*2,.5,q*2,.1);box(deep,X,H-.3,Z,q*2+1,.6,q*2+1,.2);turned(yellow,[[0,1.5],[.2,1.4],[.26,1.1],[1.8,.1],[1.9,0]],X,H,Z,4,0,PI/4)
   stick(dark,[X-.8,.5,Z+q-.7],[X-.8,H-1.6,Z+q-.7],.08,8);stick(dark,[X+.8,.5,Z+q-.7],[X+.8,H-1.6,Z+q-.7],.08,8)
   const plate=plateText('GARAGE',q*2+3.6,2.1,'#f0b33a','#23282e');box(dark,X,H+2.4,Z,q*2+4,2.5,.4,.12)
   for(const s of [-1,1])add(new T.PlaneGeometry(q*2+3.6,2.1),plate,X,H+2.4,Z+s*.22,0,s>0?0:PI)
   for(const s of [-1,1])stick(dark,[X+s*1.9,H,Z],[X+s*1.9,H+1.4,Z],.14,8)
   for(let i=0;i<4;i++)ball(amber,X-q-.6+i*(2*q+1.2)/3,H+3.8,Z,.24);halos(scene,[[X,H+3.8,Z]],{size:8})
   shade(X,Z,q*2+2.4,q*2+2.4,.025)
 }
 const stage=new T.Group();stage.position.set(lift.x,.6,lift.z)
 for(const [m,...s] of [[yellow,0,0,0,4,.24,4],[steel,0,.18,0,3.4,.1,3.6]]){const o=new T.Mesh(new RoundedBoxGeometry(s[3],s[4],s[5],2,.05),m);o.position.set(s[0],s[1],s[2]);o.castShadow=o.receiveShadow=true;stage.add(o)}
 stage.add(larder.model('carred',new T.Matrix4().makeRotationY(PI).scale(new T.Vector3(1.75,1.75,1.75)).setPosition(0,.24,0)));scene.add(stage)

 // ---- The marble run -------------------------------------------------------------------------------
 const {x:RX,z:RZ}=run,plastics=[red,yellow,green,blue,mat(0xf08a2c,{roughness:.4})].map(m=>{const o=m.clone();o.side=T.DoubleSide;return o})
 {
   turned(honey,[[0,0],[run.r-.1,0],[run.r,.08],[run.r,run.base-.06],[run.r-.12,run.base],[0,run.base]],RX,0,RZ,56);shade(RX,RZ,run.r*2.4,run.r*2.4,.014)
   for(const [x,z,r,h] of runPosts){turned(walnut,[[0,0],[r+.3,0],[r+.3,.5],[r,.8],[r,h],[r+.2,h+.1],[r+.24,h+.5],[0,h+.9]],x,0,z,18)}
   for(const b of [-1,1])for(const y of [6.2,13,run.top-1.6])timber(honey,RX,y,RZ+b*2.6,11.4,.5,.5,.1);for(const a of [-1,1])for(const y of [6.2,13,run.top-1.6])timber(honey,RX+a*5.4,y,RZ,.5,.5,5.6,.1)
   // Open gutters along the way of the marbles.
   const M=10,W=.62
   const gutter=(points,m)=>{
     const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal'),n=points.length*7,pos=[],uv=[],index=[],at=new T.Vector3(),along=new T.Vector3()
     for(let i=0;i<=n;i++){
       curve.getPoint(i/n,at);curve.getTangent(i/n,along);const l=hypot(along.x,along.z)||1,sx=-along.z/l,sz=along.x/l
       for(const [R,flip] of [[W,1],[W+.09,-1]])for(let j=0;j<=M;j++){const a=flip*(j/M-.5)*PI*1.06;pos.push(RX+at.x+sx*sin(a)*R,at.y+.36-cos(a)*R,RZ+at.z+sz*sin(a)*R);uv.push(i/n*4,j/M)}
     }
     const row=2*(M+1);for(let i=0;i<n;i++)for(let j=0;j<row;j++){const a=i*row+j,b=i*row+(j+1)%row;index.push(a,b,a+row,b,b+row,a+row)}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();put(g,m)
   }
   // Cut in five where the color changes: at the end of every round corner.
   let from=0;for(let i=0;i<5;i++){const to=i<4?3+7*(i+1)+3*i:chutes.length-1;gutter(chutes.slice(from,to+1),plastics[i]);from=to}
   // The tube of the lift: rods and hoops.
   for(let k=0;k<3;k++){const a=k*PI*2/3+1;stick(steel,[RX+1.2*cos(a),0,RZ+1.2*sin(a)],[RX+1.2*cos(a),run.top+.6,RZ+1.2*sin(a)],.07,8)}
   for(const y of [2.2,6,10,14,18,run.top+.3])add(new T.TorusGeometry(1.22,.1,8,28),yellow,RX,y,RZ,PI/2)
   turned(red,[[1.35,0],[1.35,.3],[.9,.9],[.2,1.5],[.2,2.6],[0,2.7]],RX,run.top+.5,RZ)
   const flag=new T.BufferGeometry();flag.setAttribute('position',new T.Float32BufferAttribute([0,0,0,2.4,-.6,.2,0,-1.2,0],3));flag.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,.5,0,0],2));flag.computeVertexNormals();add(flag,plastics[1],RX,run.top+4.6,RZ);stick(cream,[RX,run.top+3,RZ],[RX,run.top+4.8,RZ],.08,8)
   turned(plastics[4],[[1.2,.1],[1.5,.5],[1.6,1.1]],RX,run.base,RZ,28)
 }
 const screw=(()=>{
   const pos=[],uv=[],index=[],turns=(run.top-1)/SCREW.pitch,n=Math.round(turns*28)
   for(let i=0;i<=n;i++){const a=i/n*turns*2*PI,y=i/n*(run.top-1);for(const r of [.24,1.02]){pos.push(r*cos(a),y,-r*sin(a));uv.push(r,i/28)}}
   for(let i=0;i<n;i++)index.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
   const o=new T.Mesh(g,plastics[3]),rod=new T.Mesh(new T.CylinderGeometry(.26,.26,run.top-1,14).translate(0,(run.top-1)/2,0),cream)
   o.add(rod);o.position.set(RX,SCREW.low-.42,RZ);o.castShadow=rod.castShadow=true;scene.add(o);return o
 })()
 const beads=new T.InstancedMesh(new T.SphereGeometry(.4,20,14),mat(0xffffff,{metalness:.2,roughness:.08}),marblesOn)
 beads.castShadow=true;beads.frustumCulled=false;scene.add(beads)
 ;[0x35c8ff,0xff5fa2,0x9be564,0xffc21a,0xffffff,0xe0372b,0x8a4fb8,0x3fa6a2,0xf08a2c].forEach((c,i)=>beads.setColorAt(i,new T.Color(c)))

 // ---- The fire engine: a toy of painted wood --------------------------------------------------------
 {
   const X=-85,Z=83,paintRed=mat(0xd23a2c,{roughness:.35}),W=5.6
   box(rubber,X,1.5,Z,12.6,.9,W-1.2,.2)
   // Cab, body and the white band.
   box(paintRed,X+4.7,3.6,Z,4.2,4,W,.7);box(glassy,X+5.05,4.55,Z,3.66,1.5,W+.06,.3);box(paintRed,X+4.2,4.6,Z,.5,1.7,W+.12,.1);box(glassy,X+4.76,4.55,Z,4.2,1.5,W-1.3,.3)
   box(paintRed,X-1.9,3.4,Z,8.8,3.4,W,.4);box(cream,X-1.9,2.5,Z,8.84,.6,W+.08,.05);box(cream,X+4.7,2.5,Z,4.24,.6,W+.08,.2)
   for(const s of [-1,1]){
     for(const [u,w] of [[-4.6,2.2],[-2,2.4],[.7,2.2]]){box(steel,X+u,3.95,Z+s*(W/2+.01),w,1.7,.12,.06);for(let k=0;k<5;k++)box(dark,X+u,3.3+k*.32,Z+s*(W/2+.08),w-.2,.05,.04);box(yellow,X+u,3.18,Z+s*(W/2+.1),.7,.14,.12,.04)}
     for(const u of [-4.2,-2,4.4]){add(new T.LatheGeometry([[0,-.45],[1.1,-.45],[1.22,-.4],[1.25,-.28],[1.25,.28],[1.22,.4],[1.1,.45],[0,.45]].map(p=>new T.Vector2(...p)),40),rubber,X+u,1.25,Z+s*(W/2-.35),PI/2);turned(yellow,[[.8,-.04],[.8,.05],[.76,.09],[.68,.08],[.62,-.02],[.3,.02],[.26,.1],[0,.12]],X+u,1.25,Z+s*(W/2+.1),36,s*PI/2);turned(steel,[[.2,.08],[.19,.2],[.12,.25],[0,.26]],X+u,1.25,Z+s*(W/2+.1),20,s*PI/2)}
     box(steel,X+5.9,4.6,Z+s*(W/2+.35),.2,.9,.5,.08);ball(amber,X+6.82,2.7,Z+s*1.9,.42,.4,1,1);box(steel,X+1.2,1.6,Z+s*(W/2+.02),3.2,.2,.5,.06)
     box(sky,X+5,5.85,Z+s*1.5,.8,.55,1.4,.22)
   }
   box(dark,X+5,5.68,Z,1,.24,W-1,.08);box(steel,X+7,1.5,Z,.6,.8,W+.2,.2);for(const s of [-1,1])box(dark,X+6.5,1.5,Z+s*1.6,.9,.4,.5,.08);for(let k=0;k<3;k++)box(steel,X+6.84,2.45+k*.24,Z,.1,.12,2.6,.03)
   add(new T.PlaneGeometry(1.8,.72),plateText('FIRE 12',1.8,.72,'#d23a2c','#fff1d4'),X+6.83,3.4,Z,0,PI/2)
   // The ladder on its turntable, lifted a little.
   turned(yellow,[[0,0],[1.5,0],[1.5,.4],[1.1,.6],[0,.6]],X-4.2,5.1,Z,28);box(yellow,X-4.2,6,Z,1.6,.9,1.8,.2)
   for(const s of [-1,1])box(cream,X+.4,6.62,Z+s*.75,10.6,.42,.24,.08,0,0,.045);for(let k=0;k<12;k++)add(new T.CylinderGeometry(.11,.11,1.5,8),steel,X-4.5+k*.88,6.41+k*.0396,Z,PI/2)
   box(cream,X+5.6,7.05,Z,1.3,.16,2.1,.05);for(const s of [-1,1])box(cream,X+5.6,7.4,Z+s*1,1.3,.6,.12,.05)
   shade(X,Z,17,8.6,.02)
 }

 // ---- Drawings on the floor --------------------------------------------------------------------------
 {
   // Wax crayon: every line goes over the same way three times, never quite the same.
   const map=paint(1536,768,(c,w,h)=>{
     const S=512,H=384
     for(let k=0;k<6;k++){
       c.save();c.translate(k%3*S,floor(k/3)*H);c.beginPath();c.rect(0,0,S,H);c.clip()
       c.fillStyle=['#fbf3e0','#f6efdf','#fdf6e6'][k%3];c.fillRect(0,0,S,H);c.lineCap=c.lineJoin='round'
       const wax=(color,width,points,close)=>{for(let q=0;q<3;q++){c.globalAlpha=.62;c.strokeStyle=color;c.lineWidth=width*(.7+.3*rand());c.beginPath();points.forEach(([x,y],i)=>{const X=x+(rand()-.5)*7,Y=y+(rand()-.5)*7;i?c.lineTo(X,Y):c.moveTo(X,Y)});if(close)c.closePath();c.stroke()}c.globalAlpha=1}
       const oval=(color,width,x,y,r,s=r)=>wax(color,width,Array.from({length:19},(_,i)=>[x+r*cos(i*PI/9),y+s*sin(i*PI/9)]))
       const fill=(color,x,y,a,b,step=11)=>{const p=[];for(let u=0;u<=a;u+=step)p.push([x+u,y+(p.length%4<2?0:b)],[x+u,y+(p.length%4<2?b:0)]);c.globalAlpha=.55;c.strokeStyle=color;c.lineWidth=step*.85;c.beginPath();p.forEach(([X,Y],i)=>i?c.lineTo(X,Y+(rand()-.5)*6):c.moveTo(X,Y));c.stroke();c.globalAlpha=1}
       const sun=(x,y)=>{oval('#eda51f',12,x,y,30);oval('#f2bf3a',16,x,y,14);for(let i=0;i<9;i++){const a=i*.7;wax('#eda51f',8,[[x+42*cos(a),y+42*sin(a)],[x+64*cos(a),y+64*sin(a)]])}}
       const car=(x,y,s,color,big=1)=>{fill(color,x-70*s,y-34*s,140*s,38*s);wax(color,9,[[x-74*s,y+6*s],[x-74*s,y-34*s],[x-34*s,y-38*s],[x-20*s,y-72*s],[x+30*s,y-72*s],[x+42*s,y-36*s],[x+76*s,y-30*s],[x+76*s,y+6*s]],1);for(const u of [-42,44]){oval('#3a3540',13*s+3,x+u*s,y+12*s,22*s*big);oval('#8a8792',7,x+u*s,y+12*s,7*s)}}
       const ground=(color,y,f=0)=>wax(color,13,Array.from({length:14},(_,i)=>[i*40-4,y+f*sin(i*.6)]))
       if(k===0){sun(430,70);ground('#4f9a4c',318,16);ground('#78b45a',338,14);car(230,276,1.25,'#d8432f',1.5);wax('#6f9fd0',9,[[40,70],[80,46],[120,66],[160,50],[190,78],[40,78]],1)}
       else if(k===1){oval('#e2702a',14,262,196,112);oval('#e2702a',9,262,196,92);wax('#e2702a',14,[[10,312],[180,306],[262,310],[350,306],[505,312]]);car(262,140,.6,'#2f66b8');car(92,286,.7,'#d8a11f');for(const [x,y] of [[60,60],[430,70],[460,190],[80,170]])wax('#d8432f',7,[[x-14,y],[x+14,y],[x,y],[x,y-14],[x,y+14]])}
       else if(k===2){const g='#4f9a4c';fill(g,170,170,170,80);oval(g,12,255,212,98,56);wax(g,16,[[330,180],[370,110],[400,84],[446,92],[442,118],[398,124]]);wax(g,14,[[165,220],[110,250],[50,240]]);for(const x of [205,290])wax(g,20,[[x,250],[x-6,306]]);for(let i=0;i<6;i++)wax('#e2702a',9,[[176+i*30,158-10*sin(i*.6)],[190+i*30,130-14*sin(i*.6)],[204+i*30,156-10*sin(i*.6)]]);oval('#3a3540',7,420,98,4);ground('#b98a4a',322,5);sun(70,66)}
       else if(k===3){for(const [i,q] of ['#d8432f','#e2902a','#f2c63a','#4f9a4c','#2f66b8','#8a4fb8'].entries())wax(q,11,Array.from({length:15},(_,j)=>[300+(180-i*14)*cos(PI-j*PI/14),250-(190-i*14)*sin(j*PI/14)]));fill('#e2b06a',70,190,120,110);wax('#8a5a2c',10,[[66,300],[66,186],[194,186],[194,300]],1);wax('#d8432f',14,[[50,190],[130,112],[210,190]],1);fill('#2f66b8',112,240,34,60);ground('#4f9a4c',312,4);car(360,290,.7,'#2f8a86')}
       else if(k===4){const b='#2f66b8';wax(b,14,[[90,200],[380,186],[440,196],[380,222],[110,226]],1);fill(b,120,192,270,28);wax('#d8432f',16,[[230,196],[180,96],[226,92],[300,194]]);wax('#d8432f',16,[[250,222],[212,300],[252,300],[306,220]]);wax(b,13,[[100,200],[64,146],[104,150],[132,196]]);wax('#3a3540',9,[[452,140],[450,256]]);for(const [x,y] of [[70,70],[410,66],[420,320],[90,320]])wax('#8fb4da',11,[[x-40,y+12],[x-22,y-10],[x+4,y-14],[x+26,y-6],[x+40,y+12]],1);sun(470,60)}
       else{for(const [x,y,n] of [[176,150,2],[256,110,1],[336,180,3]]){fill(['#f2c63a','#b9b6c4','#d08a52'][n-1],x-38,y+60,76,300-y-60);wax('#3a3540',8,[[x-40,300],[x-40,y+56],[x+40,y+56],[x+40,300]],1);c.fillStyle='#3a3540';c.font='800 54px B, sans-serif';c.textAlign='center';c.fillText(n,x,y+118)};car(256,144,.48,'#d8432f');car(176,186,.44,'#2f66b8');car(336,216,.44,'#4f9a4c');wax('#3a3540',7,[[430,300],[430,90]]);for(let i=0;i<4;i++)for(let j=0;j<3;j++)if((i+j)%2){c.fillStyle='#3a3540';c.fillRect(434+i*17,92+j*17,16,16)}wax('#3a3540',6,[[432,90],[502,90],[502,144],[432,144]],1);ground('#8a5a2c',312,3)}
       c.restore()
     }
   })
   const paper=mat(0xffffff,{map,roughness:.95,side:T.DoubleSide})
   for(const [i,[x,z,a,k]] of drawings.entries()){
     const g=new T.PlaneGeometry(8.4,6.3,12,9),p=g.attributes.position,uv=g.attributes.uv,s=i%2?1:-1
     for(let j=0;j<p.count;j++){
       // One corner has curled up.
       const c=max(0,(s*p.getX(j)/4.2+p.getY(j)/3.15)-1.25);p.setZ(j,.03+c*c*1.1)
       uv.setXY(j,(k%3+.003+uv.getX(j)*.994)/3,1-(floor(k/3)+.004+(1-uv.getY(j))*.992)/2)
     }
     g.computeVertexNormals();add(g,paper,x,0,z,-PI/2,a);shade(x,z,9.8,7.8,.016)
   }
 }

 // ---- The mobile ----------------------------------------------------------------------------------------
 const spinner=new T.Group(),hung=[];spinner.position.set(mobile.x,mobile.y,mobile.z);scene.add(spinner)
 {
   const parts=(list,to)=>{const by=new Map();for(const [g,m] of list){if(!by.has(m))by.set(m,[]);by.get(m).push(g.index?g.toNonIndexed():g)}for(const [m,gs] of by){const o=new T.Mesh(mergeGeometries(gs),m);o.castShadow=true;to.add(o)}}
   const cord=(a,b)=>{const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length();return new T.CylinderGeometry(.05,.05,l,5).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...a)}
   const R=mobile.r,frame=[[new T.TorusGeometry(R,.32,8,56).rotateX(PI/2),honey]]
   for(let i=0;i<3;i++)frame.push([cord([R*cos(i*2.094),0,R*sin(i*2.094)],[0,9,0]),cream]);frame.push([cord([0,9,0],[0,32,0]),cream],[new T.SphereGeometry(.7,14,10).translate(0,9,0),red]);parts(frame,spinner)
   const felt=shape=>new T.ExtrudeGeometry(shape,{depth:.5,bevelSize:.22,bevelThickness:.22,bevelSegments:2,curveSegments:14}).translate(0,0,-.25)
   const starShape=new T.Shape(Array.from({length:10},(_,k)=>new T.Vector2((k%2?1.15:2.4)*sin(k*PI/5),(k%2?1.15:2.4)*cos(k*PI/5))))
   const moon=new T.Shape();moon.absarc(0,0,2.4,.7,2*PI-.7,false);moon.absarc(1.5,0,1.7,2*PI-1.15,1.15,true)
   const cloud=new T.Shape();cloud.moveTo(-2.6,-1);cloud.bezierCurveTo(-4,-1,-3.7,1,-2.3,.8);cloud.bezierCurveTo(-2.1,2.5,.4,2.5,.7,1.2);cloud.bezierCurveTo(1.6,2,3,1.2,2.6,.3);cloud.bezierCurveTo(3.7,0,3.4,-1,2.6,-1)
   const planet=[[new T.SphereGeometry(1.7,24,16),teal],[new T.TorusGeometry(2.6,.24,6,36).scale(1,1,.4).rotateX(PI/2-.4),yellow]]
   const rocket=[[new T.LatheGeometry([[0,-1.8],[.9,-1.8],[1.15,-.4],[.95,1],[.5,2.1],[0,2.8]].map(p=>new T.Vector2(...p)),20),cream],[new T.LatheGeometry([[.97,1],[.52,2.14],[0,2.86]].map(p=>new T.Vector2(...p)),20),coral],[new T.SphereGeometry(.42,14,10).translate(0,.4,.86),blue],...[0,1,2].map(i=>[new RoundedBoxGeometry(.2,1.4,1.1,1,.08).translate(0,-1.6,1.2).rotateY(i*2.094),coral]),[new T.ConeGeometry(.55,1.3,14).rotateX(PI).translate(0,-2.5,0),amber]]
   const toys=[[[felt(starShape),yellow]],planet,[[felt(cloud),white]],rocket,[[felt(moon),yellow]],[[new T.SphereGeometry(1.5,24,16),coral],[new T.TorusGeometry(1.5,.2,6,30).rotateX(PI/2),cream]]]
   toys.forEach((toy,i)=>{
     const g=new T.Group(),a=i*PI/3,drop=4.2+(i%3)*1.7;g.position.set(R*cos(a),0,R*sin(a))
     parts([...toy.map(([q,m])=>[q.translate(0,-drop-2.2,0),m]),[cord([0,-drop-1,0],[0,0,0]),cream]],g);spinner.add(g);hung.push(g)
   })
 }
 const at=[0,0,0,0],m4=new T.Matrix4(),q4=new T.Quaternion(),axis=new T.Vector3(.4,0,.9).normalize(),spot=new T.Vector3(),one=new T.Vector3(1,1,1)
 return time=>{
   for(let i=0;i<marblesOn;i++){marbleAt(time,i,at);beads.setMatrixAt(i,m4.compose(spot.set(at[0],at[1],at[2]),q4.setFromAxisAngle(axis,at[3]*2.4),one))}
   beads.instanceMatrix.needsUpdate=true
   screw.rotation.y=-(time*SCREW.speed/SCREW.pitch%1)*2*PI
   // Waits below, goes up with the car, waits above.
   const t=time/14%1,s=x=>{const u=min(1,max(0,x));return u*u*(3-2*u)};stage.position.y=.6+(garage.h-.5)*(s((t-.15)*4)-s((t-.62)*4))
   spinner.rotation.y=time*.13;hung.forEach((g,i)=>{g.rotation.set(.06*sin(time*.8+i),time*(i%2?.35:-.28)+i,.06*cos(time*.7+i*2))})
 }
}
