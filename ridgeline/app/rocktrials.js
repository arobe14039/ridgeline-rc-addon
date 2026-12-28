// The offroad trials on the newer land of Red Rock Pass. See stages.js for how
// a trial is laid out: trial(id, 0, name, grade, [platinum, gold, silver], pen).
import {pen,skins,trial,NORTH,SOUTH} from './trialkit.js'
const {abs}=Math
// Through the oil field and round its red rock, over what the drillers left.
const drill={...skins.desert,bar:'pipe',drum:'oildrum',tip:'walkbeam'}
const blackGold=()=>pen({x:226,z:-17,a:NORTH,y:3.4,floor:3.4,w:3.4,skin:drill,seed:61}).pace(3)
 .gate().soil(3).climb(2.62,30).run(2.6).gate()
 .pace(2.4).pumps(4,{swing:.28,period:3.6}).run(2.8).gate()
 .pace(2.8).run(.8).drums(4,{r:.76}).run(3).gate()
 .pace(2.2).run(.8).nod(7.4,{tilt:.26,period:4.6}).run(3).gate()
 .pace(2.6).run(.6).shingles(5,{each:1.7,h:.48,look:'tin'}).run(2.6).pace(3).gate()
 .bend(-1,90,{r:12,w:2.5}).gate().bend(-1,90,{r:12,w:2.4}).run(2).gate()
 .pace(2).twist(4,{h:.47,space:2.1,round:true}).run(2.8).gate()
 .pace(3).run(1).ladder(3.2,5.2,{look:'steelbar',each:1,proud:.21}).run(3).gate()
 .pace(6).run(5).jump(2,{lip:.45,up:3,drop:.4}).run(6).pace(3).gate()
 .pace(2.4).run(1.6,{rise:-.35}).land(28).soil(5).gate()
// Up the mineral terraces and past the big geyser. All of it is stone.
const mineral={...skins.desert,deck:'travertine',step:'travertine',bend:'travertine',tray:'hotpool',tip:'tippy'}
const boilingPoint=()=>pen({x:171,z:42,a:SOUTH,y:3.4,floor:3.4,w:3.2,skin:mineral,seed:67}).pace(3)
 .gate().soil(3).stairs(3,.33,2.6,{w:3.6}).run(2.4).gate()
 .pace(1.9).run(.8).cradle(4.2,.85).wobble(4.2,{tilt:.3,w:2.6}).run(.7).pillars([[0,.42],[.42,0],[0,.42]],{each:1.5}).run(2.8).gate()
 .pace(5).run(1).climb(2.46,44).step(.34,2).run(2.8).pace(3).gate()
 .bend(1,90,{r:9,w:2.5}).gate().bend(1,90,{r:9,w:2.4}).run(1.6).gate()
 .pace(3).run(1).sponges(5,{depth:1.5,speed:.5}).run(2.8).gate()
 .pace(2).domes(8.4,[[-.72,1.6,1.05,.42],[.72,3.4,1.05,.42],[-.72,5.2,1.05,.42],[.72,7,1.05,.42]],{look:'crater',edge:4,hole:.42}).run(2.6).gate()
 .pace(2.2).ride(5.4,{rise:2.8,look:'raft'}).run(.8).crest(1,3).run(2).pace(3).gate()
 .bend(-1,180,{r:9,w:2.4}).run(1.6).gate()
 .pace(2).run(1).sheet(9,'moguls',.54,{n:5}).run(3).gate()
 .pace(6.4).run(6).jump(2,{lip:.6,drop:.3}).run(5.6).pace(3).gate()
 .pace(2.4).run(1.6,{rise:-.35}).land(28).soil(4.5).gate()
// Everything that is stone stands on more stone, down into the ground. Nothing
// here has legs, and the lift needs no frame: a geyser pushes it.
const STONE=new Set(['travertine','hotpool'])
function stone(p){
 return {...p,done(){
   const s=p.done()
   s.pieces=s.pieces.filter(o=>o.look!=='post')
   for(const o of s.pieces){
     if(o.look==='sponge')o.look='crust'
     // Boards on a pivot rest on the block below them.
     if(o.type==='tip')o.floor=o.y-.4
     if(!STONE.has(o.look))continue
     o.legs=false;o.thick=o.y+abs(o.rise??0)/(o.type==='arc'?1:2)+(o.h??0)-o.floor+2.4
   }
   return s
 }}
}
export const rockTrials=[
 trial('black-gold',0,'Black Gold','Hard',[50,72,118],blackGold()),
 trial('boiling-point',0,'Boiling Point','Extreme',[62,87,150],stone(boilingPoint()))
]
