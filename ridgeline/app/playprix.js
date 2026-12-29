// Toybox Grand Prix: a track for race mode only, laid out on the Playroom floor by
// somebody with a lot of toys. Over the city rug and the floorboards, up a stairway of
// books, across the bed and off its end, round an orange stunt bend, through a
// cardboard fort painted like outer space and home over building bricks and a toy piano.
// Layout, surfaces and contact; playscape.js draws it. One unit is about 1.5 cm.
import {islandSolids} from './raceislands.js'
import {layTrack} from './racetrack.js'
import {run} from './playtune.js'
const {abs,max,min}=Math
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
export const COURSE=8
export const title='Toybox Grand Prix'
// A tower of rings holds up the roof of the fort; the road runs on both sides.
export const tower={from:622,to:633,half:4.3}
export const fort={from:602,to:660}
export const books={from:214,to:306}
export const stunt={from:470,to:598}
// The mattress: soft round edges, `y` high.
export const bed={x0:-7,x1:137,z0:-125,z1:-49,y:9.3}
const land=(x,z)=>{const d=min(x-bed.x0,bed.x1-x,z-bed.z0+9,bed.z1-z);return bed.y*(1-(1-ease(d/2.6))**2)}
// Straight over the quilt between the pillows, past the feet of a bear that is fast
// asleep: quicker only for whoever has a boost left.
export const nap={name:'Sleepy Bear Pass',from:290,to:437,side:-1,points:[[91.6,-44],[88.6,-50.6],[84,-56],[78,-60.4],[70,-63.4],[60,-64.4],[46,-63.8],[36,-62.6],[27,-59.4],[20.5,-55]],soft:80,wide:3.6,left:.5,right:.5,lift:9.6,humps:[[74,.5,4]],cogs:[[20,0],[25,0],[45,1.8],[59,0],[78,0],[83,0]],rough:true,surface:'duvet',material:'carpet'}
export const layout=layTrack({
 bounds:{x0:-138,x1:138,z0:-126,z1:126},land,start:[-36,86],
 corners:[[95,86,25],[95,26,23],[52,26,21],[52,-18,21],[97,-18,23],[97,-86,26],[12,-86,24],[12,48,23],[-32,48,23],[-32,-84,26],[-98,-84,26],[-98,-36,40],[-72,-2,30],[-98,34,40],[-98,86,26]],
 wide:[[0,9.6],[88,9.6],[108,10.2],[180,10.2],[196,9.6],[248,9.6],[266,9.8],[304,9.6],[322,10.2],[424,10],[440,9.4],[468,9.8],[516,10.2],[582,10.2],[600,9.6],[616,14.4],[638,14.4],[658,9.8],[676,10.2],[760,10.2],[776,9.8],[870,9.8],[890,10.2],[928,10.2],[944,9.6]],
 left:[[0,1.9],[96,1.9],[110,3.8],[180,3.8],[192,1.9],[306,1.9],[320,3.6],[352,3.6],[366,1.9],[380,1.9],[394,3.6],[420,3.6],[432,1.9],[660,1.9],[674,4],[756,4],[768,1.9],[880,1.9],[894,4],[926,4],[938,1.9]],
 right:[[0,1.9],[190,1.9],[202,3.4],[250,3.4],[262,1.9],[504,1.9],[520,3.8],[576,3.8],[590,1.9]],
 lift:[[0,.16],[214,.16],[304,9.5],[440,9.5],[498,.16]],
 bank:[[90,0],[108,3.4],[180,3.4],[192,0],[204,-3],[250,-3],[260,0],[272,2],[290,2],[302,0],[316,2.6],[352,2.6],[366,0],[380,0],[394,2.8],[420,2.8],[432,0],[500,0],[520,-5.6],[578,-5.6],[594,0],[656,0],[674,3.8],[758,3.8],[772,.8],[790,0],[804,-1.6],[838,-1.6],[850,0],[880,0],[894,3.8],[926,3.8],[940,0]],
 // A cardboard tabletop on the rug, and the leap off the end of the bed.
 ramps:[[54,64,1.3,82],[427,441,2.2,476]],
 cuts:[nap],
 kickers:[[623,633,1.15,6.2,12.4]],
 islands:[[tower.from,tower.to,tower.half,-1]]
})
const {near,level}=layout
export const {beside}=layout
// Only the middle of the shortcut is deep, so that one boost carries a car through it.
export const deep=[30,50]
const everywhere=layout.rough
layout.rough=(x,z)=>{const r=everywhere(x,z);if(r!==2)return r;const {s}=near(x,z).p;return s>deep[0]&&s<deep[1]?2:false}
export const pads=[[30,-5.4],[30,5.4],[124,7.2],[222,-7],[268,3],[268,7.6],[340,7.2],[420,0],[512,-4],[512,5],[548,-7.4],[612,8.8],[656,0],[700,7.2],[742,7.4],[822,-6.2],[908,7.2],[948,-5],[948,5]]
export const boxes=[[88,-6,6,5],[196,-6.4,6.4,5],[312,-6.4,6.4,5],[497,-6,6,5],[596,-6.2,6.2,5],[627,-12.2,-7.2,3],[714,-6.4,6.4,6],[828,-6,6,5],[940,-6.4,6.4,6]]
export const cogs=[[14,0],[44,0],[104,-5],[126,-6.6],[150,-6.8],[176,-6],[208,5],[228,6.6],[246,5.6],[268,0],[288,-5],[304,0],[322,-5],[340,-6.6],[366,3],[380,3],[398,-6],[416,-6.4],[434,0],[484,0],[506,4],[522,6.6],[546,7],[570,6.4],[606,0],[626,-6.2],[646,-3],[672,-5],[692,-6.8],[730,-6.6],[754,-6],[780,0],[794,3],[812,6],[838,5],[862,0],[884,-5],[904,-6.8],[924,-6],[956,0]]
// Tin robots walk over the bed and out of the orange curve. The toy train crosses the
// end of the lap between two tunnels, and a ball swings over the brick plate; it is
// high enough at both ends to pass under. The bear beside the shortcut kicks in its sleep: see hazards.js for the settings.
export const hazardKinds={express:{name:'toy train',radius:1.75,effect:'spin',long:6,high:4.5,move:'pass',way:-1,reach:4,share:.39,dusty:false,voice:['roll-wood',1.15,.75,60],
 sign(c){c.beginPath();c.roundRect(-44,-20,58,36,8);c.fill();c.fillRect(8,-44,34,60);c.fillRect(-36,-42,14,26);for(const x of [-30,-4,24]){c.beginPath();c.arc(x,26,13,0,7);c.fill()}}},
 kick:{name:'sleepy kick',radius:1.9,effect:'toss',high:2.6,move:'burst',board:false,dusty:false,voice:['roll-grass',.7,.2,24]},
 wrecker:{name:'swinging ball',radius:2.2,effect:'bump',high:1.7,move:'swing',rope:15,wide:9.4,side:-1,dusty:false,voice:['roll-wood',.5,.3,34],
 sign(c){c.lineWidth=7;c.beginPath();c.moveTo(-34,-44);c.lineTo(34,-44);c.moveTo(20,-44);c.lineTo(-8,8);c.stroke();c.beginPath();c.arc(-16,20,22,0,7);c.fill()}}}
export const hazards=[['robot',374,11,0],['robot',384,11,.5],['robot',570,9.6,.25],['robot',581,9.6,.75],['kick',363,4.4,0,{cut:[0,52],side:-1.1,warn:1.2,last:1.2}],['wrecker',729,6.4,0],['express',880,12.5,.3]]
// [from, name, note, surface, sound under the tires]
export const sections=[
 [0,'City Rug','Start and finish','rug','carpet'],[92,'Floorboards','Long slide left','planks','wood'],[212,'Book Climb','Up the stories','books','paper'],[306,'Bed Top','Soft bends','quilt','carpet'],
 [442,'Pillow Leap','Off the end','planks','wood'],[stunt.from,'Orange Curve','Ride the bank','orange','plastic'],[stunt.to,'Space Fort','Boxes or boost','card','paper'],
 [662,'Brick Yard','Long slide left','brick','plastic'],[run.from,'Piano Run','Play the tune','piano','plastic'],[run.to,'City Rug','Home','rug','carpet']
]
export const {sectionAt,places,regionAt}=layout.name(sections,'The Playroom')
const chart={rug:[84,88,112],planks:[206,146,92],books:[196,84,66],quilt:[96,124,176],orange:[232,112,48],card:[190,148,98],brick:[92,164,104],piano:[232,222,198]}
layout.chart={extent:142,z:0}
layout.colorAt=(x,z)=>{
 if(layout.outside(x,z,0))return null
 const s=near(x,z)
 if(!s||s.off>s.p.right||-s.off>s.p.left)return land(x,z)>4?[70,92,142]:[150,98,60]
 return s.p.cut!==undefined?[222,206,178]:abs(s.off)>s.p.half?[236,214,170]:chart[sectionAt(s.p.distance)[3]]
}
// What the wheels throw up there, see kickup.js.
layout.surfaceAt=(x,z)=>{const s=near(x,z);return !s?'planks':s.p.cut!==undefined?'quilt':sectionAt(s.p.distance)[3]}
layout.materialAt=(x,z)=>{const s=near(x,z);return !s?'wood':s.p.cut!==undefined||abs(s.off)>s.p.half?'carpet':sectionAt(s.p.distance)[4]}
export const posts=islandSolids[COURSE]
const cone=(d,side)=>{const {x,z}=beside(d,side);return {kind:'cone',x,z,mass:.07,core:.2,friction:.7,shapes:[['box',[.43,.06,.43],[0,.06,0],5],['cylinder',[.31,.25],[0,.43,0]],['cylinder',[.3,.12],[0,1.04,0]]]}}
export const loose=[[614,0],[612,-1.7],[612,1.7],[637,0],[112,-12],[176,-12],[206,11.6],[248,11.6],[524,12.2],[574,12.2],[680,-12.2],[752,-12.2],[898,-12.2],[922,-12.2]].map(([d,s])=>cone(d,s))
