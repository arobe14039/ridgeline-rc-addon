// Garden things built by hand, in place of scans whose edges and pictures were too
// coarse to stand beside: lantern, watering can, dog bowl, compost, bin, box, bucket,
// trug and planters. They take the scans' names, sizes and places (scans.js), so every
// course that stands one up gets them. The longest side is 1, they stand on y = 0.
// After a change run tools/build-yard-solids.mjs.
import * as T from './node_modules/three/build/three.module.js'
import {toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {kit,label,dice,finish,SIZE} from './desertkit.js'
const {PI,sin,cos,min,max,abs,hypot,sign}=Math
const pair=f=>{f(-1);f(1)}

// ---- One picture for all of it. Colours are in the corners of the shapes ------------
const drawn={wood:[0,64,256,128],bag:[256,64,192,256],rose:[0,192,96,96],paw:[96,192,96,96],sign:[0,288,256,64],zinc:[0,352,256,160],clay:[256,320,192,96],soil:[256,416,192,96],tin:[384,0,128,64],spray:[448,64,64,128]}
// A fifth finish glows: the flame's light in the lantern's glass.
const GLOW=5,looks={...drawn,glow:[GLOW*64+8,8,48,48]}
let shared=null
export function gardenMaterial(){
 if(shared)return shared
 const make=draw=>{const c=document.createElement('canvas');c.width=c.height=SIZE;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t}
 const rand=dice(41),on=(c,id,f)=>{const [x,y,w,h]=drawn[id];c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);f(w,h);c.restore()}
 const word=(c,text,x,y,size,color,wide)=>{c.fillStyle=color;c.font=`900 ${size}px "Arial Black",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,wide)}
 const dab=(c,color,x,y,rx,ry,a=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,a,0,7);c.fill()}
 const map=make(c=>{
   c.fillStyle='#fff';c.fillRect(0,0,SIZE,SIZE)
   on(c,'wood',(w,h)=>{
     c.fillStyle='#f6eee2';c.fillRect(0,0,w,h);c.lineCap='round'
     for(let i=0;i<17;i++){const y=(i+.5)*h/17+rand()*4;c.lineWidth=1.5+rand()*2;c.strokeStyle=i%3?'#e0cdb2':'#cbb08c';c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+8*(rand()-.5),w*.7,y+8*(rand()-.5),w,y);c.stroke()}
     for(const [x,y] of [[w*.24,h*.3],[w*.71,h*.74]]){c.strokeStyle='#bd9a70';c.lineWidth=2;for(let r=2;r<12;r+=3.5){c.beginPath();c.ellipse(x,y,r*3,r*.8,0,0,7);c.stroke()}}
   })
   // The front of a bag of compost, from a made-up maker.
   on(c,'bag',(w,h)=>{
     c.fillStyle='#f3ead2';c.fillRect(0,0,w,h);c.fillStyle='#2f7a4a';c.fillRect(0,0,w,h*.36);c.fillStyle='#f0a63a';c.fillRect(0,h*.36,w,7)
     word(c,'GARDEN',w/2,h*.13,37,'#fff5dc',w*.82);word(c,'HAVEN',w/2,h*.27,37,'#fff5dc',w*.7);word(c,'COMPOST',w/2,h*.47,31,'#4a3222',w*.84);word(c,'ALL PURPOSE  40 L',w/2,h*.565,12,'#4a3222',w*.8)
     c.fillStyle='#6b4630';c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.89);c.quadraticCurveTo(w*.5,h*.8,w,h*.89);c.lineTo(w,h);c.fill()
     for(const [x,y,s,col] of [[.24,.76,1,'#d9452f'],[.5,.7,1.25,'#ee8a2c'],[.77,.76,1,'#d9452f']]){
       const X=x*w,Y=y*h;c.strokeStyle='#2f7a4a';c.lineWidth=5;c.beginPath();c.moveTo(X,Y);c.lineTo(X,h*.87);c.stroke();dab(c,'#3f9658',X-9,h*.83,10,4,.5);dab(c,'#3f9658',X+9,h*.83,10,4,-.5)
       for(let i=0;i<8;i++){const a=i*PI/4;dab(c,col,X+cos(a)*11*s,Y+sin(a)*11*s,8*s,4.6*s,a)}dab(c,'#fbd35c',X,Y,6*s,6*s)
     }
   })
   on(c,'rose',(w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let r=0;r<5;r++)for(let i=0;i<max(1,r*6);i++){const a=i/max(1,r*6)*2*PI+r*.3;dab(c,'#3a3226',w/2+cos(a)*r*9,h/2+sin(a)*r*9,2.6,2.6)}})
   on(c,'paw',(w,h)=>{c.fillStyle='#fff6e4';c.fillRect(0,0,w,h);const ink='#e8892f';dab(c,ink,w*.5,h*.64,20,16);for(const [x,y,a] of [[.2,.45,-.4],[.38,.24,-.12],[.62,.24,.12],[.8,.45,.4]])dab(c,ink,w*x,h*y,8.5,11.5,a)})
   on(c,'tin',(w,h)=>{c.fillStyle='#f6ead0';c.fillRect(0,0,w,h);c.fillStyle='#24323c';c.fillRect(0,h*.2,w,h*.44);word(c,'RIDGE',w/2,h*.43,24,'#f6ead0',w*.8);word(c,'HAND CLEANER',w/2,h*.8,12,'#c8452e',w*.86)})
   on(c,'spray',(w,h)=>{c.fillStyle='#f6ead0';c.fillRect(0,0,w,h);c.fillStyle='#7a4fb0';c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.7);c.quadraticCurveTo(w*.5,h*.5,w,h*.66);c.lineTo(w,h);c.fill();c.fillStyle='#f0a63a';c.beginPath();c.moveTo(0,h);c.lineTo(0,h*.86);c.quadraticCurveTo(w*.5,h*.7,w,h*.82);c.lineTo(w,h);c.fill();word(c,'RIDGE',w/2,h*.16,17,'#4c2f78',w*.86);word(c,'COLOR',w/2,h*.29,17,'#4c2f78',w*.86);word(c,'GRAPE GLOSS',w/2,h*.42,9,'#5a4a3a',w*.86)})
   on(c,'sign',(w,h)=>{c.fillStyle='#f6ead0';c.fillRect(0,0,w,h);c.strokeStyle='#2f7a4a';c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);word(c,'GARDEN HAVEN',w/2,h*.53,25,'#2f7a4a',w*.84)})
   // Zinc: broad pale patches, no more than a tone apart.
   on(c,'zinc',(w,h)=>{c.fillStyle='#eef1f4';c.fillRect(0,0,w,h);for(let i=0;i<46;i++)dab(c,i%2?'#e2e7ec':'#f8fafc',rand()*w,rand()*h,14+rand()*26,8+rand()*16,rand()*3)})
   on(c,'clay',(w,h)=>{c.fillStyle='#f7efe8';c.fillRect(0,0,w,h);for(let i=0;i<26;i++)dab(c,i%2?'#eaddd2':'#fffaf4',rand()*w,rand()*h,20+rand()*34,3+rand()*7)})
   on(c,'soil',(w,h)=>{c.fillStyle='#c9b8a8';c.fillRect(0,0,w,h);for(let i=0;i<90;i++)dab(c,['#efe2d4','#a8917d','#dccbbb'][i%3],rand()*w,rand()*h,3+rand()*7,2+rand()*5,rand()*3)})
 })
 map.colorSpace=T.SRGBColorSpace
 const rough=make(c=>{
   c.fillStyle='rgb(0,205,0)';c.fillRect(0,0,SIZE,SIZE);for(const [i,r,m] of Object.values(finish)){c.fillStyle=`rgb(0,${r*255|0},${m*255|0})`;c.fillRect(i*64,0,64,64)}
   for(const [id,r,m] of [['bag',110,0],['paw',70,0],['tin',90,0],['spray',80,0],['rose',90,150],['zinc',112,150],['soil',250,0]])on(c,id,(w,h)=>{c.fillStyle=`rgb(0,${r},${m})`;c.fillRect(0,0,w,h)})
 })
 const glow=make(c=>{c.fillStyle='#000';c.fillRect(0,0,SIZE,SIZE);c.fillStyle='#fff';c.fillRect(GLOW*64,0,64,64)});glow.colorSpace=T.SRGBColorSpace
 shared=new T.MeshStandardMaterial({map,roughnessMap:rough,metalnessMap:rough,roughness:1,metalness:1,vertexColors:true,emissive:0xffa63c,emissiveMap:glow,emissiveIntensity:1.1})
 map.addEventListener('dispose',()=>{shared=null})
 return shared
}

// ---- Everything by name ---------------------------------------------------------------------------
const BRASS=0xd9a441,ZINC=0xb4c0cc,DARK=0x2a2d34,HONEY=[0xd9954c,0xe3a55c,0xcc8740],IRON=0x565b66
// A paper label that follows a round side, facing `a`.
const wrap=(k,id,at,r,w,h,a=0)=>k.add(new T.CylinderGeometry(r,r,h,12,1,true,a-w/r/2,w/r),0xffffff,id,at)
// A filled bag: a pillow with flat welded ends. Its front looks along +z. `sag`: how
// much of the filling has gone to the foot. `back`: how far that
// side bulges, less where the bag lies on it.
function pillow(k,w,h,d,{sag=0,back=1,at=[0,0,0],turn=[0,0,0],seed=1}={}){
 const nx=36,ny=48,wob=(x,y)=>.5*sin(x*5+seed)*cos(y*4.2+seed*2)+.3*sin(x*9.5-y*6+seed)+.2*cos(y*13+x*4)
 for(const s of [1,-1]){
   const g=new T.PlaneGeometry(2,2,nx,ny),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++){
     // Rows and columns crowd towards the edges, where the bag turns round.
     const x=sin(p.getX(i)*PI/2),y=sin(p.getY(i)*PI/2),v=abs(y),end=v>.945,low=.5-.5*y
     // Creases run in from the welded ends, and the sides draw in between them.
     const fold=.2*sin(x*15+seed)*max(0,v-.4)*(1-max(0,v-.8)*3),full=(1-abs(x)**3.2)**.62*(1-min(1,v/.945)**5)**.6
     const depth=end?.012:d/2*full*(1+sag*(low-.45))*(1+.16*wob(x,y))+.012+d*fold*(1-abs(x)**6)
     const wide=w/2*(1-.055*(1-v**3)+sag*.1*(low-.5)),X=x*wide,Y=y*h/2-(sag?.05*h*(1-abs(x))*max(0,y-.4):0)
     p.setXYZ(i,X,Y,abs(x)>.9999||abs(y)>.9999?0:s*depth*(s<0?back:1))
     uv.setXY(i,x*.5+.5,y*.5+.5)
   }
   if(s<0){const I=g.index.array;for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]]}
   g.computeVertexNormals();k.add(g,s>0?0xffffff:0xe9dcbd,s>0?'bag':'satin',at,turn)
 }
}
// Round and closed: staves side by side, with the gap between them drawn as a groove.
function staves(k,n,r0,r1,h,colors,at=[0,0,0],y0=0){
 for(let i=0;i<n;i++){
   const g=new T.BoxGeometry(1,1,1,5,1,1),p=g.attributes.position,uv=g.attributes.uv,mid=(i+.5)/n*2*PI,half=PI/n
   for(let j=0;j<p.count;j++){const u=p.getX(j)*2,t=p.getY(j)+.5,edge=abs(u)>.99?.012:0,a=mid+u*half*.985,r=(r0+(r1-r0)*t)*(p.getZ(j)>0?1:.88)-(p.getZ(j)>0?edge:0);uv.setXY(j,t,(i*.37+u*.05)%1*.8+.1);p.setXYZ(j,at[0]+sin(a)*r,y0+t*(h+(i%3-1)*.006),at[2]+cos(a)*r)}
   k.add(toCreasedNormals(g,.5),colors[i%3],'wood')
 }
}
const band=(k,color,r,y,wide,at=[0,0,0],r1=r)=>k.turned(color,'metal',[[r-.008,y],[r+.008,y],[r+.011,y+.006],[r1+.011,y+wide-.006],[r1+.008,y+wide],[r1-.008,y+wide]],at,44)
// A trough of boards with corner posts, open at the top and filled with soil.
function trough(k,w,d,y0,y1,rows,{colors=HONEY,soil=.8,post=.05}={}){
 const h=(y1-y0)/rows
 k.box(0x3a2a20,'matte',[0,(y0+y1)/2-.02,0],[w-.03,y1-y0-.06,d-.03],.005)
 for(let i=0;i<4;i++)k.board(colors[i%3],[0,y0+.006,(i-1.5)*(d-.05)/4],[w-.04,.02,(d-.05)/4-.008],undefined,.006)
 for(let i=0;i<rows;i++)pair(s=>{k.board(colors[(i+(s>0?1:0))%3],[0,y0+h*(i+.5),s*(d/2-.014)],[w-.02,h-.008,.028],undefined,.009);k.board(colors[(i+2)%3],[s*(w/2-.014),y0+h*(i+.5),0],[.028,h-.008,d-.04],undefined,.009)})
 // A rim to rest a hand on, mitred at the corners by an iron angle.
 pair(s=>{k.board(colors[1],[0,y1+.004,s*(d/2-.008)],[w+.02,.022,.05],undefined,.008);k.board(colors[0],[s*(w/2-.008),y1+.003,0],[.05,.022,d-.06],undefined,.008)})
 pair(s=>pair(t=>k.board(colors[2],[s*(w/2-.004),(y0+y1)/2,t*(d/2-.004)],[post,y1-y0-.01,post],undefined,.01)))
 const g=new T.PlaneGeometry(w-.06,d-.06,18,8).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.007*sin(p.getX(i)*31)*cos(p.getZ(i)*37)+.005*sin(p.getX(i)*67+p.getZ(i)*20));g.computeVertexNormals();k.add(g,0x5a4030,'soil',[0,y0+(y1-y0)*soil,0])
}
const builds={
 // A storm lantern: tank, globe in a wire guard, two air pipes, chimney and bail.
 lantern(k){
   const green=0x2f7466,edge=0x3f8d7c
   k.turned(green,'satin',[[0,0],[.176,0],[.188,.008],[.192,.022],[.192,.088],[.184,.108],[.16,.13],[.1,.146],[.094,.176],[0,.176]],[0,0,0],40);k.turned(edge,'satin',[[.19,.05],[.197,.054],[.197,.064],[.19,.068]],[0,0,0],40)
   k.turned(BRASS,'metal',[[0,-.012],[.028,-.012],[.032,-.006],[.032,.018],[.024,.024],[0,.024]],[.12,.128,.075],16,[.3,0,-.4]);k.turned(BRASS,'metal',[[.094,.166],[.122,.172],[.126,.182],[.122,.196],[.1,.21],[.088,.214]],[0,0,0],32)
   k.turned(0xffd48a,'glow',[[.08,.205],[.112,.24],[.13,.285],[.134,.325],[.126,.372],[.104,.418],[.078,.462]],[0,0,0],36)
   k.turned(green,'satin',[[.076,.452],[.118,.462],[.126,.474],[.126,.49],[.1,.512],[.08,.545],[.076,.6],[.104,.61],[.108,.624],[.1,.64],[.05,.668],[0,.672]],[0,0,0],36);for(let i=0;i<8;i++){const a=i*PI/4;k.turned(DARK,'matte',[[0,0],[.0115,0],[.0115,.004],[0,.004]],[cos(a)*.0785,.572,sin(a)*.0785],12,[0,-a,-PI/2])}
   // The guard and the wheel that turns up the wick.
   for(const y of [.285,.375])k.add(new T.TorusGeometry(.142,.0055,8,40).rotateX(PI/2),ZINC,'metal',[0,y,0]);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;k.pipe(ZINC,'metal',[[cos(a)*.108,.186,sin(a)*.108],[cos(a)*.142,.262,sin(a)*.142],[cos(a)*.142,.395,sin(a)*.142],[cos(a)*.112,.474,sin(a)*.112]],.0055,{steps:14,n:7})}
   k.rod(BRASS,'metal',[.09,.186,.05],[.168,.186,.094],.006,8);k.turned(BRASS,'metal',[[0,-.006],[.022,-.006],[.025,0],[.022,.006],[0,.006]],[.17,.186,.095],18,[0,.5,PI/2])
   pair(s=>{k.pipe(green,'satin',[[s*.15,.1,0],[s*.19,.165,0],[s*.196,.3,0],[s*.194,.44,0],[s*.165,.56,0],[s*.085,.615,0]],.0185,{steps:34,n:14});k.turned(edge,'satin',[[.018,-.012],[.026,-.01],[.026,.01],[.018,.012]],[s*.196,.32,0],18);k.turned(BRASS,'metal',[[0,-.01],[.013,-.01],[.013,.008],[.008,.013],[0,.013]],[s*.208,.47,0],12,[0,0,-s*PI/2])})
   k.pipe(ZINC,'metal',[[-.214,.47,0],[-.222,.6,.012],[-.18,.82,.03],[-.075,.94,.04],[0,.955,.042],[.075,.94,.04],[.18,.82,.03],[.222,.6,.012],[.214,.47,0]],.0072,{steps:60,n:8});k.turned(0xb9743a,'satin',[[0,-.082],[.015,-.08],[.021,-.05],[.0225,0],[.021,.05],[.015,.08],[0,.082]],[0,.956,.042],16,[0,0,PI/2])
   return {shade:.8}
 },
 // A zinc watering can. The spout points along -z, with a brass rose.
 can(k){
   const m=[0,0,.255]
   const g=new T.LatheGeometry([[0,.012],[.19,.012],[.196,0],[.206,.004],[.208,.016],[.202,.026],[.2,.05],[.196,.09],[.2,.096],[.2,.106],[.195,.112],[.187,.24],[.191,.246],[.191,.256],[.186,.262],[.182,.318],[.19,.324],[.192,.334],[.186,.342],[.176,.336],[.174,.29],[0,.285]].map(p=>new T.Vector2(...p)),48);k.add(g,ZINC,'zinc',m)
   k.turned(0x3f6f8a,'gloss',[[0,.29],[.176,.29]],m,30)
   // Half a lid over the front, folded down at the edge.
   const lid=new T.CylinderGeometry(.187,.187,.012,30,1,false,PI/2,PI);k.add(lid,0xc3ced8,'metal',[0,.338,.255])
   // Spout: a cone from the foot of the can, held by a strut.
   {const A=new T.Vector3(0,.06,.09),B=new T.Vector3(0,.372,-.375),d=B.clone().sub(A),c=new T.CylinderGeometry(.026,.05,d.length(),24,1,true).translate(0,d.length()/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));k.add(c,ZINC,'zinc',A.toArray())}
   k.turned(0xa4b1be,'metal',[[.044,-.012],[.066,-.01],[.066,.004],[.05,.012]],[0,.072,.074],24,[-.98,0,0]);k.rod(IRON,'metal',[0,.3,.075],[0,.262,-.2],.0075,10)
   k.turned(BRASS,'metal',[[.026,-.05],[.03,-.046],[.032,-.02],[.064,.026],[.068,.034],[.066,.042],[.06,.044]],[0,.392,-.405],28,[-.98,0,0]);k.add(new T.CircleGeometry(.061,30),BRASS,'rose',[0,.4165,-.4415],[.59,PI,0])
   // A hoop to carry it by and a grip to pour with, both rolled from strip.
   k.pipe(ZINC,'metal',[[-.182,.3,.255],[-.17,.4,.235],[-.09,.48,.215],[0,.497,.21],[.09,.48,.215],[.17,.4,.235],[.182,.3,.255]],.0125,{steps:44,n:12});k.pipe(ZINC,'metal',[[0,.31,.435],[0,.33,.5],[0,.27,.548],[0,.15,.53],[0,.08,.452]],.0125,{steps:34,n:12})
   k.turned(0xb9743a,'satin',[[0,-.07],[.018,-.068],[.021,-.04],[.021,.04],[.018,.068],[0,.07]],[0,.497,.21],16,[0,0,PI/2])
   pair(s=>{for(const y of [.285,.312])k.turned(0xdfe5ea,'metal',[[0,0],[.0085,0],[.006,.006],[0,.007]],[s*.187,y,.255],10,[0,0,-s*PI/2])});wrap(k,'sign',[0,.18,.255],.1935,.17,.0425,PI/2)
   return {shade:.7,to:.12}
 },
 // Two steel bowls in one stand, food in one and water in the other.
 dogbowl(k){
   const sky=0x3f9fd6
   const shape=(w,d,r)=>{const s=new T.Shape(),a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-PI/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,PI/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,PI/2,PI);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,PI,PI*1.5);return s}
   // The skirt leans in towards the top.
   const g=new T.ExtrudeGeometry(shape(.96,.52,.2),{depth:.17,steps:4,bevelEnabled:true,bevelThickness:.022,bevelSize:.02,bevelOffset:-.02,bevelSegments:4,curveSegments:14}).rotateX(-PI/2).translate(0,.034,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),q=1-.36*max(0,y-.02);p.setX(i,p.getX(i)*(1-.2*max(0,y-.02)));p.setZ(i,p.getZ(i)*q)}
   k.add(toCreasedNormals(g,.9),sky,'gloss');{const f=new T.ExtrudeGeometry(shape(1,.557,.215),{depth:.016,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelOffset:-.008,bevelSegments:3,curveSegments:14}).rotateX(-PI/2).translate(0,.008,0);k.add(toCreasedNormals(f,.9),0x2f7fb4,'satin')}
   pair(s=>{const at=[s*.225,.222,0];k.turned(0xd3dae2,'metal',[[.176,.002],[.196,.004],[.2,.012],[.194,.02],[.182,.02],[.174,.01],[.15,-.05],[.12,-.075],[0,-.078]],at,44)
     if(s>0)k.turned(0x6fc4e4,'gloss',[[0,-.012],[.166,-.012]],at,40)
     else{const rand=dice(9);k.turned(0x7a4a2a,'matte',[[0,.004],[.1,-.004],[.163,-.026]],at,30);for(let i=0;i<46;i++){const a=i*2.4,r=.148*Math.sqrt((i+.5)/46);k.turned([0xa8653a,0x8f5230,0xbd7a48][i%3],'matte',[[0,-.012],[.016,-.011],[.021,0],[.016,.011],[0,.012]],[at[0]+cos(a)*r,at[1]+.012-r*.13+rand()*.006,sin(a)*r],10,[rand()*1.6-.8,rand()*3,rand()*1.6-.8])}}})
   pair(t=>{for(const x of [-.24,0,.24]){const y=.115,z=t*(.26*(1-.36*(y-.02))+.0045);k.add(new T.CircleGeometry(.05,24),0xffffff,'paw',[x,y,z],[t>0?-.345*.5:.345*.5,t>0?0:PI,0])}})
   return {shade:.74,to:.12}
 },
 compost(k){pillow(k,.76,1,.27,{back:.25,at:[0,.05,0],turn:[-PI/2,0,0],seed:2});return {shade:.7,to:.1}},
 // Stood on its foot, where the filling has gone.
 compostUp(k){pillow(k,.94,.99,.4,{sag:.75,at:[0,.5,0],turn:[-.05,0,0],seed:5});return {shade:.7}},
 // An open dustbin of ribbed zinc, its lid leaning against it.
 bin(k){
   const m=[.07,0,0],n=132,rows=[[.262,.0],[.27,.006],[.27,.05],[.262,.06],[.262,.075],[.268,.32],[.274,.6],[.281,.845],[.281,.86],[.29,.866],[.296,.876],[.29,.888],[.278,.888],[.272,.87],[.26,.5],[.25,.09],[0,.09]]
   const g=new T.LatheGeometry(rows.map(p=>new T.Vector2(...p)),n),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),r=hypot(x,z);if(y>.07&&y<.85&&r>.255){const f=1+.022*cos(Math.round(Math.atan2(x,z)/(2*PI/n))*2*PI/4);p.setX(i,x*f);p.setZ(i,z*f)}}g.computeVertexNormals();k.add(toCreasedNormals(g,.9),ZINC,'zinc',m)
   for(const y of [.3,.6])band(k,0xa4b1be,.274+(y-.3)*.02,y,.022,m)
   pair(s=>{k.box(0xa4b1be,'metal',[.07,.7,s*.283],[.17,.05,.014],.006);k.pipe(IRON,'metal',[[0,.7,s*.29],[.005,.665,s*.325],[.07,.65,s*.336],[.135,.665,s*.325],[.14,.7,s*.29]],.0105,{steps:30,n:10})})
   wrap(k,'sign',[.07,.46,0],.285,.28,.07,PI/2)
   // The lid: a low dome with a rolled edge and a handle.
   const at=[-.305,.292,0],turn=[0,0,1.2],lid=(c,look,pts,n=48)=>k.turned(c,look,pts,at,n,turn)
   lid(ZINC,'zinc',[[0,.075],[.06,.073],[.16,.056],[.17,.049],[.18,.05],[.25,.03],[.284,.012],[.29,-.022],[.299,-.026],[.302,-.018],[.297,-.01],[.291,.02],[.255,.043],[.18,.063],[.17,.06],[.06,.085],[0,.087]].reverse())
   {const c=cos(1.2),s=sin(1.2),put=(x,y,z)=>[at[0]+x*c-y*s,at[1]+x*s+y*c,at[2]+z];k.pipe(IRON,'metal',[put(0,.08,-.07),put(0,.115,-.06),put(0,.13,0),put(0,.115,.06),put(0,.08,.07)],.0105,{steps:28,n:10})}
   return {shade:.7}
 },
 // A box with a rope at each end, planed boards and iron at the corners.
 crate(k){
   const W=.94,H=.36,D=.45
   k.box(0x3d2c22,'matte',[0,.19,0],[W-.05,H-.05,D-.05],.01)
   for(let i=0;i<3;i++){const y=.062+i*.107;pair(s=>{k.board(HONEY[(i+(s>0?1:0))%3],[0,y,s*(D/2-.014)],[W-.02,.1,.028],undefined,.012);k.board(HONEY[(i+2)%3],[s*(W/2-.014),y,0],[.028,.1,D-.034],undefined,.012)})}
   for(let i=0;i<4;i++)k.board(HONEY[(i+1)%3],[0,.352,-.175+i*.1167],[W+.02,.034,.111],undefined,.012)
   pair(s=>{for(const x of [-.27,.27]){k.board(0xb87338,[x,.176,s*(D/2+.01)],[.07,.31,.022],undefined,.009);for(const y of [.062,.169,.276])k.turned(0xdfe5ea,'metal',[[0,0],[.0085,0],[.006,.006],[0,.007]],[x,y,s*(D/2+.021)],10,[s*PI/2,0,0])}
     pair(t=>{for(const y of [.035,.31]){k.box(IRON,'metal',[s*(W/2-.04),y,t*(D/2+.002)],[.095,.055,.012],.005);k.box(IRON,'metal',[s*(W/2+.002),y,t*(D/2-.04)],[.012,.055,.095],.005);k.turned(0xdfe5ea,'metal',[[0,0],[.009,0],[.006,.006],[0,.007]],[s*(W/2-.045),y,t*(D/2+.008)],10,[t*PI/2,0,0])}})
     k.board(0xb87338,[s*(W/2+.008),.215,0],[.022,.05,.3],undefined,.009);k.pipe(0xe2c48e,'matte',[[s*(W/2+.012),.215,-.095],[s*(W/2+.034),.185,-.085],[s*(W/2+.038),.14,0],[s*(W/2+.034),.185,.085],[s*(W/2+.012),.215,.095]],.0125,{steps:26,n:10});for(const z of [-.095,.095])k.turned(0xe2c48e,'matte',[[0,-.018],[.017,-.012],[.021,0],[.017,.012],[0,.018]],[s*(W/2+.022),.215,z],12)
     k.box(IRON,'metal',[s*.27,.348,-D/2-.006],[.06,.05,.016],.005)})
   k.box(BRASS,'metal',[0,.318,D/2+.006],[.075,.09,.016],.006);k.turned(DARK,'satin',[[0,0],[.013,0],[.013,.006],[0,.006]],[0,.302,D/2+.013],14,[PI/2,0,0]);label(k,'sign',[0,.169,D/2+.0012],.3,.075)
   return {shade:.74,to:.12}
 },
 // A well bucket: staves, two hoops, a hanging bail with a turned grip.
 bucket(k){
   staves(k,18,.27,.322,.63,HONEY);k.turned(0x4a3222,'matte',[[0,.05],[.24,.05]],[0,0,0],30);k.turned(0x4fa3c4,'gloss',[[0,.5],[.277,.5]],[0,0,0],40)
   band(k,IRON,.276,.07,.05,[0,0,0],.28);band(k,IRON,.31,.46,.05,[0,0,0],.314)
   for(const [y,r] of [[.095,.289],[.485,.323]])for(let i=0;i<6;i++){const a=i*PI/3+.26;k.turned(0xdfe5ea,'metal',[[0,0],[.0095,0],[.007,.006],[0,.008]],[sin(a)*r,y,cos(a)*r],10,[0,a,0])}
   pair(s=>{k.board(HONEY[1],[s*.312,.655,0],[.036,.16,.13],[0,0,-s*.07],.014);k.turned(IRON,'metal',[[0,0],[.024,0],[.026,.006],[.018,.014],[0,.016]],[s*.336,.68,0],16,[0,0,-s*PI/2])})
   k.pipe(IRON,'metal',[[-.342,.68,0],[-.33,.79,0],[-.23,.93,0],[-.1,.985,0],[.1,.985,0],[.23,.93,0],[.33,.79,0],[.342,.68,0]],.0105,{steps:56,n:10});k.turned(0xb9743a,'satin',[[0,-.09],[.02,-.088],[.027,-.05],[.03,0],[.027,.05],[.02,.088],[0,.09]],[0,.988,0],18,[0,0,PI/2])
   return {shade:.7,to:.2}
 },
 // A gardener's trug: curved boards in a bent frame.
 basket(k){
   for(let i=0;i<9;i++){const a=(i-4)*.35,c=cos(a),s=sin(a);k.board(HONEY[i%3],[0,.27-c*.215,s*.25],[.86,.022,.094],[-a,0,0],.009)}
   pair(s=>{const shape=new T.Shape();shape.moveTo(-.27,.27);for(let i=0;i<=20;i++){const a=(i/20*2-1)*1.32;shape.lineTo(sin(a)*.258,.27-cos(a)*.222)}shape.lineTo(.27,.27);shape.lineTo(-.27,.27);k.add(toCreasedNormals(new T.ExtrudeGeometry(shape,{depth:.024,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelOffset:-.006,bevelSegments:2}).translate(0,0,-.012),.6),0xb87338,'satin',[s*.4,0,0],[0,PI/2,0]);k.board(0xb87338,[s*.22,.022,0],[.06,.044,.36],undefined,.014)})
   pair(s=>k.board(HONEY[1],[0,.268,s*.258],[.9,.034,.026],undefined,.011))
   k.pipe(0xc98540,'satin',[[0,.05,-.2],[0,.27,-.283],[0,.46,-.22],[0,.585,-.08],[0,.6,0],[0,.585,.08],[0,.46,.22],[0,.27,.283],[0,.05,.2]],.02,{steps:60,n:12});pair(s=>k.turned(0xdfe5ea,'metal',[[0,0],[.01,0],[.007,.007],[0,.009]],[0,.27,s*.301],10,[s*PI/2,0,0]))
   // Carrots, just pulled.
   for(const [x,z,t,l] of [[-.2,-.07,.2,.3],[-.05,.03,-.15,.34],[.12,-.04,.1,.3],[.05,.11,.32,.28],[-.24,.1,-.1,.26]]){k.turned([0xee7f26,0xf5923a][x>0?1:0],'satin',[[0,-l*.5],[.008,-l*.42],[.024,0],[.036,l*.36],[.03,l*.45],[.01,l*.47],[0,l*.47]],[x,.185+abs(z)*.12,z],18,[0,t,-PI/2]);for(let i=0;i<3;i++){const a=t+(i-1)*.3;k.pipe([0x4c9a3e,0x66b04a][i%2],'matte',[[x+cos(t)*l*.44,.185+abs(z)*.12,z-sin(t)*l*.44],[x+cos(a)*(l*.44+.05),.225+i%2*.02,z-sin(a)*(l*.44+.07)],[x+cos(a)*(l*.44+.1),.225+i%3*.025,z-sin(a)*(l*.44+.15)]],.0085,{steps:8,n:6})}}
   return {shade:.74,to:.15}
 },
 // The long flower box, on two feet.
 planter(k){trough(k,.96,.335,.03,.345,3,{soil:.89});pair(s=>k.board(0xb87338,[s*.33,.018,0],[.08,.036,.36],undefined,.01));label(k,'sign',[0,.188,.1685],.2,.05);return {shade:.72,to:.12}},
 // A raised bed on four legs with a slatted shelf.
 planterTall(k){
   const dark=0xb87338
   trough(k,.94,.65,.56,.905,3,{soil:.72,post:.03})
   pair(s=>pair(t=>k.board(dark,[s*.462,.45,t*.318],[.062,.9,.062],undefined,.012)))
   pair(s=>{k.board(dark,[0,.24,s*.31],[.9,.055,.03],undefined,.01);k.board(dark,[s*.455,.24,0],[.03,.055,.6],undefined,.01);k.board(dark,[0,.545,s*.318],[.9,.05,.034],undefined,.01)})
   for(let i=0;i<5;i++)k.board(HONEY[i%3],[0,.278,-.24+i*.12],[.9,.022,.1],undefined,.008)
   pair(s=>pair(t=>{for(const y of [.62,.84])k.turned(0xdfe5ea,'metal',[[0,0],[.0085,0],[.006,.006],[0,.008]],[s*.462,y,t*.35],10,[t*PI/2,0,0])}));label(k,'sign',[0,.735,.3265],.26,.065)
   return {shade:.72}
 }
}
// Clay pots. The plants in them are scans, of which scans.js keeps what grows out
// above `soil`.
export const pots={
 ivy:{x:.035,z:.035,soil:.385,inner:.158,color:0xe07a3e,side:[[0,.004],[.118,.004],[.122,0],[.132,.004],[.134,.014],[.128,.028],[.112,.05],[.094,.076],[.088,.09],[.094,.098],[.098,.104],[.094,.112],[.102,.13],[.125,.21],[.146,.3],[.151,.322],[.158,.328],[.16,.336],[.156,.344],[.158,.35],[.168,.356],[.176,.368],[.178,.392],[.174,.408],[.165,.414],[.157,.408],[.154,.38]]},
 plant:{x:.055,z:.11,soil:.38,inner:.226,color:0xb9583a,side:[[0,.004],[.16,.004],[.166,0],[.174,.006],[.182,.02],[.222,.095],[.252,.165],[.263,.215],[.258,.265],[.24,.303],[.23,.32],[.231,.333],[.243,.343],[.262,.352],[.276,.366],[.279,.384],[.272,.4],[.256,.408],[.238,.404],[.228,.392],[.224,.37]]}
}
const shapes=new Map()
export function gardenShape(name){
 if(!shapes.has(name)){
   const k=kit(looks,.6),pot=pots[name]
   if(pot){
     // As tall as it is drawn here, under the stem of the scanned plant.
     k.turned(pot.color,'clay',pot.side,[0,0,0],56);k.turned(0x5a4030,'soil',[[0,pot.soil+.004],[pot.inner*.6,pot.soil+.002],[pot.inner,pot.soil-.004]],[0,0,0],40)
     const g=k.done({shade:.66,to:.5});g.computeBoundingBox();const size=max(...pot.side.map(p=>p[1]),2*max(...pot.side.map(p=>p[0])))
     shapes.set(name,g.scale(size,size,size).translate(pot.x,0,pot.z))
   }else{
     const o=builds[name](k),g=k.done(o)
     if(o.mid){g.computeBoundingBox();g.translate(0,-g.boundingBox.max.y/2,0)}
     shapes.set(name,g)
   }
 }
 return shapes.get(name)
}
Object.assign(builds,{
 // ---- Things to push about. `mid`: the origin lies in the middle, as they roll.
 pot(k){
   k.turned(0xc4683c,'clay',[[0,0],[.3,0],[.312,.006],[.318,.02],[.4,.52],[.404,.545],[.472,.556],[.486,.572],[.5,.8],[.494,.822],[.478,.834],[.458,.83],[.446,.812],[.432,.62],[.372,.52],[.296,.05],[.05,.045],[.046,.02]],[0,0,0],56)
   k.turned(0xb35a32,'clay',[[.351,.2],[.357,.206],[.361,.23],[.359,.238]],[0,0,0],56)
   return {shade:.7,to:.3}
 },
 tin(k){
   k.turned(0xcf4430,'gloss',[[0,.014],[.3,.014],[.306,0],[.326,0],[.334,.01],[.334,.03],[.324,.042],[.324,.8],[.334,.812],[.334,.832],[.322,.842],[.3,.836],[0,.836]],[0,0,0],52)
   for(const y of [.11,.74])k.turned(0xf6ead0,'satin',[[.3245,y],[.3265,y+.002],[.3265,y+.022],[.3245,y+.024]],[0,0,0],52)
   for(const a of [0,PI])wrap(k,'tin',[0,.425,0],.3262,.8,.4,a)
   // A white screw cap with a milled edge.
   k.turned(0xe9edf0,'metal',[[.2,.83],[.244,.834],[.244,.87],[0,.87]],[0,0,0],40);k.turned(0xf3efe4,'satin',[[0,.862],[.25,.862],[.258,.87],[.258,.975],[.25,.992],[.232,1],[.216,.992],[0,.99]],[0,0,0],48);for(let i=0;i<32;i++){const a=i*PI/16;k.box(0xf3efe4,'satin',[cos(a)*.258,.922,sin(a)*.258],[.012,.09,.018],.005,[0,-a,0])}
   return {shade:.74,to:.2}
 },
 sprayB(k){
   k.turned(0x7a4fb0,'gloss',[[0,.02],[.13,.012],[.15,0],[.164,.002],[.171,.012],[.171,.026],[.162,.036],[.162,.71],[.17,.72],[.17,.736],[.16,.748],[.148,.77],[.11,.812],[.074,.83],[0,.832]],[0,0,0],44);k.turned(0xd3dae2,'metal',[[.151,.754],[.158,.757],[.157,.766],[.148,.774],[.112,.811],[.09,.826]],[0,0,0],44)
   for(const a of [0,PI])wrap(k,'spray',[0,.375,0],.1632,.3,.6,a)
   // Nozzle on its cup, the hole in front.
   k.turned(0xd3dae2,'metal',[[.06,.828],[.075,.834],[.078,.848],[.066,.856],[0,.854]],[0,0,0],30);k.turned(0xf6ead0,'satin',[[0,.85],[.044,.85],[.05,.858],[.05,.93],[.058,.94],[.058,.985],[.05,.998],[.03,1],[.02,.992],[0,.99]],[0,0,0],30);k.turned(DARK,'satin',[[0,0],[.012,0],[.012,.004],[0,.004]],[0,.963,.0565],12,[PI/2,0,0])
   return {shade:.78,to:.2}
 },
 // A planting trowel: a hollow blade with a ridge, a bent neck and a turned grip.
 trowel(k){
   const steel=0xb9c4cf,nx=14,nz=22
   for(const s of [1,-1]){
     const g=new T.PlaneGeometry(1,1,nx,nz),p=g.attributes.position
     for(let i=0;i<p.count;i++){const u=p.getX(i)*2,t=.5-p.getY(i),wide=.142*Math.sqrt(max(0,1-max(0,(t-.36)/.64)**2.3))*(.84+.16*min(1,t/.3)*1),up=.058*u*u*(1-.55*t)-.012*(1-min(1,abs(u)*5))*(1-t)
       p.setXYZ(i,u*wide,-.12+up+.028*max(0,.2-t)*5+(s>0?.005:-.005)*(abs(u)>.99||t>.99?.4:1),.005+t*.495)}
     if(s<0){const I=g.index.array;for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]]}
     g.computeVertexNormals();k.add(g,steel,'metal')
   }
   // The worn edge shines.
   {const edge=[];for(let i=0;i<=30;i++){const a=(i/30*2-1),t=.36+.64*cos(a*PI/2),w=.142*Math.sqrt(max(0,1-((t-.36)/.64)**2.3)),x=sign(a)*w;edge.push([x,-.12+.058*(1-.55*t)*(w/.142)**2,.005+t*.495])}k.pipe(0xe8eef3,'metal',edge,.0055,{steps:70,n:7})}
   k.pipe(0x8d99a6,'metal',[[0,-.118,.1],[0,-.108,.03],[0,-.06,-.02],[0,.01,-.045],[0,.045,-.1],[0,.05,-.17]],.0165,{steps:34,n:14});k.turned(0x8d99a6,'metal',[[0,0],[.03,.004],[.024,.05],[.016,.1],[0,.11]],[0,-.119,.12],18,[-PI/2+.05,0,0])
   k.turned(0xb9743a,'satin',[[.018,0],[.03,.004],[.034,.02],[.03,.045],[.036,.09],[.045,.17],[.044,.24],[.035,.3],[.036,.325],[.028,.345],[0,.35]],[0,.05,-.15],30,[-PI/2+.1,0,0]);k.turned(BRASS,'metal',[[.02,0],[.0325,0],[.0345,.006],[.0345,.034],[.032,.04]],[0,.05,-.146],26,[-PI/2+.1,0,0])
   k.pipe(0xd2402c,'matte',[[0,.095,-.47],[.035,.075,-.5],[.055,.04,-.47],[.03,.035,-.43],[0,.09,-.455]],.0055,{closed:true,steps:36,n:7})
   return {shade:.85,mid:true}
 },
 // A rubber torch, lens up.
 torch(k){
   const red=0xcf4430,rubber=0x34373f
   k.turned(red,'satin',[[0,.04],[.088,.04],[.092,.05],[.092,.62],[.1,.65],[.13,.72],[.134,.74]],[0,0,0],40);k.turned(rubber,'matte',[[0,0],[.08,0],[.098,.012],[.104,.03],[.104,.1],[.098,.112],[.088,.114]],[0,0,0],40)
   for(let i=0;i<9;i++)k.turned(rubber,'matte',[[.09,0],[.1,.004],[.102,.014],[.1,.024],[.09,.028]],[0,.17+i*.036,0],36)
   k.turned(rubber,'matte',[[.12,.7],[.146,.72],[.162,.75],[.168,.78],[.168,.965],[.162,.985],[.15,1],[.138,.994],[.136,.97]],[0,0,0],44);for(let i=0;i<12;i++){const a=i*PI/6;k.box(rubber,'matte',[cos(a)*.166,.86,sin(a)*.166],[.018,.17,.034],.008,[0,-a,0])}
   k.turned(0xe8eef3,'metal',[[.137,.978],[.128,.94],[.104,.88],[.07,.83],[.036,.805],[0,.8]],[0,0,0],44);k.turned(0xfff0c0,'glow',[[.026,.79],[.034,.83],[.036,.86],[.026,.885],[0,.895]],[0,0,0],20)
   k.box(rubber,'matte',[0,.59,.092],[.05,.12,.03],.012);k.box(0xf0a63a,'satin',[0,.6,.108],[.026,.05,.018],.008)
   return {shade:.9,mid:true}
 },
 // A rubber mallet, head at the end of +x.
 mallet(k){
   k.turned(0x33363e,'matte',[[0,-.164],[.076,-.164],[.09,-.158],[.099,-.144],[.103,-.12],[.1,-.07],[.092,-.05],[.092,.05],[.1,.07],[.103,.12],[.099,.144],[.09,.158],[.076,.164],[0,.164]],[.386,.164,0],44)
   for(const y of [-.055,.043])k.turned(0xf0a63a,'satin',[[.09,y],[.0945,y+.002],[.0945,y+.01],[.09,y+.012]],[.386,.164,0],44)
   k.turned(0xd9954c,'satin',[[0,-.5],[.026,-.498],[.036,-.485],[.04,-.45],[.037,-.36],[.03,-.24],[.026,-.05],[.026,.29],[.03,.31],[.03,.492],[.022,.498],[0,.498]],[0,.164,0],28,[0,0,-PI/2])
   k.turned(0xcf4430,'satin',[[.0385,-.47],[.0415,-.45],[.0385,-.35],[.036,-.34]],[0,.164,0],28,[0,0,-PI/2])
   return {shade:.9,mid:true}
 }
})
export const gardenNames=[...Object.keys(builds),...Object.keys(pots)]
