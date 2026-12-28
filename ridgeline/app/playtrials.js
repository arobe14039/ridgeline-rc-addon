// The offroad trials on the newer land of the Playroom, the games room. See stages.js
// for how a trial is laid out: trial(id, 2, name, grade, [platinum, gold, silver], pen).
import {pen,skins,trial,NORTH,SOUTH} from './trialkit.js'
// Sofa cushions in a row: each sinks for whoever stops on it, and rises again.
const cushions=(p,n,{each=1.9,depth=.42,speed=.7}={})=>{
 p.cradle(n*each,depth+1.2)
 for(let i=0;i<n;i++)p.lift(each-.06,{mode:'sink',depth,speed,back:1.6},{t:(i+.5)*each,thick:1,look:'cushion',tint:i})
 return p.gap(n*each)
}
// Up in the lift like a marble, then down through everything a marble meets.
const marbleRun=()=>pen({x:408,z:20.5,a:SOUTH,w:3.5,skin:skins.toys,seed:17}).pace(3)
 .gate().soil(3).step(.34,2.4).step(.38,3).run(2).gate()
 .pace(2.2).run(1).ride(5.4,{rise:3,look:'marblelift'}).run(3).gate()
 .pace(2.6).run(1).sheet(9,'gutter',.8,{look:'chute'}).run(3).gate()
 .pace(2.4).run(1).domes(7.6,[[-.75,1.2,.9,.4],[.75,3,.9,.44],[-.75,4.8,.9,.44],[.75,6.5,.9,.4]],{look:'marble'}).run(2.6).gate()
 .pace(3).bend(1,90,{r:9}).gate().bend(1,90,{r:9}).run(1).gate()
 .pace(3).run(1).sheet(10,'sag',1.05,{look:'funnel'}).run(2.6).gate()
 .pace(2.4).run(1).pipes(5.6,{r:.42,look:'wire'}).run(2.6).gate()
 .pace(6.4).run(5).jump(1.6,{lip:.5,drop:.4}).run(5).gate()
 .pace(1.9).run(1).nod(6.4,{tilt:.14,period:5.2,look:'flipper'}).run(2.4).gate()
 .pace(1.8).land(30).soil(4).gate()
// The first half: side A up, side B down, and everything on it is playing.
const offTheRecord=()=>pen({x:237,z:-26,a:NORTH,w:3.1,skin:{...skins.toys,step:'sleeve'},seed:23}).pace(3)
 .gate().soil(3).step(.3,2.8).step(.34,2.8).step(.36,3).run(1).gate()
 .pace(2.6).run(1).shakers(5,{each:2.2,swing:.27,period:2.6,look:'fader'}).run(3).gate()
 .pace(3.6).width(3.7).run(2).turntable(3.8,.44,{look:'record'}).width(4.8).run(5).gate().width(3.4)
 .pace(3).bend(-1,90,{r:10}).gate().bend(-1,90,{r:10}).run(1).gate()
 .pace(2.4).run(1).sheet(9.6,'fan',.47,{n:4,look:'sleeves'}).run(2.6).gate()
 .pace(3).run(2).run(3,{rise:.6}).run(1)
 .bend(1,90,{r:9.5}).gate().bend(1,90,{r:9.5}).run(1).gate()
// The second half.
const playList=p=>cushions(p.pace(2.4).run(1),4).run(2.6).gate()
 .pace(7).run(6).jump(2.9,{lip:.85,drop:.45}).run(5.5).gate()
 .pace(2.2).run(1).pumps(4,{swing:.28,look:'woofer'}).run(2.8).gate()
 .pace(1.7).land(33).soil(4).gate()
export const playTrials=[
 trial('marble-run',2,'Marble Run','Medium',[45,66,115],marbleRun()),
 trial('off-the-record',2,'Off the Record','Hard',[53,74,125],playList(offTheRecord()))
]
