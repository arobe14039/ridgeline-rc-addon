import {grain} from './surface.js'
import * as T from './node_modules/three/build/three.module.js'
import {cupBounds,cupPath,cookies,waffles,arches,dishes,fruit,bowls,jars,towers,pins,highRoad} from './tabletop.js'
const {sin,cos,PI}=Math

export function furnish({part,endPart,scene,patches,box,mat,add,paint,ring,cylinder,shade,flag,placard,foil,cream,card,dark,red,blue,yellow,rand}){
 const porcelain=mat(0xfff8df,{roughness:.17}),ink=mat(0x15395a),mint=mat(0x73cbbb,{roughness:.23})
 const orange=mat(0xfa5617),rubber=mat(0x1d2224),steel=mat(0xb1b9b9,{metalness:.72,roughness:.32})
 const glow=mat(0xffefb2,{emissive:0xffab49,emissiveIntensity:2.1})
 const colors=[red,blue,yellow,mint]
 const speckle=paint(512,512,(c,w,h)=>{
   c.fillStyle='#ede6db';c.fillRect(0,0,w,h)
   for(let i=0;i<58000;i++){c.fillStyle=rand()<.52?'#583e271d':'#ffffffa3';c.fillRect(rand()*w,rand()*h,rand()*3,rand()*2)}
 })
 speckle.repeat.set(7,9)
 function tube(m,points,r=.05){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
   add(new T.TubeGeometry(path,32,r,7),m,0,0,0)
 }
 function label(m,x,y,z,w,h,turn=0){
   add(new T.PlaneGeometry(w,h),m,x,y,z,0,turn)
 }
 const cloth=paint(512,512,(c,w,h)=>{
   c.fillStyle='#fff2d4';c.fillRect(0,0,w,h)
   c.fillStyle='#cb262492'
   for(let i=0;i<8;i++){c.fillRect(i*64,0,32,h);c.fillRect(0,i*64,w,32)}
   c.fillStyle='#46190736'
   for(let i=0;i<w;i+=3){c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
 })
 cloth.repeat.set(2,6)
 // Print the curbs, skid marks and racing line from the suspension path.
 const race=paint(cupBounds.w*28,cupBounds.d*28,(c,w,h)=>{
   c.translate(w/2,h/2);c.scale(28,28);c.translate(-cupBounds.x,-cupBounds.z)
   c.lineJoin='round'
   c.beginPath()
   for(const p of cupPath)c.lineTo(p.x,p.z)
   c.closePath()
   for(const [size,color,dash] of [[11.95,'#205a54',[]],[10.3,'#102e31',[]],[10,'#ffe8bd',[]],[10,'#da4627',[1.15,1.15]],[8.18,'#173638',[]],[7.9,'#ce975d',[]],[.075,'#fff6c9',[1,1.1]]]){
     c.lineWidth=size;c.strokeStyle=color;c.setLineDash(dash);c.stroke()
   }
   c.save()
   c.globalCompositeOperation='source-atop'
   for(let i=0;i<95000;i++){
     c.fillStyle=rand()<.5?'#fff1':'#26160b10'
     c.fillRect(rand()*112-60,rand()*80+12,.03+rand()*.18,.05)
   }
   c.setLineDash([])
   for(let i=0;i<13;i++){
     c.beginPath()
     for(const p of cupPath){
       const d=(i%2?1:-1)*(.54+.11*i)+.36*sin(p.distance*.29+i)
       const x=p.x-p.dz*d,z=p.z+p.dx*d
       if(Math.abs(p.bank)<1.6)c.moveTo(x,z)
       else c.lineTo(x,z)
     }
     c.lineWidth=.13;c.strokeStyle='#45241523';c.stroke()
   }
   c.restore()
   for(let i=0;i<16;i++)for(let j=0;j<2;j++){
     c.fillStyle=(i+j)%2?'#fff9dc':'#121922'
     c.fillRect((j-1)*.5,40+i*.5,.5,.5)
   }
   for(let i=16;i<cupPath.length;i+=31){
     const p=cupPath[i]
     if(Math.abs(p.x)<3&&Math.abs(p.z-44)<2)continue
     c.save();c.translate(p.x,p.z);c.rotate(Math.atan2(p.dz,p.dx))
     c.fillStyle='#fff4ca'
     for(let j=0;j<3;j++){
       c.beginPath();c.moveTo(0,-1);c.lineTo(.55,0);c.lineTo(0,1);c.lineTo(.38,1);c.lineTo(.93,0);c.lineTo(.38,-1);c.fill();c.translate(.72,0)
     }
     c.restore()
   }
   // Short ochre bars make the jump crests visible from a low chase camera.
   for(const [z,xs] of [[44,[-6,5,16]],[84,[-23,-16,-9]],[64,[-6,4]],[20,[-16,-9]]]){
     for(const x of xs)for(const side of [-1,1]){
       c.fillStyle='#ffe987';c.fillRect(x-.2,z+side*2.87-.8,.4,1.6)
     }
   }
 })
 race.flipY=false;race.anisotropy=8
 const road=grain(mat(0xffffff,{map:race,roughness:.8,alphaTest:.5}),{scale:4.6,tone:.4,bump:.045,gloss:.24})
 const surfaces=[mat(0xfff5e5,{map:speckle,bumpMap:speckle,bumpScale:.033,roughness:.97}),road,
   mat(0xffffff,{map:cloth,bumpMap:cloth,bumpScale:.048})]
 patches.forEach(({x,z,w,d,cols,rows,data},i)=>{
   const g=new T.PlaneGeometry(w,d,cols,rows)
   g.setAttribute('position',new T.BufferAttribute(data,3))
   const uv=g.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setY(k,1-uv.getY(k))
   g.computeVertexNormals()
   const item=new T.Mesh(g,surfaces[i])
   item.position.y=.012;item.castShadow=item.receiveShadow=true
   scene.add(item)
 })
 // Hand-lettered pantry packaging, printed with a cereal illustration.
 function print(title,tag,color,kind){
   const map=paint(768,1024,(c,w,h)=>{
     c.fillStyle=color;c.fillRect(0,0,w,h)
     for(let i=0;i<28;i++){
       c.fillStyle='#ffffff12';c.beginPath();c.moveTo(384,608)
       for(const a of [i*.225,i*.225+.11])c.lineTo(384+900*cos(a),608+900*sin(a))
       c.fill()
     }
     c.fillStyle='#fff2ce';c.textAlign='center';c.font='bold 30px sans-serif'
     c.fillText('★   M O U N T A I N    M I L L   ★',384,96)
     c.save();c.translate(384,310);c.rotate(-.07)
     c.font='italic bold 200px Georgia';c.lineWidth=20;c.strokeStyle='#273645'
     c.strokeText(title,0,0,661);c.fillText(title,0,0,661);c.restore()
     c.font='bold 46px sans-serif';c.fillText(tag,384,418,680)
     c.beginPath();c.ellipse(384,670,259,182,0,0,PI*2);c.fill()
     for(let i=0;i<134;i++){
       const a=rand()*PI*2,r=Math.sqrt(rand())
       c.beginPath();c.ellipse(384+205*r*cos(a),645+123*r*sin(a),31,24,a,0,2*PI)
       c.strokeStyle='#742e15';c.lineWidth=23;c.stroke()
       c.strokeStyle=['#ffa91d','#f8d978','#d4792b','#f6b931'][i%4];c.lineWidth=15;c.stroke()
     }
     c.fillStyle='#152d40';c.fillRect(0,891,w,133)
     c.fillStyle='#ffe9b7';c.font='bold 35px sans-serif';c.fillText(kind,384,970)
   })
   return mat(0xffffff,{map})
 }
 const cartons=[print('LOOPS','HONEY  •  OAT','#cb3424','WHOLE GRAIN    /    450 g'),print('PEAKS','MAPLE  CRUNCH','#057b79','TRAIL MIX    /    500 g'),print('RALLY','GOLDEN  RINGS','#e88513','TOASTED OATS    /    375 g')]
 for(const [x,z,i] of towers){
   shade(x,z,12,7)
   box(colors[i],x,5.2,z,7.6,10.4,3.4,.07)
   for(const s of [-1,1])label(cartons[i],x,5.2,z+s*1.71,7.53,10.32,s<0?PI:0)
   box(card,x,10.4,z,7.5,.05,.09)
   for(let j=0;j<8;j++)box(cream,x+3.808,8-j*.25,z,.02,.06,2.42)
 }
 for(const [i,[x,z]] of jars.entries()){
   shade(x,z,5.4,5.4)
   cylinder(foil,x,2.34,z,1.4,4.6)
   cylinder(colors[i%4],x,2.3,z,1.416,4.05)
   for(const y of [.42,4.12])ring(cream,x,y,z,1.423,.047)
   cylinder(dark,x,4.7,z,1.49,.36)
   for(let j=0;j<3;j++)ring(foil,x,4.56+j*.12,z,1.49,.027)
   const stripe=paint(512,128,(c,w,h)=>{
     c.fillStyle='#fff0cf';c.fillRect(0,0,w,h);c.fillStyle='#192d33';c.font='bold 90px Georgia';c.textAlign='center'
     c.fillText(['COCOA','SUGAR','COFFEE','SPICE'][i%4],256,94,470)
   })
   add(new T.CylinderGeometry(1.425,1.425,1.2,32,1,true,-1.31,2.62),mat(0xffffff,{map:stripe}),x,2.5,z)
 }
 // The high road is made of plywood sheets strapped to food cartons.
 for(const s of [-1,1]){
   const angle=-s*Math.atan(.5)
   box(card,19.4*s,3.17,-37,14.76,.23,6.4,.03,0,0,angle)
   for(const z of [-39.8,-34.2])box(blue,19.4*s,3.31,z,14.76,.04,.39,0,0,0,angle)
   for(let i=0;i<11;i++)box(cream,s*(14+i*1.1),highRoad(14+i*1.1)+.015,-37,.09,.045,4.64,0,0,0,angle)
   for(const x of [4,10]){
     box(colors[x===4?1:0],s*x,3.17,-37,4,6.34,5.9,.06)
     for(const z of [-34.034,-39.966])label(cartons[x===4?1:0],s*x,3.18,z,3.98,6.29,z< -37?PI:0)
   }
 }
 for(let i=0;i<32;i++){
   const x=-12.4+i*.8
   box(i%3?card:cream,x,6.47,-37,.784,.26,6.4,.04)
   for(const z of [-39.87,-34.13])box(i%2?dark:yellow,x,6.615,z,.8,.03,.64)
 }
 for(const z of [-41,-33]){
   for(const x of [-14,14]){
     cylinder(steel,x,5,z,.12,10,12)
     cylinder(glow,x,10,z,.17,.32,12)
   }
   tube(dark,[[-14,10,z],[0,9,z],[14,10,z]],.032)
   for(let i=-8;i<=8;i++){
     const x=i*1.6,y=9+(x/14)**2
     cylinder(dark,x,y-.14,z,.065,.3,8)
     add(new T.SphereGeometry(.145,10,7),glow,x,y-.36,z)
   }
 }
 // Glossy enamel bowls, complete with rolled lips, feet and nested interiors.
 bowls.forEach(([x,z,r,h],i)=>{
   shade(x,z,r*2.6,r*2.6)
   const points=[[0,.12],[r*.44,.12],[r*.46,.28],[r*.7,h*.28],[r*.88,h*.59],[r,h],[r-.16,h],[r*.82,h*.57],[r*.62,h*.28],[r*.4,.38],[0,.38]]
   add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),48),[mint,porcelain,red,ink,blue][i],x,0,z)
   ring(porcelain,x,h,z,r-.08,.098);ring(cream,x,h*.86,z,r*.963,.063)
   cylinder(foil,x,.11,z,r*.45,.2)
 })
 // Flour scoop and balloon whisk rising out of a mixing bowl.
 for(let i=0;i<6;i++){
   const a=i*PI/6
   const loop=[]
   for(let k=0;k<=20;k++){
     const u=PI*k/10,r=1.72*sin(u)
     loop.push([-51+cos(a)*r+.52*(1+cos(u)),4+2.95*cos(u),-48+sin(a)*r])
   }
   tube(foil,loop,.058)
 }
 add(new T.CylinderGeometry(.41,.36,6.3,24),red,-49,9.8,-48,0,0,-.29)
 // Glazed ceramic serving trays with contrasting pinstripe glazes.
 dishes.forEach(([x,z,w,d,y],i)=>{
   box(porcelain,x,y-.13,z,w,.20,d,.095)
   box(i%2?blue:ink,x,y-.038,z,w-.08,.072,d-.08,.034)
   box(porcelain,x,y-.009,z,w-.38,.025,d-.38,.012)
 })
 for(let i=0;i<4;i++){
   const x=40,z=-39+i*8
   add(new T.TorusGeometry(3.08,.115,8,40),foil,x,2.55,z)
   add(new T.CylinderGeometry(3,3,.19,48),i%2?mint:porcelain,x,2.55,z,PI/2)
   add(new T.TorusGeometry(2.64,.056,8,44),ink,x,2.55,z+.1)
 }
 for(const x of [38.5,41.5])box(steel,x,.093,-27,.22,.19,29,.09)
 const handle=mat(0x984328)
 for(const [x,z,r] of pins){
   add(new T.CylinderGeometry(r,r,9.6,18),card,x,r,z,PI/2)
   for(const s of [-1,1]){
     add(new T.CylinderGeometry(.084,.094,1.35,12),handle,x,r,z+s*5.37,PI/2)
     add(new T.SphereGeometry(.15,10,8),red,x,r,z+s*5.95)
   }
   shade(x,z,1.65,12)
 }
 const matLeaf=mat(0x467426)
 const rind=[0xff8810,0xc1c82e,0xffbf18].map(c=>mat(c,{bumpMap:speckle,bumpScale:.13,roughness:.42}))
 fruit.forEach(([x,z],i)=>{
   part(4+i)
   shade(x,z,5.9,5.9)
   add(new T.SphereGeometry(1.65,32,24).scale(1,.978,1),rind[i%3],x,1.62,z)
   cylinder(handle,x,3.23,z,.087,.46,9)
   add(new T.SphereGeometry(1,12,8).scale(.72,.052,.31),matLeaf,x+.56,3.4,z,.22,.41,.32)
   endPart()
 })
 // A pit mat, battery packs with silicone leads, and stacks of spare tires.
 box(ink,0,.022,32,48,.038,10,.014)
 for(let i=-22;i<=22;i++)box(mint,i,.047,27.55,.05,.01,i%5===0?.94:.42)
 const sticker=paint(1024,256,(c,w,h)=>{
   c.fillStyle='#162633';c.fillRect(0,0,w,h);c.fillStyle='#ff5c13'
   c.fillRect(0,0,24,h);c.fillRect(w-24,0,24,h)
   c.font='italic bold 124px sans-serif';c.fillStyle='#fff';c.textAlign='center';c.fillText('RIDGELINE RC',512,139,935)
   c.fillStyle='#ffc144';c.font='bold 48px sans-serif';c.fillText('K I T C H E N    •    C U P',512,214)
 })
 const logo=mat(0xffffff,{map:sticker})
 for(const side of [-1,1]){
   const x=side*8
   box(dark,x,1.09,32,6.28,2.12,2.64,.18)
   for(const v of [-1,1]){
     box(orange,x+v*2.64,1.09,32,.29,2.15,2.69,.12)
     tube(v>0?red:rubber,[[x,2,32+v*.33],[x+.9,3.3,32+v*.33],[x+2,2.83,32+v*.33],[x+2.55,2.25,32+v*.33]],.088)
     label(logo,x,1.13,32+v*1.334,4.86,1.29,v>0?0:PI)
   }
   box(yellow,x+2.57,2.35,32,.54,.42,1.21,.09)
   for(const u of [-2,0,2])for(let j=0;j<3;j++){
     const X=18*side+u*1.36,Y=.45+j*.8
     add(new T.TorusGeometry(.96,.37,10,28),rubber,X,Y,32,PI/2)
     for(let k=0;k<20;k++){
       const a=k*PI/10
       box(dark,X+1.293*sin(a),Y,32+1.293*cos(a),.26,.58,.12,0,0,a,.21)
     }
     ring(yellow,X,Y+.32,32,.83,.035)
   }
 }
 for(const z of [39.4,48.6]){
   box(orange,0,3.04,z,.53,6.08,.52,.05)
   for(let j=0;j<7;j++)box(dark,0,.45+j*.72,z,.58,.23,.59)
 }
 box(dark,0,5.62,44,.59,2.36,9.74,.08)
 for(const side of [-1,1])label(logo,side*.31,5.62,44,9.43,2.29,side*PI/2)
 // Keep race furniture clear of the racing line and the free-roam entries.
 for(let i=0;i<cupPath.length;i+=11){
   const p=cupPath[i],d=6.65*Math.sign(p.bank)
   const x=p.x-p.dz*d,z=p.z+p.dx*d
   if(Math.abs(p.bank)>1.85){
     box(orange,x,.063,z,.86,.12,.86,.055)
     add(new T.ConeGeometry(.36,1.27,16),orange,x,.75,z)
     cylinder(cream,x,.75,z,.199,.16,16)
   }else if(Math.abs(p.bank)<.1&&i%2===0)flag(p.x-p.dz*6.5,0,p.z+p.dx*6.5,i%4?red:yellow)
 }
 // Cookie stacks and crumbs around the infield. Tops share the collider heights.
 const biscuit=mat(0xc48140,{roughness:.87}),choc=mat(0x54271c,{roughness:.36})
 const icing=mat(0xff769b,{roughness:.29}),syrup=mat(0xae4811,{roughness:.16})
 const butter=mat(0xffdd75,{roughness:.48})
 for(const [x,z,n] of cookies){
   shade(x,z,6.3,6.3)
   for(let k=0;k<n;k++){
     const a=x+.11*sin(k*4),b=z+.09*cos(k),y=k*.63
     cylinder(biscuit,a,y+.32,b,2.02,.6,32)
     ring(biscuit,a,y+.33,b,1.93,.21)
     for(let j=0;j<10;j++){
       const t=j*2.4+k,r=.44+1.23*rand()
       box(choc,a+r*cos(t),y+.613,b+r*sin(t),.31,.13,.26,.05,0,t)
     }
   }
   for(let j=0;j<17;j++){
     const t=j*2.38,r=2.36+rand()*1.02
     box(j%4?biscuit:choc,x+cos(t)*r,.05,z+sin(t)*r,.07+rand()*.14,.1,.12,0,t,t)
   }
 }
 // Round waffles with baked grid ridges, maple syrup and butter.
 for(const [x,z] of waffles){
   shade(x,z,11,11);cylinder(porcelain,x,.22,z,4.53,.35)
   ring(mint,x,.41,z,4.29,.14)
   cylinder(biscuit,x,.86,z,3.83,.99)
   for(let i=-4;i<=4;i++){
     const u=i*.8,l=2*Math.sqrt(3.72**2-u*u)
     box(card,x+u,1.42,z,.17,.24,l,.065)
     box(card,x,1.42,z+u,l,.24,.17,.065)
   }
   ring(card,x,1.41,z,3.7,.126)
   for(let i=0;i<3;i++)add(new T.SphereGeometry(1,20,10).scale(1.95,.105,.72),syrup,x,1.52,z+i-.96,0,i*.35)
   box(butter,x,1.78,z,1.7,.43,1.45,.12,0,.43)
 }
 // Frosted doughnut gates. The clear opening is wider than the curbs.
 for(const [i,[x,z]] of arches.entries()){
   const frosting=i?choc:icing,side=i?-1:1
   const hoop=(m,r,y,dx)=>add(new T.TorusGeometry(6.6,r,16,64,PI),m,x+dx,y,z,0,PI/2)
   hoop(biscuit,1.04,.1,0);hoop(frosting,.93,.35,-side*.29)
   for(let j=0;j<124;j++){
     const a=.06+rand()*3.02,r=6.6+(rand()-.5)*1.26
     const depth=Math.sqrt(.95**2-(r-6.6)**2)+.29
     box([cream,mint,yellow,red][j%4],x-side*depth,.35+r*sin(a),z+r*cos(a),.097,.33,.11,.045,j*.73)
   }
   for(const k of [-1,1]){
     cylinder(ink,x,.28,z+k*6.6,1.43,.56)
     ring(yellow,x,.48,z+k*6.6,1.39,.085)
   }
 }
 // Bunting on toothpicks along the long straights.
 for(const [z,left,right] of [[93,-37,-19],[93,23,36],[54,-15,4],[74,-24,-9]]){
   const mid=(left+right)/2
   for(const x of [left,right]){cylinder(card,x,2.8,z,.092,5.6,10);cylinder(red,x,.12,z,.63,.24,16)}
   tube(cream,[[left,5.4,z],[mid,4.1,z],[right,5.4,z]],.043)
   for(let j=1;j<=11;j++){
     const x=left+(right-left)*j/12,y=4.1+1.3*((j-6)/6)**2
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute([-.52,0,0,.52,0,0,.07,-1.02,.15],3))
     g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,.5,0],2))
     g.computeVertexNormals()
     const m=colors[j%4];m.side=T.DoubleSide;add(g,m,x,y,z)
   }
 }
 for(const [x,z,name,sub,dir] of [[-40,91,'WAFFLE RUN','03   /   JUMPS',2.2],[33,74,'COCOA','DRIFT   180',-PI/2],[-15,58,'CARAMEL','HAIRPIN',1.1],[-57,43,'WHISK','S   BEND',2.9],[8,58,'SUGAR RUSH','DOUBLE',1.2]])placard(x,z,name,sub,dir)
 for(const [x,z] of [[-45,-18],[-34,-31],[-46,-39],[-31,-13]]){
   flag(x,patches[0].at(x+39,z+25),z,red)
 }
 for(const [x,z,text,sub,a] of [[-32,-2,'FLOUR ALPS','04   /   CLIMB',.18],[-17,-33,'PANTRY PASS','05   /   HIGH ROAD',.15],[28,-3,'DISH STACK','06   /   STEPS',-.36],[9,13,'KITCHEN CUP','07   /   CIRCUIT',PI],[-49,13,'ROLLING PINS','08   /   CRAWL',-.26]])placard(x,z,text,sub,a)
}
