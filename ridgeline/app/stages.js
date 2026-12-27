// The offroad trials: three on each course, from Medium to Extreme. Each is one
// line of obstacles split into checkpoints, and every section can be driven
// from a standing start. Layout only: stagekit.js turns it into surfaces and
// stagescape.js draws it.
import {pen,createStage} from './stagekit.js'
const {PI,abs,min,max,hypot}=Math
const EAST=-PI/2,WEST=PI/2,NORTH=0,SOUTH=PI

const skins={
 desert:{deck:'plank',beam:'sleeper',step:'slab',bar:'log',rock:'sandstone',tray:'sandbed',pad:'plank',tip:'plank'},
 kitchen:{deck:'board',beam:'ruler',step:'book',bar:'pin',drum:'can',rock:'potato',tray:'traybake',pad:'board',tip:'board'},
 toys:{deck:'rulerwood',beam:'track',step:'block',bar:'crayon',drum:'drum',rock:'marble',tray:'crate',pad:'storybook',tip:'rulerwood'},
 yard:{deck:'board',beam:'timber',step:'cinder',bar:'log',rock:'stone',tray:'pallet',pad:'ply',tip:'ply'}
}
// Drivers line up a little behind the first checkpoint.
const trial=(id,course,name,grade,medals,p)=>{
 const s=p.done(),[g]=s.gates
 return {id,course,name,grade,medals,start:{x:g.x-g.dx*2.4,z:g.z-g.dz*2.4,y:g.y+.8,a:Math.atan2(-g.dx,-g.dz)},...s}
}

// ---- Red Rock Pass ---------------------------------------------------------------------
// Old mine timbers over the boulder field.
const prospector=()=>pen({x:45,z:13,a:SOUTH,y:2.2,floor:2.2,w:3.5,skin:skins.desert,seed:11}).pace(3)
 .gate().soil(3).logs(3,{h:.34,space:2.1}).step(.4).step(.45,3).gate()
 .pace(2.2).ride(5.4,{rise:3}).run(2.2).rocks(7,{h:[.3,.52]}).run(3).gate()
 .pace(2).chicane(1,{off:1.7}).gate()
 .pace(2).run(1).rails(7,{wide:.92}).run(2.4).seesaw(7,{tilt:.17}).run(3).gate()
 .pace(5.5).run(4.4).jump(1.5,{lip:.45}).run(5).pace(2.6).turn(-1).gate()
 .pace(2).twist(5,{h:.5,round:true}).run(3).gate()
 .pace(2).lean(6,1).run(2).turn(-1).gate()
 .pace(3).run(1).crest(1,3.6).run(2).step(.45).step(.45,3).gate()
 .pace(2.4).drums(4,{r:.8}).run(3).rails(6,{wide:.92,rise:-.8}).run(3).gate()
 .pace(2).rocks(6,{h:[.35,.55]}).run(2.4).ground(3.7).land(32).soil(5).gate()
// A railway that lost most of its sleepers, high over the ridge.
const trestle=()=>pen({x:58,z:5,a:NORTH,y:1,floor:1,w:3,skin:skins.desert,seed:21}).pace(4)
 .gate().soil(3).climb(3,38).run(3).gate()
 .pace(2.2).run(3).rails(8,{rise:1.6,wide:.9}).run(2).chicane(-1,{off:1.9}).gate()
 .pace(2.2).logs(4,{h:.45,space:2,skew:.35}).climb(2.6,42).run(3).gate()
 .pace(2).run(1).seesaw(8,{tilt:.25,w:2.5}).run(2).step(.45,2.6).step(.5,3).gate()
 .pace(7.7).run(6.4).jump(2.4,{lip:.8,drop:.3}).run(5).pace(2.6).turn(1).gate()
 .pace(2).run(7).turn(1).gate()
 .pace(1.9).run(1).rails(6,{rise:.6}).run(1.8,{w:2.3}).pace(4).rotten(6,{rise:-.6,hold:1}).run(3).gate()
 .pace(2.2).rocks(8,{h:[.4,.62]}).run(2.6).gate()
 .pace(2).run(1).wobble(5,{tilt:.22,w:2.5}).run(2).climb(-3.6,42).run(3.4).gate()
 .pace(1.6).twist(4,{h:.4,round:true}).run(2.4).land(40).soil(5).gate()
// Straight up the mesa, one wall after another.
const ladder=()=>pen({x:-51,z:-3,a:NORTH,y:2.6,floor:2.6,w:2.8,skin:skins.desert,seed:31}).pace(6)
 .gate().soil(4).climb(4,46).run(3).gate()
 .pace(3).step(.45,3).step(.48,3).step(.52,3).gate()
 .pace(2.4).run(1).stamps(5).run(1.9).gate()
 .pace(2.4).run(1).rocks(7,{h:[.5,.8],r:[.85,1.3]}).run(3).gate()
 .pace(6).run(3).climb(4.4,49).run(2.8).gate()
 .pace(1.8).run(2).rails(5).seesaw(7,{tilt:.27,w:2.3}).run(3).gate()
 .pace(6).run(4).climb(3.2,49).run(2.4).step(.6,3).turn(1).gate()
 .pace(2).run(8).turn(1).gate()
 .pace(7.7).run(7).jump(3,{lip:1,drop:.6}).run(5).gate()
 .pace(1.9).run(2).lean(5,1.1).rails(5,{rise:-.8}).wobble(5,{tilt:.25,w:2.3}).run(3).gate()
 .pace(3.4).run(2).drums(6,{r:.88,rise:.1}).run(3).crest(1.5,4.4).run(3).gate()
 .pace(1.5).run(2.5).climb(-5,39).run(3).ground(1.2).land(42).soil(5).gate()

// ---- Kitchen ---------------------------------------------------------------------------
// Cookbooks, boards and tins, back and forth over the chopping block.
const choppingBlock=()=>pen({x:15,z:-62,a:EAST,w:3.4,skin:skins.kitchen,seed:41}).pace(3)
 .gate().soil(2.6).stairs(3,.42,2.4).run(3).gate()
 .pace(2.2).logs(4,{h:.36,space:2}).run(2.6).rails(7,{wide:1.04}).run(2).turn(-1,{size:6}).gate()
 .pace(2).run(2,{w:3.4}).turn(-1,{size:6}).gate()
 .pace(2).seesaw(7,{tilt:.18}).run(3).rocks(6,{h:[.3,.5]}).run(2.6).gate()
 .pace(5).run(4).jump(1.5,{lip:.45}).run(4.4).pace(2.6).turn(1,{size:6}).gate()
 .pace(2).turn(1,{size:6}).twist(5,{h:.32,round:true}).run(2.6).gate()
 .pace(3).drums(3,{r:.82}).run(2.88).pace(1.8).scale(4.2,{depth:.38}).run(2).gate()
 .pace(2).land(30).soil(3.4).gate()
// Across the dirty dishes. The water is a long way down.
const sinkOrSwim=()=>pen({x:-18,z:-56,a:NORTH,w:3,skin:skins.kitchen,seed:47}).pace(3)
 .gate().soil(3).step(.45).step(.5).step(.5,3).gate()
 .pace(2.1).run(1).rails(9,{rise:.5}).run(2.4).wobble(5,{tilt:.17,w:2.7}).run(3).gate()
 .pace(3).run(1).drums(5,{r:.92,rise:.08}).run(3).turn(1,{size:6}).gate()
 .pace(2).turn(1,{size:6}).run(3.4,{w:3.6}).seesaw(8,{tilt:.22,w:2.6}).run(3).gate()
 .pace(7).run(6).jump(2.2,{lip:.7,drop:.3}).run(4).pace(2.6).turn(-1,{size:6}).gate()
 .pace(1.9).turn(-1,{size:6}).run(2.4,{w:3.6}).lean(6,.9).run(1.6).rails(6,{rise:.6,wide:.86}).run(3).gate()
 .pace(2.2).sponges(5).run(1.35).turn(1,{size:6}).gate()
 .pace(2).turn(1,{size:6}).run(3.4,{w:3.6}).rails(5,{wide:.86}).run(1.5,{w:2.4}).seesaw(7,{tilt:.24,w:2.4}).run(3).gate()
 .pace(6.5).run(4.6).jump(1.9,{lip:.6,drop:.6}).run(5).gate()
 .pace(1.6).land(40).soil(4).gate()
// Every pot, book and tin the kitchen owns, stacked as high as it goes.
const towerOfBabel=()=>pen({x:-53,z:-56,a:NORTH,w:2.7,skin:skins.kitchen,seed:53}).pace(4)
 .gate().soil(3).step(.42,2.8,{w:3.3}).step(.45,2.8,{w:3.3}).climb(3.4,44,{w:3.1}).run(3).gate()
 .pace(1.9).chicane(1,{off:1.9,w:3.2}).gate()
 .pace(2.2).rocks(7,{h:[.45,.75],r:[.85,1.3]}).run(3).gate()
 .pace(1.8).run(1).rails(6,{rise:.9}).wobble(5,{tilt:.24,w:2.3}).run(3).turn(1).gate()
 .pace(2).run(3).turn(1).gate()
 .pace(2.2).run(1.2).ride(5.2,{rise:4,speed:4.5,look:'toast'}).run(2.3).step(.55,3).gate()
 .pace(7.7).run(7).jump(2.6,{lip:1,drop:.9}).run(5,{w:3.4}).pace(2.6).turn(-1).gate()
 .pace(2).run(3).turn(-1).gate()
 .pace(1.8).run(1).seesaw(7,{tilt:.27,w:2.3}).step(.55,3).gate()
 .pace(1.6).run(2).climb(-5.4,45).run(2.8).land(45).soil(3).gate()

// ---- Playroom ------------------------------------------------------------------------
// Ladders, kerbs and a first seesaw, laid out from the toy box.
const toyBox=()=>pen({x:-104,z:100,a:EAST,w:3.6,skin:skins.toys,seed:3}).pace(3)
 .gate().soil(3).logs(4,{h:.32,space:1.9}).step(.35).step(.35).run(2.5).gate()
 .pace(2.2).keys(10).run(2.5).gate()
 .pace(1.8).run(1).seesaw(7,{tilt:.17}).run(3).step(.4).run(2.5).gate()
 .pace(2).run(3).rails(8,{wide:1.08}).run(3).turn(-1).gate()
 .pace(3).run(4,{rise:1.6}).run(2.4).crest(.9,3.4).run(3).gate()
 .pace(1.8).rocks(7,{h:[.3,.5]}).run(2.5).turn(-1).gate()
 .pace(6).run(5).jump(1.6,{lip:.5}).run(6).gate()
 .pace(3).run(2).drums(4,{r:.9}).run(3).lean(6,.9).run(2).gate()
 .pace(2).step(-.6).step(-.6).run(2).land(28).soil(4).gate()
// Everything on the shelf, balanced on something else.
const shelfLife=()=>pen({x:6,z:96,a:EAST,w:3,skin:skins.toys,seed:8}).pace(3)
 .gate().soil(3).step(.4).step(.45).step(.5,3).gate()
 .pace(2.4).run(2).rails(7,{rise:1}).run(2).rails(7,{rise:-.6}).run(3).gate()
 .pace(2).run(1).stamps(6,{look:'bobber',swing:.36,period:2.7}).run(2.2).run(3).gate()
 .pace(3.4).run(2).drums(5,{r:.92,rise:.08}).run(3.4).turn(-1).gate()
 .pace(4.4).run(3).run(4.4,{rise:4}).run(3).gate()
 .pace(2).run(1).seesaw(8,{tilt:.24,w:2.6}).step(.55,3).turn(-1,{size:6}).gate()
 .pace(7).run(6).jump(2,{lip:.8,drop:.5}).run(7).gate()
 .pace(2).twist(6,{h:.44,round:true}).run(2.4).gate()
 .pace(2).run(2).rails(5).pace(2.8).run(2,{w:2.4}).crest(1.1,3.8,{w:2.4}).run(2).rails(5,{rise:-1}).run(3).gate()
 .pace(1.6).climb(-3,38).run(3).land(38).soil(4).gate()
// Towers of blocks with very little between them.
const blockParty=()=>pen({x:12,z:-62,a:EAST,w:2.7,skin:skins.toys,seed:5}).pace(3)
 .gate().soil(3).step(.4,3,{w:3.4}).step(.42,3,{w:3.4}).step(.45,3,{w:3.4}).step(.5,3,{w:3.4}).gate()
 .pace(5).run(3).run(4,{rise:4.2}).run(3).gate()
 .pace(1.8).run(2).rails(6).run(1.6,{w:2.3}).rails(6,{rise:.8}).run(3).gate()
 .pace(1.8).run(1).seesaw(7,{tilt:.27,w:2.3}).step(.5,2.4).seesaw(7,{tilt:.27,w:2.3}).run(3).gate()
 .pace(7.7).run(7).jump(2.2,{lip:.9,drop:.6}).run(4).pace(2.6).turn(-1).gate()
 .pace(3.4).run(2).drums(6,{r:.95,rise:.1}).run(3).turn(-1).gate()
 .pace(4.6).run(2).rotten(6,{each:1.53,hold:.8,look:'block'}).run(3).gate()
 .pace(2.4).rocks(8,{h:[.42,.68],r:[.85,1.3]}).run(3).gate()
 .pace(4).run(3).crest(1.6,4.8).run(3.4).step(.48,3.2).step(.5,3).gate()
 .pace(1.5).run(2).climb(-4.6,44).run(3.4).land(44).soil(4).gate()

// ---- Backyard ----------------------------------------------------------------------------
// Cinder blocks, scaffold planks and half a woodpile.
const timberYard=()=>pen({x:46,z:39,a:SOUTH,w:3.5,skin:skins.yard,seed:61}).pace(3)
 .gate().soil(3).stairs(3,.42,2.5).run(3).gate()
 .pace(2.1).run(2.4).rails(8,{wide:.92}).run(3).gate()
 .pace(2.4).run(1).logs(4,{h:.34,space:2}).run(3).turn(-1).gate()
 .pace(2).run(2).turn(-1).gate()
 .pace(1.9).seesaw(8,{tilt:.17}).run(3).gate()
 .pace(2.4).run(1).pile(5).run(3).gate()
 .pace(5.6).run(4.6).jump(1.6,{lip:.5}).run(5).pace(2.6).turn(1).gate()
 .pace(2.2).run(3).turn(1).run(1).rocks(7,{h:[.32,.52]}).run(3).gate()
 .pace(2.6).climb(1.4,32).run(2.4).crest(1,3.6).run(2.4).drums(4,{r:.9}).run(3).gate()
 .pace(1.9).lean(6,1).run(2).land(32).soil(5).gate()
// Every obstacle lifts one wheel.
const frameTwister=()=>pen({x:-71,z:-31,a:NORTH,w:3,skin:skins.yard,seed:67}).pace(2.4)
 .gate().soil(3).step(.45).step(.5,3).twist(4,{h:.4,round:true}).run(2.6).gate()
 .pace(2).run(1).pumps(5,{swing:.25}).run(2.2).run(2.8).gate()
 .pace(2.2).logs(4,{h:.48,space:2.1,skew:.45}).run(1.6).climb(2.4,42).run(3).turn(1).gate()
 .pace(1.9).run(3).rails(7,{rise:.7}).run(3).turn(1).gate()
 .pace(2).run(1).rocks(7,{h:[.42,.66]}).run(2.6).gate()
 .pace(7.7).run(6.4).jump(2.3,{lip:.8,drop:.5}).run(5).gate()
 .pace(1.9).run(1).seesaw(8,{tilt:.24,w:2.5}).run(3).gate()
 .pace(2).twist(4,{h:.58,round:true}).run(2.4).gate()
 .pace(1.6).climb(-2,40).run(3).land(40).soil(4).gate()
// Up the steep side of the dirt pile and off the top.
const widowmaker=()=>pen({x:0,z:-36,a:NORTH,w:2.8,skin:skins.yard,seed:71}).pace(6)
 .gate().soil(4).climb(4.4,47).run(3).gate()
 .pace(6).run(3).climb(4,47).run(2.4,{w:3.2}).step(.5,2.8,{w:3.2}).gate()
 .pace(3).run(1).step(.5,2.6).step(.55,2.6).ladder(2.95,3.35,{proud:.12}).run(2.4).gate()
 .pace(2).rocks(6,{h:[.45,.75],r:[.85,1.3]}).turn(-1,{size:6}).gate()
 .pace(1.8).run(2).rails(6).wobble(5,{tilt:.24,w:2.3}).run(3).gate()
 .pace(7.7).run(7).jump(2.9,{lip:1,drop:1}).run(5).pace(2.6).turn(-1).gate()
 .pace(1.9).chicane(1).gate()
 .pace(1.6).run(2.5).climb(-4.4,42).run(3).seesaw(7,{tilt:.27,w:2.3}).run(3).gate()
 .pace(1.5).run(2).climb(-4,42).run(2.8).land(42).soil(4).gate()

// Medal times in seconds: platinum, gold, silver. Finishing is bronze. Gold is a
// clean, careful run in any offroad vehicle and platinum takes real risks.
export const stages=[
 trial('prospector',0,'Prospector’s Trail','Medium',[50,80,125],prospector()),
 trial('trestle',0,'Broken Trestle','Hard',[55,78,130],trestle()),
 trial('ladder',0,'Devil’s Ladder','Extreme',[62,86,150],ladder()),
 trial('chopping-block',1,'Chopping Block','Medium',[42,60,105],choppingBlock()),
 trial('sink-or-swim',1,'Sink or Swim','Hard',[55,78,135],sinkOrSwim()),
 trial('babel',1,'Tower of Books','Extreme',[48,66,120],towerOfBabel()),
 trial('toy-box',2,'Toy Box Trail','Medium',[46,66,110],toyBox()),
 trial('shelf-life',2,'Shelf Life','Hard',[52,74,125],shelfLife()),
 trial('block-party',2,'Block Party','Extreme',[54,75,130],blockParty()),
 trial('timber-yard',4,'Timber Yard','Medium',[48,70,115],timberYard()),
 trial('frame-twister',4,'Frame Twister','Hard',[48,68,115],frameTwister()),
 trial('widowmaker-climb',4,'The Widowmaker','Extreme',[52,70,125],widowmaker())
]
// How far a point is from the nearest trial on a course, up to its edge.
export const beside=(course,x,z)=>stages.reduce((d,s)=>s.course===course?s.path.reduce((d,p)=>min(d,hypot(p.x-x,p.z-z)-p.half),d):d,Infinity)
export const byCourse=[0,1,2,3,4,5].map(course=>createStage(stages.filter(s=>s.course===course)))
