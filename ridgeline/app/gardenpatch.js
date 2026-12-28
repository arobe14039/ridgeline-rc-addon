// The second road of Backyard Supercross: a muddy path between the raised beds of a
// vegetable patch, inside the Compost Berm. Beds, carrots, cabbages, beans on canes
// and a scarecrow that turns in the wind. The way itself comes from gardenprix.js.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {abs,min,max,sin,cos,PI,floor,hypot,atan2,sqrt}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const V=T.Vector3
// Several parts, each in one color or toned point by point, as one shape.
function tinted(parts){
 const c=new T.Color(),v=new V()
 return mergeGeometries(parts.map(([g,color])=>{
   g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv')
   const p=g.attributes.position,rgb=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++)c.set(typeof color==='function'?color(v.fromBufferAttribute(p,i)):color).toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 }))
}
// A leaf that grows out from the origin along +x: `wide(t)` half its width, `rise(t)`
// its height, `cup` how far the edges come up, `wave` how crinkled they are.
function leaf(long,wide,rise,{cup=0,wave=0,rows=10,cols=6}={}){
 const g=new T.PlaneGeometry(1,1,rows,cols),P=g.attributes.position
 for(let i=0;i<P.count;i++){
   const t=P.getX(i)+.5,u=P.getY(i)*2,w=wide(t)
   P.setXYZ(i,t*long,rise(t)+cup*u*u*w+wave*sin(t*17+u*2.4)*abs(u)**2*w,u*w)
 }
 g.computeVertexNormals();return g
}
const mixed=(a,b)=>{const p=new T.Color(a),q=new T.Color(b),c=new T.Color();return k=>c.copy(p).lerp(q,clamp(k))}

export function vegpatch({kit,scene,layout,terrain,moving}){
 const {rand,paint,mat,put,add,box,rod,cylinder,tube,wooden,claim,free,many,show}=kit,{level,near}=layout
 const cut=layout.cuts[0],list=cut.path,own=(p,o,h=0)=>level(p,o,0,true)+h,o=new T.Object3D()
 o.rotation.order='YXZ'
 for(let i=20;i<list.length-8;i+=5)claim(list[i].x,list[i].z,4.6)
 // ---- The path: wet earth with two deep tracks --------------------------------------------------
 const lap=layout.path.filter(p=>p.distance>cut.from-34&&p.distance<cut.to+34)
 const beyond=(x,z)=>{let best=1e9,out=9;for(const q of lap){const d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;const off=(z-q.z)*q.dx-(x-q.x)*q.dz;out=off>0?off-q.half:-off-q.half}}return out}
 const [a,b]=[max(2,cut.free[0]-14),min(list.length-3,cut.free[1]+14)]
 {
   const cols=36,pos=[],uv=[],col=[],idx=[],c=new T.Color(),wet=new T.Color(0x3a2417),mud=new T.Color(0x5e3d27),dry=new T.Color(0x86603c)
   for(let i=a;i<=b;i++){
     const p=list[i]
     for(let k=0;k<=cols;k++){
       const off=-p.left+k/cols*(p.left+p.right),x=p.x-p.dz*off,z=p.z+p.dx*off,out=beyond(x,z),track=Math.exp(-(((abs(off)-1.25)/.62)**2))
       // Below the road of the lap where the two overlap: it ends at the chalk.
       pos.push(x,own(p,off,out<-.2?-.14:out<.5?.02:.05+.05*sin(p.s*1.7+off*2)*(1-track)-.17*track+.12*Math.exp(-(((abs(off)-2.2)/.4)**2))+.07*Math.exp(-((off/.5)**2))),z);uv.push(off/9,p.s/9)
       c.copy(mud).lerp(dry,.5*ease((abs(off)-2.4)/1.4)+.18*sin(p.s*.8+off)).lerp(wet,track*.85);col.push(c.r,c.g,c.b)
     }
     if(i>a){const r=(i-a-1)*(cols+1);for(let k=0;k<cols;k++){const q=r+k;idx.push(q,q+1,q+cols+2,q,q+cols+2,q+cols+1)}}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals()
   const m=kit.soil();m.roughness=.62;show(g,m,{cut:false})
 }
 // ---- Edges: two boards on top of one another, held by pegs -------------------------------------------
 const board=[0xa87443,0x8f6238,0xb98350].map(c=>wooden(c,.8)),post=wooden(0x6f4b2c,.85),stood=[]
 const stake=(p,s,wall,h=1.75)=>{const x=p.x-p.dz*s*(wall+.36),z=p.z+p.dx*s*(wall+.36);if(stood.some(q=>hypot(q[0]-x,q[1]-z)<1.7))return [x,z];stood.push([x,z]);const y=own(p,s*wall);box(post,x,y+h/2-.4,z,.62,h+.8,.62,.09,0,atan2(-p.dx,-p.dz));return [x,z]}
 for(const s of [-1,1])for(const [i,j] of layout.closed(list,s,.35)){
   const wall=p=>s>0?p.right:p.left;if(j-i<4)continue
   // Boards as long as three car lengths, sawn to follow the bend.
   for(let k=i;k<j;k+=7){
     const p=list[k],q=list[min(j,k+7)],e=[p,q].map(p=>[p.x-p.dz*s*(wall(p)+.22),own(p,s*wall(p)),p.z+p.dx*s*(wall(p)+.22)]),long=hypot(e[1][0]-e[0][0],e[1][2]-e[0][2])
     for(const h of [0,1])box(board[(k+h)%3],(e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2+.33+h*.68,(e[0][2]+e[1][2])/2,.36,.64,long+.1,.07,-atan2(e[1][1]-e[0][1],long)*-1,atan2(e[1][0]-e[0][0],e[1][2]-e[0][2]))
     stake(p,s,wall(p))
   }
   stake(list[j],s,wall(list[j]))
 }
 // A thick post where the barrier of the lap ends, with a flag of tape.
 const ends=[]
 for(const s of [-1,1])for(const [i,j] of layout.closed(layout.path,s,.4))for(const [k,on] of [[i,i>0],[j,j<layout.path.length-1]])if(on){
   const p=layout.path[k],wall=s>0?p.right:p.left,x=p.x-p.dz*s*(wall+.5),z=p.z+p.dx*s*(wall+.5),y=level(p,s*wall);cylinder(post,x,y+.9,z,.62,2.6,18);cylinder(mat(0xe06a24,{roughness:.5}),x,y+1.75,z,.66,.42,18);ends.push([x,y,z,atan2(-p.dx,-p.dz)])
 }
 // A lightning bolt between the two roads, as on the other tracks: worth it with a boost.
 {
   const [x,y,z,turn]=ends.find(e=>beyond(e[0],e[2])<9)??ends[0],a=turn-.35,face=mat(0xffffff,{roughness:.55,map:paint(256,256,c=>{c.fillStyle='#f2b233';c.fillRect(0,0,256,256);c.strokeStyle='#1f2226';c.lineWidth=16;c.strokeRect(12,12,232,232);c.fillStyle='#1f2226';c.beginPath();for(const [x,y] of [[150,34],[72,142],[122,142],[104,222],[186,108],[136,108]])c.lineTo(x,y);c.fill()})})
   cylinder(post,x,y+3.2,z,.17,3.2,12);box(board[0],x,y+5.6,z,2.7,2.7,.22,.08,0,a);add(new T.PlaneGeometry(2.4,2.4),face,x+.125*sin(a),y+5.6,z+.125*cos(a),0,a)
 }
 // ---- Vegetables ----------------------------------------------------------------------------------------
 const plant=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
 // Cabbage: round leaves in rings, the inner ones closing over the heart.
 const cabbage=(()=>{
   const parts=[],outer=mixed('#d5e2a2','#4d8a3c'),inner=mixed('#eef0bc','#8fbb5c')
   for(const [n,long,wide,lift,tone,turn] of [[6,3.4,2.1,1.1,outer,0],[6,2.75,1.95,2.15,outer,.5],[5,1.95,1.6,2.75,inner,.1]])for(let i=0;i<n;i++){
     const g=leaf(long,t=>wide*sqrt(max(0,sin(PI*clamp(.05+t*.93)**.8))),t=>.12+lift*t**1.7,{cup:.2,wave:.07,rows:9,cols:8})
     g.rotateY(turn+i*2*PI/n+(rand()-.5)*.25);const tilt=rand()*.12
     // A pale rib up the middle, darker towards the rim.
     parts.push([g,v=>{const r=hypot(v.x,v.z)/long,a=((atan2(-v.z,v.x)-turn+tilt)%(2*PI/n)+2*PI/n)%(2*PI/n),m=min(a,2*PI/n-a)*r;return tone(m<.05?.1:.25+.75*r)}])
   }
   parts.push([new T.SphereGeometry(1.6,26,16).scale(1,.95,1).translate(0,1.7,0),v=>inner(.42-.34*abs(sin(atan2(v.z,v.x)*2.5+v.y*1.3))**9+.12*v.y)])
   return tinted(parts)
 })()
 // Carrot: broad shoulders that push out of the soil and a feathery top.
 const carrot=(()=>{
   const parts=[[new T.LatheGeometry([[0,1.42],[.3,1.4],[.72,1.3],[1.02,1.08],[1.12,.8],[1.1,.4],[.98,-.6]].map(p=>new T.Vector2(...p)),26),v=>v.y>1.28?'#7d8b35':sin(v.y*15)>.86?'#d9661c':'#ef7d26']],tip=mixed('#8fae45','#3f7f33')
   for(let i=0;i<9;i++){
     const a=i*2.4,lean=.25+.5*((i*.37)%1),tall=4.6+((i*.61)%1)*1.8,at=t=>[cos(a)*(.25+lean*tall*.55*t*t),1.3+tall*t*(1-.16*t*lean),sin(a)*(.25+lean*tall*.55*t*t)]
     parts.push([new T.TubeGeometry(new T.CatmullRomCurve3([0,.35,.7,1].map(t=>new V(...at(t)))),5,.085,4),'#7fa043'])
     // Leaflets in pairs, shorter to the tip.
     for(let k=2;k<10;k++)for(const s of [-1,1]){const t=k/10+.05,[x,y,z]=at(t),l=1.35*(1.15-t)+.25,g=leaf(l,u=>.26*l*sin(PI*clamp(.1+u*.88))*(.72+.28*cos(u*19)),u=>.35*l*u-.5*l*u*u,{cols:2,rows:3});g.rotateY(-a+s*1.05).translate(x,y,z);parts.push([g,v=>tip((v.y-1.6)/tall+.15*s)])}
   }
   return tinted(parts)
 })()
 // Red lettuce, frilled at the rim.
 const lettuce=(()=>{
   const parts=[],tone=mixed('#9cc254','#8a2f46')
   for(const [n,long,wide,lift,turn] of [[8,2.7,1.15,1,.2],[7,2.1,1.1,1.9,.6],[5,1.4,.9,2.3,0]])for(let i=0;i<n;i++){
     const g=leaf(long,t=>wide*(.25+.75*t**.8)*sqrt(max(0,1-t**7)),t=>.15+lift*t**.8,{cup:.16,wave:.22,rows:9,cols:10});g.rotateY(turn+i*2*PI/n);parts.push([g,v=>tone((hypot(v.x,v.z)/long-.45)*1.7)])
   }
   return tinted(parts)
 })()
 const beds=[]
 // Rows inside the patch, from the path to the far side: [z, first x, last x, what, apart, size].
 const rows=[[-66.6,-82,-50,'carrot',3.6,1.05],[-61.4,-82,-48,'cabbage',6.6,.95],[-55,-77,-57,'lettuce',5.2,1.05],[-49.6,-78,-50,'carrot',3.8,.95]],spots={carrot:[],cabbage:[],lettuce:[]}
 const earth=mat(0x4c3020,{roughness:1}),ridge=[]
 for(const [z0,x0,x1,kind,gap,size] of rows){
   let run=[]
   const close=()=>{if(run.length>2)ridge.push(run);run=[]}
   for(let x=x0,i=0;x<=x1;x+=gap,i++){
     const z=z0+.35*sin(x*.6),room=free(x,z,false)
     if(room<(kind==='carrot'?.7:1.9)*size){close();continue}
     const y=terrain(x,z);run.push([x,y+.1,z])
     o.position.set(x,y+.42,z);o.rotation.set(.12*sin(i*3),i*2.1,.1*sin(i*5));o.scale.setScalar(size*(.88+.24*((i*.61)%1)));o.updateMatrix();spots[kind].push(o.matrix.clone());beds.push([x,z,(kind==='carrot'?1.6:3)*size])
   }
   close()
 }
 // Each row stands on a ridge of raked earth.
 for(const run of ridge){const g=new T.TubeGeometry(new T.CatmullRomCurve3([[run[0][0]-2,run[0][1]-.6,run[0][2]],...run,[run.at(-1)[0]+2,run.at(-1)[1]-.6,run.at(-1)[2]]].map(p=>new V(...p))),run.length*8,1.5,12),P=g.attributes.position,q=new V();for(let i=0;i<P.count;i++){q.fromBufferAttribute(P,i);P.setY(i,q.y+.14*sin(q.x*2.3+q.z*3)+.1*sin(q.x*5.1))}g.scale(1,1,1);g.computeVertexNormals();put(g,earth)}
 for(const [x,z,r] of beds)claim(x,z,r)
 const all={cell:400}
 const grown=[...many(carrot,plant,spots.carrot,all),...many(cabbage,plant,spots.cabbage,all),...many(lettuce,plant,spots.lettuce,all)]
 // ---- Beans on canes: an arch over the way in ---------------------------------------------------------------
 const cane=[0xc9a45c,0xb58d49].map(c=>mat(c,{roughness:.62})),twine=mat(0xe2d2a8,{roughness:.9}),HIGH=11.5
 {
   const leaves=[],bloom=[],at=[61,68,75].map(i=>list[i]),ridgeAt=p=>own(p,0)+HIGH
   const tops=at.map(p=>[p.x,ridgeAt(p),p.z])
   for(const [k,p] of at.entries())for(const s of [-1,1]){
     const w=(s>0?p.right:p.left)+1.5,x=p.x-p.dz*s*w,z=p.z+p.dx*s*w,foot=terrain(x,z)-.6,over=[p.x+p.dz*s*1.5,ridgeAt(p)+1.9,p.z-p.dx*s*1.5]
     rod(cane[(k+(s>0))%2],[x,foot,z],over,.24,.18,10);claim(x,z,1)
     for(const t of [.3,.52,.7])add(new T.TorusGeometry(.22,.05,5,12).rotateX(PI/2),cane[1],x+(over[0]-x)*t,foot+(over[1]-foot)*t,z+(over[2]-z)*t)
     add(new T.TorusGeometry(.42,.12,6,14),twine,p.x,ridgeAt(p)+.1,p.z,0,atan2(-p.dx,-p.dz))
     // The bean winds up its cane.
     const N=46,line=[]
     for(let i=0;i<=N;i++){
       const t=i/N*.93,a=i*.62+k*2,c=[x+(over[0]-x)*t,foot+.6+(over[1]-foot-.6)*t,z+(over[2]-z)*t],r=.36;line.push([c[0]+cos(a)*r,c[1],c[2]+sin(a)*r])
       if(i<5)continue
       for(let j=0;j<2;j++){const b=a+j*2.6+rand(),q=.55+rand()*.7;o.position.set(c[0]+cos(b)*q,c[1]+rand()*.5,c[2]+sin(b)*q);o.rotation.set(0,-b,-.25-rand()*.6);o.scale.setScalar(.75+rand()*.6);o.updateMatrix();leaves.push(o.matrix.clone())}
       if(i%5===k){const b=a+1.2;o.position.set(c[0]+cos(b)*.9,c[1],c[2]+sin(b)*.9);o.rotation.set(0,b,0);o.scale.setScalar(.8+rand()*.4);o.updateMatrix();bloom.push(o.matrix.clone())}
     }
     tube(mat(0x5d8a3a,{roughness:.8}),line,.07,150,5)
   }
   rod(cane[0],[tops[0][0]*1.12-tops[1][0]*.12,tops[0][1]+.25,tops[0][2]*1.12-tops[1][2]*.12],[tops[2][0]*1.12-tops[1][0]*.12,tops[2][1]+.25,tops[2][2]*1.12-tops[1][2]*.12],.22,.18,10)
   const bean=mixed('#8dbb52','#3e7a35')
   grown.push(...many(tinted([0,1.05,-1.05].map(a=>[leaf(1.25,t=>.46*sin(PI*clamp(t)**.7),t=>.28*t-.45*t*t,{cup:.25,rows:4,cols:2}).rotateY(a),v=>bean(1.1-hypot(v.x,v.z)*.7)])),plant,leaves,all))
   grown.push(...many(tinted([...[0,1,2].map(i=>[new T.SphereGeometry(.2,8,6).scale(1,1.15,.7).translate(0,-.3*i,0),i%2?'#d8332c':'#ef5140']),[new T.CylinderGeometry(.03,.03,1,5).translate(0,-.2,0),'#5d8a3a']]),plant,bloom,{cast:false,cell:400}))
   // The sign: a slate on twine, chalked by hand.
   const p=at[0],turn=atan2(-p.dx,-p.dz),y=ridgeAt(p)-2.6,x=p.x-p.dx*2.1,z=p.z-p.dz*2.1
   const slate=mat(0xffffff,{roughness:.8,map:paint(768,256,(c,w,h)=>{
     c.fillStyle='#2b3338';c.fillRect(0,0,w,h);for(let i=0;i<40;i++){c.fillStyle='#ffffff08';c.beginPath();c.ellipse(rand()*w,rand()*h,60+rand()*120,8+rand()*16,-.2,0,7);c.fill()}
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f7f0dc';c.font='italic 800 132px B, sans-serif';c.fillText('VEG PATCH',w/2+46,h/2+6,w-190)
     c.save();c.translate(86,132);c.rotate(.5);c.fillStyle='#f08a35';c.beginPath();c.moveTo(-24,-30);c.quadraticCurveTo(0,-48,24,-30);c.quadraticCurveTo(20,30,0,84);c.quadraticCurveTo(-20,30,-24,-30);c.fill();c.strokeStyle='#8fbf55';c.lineWidth=11;c.lineCap='round';for(const u of [-26,0,26]){c.beginPath();c.moveTo(0,-38);c.quadraticCurveTo(u*.4,-62,u,-84);c.stroke()}c.restore()
   })})
   box(board[1],x,y,z,7.6,2.9,.34,.12,0,turn);for(const s of [0,PI])add(new T.PlaneGeometry(7,2.35),slate,x+sin(turn+s)*.18,y,z+cos(turn+s)*.18,0,turn+s)
   for(const s of [-1,1]){const X=x+cos(turn)*s*3,Z=z-sin(turn)*s*3;rod(twine,[X,y+1.4,Z],[p.x,ridgeAt(p)+.2,p.z],.07,.07,6)}
 }
 // Packets of seed on sticks at the ends of the rows.
 {
   const packet=(ground,draw)=>mat(0xffffff,{roughness:.55,map:paint(192,256,(c,w,h)=>{c.fillStyle='#fbf1da';c.fillRect(0,0,w,h);c.fillStyle=ground;c.fillRect(10,10,w-20,56);c.fillRect(10,h-34,w-20,24);draw(c)})})
   const packs=[packet('#d9622b',c=>{c.fillStyle='#ef7d26';c.beginPath();c.moveTo(62,104);c.quadraticCurveTo(96,86,130,104);c.quadraticCurveTo(122,170,96,212);c.quadraticCurveTo(70,170,62,104);c.fill();c.strokeStyle='#4f8a38';c.lineWidth=9;for(const u of [-20,0,20]){c.beginPath();c.moveTo(96,98);c.lineTo(96+u,72);c.stroke()}}),
     packet('#3f7f45',c=>{for(const [r,f] of [[56,'#4d8a3c'],[42,'#7fb055'],[25,'#cfe09a']]){c.fillStyle=f;c.beginPath();for(let i=0;i<=40;i++){const a=i/40*2*PI,q=r*(1+.07*sin(a*8));c.lineTo(96+cos(a)*q,146+sin(a)*q)}c.fill()}})]
   for(const [z,x,k] of [[-66.6,-46,0],[-61.4,-43.5,1]]){const y=terrain(x,z);rod(cane[1],[x,y-.5,z],[x,y+4.6,z],.16,.14,8);box(mat(0xfbf1da,{roughness:.6}),x,y+4.6,z,2.5,3.3,.12,.04,0,-2.7);add(new T.PlaneGeometry(2.4,3.2),packs[k],x+sin(-2.7)*.075,y+4.6,z+cos(-2.7)*.075,0,-2.7);add(new T.PlaneGeometry(2.4,3.2),packs[k],x-sin(-2.7)*.075,y+4.6,z-cos(-2.7)*.075,0,-2.7+PI);claim(x,z,1.4)}
 }
 // ---- The scarecrow: old shirt, sack and straw hat on two sticks. It swings round in the wind ----------------
 {
   const X=-73.5,Z=-64,SIZE=.62,y=terrain(X,Z),body=new T.Group();body.position.set(X,y,Z);body.scale.setScalar(SIZE);scene.add(body);claim(X,Z,2)
   const cloth=(w,h,draw)=>paint(w,h,draw),plaid=mat(0xffffff,{roughness:.9,side:T.DoubleSide,map:cloth(256,256,(c,w)=>{c.fillStyle='#b8432f';c.fillRect(0,0,w,w);for(const [u,k,f] of [[0,70,'#7a2a2a80'],[128,44,'#2f4a5a88'],[100,8,'#f3d9a0b0'],[190,8,'#f3d9a0b0']]){c.fillStyle=f;c.fillRect(u,0,k,w);c.fillRect(0,u,w,k)}})})
   const jute=mat(0xc9a66c,{roughness:1,map:paint(128,128,(c,w)=>{c.fillStyle='#f0e6d2';c.fillRect(0,0,w,w);for(let i=0;i<16;i++){c.fillStyle=i%2?'#a9875838':'#ffffff40';c.fillRect(i*8,0,4,w);c.fillRect(0,i*8,w,4)}})}),straw=mat(0xe3b956,{roughness:.85,side:T.DoubleSide}),denim=mat(0x3f5f86,{roughness:.92,side:T.DoubleSide}),wood=wooden(0x8a5f38)
   const parts=kit.piece(()=>{
     // Sticks.
     rod(wood,[0,-1.5,0],[0,29,0],.62,.55,12);rod(wood,[-14.6,21.4,0],[14.6,22,0],.5,.45,12)
     // Shirt: a barrel of cloth with folds, wider at the hem.
     const sheet=(g,fold)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){const a=atan2(P.getZ(i),P.getX(i)),k=1+fold*sin(a*7+P.getY(i)*.55)*(.35+.65*clamp((23-P.getY(i))/11));P.setX(i,P.getX(i)*k);P.setZ(i,P.getZ(i)*k)}g.computeVertexNormals();return g}
     const wrap=(g,u,v)=>{const q=g.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,q.getX(i)*u,q.getY(i)*v);return g}
     put(wrap(sheet(new T.LatheGeometry([[4.9,9.6],[4.75,11],[4.3,14],[4.1,17],[4.3,20],[3.9,22.4],[2.4,24],[1.4,24.6]].map(p=>new T.Vector2(...p)),48).scale(1,1,.62),.055),5,3),plaid)
     for(const s of [-1,1]){
       const g=new T.CylinderGeometry(2,1.75,10.6,24,10,true),P=g.attributes.position;for(let i=0;i<P.count;i++){const h=P.getY(i),a=atan2(P.getZ(i),P.getX(i)),k=1+.07*sin(h*2.1+a*2);P.setX(i,P.getX(i)*k+(P.getX(i)<0?-1:0)*0);P.setZ(i,P.getZ(i)*k)}
       g.rotateZ(s*(PI/2+.12)).translate(s*8,21.2-.4,0);g.computeVertexNormals();put(wrap(g,3,2.4),plaid)
       // Straw that sticks out of the cuffs and below the hem.
       for(let i=0;i<34;i++){const a=i*2.4,r=1.35*sqrt((i+.5)/34),long=2.1+rand()*1.5,x=s*12.7,yy=20.2+sin(a)*r,z=cos(a)*r;rod(straw,[x,yy,z],[x+s*long,yy-.5*long*(.4+rand())+sin(a)*.8,z+cos(a)*(.7+rand()*.4)],.075,.04,4)}
       add(new T.TorusGeometry(1.8,.24,8,24).rotateY(PI/2),jute,s*12.9,20.25,0)
     }
     for(let i=0;i<60;i++){const a=i*2.4,r=sqrt((i+.5)/60),x=cos(a)*r*4.2,z=sin(a)*r*2.5,l=1.6+rand()*2;rod(straw,[x,10.4,z],[x*1.1+(rand()-.5)*.8,10-l,z*1.1+(rand()-.5)*.8],.08,.04,4)}
     // Pocket and a patch of denim, sewn on.
     box(denim,2,17.4,2.72,2.5,2.7,.16,.07,-.05,.24);box(denim,-1.9,13.4,2.9,2.1,2.1,.16,.07,-.05,-.2,.18)
     // A sack stuffed with straw, tied at the neck.
     put(new T.LatheGeometry([[1.5,23.6],[1.75,24.2],[1.15,24.9],[1.3,25.3],[2.5,26.4],[2.95,28],[2.8,29.8],[2,31.2],[.8,31.9],[0,32]].map(p=>new T.Vector2(...p)),32).scale(1,1,.94),jute)
     add(new T.TorusGeometry(1.24,.2,8,24).rotateX(PI/2),twine,0,24.9,0)
     // Hat of woven straw with a band.
     put(new T.LatheGeometry([[0,34.7],[1.3,34.6],[2.1,34.1],[2.5,33],[2.75,31],[3,30.4],[4.4,30.1],[5.9,29.8],[6.2,29.6],[5.9,29.5],[4.2,29.8],[2.8,30],[2.6,30.2]].map(p=>new T.Vector2(...p)),40).rotateZ(-.1).translate(3.1,.15,0).translate(-3.1,0,0),straw)
     put(new T.LatheGeometry([[2.82,30.65],[2.92,30.7],[2.74,32.05],[2.6,32]].map(p=>new T.Vector2(...p)),36).rotateZ(-.1).translate(0,.15,0),denim)
   })
   // Whole things of one material draw as one. Plain colors share one as well.
   const sorted=new Map(),plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
   for(const {geometry,material:m} of parts){
     const loose=!m.map&&!m.userData.wood,key=loose?plain:m,g=geometry.index?geometry.toNonIndexed():geometry
     if(loose){const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)m.color.toArray(rgb,i*3);g.setAttribute('color',new T.BufferAttribute(rgb,3))}
     sorted.get(key)?.push(g)??sorted.set(key,[g])
   }
   for(const [m,g] of sorted){const q=new T.Mesh(mergeGeometries(g),m);q.castShadow=q.receiveShadow=true;body.add(q)}
   moving.push((t,dt,x,z)=>{
     // From the far side of the garden the fence and the table hide it all.
     const far=hypot(x-X,z-Z);body.visible=far<130;for(const m of grown)m.visible=far<115;if(far>110)return
     body.rotation.set(.025*sin(t*1.3),PI+.45*sin(t*.37)+.16*sin(t*.93+1),.035*sin(t*1.7+.6))
   })
 }
}

// ---- Hula hoops over the Tabletop: cars jump through all three ----------------------------------------------
export function hoops({kit,layout,terrain,at=[297,303.5,310]}){
 const {paint,mat,add,claim,box,wooden}=kit,R=13.4,peg=wooden(0xc99a63)
 // Bright plastic with a band of glitter tape that winds round it.
 const looks=[['#d9483b','#ffd9a0'],['#f0b02c','#fff3d0'],['#2f9c93','#d8f3e2']].map(([ground,band])=>mat(0xffffff,{roughness:.3,map:paint(128,64,(c,w,h)=>{
   c.fillStyle=ground;c.fillRect(0,0,w,h);c.fillStyle=band;c.beginPath();c.moveTo(20,0);c.lineTo(56,0);c.lineTo(100,h);c.lineTo(64,h);c.fill()
   c.fillStyle='#ffffff50';c.fillRect(0,h*.16,w,h*.1);c.fillStyle='#00000018';c.fillRect(0,h*.6,w,h*.3)
 })}))
 at.forEach((d,i)=>{
   const q=layout.beside(d),lean=[.05,-.03,.04][i],y=layout.level(q.p,0,0,true)+4.6-i*.3,g=new T.TorusGeometry(R,.44,14,120),uv=g.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*26,uv.getY(k))
   add(g,looks[i],q.x,y,q.z,lean,q.turn)
   // It stands in the soil beside the road, between two pegs.
   for(const s of [-1,1]){
     let a=0,x,z,h;for(;a<1.5;a+=.02){const u=s*R*Math.cos(a);x=q.x+Math.cos(q.turn)*u;z=q.z-Math.sin(q.turn)*u;h=y-R*Math.sin(a);if(h<terrain(x,z))break}
     claim(x,z,1.6);for(const k of [-1,1])box(peg,x+Math.sin(q.turn)*k*.72,terrain(x,z)+.7,z+Math.cos(q.turn)*k*.72,.5,3,.42,.08,k*.12,q.turn)
   }
 })
}
