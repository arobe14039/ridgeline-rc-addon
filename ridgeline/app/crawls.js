// Crawl trial layouts. Each point is a gate centre [x, z], driven in order from
// start to finish. The lines were searched so all three stock crawlers can
// clear them in 4L, both creeping and at full throttle, without rolling.
import {rockeryLine,canyon} from './yard.js'
import {quarryLine} from './offroad.js'
const {hypot,atan2,max,min}=Math
// Distance from the centre of a gate to each marker post.
export const POST=2.1
function crawl(id,course,name,grade,line){
 const gates=line.map(([x,z],i)=>{
   const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)]
   const length=hypot(b[0]-a[0],b[1]-a[1])
   return {x,z,half:POST,dx:(b[0]-a[0])/length,dz:(b[1]-a[1])/length}
 })
 const {x,z,dx,dz}=gates[0]
 return {id,course,name,grade,crawl:true,gates,start:{x:x-dx*4,z:z-dz*4,a:atan2(-dx,-dz)}}
}
// Gates every few units along x=line(z).
const along=(line,from,step,count)=>Array.from({length:count},(_,i)=>[line(from+i*step),from+i*step])
export const crawls=[
 crawl('split-rock',0,'Split Rock Slot','Easy',[[-53.8,20],[-55.8,28],[-51.2,36],[-48.0,44],[-51.7,52],[-55.9,60],[-53.3,68]]),
 crawl('garden',0,'Devil’s Garden','Medium',[[52.3,24],[53.7,30],[52.7,36],[50.4,42],[49.2,48],[50.3,54],[52.7,60],[53.7,66],[52.4,72]]),
 crawl('staircase',0,'The Staircase','Hard',[[-43.8,-13],[-43.6,-20.1],[-45.6,-27.3],[-46.1,-34.4],[-44.2,-41.5],[-43.4,-48.6],[-45.1,-55.8],[-46.2,-62.9],[-44.7,-70]]),
 crawl('razorback',0,'Razorback Ridge','Hard',[[43.2,-19.5],[46.8,-25.7],[51.1,-31.9],[53.8,-38.1],[53.6,-44.3],[50.7,-50.4],[46.6,-56.6],[43.2,-62.8],[42.1,-69]]),
 crawl('dishes',1,'Dish Stack','Easy',[[32,-6],[32,-12.6],[32,-19.2],[32,-25.8],[32,-32.4],[32,-39]]),
 crawl('flour',1,'Flour Alps','Hard',[[-41.9,-4],[-40.2,-10.7],[-40.4,-17.3],[-42.2,-24],[-43.1,-30.7],[-41.9,-37.3],[-40.2,-44]]),
 crawl('spuds',1,'Spud Quarry','Hard',along(quarryLine,-60,-6.8,8)),
 crawl('sink',1,'Kitchen Sink','Hard',[[-16,-64],[-16,-70],[-16,-77],[-14.5,-84],[-8.5,-87],[-2,-88.2],[2,-93.5],[2,-100],[2,-107]]),
 crawl('burners',1,'Burner Row','Medium',[[7,-104.5],[14,-104.5],[21,-104],[28,-102],[34,-96],[41,-93.5],[48,-93.5],[55.5,-93.5]]),
 crawl('chop',1,'Chopping Block','Hard',[[15,-65],[21,-65],[28,-65],[34.5,-65],[41,-65],[47,-65],[52,-69],[52,-75],[46.5,-78],[40,-78],[33,-78],[26,-78],[18,-78]]),
 crawl('blanket',2,'Blanket Mountain','Hard',[[-34.1,-11.5],[-31.4,-17.8],[-33,-24.1],[-34.5,-30.4],[-31.8,-36.7],[-32.3,-43]]),
 crawl('hog-wallow',4,'Hog Wallow','Medium',along(()=>-58,44,-8,10)),
 crawl('rockery',4,'The Rockery','Medium',along(rockeryLine,28,-6.5,10)),
 crawl('twister',4,'Frame Twister','Medium',along(()=>-60,-34,-7.5,9)),
 crawl('widowmaker',4,'The Widowmaker','Hard',along(()=>0,-41,-7,5)),
 crawl('tank-trap',4,'Tank Trap','Hard',along(canyon,-44,-7,8)),
 crawl('lumber',4,'Lumber Yard','Hard',[[50,42],[50,49],[50,60],[50,67.5],[50,74.4],[50,84],[56,89.5],[62,84],[62,74],[62,65],[62,56],[62,48],[62,40.5]])
]
