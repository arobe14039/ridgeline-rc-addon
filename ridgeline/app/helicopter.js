import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,max,min,sign,hypot}=Math
const Y=new T.Vector3(0,1,0)
// Kestrel H1, laid out like a 700-size pod-and-boom RC helicopter: a painted
// fiberglass canopy over open carbon frames, belt-driven tail and skids.
// One unit is about 26 cm. The nose points to -z and the skids rest at -.85.
const ORANGE=0xff5a10,BLACK=0x15171b,WHITE=0xf1efe8,SILVER=0xc3ccd3,STEEL=0x7d868f
const MAST=1.15,BOOM=.14,TAIL=3.55,RADIUS=3.05,ROOT=.44

export function canvas(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;draw(c.getContext('2d'))
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// Twill weave: diagonal steps of lit and shaded tows.
const weave=()=>{
 const t=canvas(64,64,g=>{
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){
     const v=(i+j)%4<2?47:27
     g.fillStyle='rgb('+[v,v+2,v+6]+')'
     g.fillRect(i*8,j*8,8,8)
   }
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4)
 return t
}

// Canopy stations from nose to tail: z, top, bottom, half width.
const profile=[
 [-2.06,-.2,-.2,0],[-1.99,-.08,-.31,.12],[-1.8,.05,-.4,.21],[-1.42,.29,-.475,.3],
 [-1.02,.54,-.51,.36],[-.62,.71,-.515,.375],[-.25,.765,-.49,.36],[.1,.72,-.43,.335],[.46,.62,-.35,.3]
]
const Z0=-2.1,Z1=.5,Y0=-.55,Y1=.8
function station(s){
 const f=min(.9999,max(0,s))*(profile.length-1),i=Math.floor(f),t=f-i
 const at=n=>profile[max(0,min(profile.length-1,n))]
 const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)]
 return b.map((_,k)=>max(k===3?0:-9,.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))
}
function canopyHalf(side,inner=0){
 const rows=34,cols=20,pos=[],uv=[],index=[]
 for(let j=0;j<=cols;j++){
   const u=j/cols,angle=u*PI
   // The rear edge is cut away around the mast and sweeps back over the frames.
   const reach=.71+.19*sin(angle)**.8
   for(let i=0;i<=rows;i++){
     const [z,top,bottom,w]=station((i/rows)**1.25*reach)
     const c=cos(angle),mid=(top+bottom)/2-.04*(top-bottom)
     const h=c>0?top-mid:mid-bottom
     const y=mid+(h-inner)*sign(c)*abs(c)**.82
     const x=side*max(0,w-inner)*sin(angle)**.8*(1-.2*max(0,c))
     pos.push(x,y,z)
     const along=(z-Z0)/(Z1-Z0)
     uv.push(side<0?along:1-along,(side<0?.5:0)+.5*(y-Y0)/(Y1-Y0))
   }
 }
 for(let j=0;j<cols;j++)for(let i=0;i<rows;i++){
   const a=j*(rows+1)+i,b=a+rows+1
   if((side<0)!==!!inner)index.push(a,b,a+1,b,b+1,a+1)
   else index.push(a,a+1,b,b,a+1,b+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 // Shared normals along the centerline hide the join between the halves.
 const n=g.attributes.normal
 for(const j of [0,cols])for(let i=0;i<=rows;i++){
   const k=j*(rows+1)+i,l=hypot(n.getY(k),n.getZ(k))||1
   n.setXYZ(k,0,n.getY(k)/l,n.getZ(k)/l)
 }
 for(let j=0;j<=cols;j++)n.setXYZ(j*(rows+1),0,0,-1)
 return g
}
// Airbrushed livery, drawn in profile with the nose at the left. The window
// is paint, as on a real model.
function livery(){
 const W=1024,H=512
 return canvas(W,H*2,g=>{
   const X=z=>(z-Z0)/(Z1-Z0)*W,V=y=>(1-(y-Y0)/(Y1-Y0))*H
   const curve=points=>{
     g.beginPath()
     points.forEach((p,i)=>{
       const q=p.map((v,k)=>k%2?V(v):X(v))
       i?g.bezierCurveTo(...q):g.moveTo(...q)
     })
     g.closePath()
   }
   const art=()=>{
     let f=g.createLinearGradient(0,0,0,H)
     f.addColorStop(0,'#ff8a1e');f.addColorStop(.5,'#ff6212');f.addColorStop(1,'#ee4209')
     g.fillStyle=f;g.fillRect(0,0,W,H)
     // Belly, then two sweeping stripes.
     g.fillStyle='#17191e'
     curve([[-2.2,-.3],[-1.6,-.36,-1.1,-.36,-.6,-.2],[-.2,-.07,.2,.1,.6,.2],[.6,0,.6,-.4,.6,-.7],[-.4,-.7,-1.4,-.7,-2.2,-.7]]);g.fill()
     g.fillStyle='#f6f3ea'
     curve([[-2.2,-.235],[-1.6,-.3,-1.1,-.29,-.6,-.13],[-.2,0,.2,.2,.6,.33],[.6,.3,.6,.26,.6,.23],[.2,.12,-.2,-.05,-.6,-.18],[-1.1,-.34,-1.6,-.34,-2.2,-.275]]);g.fill()
     g.fillStyle='#17191e'
     curve([[-.42,.9],[-.36,.55,-.1,.36,.6,.42],[.6,.6,.6,.8,.6,.9]]);g.fill()
     g.strokeStyle='#f6f3ea';g.lineWidth=7
     g.beginPath();g.moveTo(X(-.47),V(.9));g.bezierCurveTo(X(-.42),V(.52),X(-.14),V(.31),X(.6),V(.375));g.stroke()
     // Smoked window with a sky fade and a pinstripe edge.
     curve([[-1.72,.12],[-1.5,.1,-1.0,.08,-.86,.13],[-.74,.18,-.66,.5,-.62,.86],[-1.1,.9,-1.6,.6,-1.72,.12]])
     f=g.createLinearGradient(0,V(.75),0,V(.08))
     f.addColorStop(0,'#5d7c90');f.addColorStop(.35,'#263b4a');f.addColorStop(1,'#0c1218')
     g.fillStyle=f;g.fill();g.lineWidth=9;g.stroke()
     g.strokeStyle='#17191e';g.lineWidth=3;g.stroke()
     g.save();g.clip();g.fillStyle='rgba(225,240,250,.2)'
     g.beginPath();g.moveTo(X(-1.36),V(.9));g.lineTo(X(-1.2),V(.9));g.lineTo(X(-1.42),V(0));g.lineTo(X(-1.58),V(0));g.fill();g.restore()
   }
   const text=(flip)=>{
     const at=z=>flip?W-X(z):X(z)
     g.save();g.textAlign='center';g.textBaseline='middle'
     g.translate(at(-.33),V(.17));g.rotate(flip?.2:-.2)
     g.font='italic 900 82px "Barlow Condensed","Arial Narrow",sans-serif'
     g.fillStyle='#f6f3ea';g.fillText('KESTREL',0,0,250);g.restore()
     g.save();g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f6f3ea'
     g.font='800 44px "Barlow Condensed","Arial Narrow",sans-serif'
     g.fillText('H1 · RESCUE',at(-.8),V(-.36),220);g.restore()
   }
   g.save();g.beginPath();g.rect(0,0,W,H);g.clip();art();text(false);g.restore()
   g.save();g.translate(0,H);g.beginPath();g.rect(0,0,W,H);g.clip()
   g.save();g.translate(W,0);g.scale(-1,1);art();g.restore()
   text(true);g.restore()
 })
}

// Collect parts by finish and bake each finish into one mesh. Colors live in
// the vertices, so the whole airframe costs a handful of draw calls.
export function assembly(finish){
 const lists={},m=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),tint=new T.Color()
 function add(kind,color,geometry,x=0,y=0,z=0,rotation){
   let g=geometry.index?geometry.toNonIndexed():geometry.clone()
   for(const name of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(name))g.deleteAttribute(name)
   if(rotation?.isQuaternion)q.copy(rotation)
   else q.setFromEuler(new T.Euler(...(rotation||[0,0,0])))
   g.applyMatrix4(m.compose(new T.Vector3(x,y,z),q,one))
   if(!g.attributes.color){
     tint.set(color)
     const n=g.attributes.position.count,a=new Float32Array(n*3)
     for(let i=0;i<n;i++)a.set([tint.r,tint.g,tint.b],i*3)
     g.setAttribute('color',new T.BufferAttribute(a,3))
   }
   (lists[kind]??=[]).push(g)
 }
 const v=new T.Vector3(),d=new T.Vector3()
 return {
   add,
   box:(kind,color,x,y,z,w,h,l,rotation,r=.012)=>add(kind,color,new RoundedBoxGeometry(w,h,l,1,min(r,w/3,h/3,l/3)),x,y,z,rotation),
   disc:(kind,color,x,y,z,r,h,rotation,segments=20)=>add(kind,color,new T.CylinderGeometry(r,r,h,segments),x,y,z,rotation),
   rod(kind,color,a,b,r,end=r,segments=10){
     d.set(...b).sub(v.set(...a))
     const l=d.length()
     add(kind,color,new T.CylinderGeometry(end,r,l,segments),...v.addScaledVector(d,.5).toArray(),new T.Quaternion().setFromUnitVectors(Y,d.normalize()))
   },
   tube:(kind,color,points,r,steps=20,segments=8)=>add(kind,color,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),steps,r,segments)),
   ball:(kind,color,x,y,z,r)=>add(kind,color,new T.SphereGeometry(r,10,7),x,y,z),
   // A flat plate drawn in side view (z, y), as cut from carbon sheet.
   sheet(kind,color,x,thickness,outline,holes=[],round=false){
     const shape=round?new T.Shape(new T.SplineCurve(outline.map(p=>new T.Vector2(...p))).getPoints(outline.length*6)):new T.Shape(outline.map(p=>new T.Vector2(...p)))
     for(const [z,y,a,b,turn=0] of holes)shape.holes.push(new T.Path().absellipse(z,y,a,b,0,PI*2,true,turn))
     const g=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:14})
     add(kind,color,g,x+thickness/2,0,0,[0,-PI/2,0])
   },
   build(parent){
     for(const [kind,list] of Object.entries(lists)){
       const o=new T.Mesh(mergeGeometries(list),finish[kind])
       o.castShadow=kind!=='glow';o.receiveShadow=true
       parent.add(o)
       list.forEach(g=>g.dispose())
     }
     return parent
   }
 }
}

// Rotor blade along +x, leading edge at -z. Stations at the paint lines are
// doubled so the tip bands keep hard edges.
function blade(root,tip,chord,thickness,bands){
 const stations=[[root,.42],[root+(tip-root)*.05,.55],[root+(tip-root)*.13,1]]
 for(const [r] of bands.slice(1))stations.push([r,1],[r,1])
 stations.push([tip-chord*.3,1],[tip-chord*.08,.8],[tip,.45])
 const section=[[-.32,0],[-.24,.42],[-.05,.55],[.25,.32],[.68,0],[.25,-.22],[-.05,-.35],[-.24,-.3]]
 const pos=[],color=[],index=[],tint=new T.Color()
 let band=0
 stations.forEach(([r,scale],i)=>{
   if(i&&stations[i-1][0]===r)band++
   tint.set(bands[band][1])
   for(const [z,y] of section){pos.push(r,y*thickness*(1.15-.45*(r-root)/(tip-root)),z*chord*scale);color.push(tint.r,tint.g,tint.b)}
   if(i)for(let k=0;k<8;k++){
     const a=(i-1)*8+k,b=(i-1)*8+(k+1)%8
     index.push(a,b,a+8,b,b+8,a+8)
   }
 })
 const last=(stations.length-1)*8
 for(let k=1;k<7;k++)index.push(last,last+k,last+k+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
// Motion blur left behind each blade, with the tip bands drawn as rings.
export function smear(root,tip,bands,strength){
 const slices=72,radii=[root]
 for(const [r] of bands.slice(1))radii.push(r,r)
 radii.push(tip)
 const pos=[],color=[],index=[],tint=new T.Color(),row=radii.length
 for(let i=0;i<=slices;i++){
   const angle=i/slices*PI*2,behind=(angle/PI)%1
   const alpha=strength*(.16+.84*(1-behind)**2.2)
   radii.forEach((r,k)=>{
     tint.set(bands[k>>1][1])
     pos.push(r*cos(angle),0,r*sin(angle))
     color.push(tint.r,tint.g,tint.b,k?alpha:alpha*1.4)
     if(i&&k&&k%2){const a=(i-1)*row+k-1,b=a+row;index.push(a,a+1,b,b,a+1,b+1)}
   })
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,4))
 // Ghosts swap in a lit material, which turns black without normals.
 g.setIndex(index);g.computeVertexNormals()
 const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}))
 return o
}
function gear(teeth,r,h){
 const shape=new T.Shape()
 for(let i=0;i<teeth;i++)for(const [f,k] of [[0,.95],[.25,1],[.5,1],[.75,.95]]){
   const a=(i+f)/teeth*PI*2
   shape[i||f?'lineTo':'moveTo'](cos(a)*r*k,sin(a)*r*k)
 }
 for(let i=0;i<6;i++)shape.holes.push(new T.Path().absarc(cos(i*PI/3)*r*.55,sin(i*PI/3)*r*.55,r*.2,0,PI*2,true))
 return new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:8}).rotateX(-PI/2)
}

let finish
export const finishes=()=>finish??={
 metal:new T.MeshStandardMaterial({vertexColors:true,metalness:.82,roughness:.31}),
 plastic:new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.52}),
 carbon:new T.MeshPhysicalMaterial({map:weave(),metalness:.25,roughness:.42,clearcoat:.7,clearcoatRoughness:.2}),
 canopy:new T.MeshPhysicalMaterial({map:livery(),metalness:0,roughness:.36,clearcoat:1,clearcoatRoughness:.07}),
 glow:new T.MeshBasicMaterial({vertexColors:true})
}

export function aircraft(scene,model){
 const p=new T.Group(),finish=finishes()
 scene.add(p)
 const {add,box,disc,rod,tube,ball,sheet,build}=assembly(finish)
 for(const s of [-1,1]){
   add('canopy',0,canopyHalf(s))
   add('plastic',0x2b2d30,canopyHalf(s,.014))
   // Rubber grommets hold the canopy to its posts.
   disc('plastic',BLACK,s*.345,.02,.02,.034,.03,[0,0,PI/2],12)
   rod('metal',SILVER,[s*.2,.02,.02],[s*.35,.02,.02],.013)
   // Main side frame with lightening holes, and the battery tray rail.
   sheet('carbon',0xffffff,s*.2,.026,[[-1.2,-.44],[-1.24,-.26],[-.62,-.16],[-.4,.38],[-.28,.46],[.34,.46],[.5,.31],[1.08,.3],[1.13,.24],[1.13,.03],[1.02,-.04],[.8,-.14],[.68,-.46],[.6,-.52],[-1.1,-.52]],
    [[-.86,-.35,.15,.08],[-.46,-.33,.12,.09],[.02,-.36,.15,.075],[.42,-.34,.12,.1],[-.16,.23,.09,.11],[.24,.27,.12,.08],[.62,.05,.1,.11],[.86,.13,.075,.09]])
   for(const [z,y] of [[-1.1,-.48],[-.68,-.24],[-.3,-.48],[-.3,.38],[.02,.38],[.02,-.12],[.4,.38],[.2,-.48],[.6,-.42],[.74,-.1],[.94,.25],[1.08,.25],[1.08,.06],[.94,.02]])
     disc('metal',SILVER,s*.218,y,z,.018,.016,[0,0,PI/2],8)
   // Skids on bowed nylon struts.
   for(const z of [-.62,.5]){
     tube('plastic',BLACK,[[0,-.535,z],[s*.24,-.55,z],[s*.44,-.65,z],[s*.6,-.8,z]],.034,14)
     disc('plastic',BLACK,s*.605,-.808,z,.055,.13,[PI/2,0,0],12)
   }
   tube('metal',SILVER,[[s*.605,-.812,1.02],[s*.605,-.812,.2],[s*.605,-.812,-.95],[s*.605,-.775,-1.17],[s*.605,-.68,-1.32]],.034,26,10)
   disc('plastic',ORANGE,s*.605,-.812,1.04,.041,.1,[PI/2,0,0],12)
   ball('plastic',ORANGE,s*.605,-.675,-1.325,.044)
   // Navigation lights, red on the left.
   box('plastic',BLACK,s*.605,-.762,.86,.05,.035,.1)
   ball('glow',s<0?0xff2436:0x1cff8c,s*.605,-.744,.86,.022)
   // Boom braces from the frame to the clamp.
   rod('carbon',0,[s*.215,-.4,.6],[s*.075,BOOM-.03,2.28],.02)
   disc('metal',ORANGE,s*.217,-.4,.6,.03,.03,[0,0,PI/2],10)
   // Cyclic servos lie along the frames, with horns, pushrods and leads.
   box('plastic',BLACK,s*.285,.33,.32,.13,.125,.27)
   box('metal',ORANGE,s*.285,.33,.32,.135,.045,.2)
   disc('metal',SILVER,s*.285,.41,.24,.03,.035,undefined,12)
   rod('metal',STEEL,[s*.285,.43,.24],[s*.2,.735,.045],.011)
   ball('plastic',BLACK,s*.285,.44,.24,.03);ball('plastic',BLACK,s*.2,.725,.045,.03)
   tube('plastic',0x352019,[[s*.27,.28,.45],[s*.25,.2,.54],[s*.14,.27,.62],[s*.07,.34,.7]],.012,10,5)
 }
 // Decks, standoffs and bearing blocks between the frames.
 box('carbon',0,0,-.5,-.25,.4,.03,1.75)
 box('carbon',0,0,.325,.72,.38,.025,.5)
 for(const [y,z] of [[.4,-.05],[.05,.02]])box('metal',ORANGE,0,y,z,.37,.09,.2)
 for(const [y,z] of [[-.2,.7],[.38,.36],[-.42,.62],[-.42,-.2]])rod('metal',SILVER,[-.2,y,z],[.2,y,z],.022)
 // Battery with shrink wrap, strap and power leads.
 box('plastic',0x1a5dc4,0,-.36,-.92,.3,.23,.98,undefined,.035)
 box('plastic',WHITE,0,-.36,-.92,.305,.12,.42,undefined,.01)
 box('plastic',BLACK,0,-.355,-.62,.315,.245,.07)
 tube('plastic',0xc01818,[[-.06,-.3,-.43],[-.09,-.2,-.25],[-.17,-.22,.1],[-.13,-.3,.55],[-.12,-.18,.72]],.022,18,6)
 tube('plastic',BLACK,[[.06,-.3,-.43],[.09,-.2,-.25],[.17,-.22,.1],[.1,-.31,.55],[-.05,-.18,.74]],.022,18,6)
 // Outrunner motor and pinion, under the main gear.
 disc('metal',STEEL,0,-.29,.44,.165,.2,undefined,24)
 disc('metal',ORANGE,0,-.175,.44,.168,.035,undefined,24);disc('metal',ORANGE,0,-.4,.44,.166,.035,undefined,24)
 for(let i=0;i<12;i++)box('plastic',BLACK,cos(i*PI/6)*.163,-.29,.44+sin(i*PI/6)*.163,.012,.15,.035,[0,-i*PI/6,0])
 disc('metal',SILVER,0,-.06,.41,.075,.2,undefined,14)
 // Speed controller with a finned heat sink on the rear deck.
 box('plastic',BLACK,0,-.16,.84,.26,.1,.32,[-.18,0,0])
 for(let i=0;i<7;i++)box('metal',SILVER,-.096+i*.032,-.085,.83,.011,.06,.28,[-.18,0,0])
 // Flybarless controller on foam, receiver and its two aerials.
 box('plastic',0x9a9da0,0,.345,.78,.15,.025,.17);box('plastic',BLACK,0,.385,.78,.16,.065,.18)
 box('plastic',ORANGE,0,.419,.78,.11,.006,.1)
 box('plastic',0xd8dade,0,.37,.58,.13,.06,.13)
 for(const s of [-1,1])tube('plastic',BLACK,[[s*.05,.39,.6],[s*.13,.45,.72],[s*.19,.5,.95],[s*.21,.62,1.1]],.007,12,4)
 // Tail boom, clamps, pushrod and guides.
 box('metal',ORANGE,0,BOOM,1,.36,.2,.14)
 rod('carbon',0,[0,BOOM,.86],[0,BOOM,TAIL-.05],.077,.077,18)
 box('metal',ORANGE,0,BOOM,2.28,.17,.19,.07)
 rod('metal',STEEL,[.03,BOOM+.115,.95],[.09,BOOM+.09,TAIL-.1],.01)
 for(const z of [1.35,1.85,2.75,3.15]){
   add('plastic',BLACK,new T.TorusGeometry(.082,.014,6,18),0,BOOM,z)
   box('plastic',BLACK,.04,BOOM+.105,z,.035,.05,.03)
 }
 for(const z of [1.5,1.56])add('plastic',z<1.53?WHITE:ORANGE,new T.CylinderGeometry(.0785,.0785,.05,18,1,true),0,BOOM,z,[PI/2,0,0])
 // Tail gearbox and carbon fin.
 for(const s of [-1,1])box('metal',SILVER,s*.05,BOOM,TAIL-.02,.025,.17,.2)
 box('metal',ORANGE,0,BOOM,TAIL-.13,.18,.18,.07)
 rod('metal',STEEL,[-.08,BOOM,TAIL],[.24,BOOM,TAIL],.02)
 box('metal',ORANGE,.1,BOOM+.09,TAIL-.09,.03,.04,.22)
 sheet('carbon',0,-.095,.022,[[3.4,.23],[3.56,.52],[3.76,.84],[3.88,.88],[3.92,.82],[3.82,.5],[3.75,.14],[3.77,-.18],[3.85,-.46],[3.8,-.52],[3.7,-.5],[3.5,-.17],[3.4,.03]],[[3.7,.52,.028,.12,-.42],[3.65,-.17,.025,.09,.45]])
 sheet('plastic',ORANGE,-.095,.026,[[3.685,.72],[3.76,.845],[3.88,.885],[3.925,.82],[3.885,.69]])
 sheet('plastic',ORANGE,-.095,.026,[[3.735,-.38],[3.655,-.4],[3.7,-.505],[3.8,-.525],[3.855,-.46],[3.83,-.38]])
 ball('glow',0xfff6e0,-.095,.93,3.87,.02)
 // Winch: drum between side plates, gear motor and the cable guide.
 for(const s of [-1,1]){
   box('metal',ORANGE,s*.13,-.6,0,.02,.17,.24)
   disc('metal',SILVER,s*.112,-.6,0,.085,.014,[0,0,PI/2],18)
 }
 disc('metal',0x565d64,0,-.6,0,.066,.22,[0,0,PI/2],18)
 for(let i=0;i<9;i++)add('metal',0x9ba2a8,new T.TorusGeometry(.066,.012,5,16),-.092+i*.023,-.6,0,[0,PI/2,0])
 disc('plastic',BLACK,.24,-.6,0,.07,.2,[0,0,PI/2],16);disc('metal',SILVER,.345,-.6,0,.055,.02,[0,0,PI/2],16)
 box('metal',SILVER,0,-.69,0,.26,.018,.1)
 add('metal',STEEL,new T.TorusGeometry(.036,.013,8,18),0,-.71,0,[PI/2,0,0])
 build(p)

 // Swashplate, free to tilt with the cyclic.
 const swash=new T.Group()
 swash.position.y=.745
 const plate=assembly(finish)
 plate.disc('metal',BLACK,0,-.02,0,.16,.045,undefined,24)
 plate.disc('metal',ORANGE,0,.025,0,.135,.04,undefined,24)
 plate.disc('metal',SILVER,0,.045,0,.07,.05,undefined,16)
 for(let i=0;i<4;i++)plate.ball('metal',SILVER,cos(i*PI/2+.4)*.17,-.015,sin(i*PI/2+.4)*.17,.024)
 plate.build(swash)
 // Rotor head: mast, main gear, block, grips and follower links.
 const rotor=new T.Group(),head=assembly(finish)
 rotor.position.y=MAST
 head.rod('metal',SILVER,[0,-1.2,0],[0,.1,0],.036,.036,14)
 head.add('plastic',WHITE,gear(64,.33,.05),0,-1.17,0)
 head.disc('metal',STEEL,0,-1.14,0,.13,.05,undefined,18)
 head.disc('metal',ORANGE,0,-.36,0,.06,.05,undefined,14)
 head.box('metal',BLACK,0,.005,0,.34,.12,.15,undefined,.03)
 head.box('metal',ORANGE,0,.075,0,.16,.035,.12)
 head.ball('metal',SILVER,0,.1,0,.034)
 const bands=[[ROOT,0x24272c],[2.52,WHITE],[2.68,0x24272c],[2.82,ORANGE]]
 const blades=[]
 for(const s of [0,1]){
   const turn=new T.Quaternion().setFromAxisAngle(Y,s*PI),k=s?-1:1
   head.disc('metal',SILVER,k*.2,0,0,.052,.09,[0,0,PI/2],14)
   head.disc('metal',ORANGE,k*.285,0,0,.066,.13,[0,0,PI/2],16)
   for(const y of [-1,1])head.box('metal',ORANGE,k*.42,y*.036,0,.18,.022,.105)
   head.rod('metal',SILVER,[k*.46,-.075,0],[k*.46,.075,0],.02,.02,10)
   head.disc('metal',STEEL,k*.46,.055,0,.034,.02,undefined,6)
   head.box('metal',ORANGE,k*.285,0,-k*.09,.05,.04,.11)
   head.ball('metal',SILVER,k*.285,0,-k*.15,.026)
   head.rod('metal',STEEL,[k*.285,0,-k*.15],[k*.13,-.37,-k*.09],.012)
   for(const [x,y,z] of [[.27,-.04,.143],[.145,-.33,.096]])head.ball('plastic',BLACK,k*x,y,-k*z,.029)
   blades.push(blade(ROOT,RADIUS,.21,.026,bands).rotateX(-.05).applyQuaternion(turn))
 }
 head.build(rotor)
 const spin=(list)=>{
   const g=mergeGeometries(list)
   const o=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.38,transparent:true}))
   o.castShadow=true;return o
 }
 const mainBlades=spin(blades),mainBlur=smear(ROOT,RADIUS,bands,.34)
 rotor.add(mainBlades,mainBlur)

 // Tail rotor, built like the main one and turned on its side.
 const tail=new T.Group(),hub=assembly(finish),small=[[.11,0x24272c],[.4,WHITE],[.45,ORANGE]]
 tail.position.set(.2,BOOM,TAIL)
 hub.box('metal',BLACK,0,0,0,.055,.12,.07)
 hub.disc('metal',ORANGE,-.055,0,0,.05,.03,[0,0,PI/2],14)
 const pair=[]
 for(const s of [-1,1]){
   hub.disc('metal',ORANGE,0,s*.09,0,.032,.09,undefined,12)
   hub.box('metal',ORANGE,0,s*.14,0,.045,.05,.05)
   pair.push(blade(.11,.54,.085,.02,small).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(s>0?0:PI,0,PI/2*s))))
 }
 hub.build(tail)
 const tailBlades=spin(pair),tailBlur=smear(.11,.54,small,.36)
 tailBlur.rotation.z=PI/2
 tail.add(tailBlades,tailBlur)
 p.add(swash,rotor,tail)
 const lean=new T.Euler()
 return {p,model,fly(position,q,blend,dt=0,rpm=1){
   p.position.lerp(position,blend);p.quaternion.slerp(q,blend)
   rotor.rotation.y+=dt*43*rpm;tail.rotation.x=-rotor.rotation.y*3.4
   lean.setFromQuaternion(p.quaternion,'YXZ')
   swash.rotation.set(lean.x*.55,0,lean.z*.55)
   // Blades dissolve into their own blur as the head comes up to speed.
   const blur=min(1,max(0,(rpm-.25)/.6))
   mainBlades.material.opacity=1-.42*blur;tailBlades.material.opacity=1-.6*blur
   mainBlur.visible=tailBlur.visible=blur>0
   mainBlur.material.opacity=tailBlur.material.opacity=blur
 }}
}

// Lifting electromagnet. The origin is the shackle where the cable ends and
// the pole face hangs REACH below it.
export const REACH=.34
export function liftMagnet(){
 const p=new T.Group(),{add,disc,rod,ball,tube,build}=assembly(finishes())
 disc('metal',0x4b5259,0,-.265,0,.3,.13,undefined,32)
 disc('metal',SILVER,0,-.33,0,.285,.02,undefined,32)
 add('metal',ORANGE,new T.CylinderGeometry(.2,.29,.05,32),0,-.177,0)
 add('plastic',BLACK,new T.TorusGeometry(.3,.016,6,32),0,-.215,0,[PI/2,0,0])
 disc('metal',SILVER,0,-.13,0,.07,.06,undefined,16)
 for(let i=0;i<6;i++)disc('metal',SILVER,cos(i*PI/3)*.17,-.15,sin(i*PI/3)*.17,.022,.02,undefined,6)
 rod('metal',STEEL,[0,-.12,0],[0,-.06,0],.024)
 add('metal',SILVER,new T.TorusGeometry(.042,.013,8,18),0,-.035,0)
 ball('metal',STEEL,0,.012,0,.028)
 tube('plastic',0xb01616,[[.02,.02,.01],[.08,-.03,.03],[.13,-.09,.04],[.11,-.16,.03]],.011,12,5)
 build(p)
 const lamp=new T.MeshStandardMaterial({color:0x1d2226,emissive:0x16ffa8,emissiveIntensity:0,roughness:.4})
 const ring=new T.Mesh(new T.TorusGeometry(.302,.02,8,40),lamp)
 ring.rotation.x=PI/2;ring.position.y=-.29;p.add(ring)
 return {p,power(on){lamp.emissiveIntensity=on?1.8:0}}
}
