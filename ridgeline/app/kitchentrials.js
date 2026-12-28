// The offroad trials on the newer land of The Kitchen, the north end of the
// dinner table. See stages.js for how a trial is laid out: trial(id, 1, name,
// grade, [platinum, gold, silver], pen). pastalooks.js draws what is new here.
import {pen,skins,trial,EAST} from './trialkit.js'
const table={...skins.kitchen,step:'ravioli',drum:'rigatoni'},cheese={...skins.kitchen,step:'parmesan',tip:'peel'}

// Every shape of pasta there is, and none of them lies flat.
const spaghettiJunction=()=>pen({x:82,z:-66,a:EAST,w:2.7,skin:table,seed:83}).pace(3)
 .gate().soil(3).step(.34,3,{look:'book'}).step(.38,3.6,{look:'book'}).gate()
 .pace(2.8).run(1).sheet(10,'wave',.5,{n:3,look:'lasagna'}).run(3).gate()
 .pace(3.2).run(1.4).drums(5,{r:.84}).run(3).gate()
 .pace(3).run(1).sheet(11,'ribbon',1.25,{n:1,look:'tagliatelle'}).run(3).gate()
 .bend(1,90,{r:9}).gate().bend(1,90,{r:9}).run(1).gate()
 .pace(3).run(1.4).belt(8,-1.85).run(3).gate()
 .pace(4).run(2).rotten(7,{hold:.45,look:'grissini'}).run(2.6).gate()
 .pace(4).run(.6).swing(7.4,{look:'meatball',t:4,period:5.2}).run(2.4).gate()
 .pace(7).run(6).jump(2.5,{lip:.85,drop:.5}).run(4.6).gate()
 .pace(2.2).run(.6).twist(4,{h:.38}).run(2.4).gate()
 .pace(1.6).run(1.6).land(34).soil(4).gate()
// Soft cheeses in their tray. Each gives way under the wheels and comes back up.
const mozzarella=(p,n,each=2.6,depth=.36)=>{
 const L=n*each;p.cradle(L,depth+1.3,{look:'traybake'})
 for(let i=0;i<n;i++)p.lift(each-.1,{mode:'sink',depth,speed:2.2,back:4},{t:(i+.5)*each,thick:.9,look:'mozzarella',tint:i})
 return p.gap(L)
}
// Up the biggest cheese on the table, and down again over the crackers.
const bigCheese=()=>mozzarella(pen({x:77,z:-104,a:EAST,w:2.6,skin:cheese,seed:89}).pace(6)
 .gate().soil(4).climb(3.3,39,{look:'gouda',w:3.4}).run(3,{w:3.4}).gate()
 .pace(2.2).run(1).pillars([[0,.28],[.3,.04],[.06,.34],[.36,.08],[0,.3]],{each:1.65}).run(3).gate()
 .pace(1.9).run(1).seesaw(7,{tilt:.33,w:2.1}).run(3).gate()
 .pace(2).run(1).sheet(9,'ridge',.58,{look:'emmental'}).run(3).gate()
 .pace(6).run(3).climb(2.9,46,{look:'gouda'}).run(3).pace(3).gate()
 .bend(1,90,{r:10,bank:.8}).gate().bend(1,90,{r:10,bank:.8}).run(1).gate()
 .pace(2.4).run(1).stamps(5,{look:'moka',swing:.36,period:2.8}).run(3).gate()
 .pace(7.7).run(7,{w:3.3}).jump(2.4,{lip:.9,drop:.6}).run(6,{w:3.6}).gate()
 .pace(2.4).run(1),3).run(3).gate()
 .pace(1.8).run(1).shingles(5,{h:.33,rise:-1.9,each:1.6,look:'cracker'}).run(2.4).gate()
 .pace(1.6).run(2.6).land(34,{look:'gouda'}).soil(4).gate()

export const kitchenTrials=[
 trial('spaghetti-junction',1,'Spaghetti Junction','Hard',[45,64,118],spaghettiJunction()),
 trial('big-cheese',1,'The Big Cheese','Extreme',[50,69,130],bigCheese())
]
