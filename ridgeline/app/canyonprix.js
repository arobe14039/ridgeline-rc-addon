// Red Rock Canyon Run: a track for race mode only. From a mining town on the rim
// down to the river, through the mine, over a high trestle and past the geysers.
// Layout, surfaces and contact; canyonscape.js draws it. One unit is about 4 cm.
import {islandSolids} from './raceislands.js'
import {layTrack} from './racetrack.js'
import {CatmullRomCurve3,Vector3} from './node_modules/three/build/three.module.js'
const {abs,max,min,sin,cos,exp,hypot,PI}=Math
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
export const COURSE=7
export const title='Red Rock Canyon Run'
// A pillar of rock holds up the roof of the mine; the road runs on both sides.
export const pillar={from:449,to:460,half:4.4}
export const mine={from:424,to:488}
export const trestle={from:504,to:618}
// Iron gratings in the deck, and the gallows from which an ore bucket swings over it.
export const grates=[[533.6,538.6],[574,579],[588,593]]
export const derrick={at:546,rope:12}
// The short way past the trestle: a narrow tunnel through the rock inside its bend,
// free of boost pads: it pays by being short, if a car gets past the stamps. `cave`: where the rock covers it.
const cut={name:'Stamp Mill Tunnel',from:483,to:627,side:-1,points:[[-85,-81.6],[-90.1,-76.5],[-92,-69.5],[-92,-60],[-92,-50],[-91.6,-43],[-89.6,-36.5],[-85,-31.6]],soft:24,wide:3.6,left:.5,right:.5,lift:6,cogs:[[23,0],[38,-1.4],[41,1.4],[58,0]]}
export const cave={from:23,to:59}
export const river={from:292,to:334,mid:319,level:.62}
// The hole in the rock that cars leap through, between two waterfalls.
export const gate={at:296,high:21.6,reach:21.8}
// Where the ore train crosses the road. `seen`: when it was last on its way.
export const crossing={at:352,seen:-1e9}
// The slot canyon: from, to, the towers inside its bends [distance, how far to the
// left, radius, height] and the arrow boards on its wall.
export const narrows={from:742,to:824,towers:[[759,24,4.6,15],[801,24,4.4,14]],arrows:[750,758,766,794,802,810]}
// ---- The land: it follows the road up and down, so there are no steps, and
// opens into a gorge under the trestle.
let coarse=null
function follow(x,z){
 coarse??=layout.path.filter((p,i)=>i%28===0)
 let sum=0,all=0
 for(const p of coarse){const w=1/((p.x-x)**2+(p.z-z)**2+60)**2;sum+=w*p.lift;all+=w}
 return sum/all
}
export const gorge=(x,z)=>{
 let d=Infinity
 for(const p of span??=layout.path.filter(p=>p.distance>trestle.from+8&&p.distance<trestle.to-8&&p.i%8===0))d=min(d,hypot(p.x-x,p.z-z))
 return 1-ease((d-15)/16)
}
let span=null
// The river falls from the north wall, crosses the road at the ford and ends in
// a lake below Main Street.
export const stream=[[100,-124],[88,-88],[62,-50],[37,-15],[19,16],[8,46]],lake={x:6,z:50,r:13}
// Where the left one of the two waterfalls runs off to the river.
export const creek=[[63,13],[50,12],[36,4],[27,3]]
export const bank=(x,z)=>{
 let d=hypot(x-lake.x,z-lake.z)-lake.r
 for(const [way,wide] of [[stream,5.5],[creek,4]])for(let i=1;i<way.length;i++){const [a,b]=way[i-1],[u,v]=way[i],t=max(0,min(1,((x-a)*(u-a)+(z-b)*(v-b))/((u-a)**2+(v-b)**2)));d=min(d,hypot(a+(u-a)*t-x,b+(v-b)*t-z)-wide)}
 return d+1.6*sin(x*.31+z*.12)*cos(z*.27)
}
const land=(x,z)=>{
 const wild=follow(x,z)-.45+.5*sin(x*.047+1)*cos(z*.053)+.28*sin(x*.13-z*.09)-15*gorge(x,z),k=ease((bank(x,z)+1)/19)
 return min(wild,-.7+(wild+.7)*k)
}
export const layout=layTrack({
 bounds:{x0:-152,x1:154,z0:-122,z1:120},land,skirt:9,start:[-44,90],
 corners:[[-122,86,24],[-70,93,60],[66,87,27],[60,36,21],[126,40,24],[122,-18,24],[60,-17,60],[14,-20,18],[24,-92,24],[-50,-84,70],[-122,-94,26],[-116,-18,22],[-44,-28,20],[-52,34,21],[-124,28,22]],
 wide:[[0,9.6],[60,9.6],[88,10.2],[114,10.2],[124,9.6],[160,9.6],[182,10.2],[250,10.2],[266,9.4],[296,9.8],[324,10],[352,9.8],[378,10],[414,9.8],[432,10],[444,14.6],[465,14.6],[484,9.6],[505,10],[545,10],[556,9.4],[580,9.8],[606,9.6],[630,10],[708,10],[722,9.4],[744,10],[815,10],[836,9.6]],
 left:[[0,1.9],[82,1.9],[92,4],[112,4],[124,1.9],[176,1.9],[190,4.4],[244,4.4],[258,1.9],[376,1.9],[388,4],[410,4],[422,1.9],[738,1.9],[750,4.2],[808,4.2],[822,1.9]],
 right:[[0,1.9],[126,1.9],[136,3.8],[152,3.8],[164,1.9],[320,1.9],[330,3.6],[346,3.6],[358,1.9],[626,1.9],[638,4.4],[702,4.4],[716,1.9]],
 lift:[[0,12],[104,12],[204,8.6],[262,8.4],[284,8.4],[300,5.4],[319,0],[334,.2],[372,1.6],[420,3.6],[486,4.6],[512,7],[606,7],[650,4.6],[700,3.8],[732,4],[830,11.6],[846,12]],
 bank:[[74,0],[90,3.6],[112,3.6],[122,-1],[130,-3.6],[154,-3.6],[166,0],[178,4],[250,4],[262,0],[320,0],[334,-2.8],[348,-2.8],[360,0],[370,0],[384,3.8],[412,3.8],[424,0],[492,0],[508,3.4],[542,3.4],[556,1],[572,3.2],[600,3.2],[612,0],[622,0],[634,-4.6],[706,-4.6],[718,0],[734,0],[748,5],[812,5],[828,0]],
 // The leap down to the river, on a hill that falls away under the cars so that they land softly, and the tabletop between the geysers and the slickrock.
 ramps:[[260,272,1.4,318],[712,722,1.3,738]],
 humps:[[836,.6,3.4],[848,.6,3.4]],
 // A cart ramp beside the pillar.
 kickers:[[450,460,1.15,6.4,12.6]],
 islands:[[pillar.from,pillar.to,pillar.half,-1]],
 cuts:[cut]
})
const {near,level,path,beside}=layout
export const pads=[[34,-5.4],[34,5.4],[106,7],[214,7.4],[252,0],[330,-6.8],[362,3.4],[364,-3.4],[440,9.4],[492,4.4],[528,7],[560,-4],[562,4],[652,-7],[706,-3],[772,7.4],[826,0],[868,-5],[868,5]]
export const boxes=[[60,-6.8,6.8,6],[168,-6.4,6.4,6],[286,-6,6,5],[366,-6.4,6.4,5],[454,-12.4,-7.4,3],[482,-6.4,6.4,5],[614,-6.2,6.2,5],[730,-6,6,5],[856,-6.4,6.4,6]]
export const cogs=[[16,0],[78,-5],[94,-6.6],[108,-6.4],[132,6],[146,6.4],[186,-6],[204,-6.8],[224,-7],[244,-6],[264,0],[282,3],[306,3],[322,5],[340,6.4],[380,-5],[396,-6.4],[410,-6],[434,0],[456,-6.4],[470,-3],[510,-5],[526,-6.4],[544,-6],[580,-6],[598,-5],[630,4],[650,6.6],[672,6.8],[694,6],[716,0],[742,-4],[758,-6.6],[780,-7],[804,-6.4],[840,0]]
// What moves on the road. The geysers take turns: one after the other goes off and
// throws whoever is over it into the air, towards the boost and the ramp behind.
export const hazardKinds={
 oretrain:{name:'ore train',radius:1.7,effect:'spin',move:'pass',long:7.4,high:2.6,reach:20,share:.56,dusty:false,voice:['spot-train',1.15,.75,46],
   sign(c){c.fillRect(-44,-14,62,34);c.fillRect(-2,-44,34,44);c.fillRect(-36,-36,12,24);for(const x of [-28,2,24]){c.beginPath();c.arc(x,28,11,0,7);c.fill()}c.beginPath();c.moveTo(-44,20);c.lineTo(-62,34);c.lineTo(-44,34);c.fill()}},
 geyser:{name:'geyser',radius:2,effect:'launch',move:'burst',high:3,warn:1.2,last:1.5,voice:['roll-water',1.5,.8,40],
   sign(c){c.beginPath();c.ellipse(0,42,44,10,0,0,7);c.fill();for(const [x,y,b] of [[0,-56,0],[-20,-34,-24],[20,-34,24]]){c.beginPath();c.moveTo(x*.3,38);c.quadraticCurveTo(x*.4,y,x+b*.8,y+12);c.stroke()}}},
 stamp:{name:'stamp mill',radius:2.7,effect:'flat',move:'burst',high:3,warn:1.1,last:1.3,voice:['roll-wood',.5,.7,30],
   sign(c){c.fillRect(-30,-46,60,16);c.fillRect(-9,-34,18,44);c.fillRect(-26,6,52,18);c.fillRect(-46,38,92,8)}},
 orebucket:{name:'ore bucket',radius:1.75,effect:'bump',move:'swing',high:3,dusty:false,voice:['roll-wood',.55,.5,30],
   sign(c){c.beginPath();c.moveTo(-26,2);c.lineTo(26,2);c.lineTo(18,44);c.lineTo(-18,44);c.fill();c.beginPath();c.arc(0,2,24,PI,0);c.stroke();c.beginPath();c.moveTo(0,-22);c.lineTo(0,-48);c.stroke();for(const s of [-1,1]){c.beginPath();c.moveTo(s*58,22);c.lineTo(s*38,8);c.lineTo(s*38,36);c.fill()}}}
}
export const hazards=[['tumbleweed',194,5.6,0],['tumbleweed',206,6.4,.45],['oretrain',crossing.at,9.4,.2,{way:1}],['tumbleweed',400,6,.3],
 ['orebucket',derrick.at,4.8,0,{rope:derrick.rope,wide:6.6}],
 ['geyser',674,5.4,0,{side:-5.6}],['geyser',674,5.4,1/3,{side:.4}],['geyser',674,5.4,2/3,{side:6.4}],['stamp',495,4.4,.3,{cut:[0,31]}]]
// [from, name, note, surface, sound under the tires]
export const sections=[
 [0,'Main Street','Start and finish','dust','dirt'],[78,'Rimrock','Edge of the canyon','rock','stone'],[164,'Eagle Bend','Long slide left','dust','dirt'],[258,'River Leap','Down to the water','rock','stone'],
 [290,'The Ford','Splash through','wet','stone'],[340,'Cottonwood','Out of the river','dust','dirt'],[422,'Lost Mine','Boxes or boost','mine','dirt'],[490,'High Trestle','Do not look down','timber','wood'],
 [622,'Geyser Basin','Long slide right','salt','dirt'],[710,'The Slickrock','Jump into the canyon','rock','stone'],[742,'Echo Canyon','Between the walls','rock','stone'],[826,'Main Street','Home','dust','dirt']
]
export const {sectionAt,places,regionAt}=layout.name(sections,'The Canyon')
const chart={dust:[206,146,98],rock:[190,104,70],wet:[84,140,150],mine:[104,76,60],timber:[150,112,76],salt:[222,204,172]}
layout.chart={extent:154,z:-1}
layout.colorAt=(x,z)=>{
 if(layout.outside(x,z,0))return null
 const s=near(x,z)
 if(!s||s.off>s.p.right||-s.off>s.p.left)return gorge(x,z)>.5?[96,58,44]:[150,86,60]
 return s.p.cut!==undefined?[120,86,66]:abs(s.off)>s.p.half?[214,170,116]:chart[sectionAt(s.p.distance)[3]]
}
layout.materialAt=(x,z)=>{const s=near(x,z);return !s||s.p.cut!==undefined||abs(s.off)>s.p.half?'dirt':sectionAt(s.p.distance)[4]}
export const posts=islandSolids[COURSE]
const cone=(d,side)=>{const {x,z}=beside(d,side);return {kind:'cone',x,z,mass:.07,core:.2,friction:.7,shapes:[['box',[.43,.06,.43],[0,.06,0],5],['cylinder',[.31,.25],[0,.43,0]],['cylinder',[.3,.12],[0,1.04,0]]]}}
export const loose=[...[[441,0],[439,-1.7],[439,1.7],[464,0]],...[[190,-12.4],[240,-12.4],[640,12.2],[700,12.2],[752,-12],[806,-12],[96,-12.4],[142,12]]].map(([d,s])=>cone(d,s))
export const railway={}
// The steam train goes over the hole in the rock, over the road at Cottonwood and
// back past the lake. `over`: x, z and radius of the rock that carries it.
{
 const {x,z}=beside(gate.at)
 railway.over=[x,z,30];railway.rock=p=>hypot(p[0]-x,p[2]-z)<30
 railway.line=new CatmullRomCurve3([[x+2,22.6,z+30],[x,22.8,z+12],[x,22.8,z-12],[x-1,22.4,z-30],[x-6,20.4,z-47],[x-20,17,z-58],[18,14.6,-71],[-6,13.8,-65],[-25,13.6,-50],[-29,13.4,-28],[-25,13.2,-4],[-14,13.6,16],[6,15.4,29],[30,18.6,35],[x-10,21.6,z+42]].map(p=>new Vector3(...p)),true)
}

// What wheels throw up: the surface of the road, sand beside it, broken stone in the tunnel.
layout.surfaceAt=(x,z)=>{const s=layout.near(x,z);if(!s)return 'dust';if(s.p.cut!==undefined)return 'mine';const kind=sectionAt(s.p.distance)[3];return abs(s.off)>s.p.half&&kind!=='timber'?'dust':kind}
