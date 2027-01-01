// Kitchen things no scan exists for: waffles, doughnut arches, pencils,
// chopsticks, glazed trays, cloth-bound books and wooden rulers.
import {lighter as T} from './lighter.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {grain} from './surface.js'
const {PI,sin,cos,hypot,min,max,abs,floor,sqrt}=Math
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
export function bakery({add,mat,paint,rand,box,ring,cylinder}){
 // Loose noise with no repeats that show.
 const wob=(a,b)=>.5*sin(a*3.1+b*1.7)+.3*sin(a*7.3-b*4.1+1.3)+.2*sin(a*13.7+b*9.2+.4)
 const speckle=(c,w,h,n,colors,size=2)=>{for(let i=0;i<n;i++){c.fillStyle=colors[floor(rand()*colors.length)];const r=rand()*size+.4;c.beginPath();c.ellipse(rand()*w,rand()*h,r,r*(.5+rand()*.5),rand()*3,0,2*PI);c.fill()}}

 // Fried dough: brown, with the pale ring where it floated on the oil.
 const fried=paint(1024,1024,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h)
   for(const [t,v] of [[0,'#b8702a'],[.18,'#a55f20'],[.34,'#b9752f'],[.44,'#e2b06a'],[.5,'#f0cb8c'],[.56,'#e2b06a'],[.66,'#b9752f'],[.82,'#a55f20'],[1,'#b8702a']])g.addColorStop(t,v)
   c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<220;i++){const x=rand()*w,y=rand()*h,r=24+rand()*90,k=c.createRadialGradient(x,y,0,x,y,r),d=rand()<.5;k.addColorStop(0,d?'#7a3c1026':'#ffdca026');k.addColorStop(1,d?'#7a3c1000':'#ffdca000');c.fillStyle=k;c.fillRect(x-r,y-r,2*r,2*r)}
   speckle(c,w,h,2600,['#7c3f1224','#f7d59a2c','#5c2a0a1c'],5)
 })
 fried.repeat.set(3,1)
 const dough=mat(0xffffff,{map:fried,bumpMap:fried,bumpScale:.05,roughness:.74})

 // ---- Waffles --------------------------------------------------------------------
 // Seen from above: pale walls, browned ridges and darker pockets.
 const R=3.78,CELL=.94
 const crust=paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#d08a3a';c.fillRect(0,0,w,h)
   const k=w/(2*R),at=v=>(v+R)*k
   for(let i=0;i<260;i++){
     const x=rand()*w,y=rand()*h,r=40+rand()*110,g=c.createRadialGradient(x,y,0,x,y,r),dark=rand()<.55
     g.addColorStop(0,dark?`rgba(122,56,12,${.08+rand()*.16})`:`rgba(244,190,96,${.08+rand()*.16})`);g.addColorStop(1,dark?'rgba(122,56,12,0)':'rgba(244,190,96,0)')
     c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
   }
   // The iron touches the ridge tops first, so they brown the most.
   for(let i=-5;i<=5;i++)for(const flip of [0,1]){
     const u=at(i*CELL)
     for(let j=0;j<240;j++){
       const v=rand()*h,l=8+rand()*34,a=.1+rand()*.2
       c.fillStyle=`rgba(${120+rand()*30|0},${54+rand()*22|0},14,${a})`
       flip?c.fillRect(v,u-.12*k+rand()*4,l,.2*k):c.fillRect(u-.12*k+rand()*4,v,.2*k,l)
     }
   }
   const rim=c.createRadialGradient(w/2,h/2,w*.4,w/2,h/2,w*.5)
   rim.addColorStop(0,'#7a380c00');rim.addColorStop(1,'#7a380c88');c.fillStyle=rim;c.fillRect(0,0,w,h)
   speckle(c,w,h,9000,['#8a4a1433','#f6cf8a30','#6a300c30','#ffe3ae2a'],3.4)
   speckle(c,w,h,500,['#5c280a70'],3)
 })
 const batter=mat(0xffffff,{map:crust,bumpMap:crust,bumpScale:.05,roughness:.82})
 const syrup=mat(0x6e2a06,{roughness:.05,transparent:true,opacity:.84}),butter=mat(0xf7d66b,{roughness:.38})
 function waffle(x,y,z,turn){
   const pos=[],uv=[],top=y+1.02,floorY=y+.52,wall=.13,mouth=.055
   const clip=(u,v)=>{const l=hypot(u,v);return l>R?[u*R/l,v*R/l]:[u,v]}
   const sag=(u,v)=>-.1*smooth((hypot(u,v)-R+.5)/.5)+.018*wob(u,v)
   const put=(u,v,h)=>{const [a,b]=clip(u,v);pos.push(a,h+sag(a,b),b);uv.push(.5+a/(2*R),.5-b/(2*R))}
   const quad=(a,b,c,d)=>{for(const p of [a,b,c,a,c,d])put(...p)}
   const pools=[]
   for(let i=-5;i<5;i++)for(let j=-5;j<5;j++){
     const u0=i*CELL,v0=j*CELL,u1=u0+CELL,v1=v0+CELL,near=min(...[[u0,v0],[u1,v0],[u0,v1],[u1,v1]].map(p=>hypot(...p)))
     if(near>=R-.05)continue
     const far=max(...[[u0,v0],[u1,v0],[u0,v1],[u1,v1]].map(p=>hypot(...p)))
     // Cut cells at the edge stay solid.
     if(far>R+.35){quad([u0,v0,top],[u0,v1,top],[u1,v1,top],[u1,v0,top]);continue}
     const m=wall,n=wall+mouth+.06,ring0=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]]
     const inset=(d,h)=>[[u0+d,v0+d,h],[u0+d,v1-d,h],[u1-d,v1-d,h],[u1-d,v0+d,h]]
     const A=ring0.map(p=>[...p,top]),B=inset(m-.03,top),C=inset(m+.03,top-.05),D=inset(n+.04,floorY+.05),E=inset(n+.1,floorY)
     for(const [P,Q] of [[A,B],[B,C],[C,D],[D,E]])for(let k=0;k<4;k++){const l=(k+1)%4;quad(P[k],P[l],Q[l],Q[k])}
     quad(...E)
     const wet=hypot(u0+CELL/2-.5,(v0+CELL/2+.3)*1.25)+.5*wob(i,j)
     if(wet<2.9)pools.push([u0,v0,u1,v1,wet])
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   add(g,batter,x,0,z,0,turn)
   // The side: a baked seam where the two halves of the iron meet.
   const side=new T.CylinderGeometry(1,1,1,72,6,true),P=side.attributes.position,U=side.attributes.uv
   for(let i=0;i<P.count;i++){
     const h=P.getY(i)+.5,a=Math.atan2(P.getZ(i),P.getX(i)),r=R-.02-.42*max(0,1-h/.4)**2+.09*sin(h*PI)-.05*abs(h-.5)+.05*exp2((h-.5)*9)+.012*wob(a*4,h*3)
     P.setXYZ(i,cos(a)*r,y+.05+h*.88,sin(a)*r);U.setXY(i,U.getX(i),.2+.6*h)
   }
   side.computeVertexNormals();add(side,dough,x,0,z,0,turn)
   // Syrup sits level in the pockets and glazes the ridges between them.
   for(const [u0,v0,u1,v1,wet] of pools){
     const d=wall+.03,h=min(top-.05,top-.02-wet*.1)
     add(new T.PlaneGeometry(u1-u0-2*d,v1-v0-2*d).rotateX(-PI/2).translate((u0+u1)/2,h,(v0+v1)/2),syrup,x,0,z,0,turn)
   }
   const shape=new T.CylinderGeometry(1,1,1,72,1),S=shape.attributes.position
   for(let i=0;i<S.count;i++){const a=Math.atan2(S.getZ(i),S.getX(i)),r=hypot(S.getX(i),S.getZ(i))*(1.6+.22*sin(2*a+.6)+.17*sin(3*a+2)+.13*sin(5*a+turn)+.06*sin(9*a));S.setXYZ(i,r*cos(a)+.3,top+.012+S.getY(i)*.03,r*sin(a)*.8)}
   shape.computeVertexNormals();add(shape,syrup,x,0,z,0,turn)
   const pat=new RoundedBoxGeometry(1.36,.36,1.2,4,.09),Q=pat.attributes.position
   for(let i=0;i<Q.count;i++){const h=(Q.getY(i)+.18)/.36;Q.setX(i,Q.getX(i)*(1.12-.14*h));Q.setZ(i,Q.getZ(i)*(1.12-.14*h));Q.setY(i,Q.getY(i)-.04*Q.getX(i))}
   pat.computeVertexNormals();add(pat,butter,x,top+.2,z,0,turn+.5)
   const melt=new T.CylinderGeometry(1,1.06,.04,56),M=melt.attributes.position
   for(let i=0;i<M.count;i++){const a=Math.atan2(M.getZ(i),M.getX(i)),k=.97+.07*sin(3*a+1)+.05*sin(5*a)+.03*sin(8*a+2);M.setX(i,M.getX(i)*k);M.setZ(i,M.getZ(i)*k*.86)}
   melt.computeVertexNormals();add(melt,butter,x,top+.04,z,0,turn+.4)
 }
 function exp2(x){return Math.exp(-x*x)}

 // ---- Doughnut arches ----------------------------------------------------------------
 const icings=[mat(0xf0799f,{roughness:.2}),mat(0x3a1a10,{roughness:.17})],sugars=['#fff3d6','#f7c531','#4fb7a4','#e8423a','#5c8fe0','#ffffff'].map(v=>mat(v,{roughness:.32}))
 const pill=new T.CapsuleGeometry(.046,.2,3,8)
 function doughnut(x,z,i,R0){
   const side=i?-1:1,r0=R0*.156,face=side>0?PI:0,turns=96
   // a: along the arch, b: around the dough.
   const tube=(m,from,to,steps,lift)=>{
     const pos=[],uv=[],idx=[]
     for(let j=0;j<=turns;j++)for(let k=0;k<=steps;k++){
       const a=PI*j/turns,t=k/steps,[lo,hi]=[from(a),to(a)],b=lo+(hi-lo)*t,r=r0+.035*wob(a*3.2+i,b)+lift(a,t)
       pos.push(cos(b)*r,.1+sin(a)*(R0+sin(b)*r),cos(a)*(R0+sin(b)*r));uv.push(j/turns,(b/PI/2)%1.0001)
       if(j&&k){const n=steps+1,p=j*n+k;idx.push(p-n-1,p,p-n,p-n-1,p-1,p)}
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
     add(g,m,x,0,z)
   }
   tube(dough,()=>PI*.5-PI*2,()=>PI*.5,30,()=>0)
   // Icing on one face: thick in the middle, a rounded lip, uneven runs.
   const edge=(a,s)=>1.12+.17*wob(a*4.1+s*9+i*3,s)+.1*wob(a*11+s*5,i)
   tube(icings[i%2],a=>face-edge(a,0),a=>face+edge(a,1),22,(a,t)=>.115*sqrt(max(0,1-abs(2*t-1)**5))-.012)
   for(let j=0;j<230;j++){
     const a=.05+rand()*3.04,b=face+(rand()+rand()-1)*.98,r=r0+.035*wob(a*3.2+i,b)+.13,n=new T.Vector3(cos(b),sin(b)*sin(a),sin(b)*cos(a))
     const g=pill.clone(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),rand()*PI))
     g.applyQuaternion(q);add(g,sugars[floor(rand()*sugars.length)],x+cos(b)*r,.1+sin(a)*(R0+sin(b)*r),z+cos(a)*(R0+sin(b)*r))
   }
 }

 // ---- Pencils ---------------------------------------------------------------------------
 const cedar=paint(256,256,(c,w,h)=>{
   c.fillStyle='#dcab74';c.fillRect(0,0,w,h)
   for(let i=0;i<900;i++){c.fillStyle=rand()<.6?'#a8683420':'#ffe0ae30';c.fillRect(rand()*w,rand()*h,1+rand()*2,20+rand()*90)}
 })
 const wood=mat(0xffffff,{map:cedar,roughness:.8}),lead=mat(0x2c2c30,{roughness:.42,metalness:.3}),rubber=mat(0xdd7f78,{roughness:.92})
 const brass=mat(0xd2b45c,{metalness:.9,roughness:.32})
 const coats=[['#e3a412','#2f5d33'],['#1d4f8f','#e7e2d2'],['#b3241d','#f1dfa6'],['#23262b','#d2b45c']].map(([base,ink])=>mat(0xffffff,{roughness:.24,map:paint(1024,192,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h)
   for(let f=0;f<6;f++){
     const y=h*f/6,g=c.createLinearGradient(0,y,0,y+h/6);g.addColorStop(0,'#fff4');g.addColorStop(.12,'#fff0');g.addColorStop(.88,'#0000');g.addColorStop(1,'#0005')
     c.fillStyle=g;c.fillRect(0,y,w,h/6)
   }
   c.fillStyle=ink;c.textBaseline='middle';c.font='bold 21px Georgia'
   for(const f of [0,3]){c.fillText('Ridgeline  ·  Graphite  2 = HB',560,h*(f+.5)/6);c.fillRect(960,h*f/6,8,h/6);c.fillRect(976,h*f/6,8,h/6)}
   for(let i=0;i<120;i++){c.strokeStyle=rand()<.5?'#fff2':'#0002';c.lineWidth=.8;const x=rand()*w,y=rand()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+20+rand()*50,y+rand()*6-3);c.stroke()}
 })}))
 // Lies along z with its point towards -z, around (x, y).
 function pencil(x,y,r,i){
   const body=new T.CylinderGeometry(r,r,6.1,6,1,true),uv=body.attributes.uv
   for(let k=0;k<uv.count;k++){const u=uv.getX(k),v=uv.getY(k);uv.setXY(k,v,1-u)}
   add(body,coats[i%4],x,y,6.05,PI/2)
   // The sharpener leaves a scalloped edge: it cuts deeper into the corners.
   const tip=new T.CylinderGeometry(r,r*.26,.52,36,5,true),P=tip.attributes.position
   for(let k=0;k<P.count;k++){
     const a=Math.atan2(P.getZ(k),P.getX(k)),t=(P.getY(k)+.26)/.52,flat=cos(PI/6)/cos(((a+PI/6*13)%(PI/3))-PI/6)
     const w=r*(.26+(.74)*t)*(t>.7?min(1.002,.94*flat+.07):.985);P.setX(k,cos(a)*w);P.setZ(k,sin(a)*w)
   }
   tip.computeVertexNormals();add(tip,wood,x,y,2.75,PI/2)
   add(new T.ConeGeometry(r*.27,.17,16),lead,x,y,2.41,-PI/2)
   const band=new T.LatheGeometry([[.97,0],[1.05,.02],[1.05,.07],[.97,.09],[.97,.14],[1.05,.16],[1.05,.2],[.97,.22],[.97,.3],[1.04,.32],[1.04,.36]].map(p=>new T.Vector2(p[0]*r,p[1])),20)
   add(band,brass,x,y,9.08,PI/2)
   add(new T.LatheGeometry([[.96,0],[.98,.2],[.9,.27],[.7,.3],[0,.31]].map(p=>new T.Vector2(p[0]*r,p[1])),20),rubber,x,y,9.42,PI/2)
 }

 // ---- Chopsticks -------------------------------------------------------------------------
 const lacquer=['#8f1712','#1b1614','#c79a5b','#5b2418'].map((base,i)=>mat(0xffffff,{roughness:i===2?.6:.2,map:paint(64,1024,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h)
   if(i===2)for(let j=0;j<500;j++){c.fillStyle=rand()<.5?'#8a5c2828':'#ffe6b030';c.fillRect(rand()*w,rand()*h,1+rand()*2,40+rand()*200)}
   c.fillStyle=i===2?'#7a2016':'#d3ab54'
   for(const y of [118,128,190,196])c.fillRect(0,y,w,y%2?3:5)
   for(let j=0;j<8;j++){c.beginPath();c.arc(j*8+4,160,2.6,0,2*PI);c.fill()}
   if(i!==2)for(let j=0;j<70;j++){c.fillStyle='#ffffff10';c.fillRect(rand()*w,rand()*h,1,10+rand()*60)}
 })}))
 function chopstick(x,z,r,i){
   const g=new T.CylinderGeometry(r*1.04,r*.8,9.6,18,8),uv=g.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setX(k,uv.getX(k)*2)
   add(g,lacquer[(i>>1)%4],x,r,z,i%4<2?PI/2:-PI/2)
 }

 // ---- Glazed trays ------------------------------------------------------------------------
 const stoneware=['#e9e4d6','#4e7f8c','#d9d2bf','#2d4f63'].map((base,i)=>paint(512,512,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h)
   for(let j=0;j<140;j++){const x=rand()*w,y=rand()*h,r=30+rand()*90,g=c.createRadialGradient(x,y,0,x,y,r),d=rand()<.5;g.addColorStop(0,d?'#10202a16':'#ffffff1c');g.addColorStop(1,d?'#10202a00':'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
   speckle(c,w,h,i%2?1500:2600,i%2?['#0c1c2650','#cfe4e633','#0c1c2628']:['#6a4a2c66','#4a34205a','#8a6a4430'],2.1)
 }))
 const glazes=stoneware.map(map=>{map.repeat.set(.16,.16);return mat(0xffffff,{map,roughness:.2})}),clay=grain(mat(0xb98a5e,{roughness:.92}),{scale:3,tone:.2,bump:.01})
 // The glaze wears thin and brown along the rim.
 const rim=mat(0x8a5a34,{roughness:.36})
 function tray(x,z,w,d,y,i){
   const flat=g=>{const {position:P,uv,normal:N}=g.attributes;for(let k=0;k<uv.count;k++)abs(N.getY(k))>.6?uv.setXY(k,P.getX(k)+x,P.getZ(k)+z):uv.setXY(k,P.getX(k)+P.getZ(k),P.getY(k));return g}
   add(new RoundedBoxGeometry(w-.1,.1,d-.1,2,.04),clay,x,y-.185,z)
   add(new RoundedBoxGeometry(w,.15,d,3,.07),rim,x,y-.081,z)
   add(flat(new RoundedBoxGeometry(w-.16,.15,d-.16,3,.07)),glazes[i%4],x,y-.075,z)
 }

 // ---- Books ------------------------------------------------------------------------------
 const linen=['#7d2a22','#23495a','#3d4a34','#b98a35','#2c2c3a'].map(color=>grain(mat(color,{roughness:.86}),{scale:9,tone:.24,bump:.012,gloss:.1}))
 const gilt=mat(0xcfa84e,{metalness:.85,roughness:.36})
 const leaves=mat(0xffffff,{roughness:.9,map:paint(64,256,(c,w,h)=>{
   c.fillStyle='#e9dcbf';c.fillRect(0,0,w,h)
   for(let i=0;i<h;i+=2){c.fillStyle=`rgba(${92+rand()*50|0},${70+rand()*40|0},40,${.12+rand()*.34})`;c.fillRect(0,i,w,1)}
 })})
 function book(x,y,z,w,d,i){
   const cloth=linen[i%5]
   for(let k=0;k<9;k++){const q=(k-4)/4.6,n=.035*(1-q*q)+.006*Math.sin(k*2.6+i),g=new T.BoxGeometry(w-.2-n*2,.0182,d-.2-n*2);add(g,leaves,x+.05-n*.4+.004*Math.sin(k*5+i),y-.117+q*.0866,z)}
   {const m=linen[(i*2+3)%5],W=.17,u=x+w*(.18+.09*Math.sin(i*2.3)),g=new T.BoxGeometry(W,.012,1,2,1,40),P=g.attributes.position,F=z+d/2,way=[[F-.35,y-.112],[F-.1,y-.112],[F+.03,y-.118],[F+.075,y-.15],[F+.1,y-.2],[F+.16,y-.222],[F+.3,y-.223],[F+.46+.05*Math.sin(i*4),y-.222]],C=new T.CatmullRomCurve3(way.map(([b,a])=>new T.Vector3(0,a,b)))
    for(let k=0;k<P.count;k++){const v=P.getZ(k)+.5,o=P.getY(k),c=C.getPoint(v),n=C.getTangent(v);P.setXYZ(k,u+P.getX(k)+(v>.6?.12*(v-.6)*Math.sin(i*3+1):0),c.y+o*Math.max(.3,Math.abs(n.z)),c.z+(v>.98&&Math.abs(P.getX(k))<.01?-.07:0)-o*n.y)}g.computeVertexNormals();add(g,m,0,0,0)}
   for(const dy of [-.215,-.02])box(cloth,x,y+dy,z,w,.04,d,.019)
   // A rounded spine with raised bands.
   add(new T.CylinderGeometry(.118,.118,d,14,1,false,PI,PI),cloth,x-w/2+.03,y-.1175,z,PI/2)
   for(let k=0;k<4;k++){
     const v=z+(k-1.5)*d*.22
     add(new T.TorusGeometry(.122,.013,6,14,PI),gilt,x-w/2+.03,y-.1175,v,0,0,PI/2)
   }
   for(const e of [.2,.27]){
     const a=w/2-e,b=d/2-e,t=e<.25?.03:.012
     for(const s of [-1,1]){box(gilt,x+s*a,y+.001,z,t,.003,2*b+t);box(gilt,x,y+.001,z+s*b,2*a+t,.003,t)}
   }
 }

 // ---- Rulers -----------------------------------------------------------------------------
 const scale=mat(0xffffff,{roughness:.42,map:paint(128,1536,(c,w,h)=>{
   c.fillStyle='#e6bd76';c.fillRect(0,0,w,h)
   for(let i=0;i<1500;i++){c.fillStyle=rand()<.6?'#9a642c1c':'#fff0c824';c.fillRect(rand()*w,rand()*h,1+rand()*2,30+rand()*180)}
   c.fillStyle='#2a1c10';c.textAlign='center'
   const cm=h/21
   for(let i=0;i<=210;i++)c.fillRect(0,i*cm/10,i%10?i%5?17:25:36,1.6)
   c.font='bold 30px Georgia'
   for(let i=1;i<21;i++)c.fillText(21-i,58,i*cm+10)
   c.fillStyle='#b98d3c';c.fillRect(w-7,0,7,h)
 })})
 function ruler(x,z,h,w=.86,d=.16,turn=0){
   const g=new T.BoxGeometry(w,h,d);add(g,scale,x,h/2,z,0,turn)
 }
 return {waffle,doughnut,pencil,chopstick,tray,book,ruler,linen}
}
