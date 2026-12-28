// Items for the Flight Cup: which there are, where their boxes hang, and what
// happens to them in the air. The room server runs createSkyItems, which works
// like createItems in items.js and sends the browsers the same news.
// No renderer or DOM imports, and nothing here may import physics.js.
import {progress} from './race.js'
import {flights} from './rings.js'
import {ITEMS,LAST,NEEDY,OPEN,REST,alone,draw,safeAfter} from './items.js'
import {knocks} from './effects.js'
import {CLOCK} from './clock.js'
const {hypot,sin,cos,atan2,min,max}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// `odds` as in items.js: the leader, the middle and the back of the field.
export const AIR_ITEMS={
 lipo:{...ITEMS.lipo,odds:[.6,4,5]},
 nitro:{...ITEMS.nitro,odds:[0,3,7]},
 dart:{name:'Paper Dart',note:'Chases the plane ahead',odds:[0,7,4],ahead:true,trail:true},
 balloons:{name:'Party Balloons',note:'Leave them in the way or throw them ahead',odds:[8,3.5,.4],trail:true},
 wrap:{...ITEMS.wrap,odds:[6,2.4,.8]},
 horn:{...ITEMS.horn,note:'Shakes every plane near you',odds:[3,2,.5]},
 magnet:{...ITEMS.magnet,odds:[0,3.5,2.4]},
 zapper:{...ITEMS.zapper,odds:[0,.3,2.4]}
}
export const AIR_KINDS=Object.keys(AIR_ITEMS)
export const itemOf=kind=>AIR_ITEMS[kind]??ITEMS[kind]
// Where rows of four boxes hang on each lap, as points on the flight path: on the
// straightest stretches, away from hoops and boost hoops.
const rows=[[23,117,231,324],[93,197,303,411],[41,141,243,345],[22,66,156,234],[85,199,300,402]]
// A place beside the line of the lap.
export function airPoint(track,at,side=0,up=0){
 const {path}=track,n=path.length,k=Math.floor(at),t=at-k,p=path[(k%n+n)%n],q=path[((k+1)%n+n)%n],flat=hypot(q[0]-p[0],q[2]-p[2])||1,dx=(q[0]-p[0])/flat,dz=(q[2]-p[2])/flat
 return {x:p[0]+(q[0]-p[0])*t-dz*side,y:p[1]+(q[1]-p[1])*t+up,z:p[2]+(q[2]-p[2])*t+dx*side,a:atan2(-dx,-dz)}
}
export const airBoxes=flights.map((track,i)=>rows[i].flatMap(at=>[-3.3,-1.1,1.1,3.3].map(side=>airPoint(track,at,side))))
// A box floats this long after it was opened by somebody else.
const RETURN=1400,REACH=1.75
export const BALLOONS=1.75
const DROPS=16,DROP_LIFE=40000,THROW=650
// Distance from a point to the stretch a plane flew since the last look.
function near(a,b,p){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1)
 return hypot(a.x+dx*t-p.x,a.y+dy*t-p.y,a.z+dz*t-p.z)
}
const between=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)

export function createSkyItems({course,level=0,open=true,pace=21,random=Math.random}){
 const track=flights[course],L=track.path.length,n=track.gates.length,spots=open?airBoxes[course]:[],taken=spots.map(()=>0)
 const cars=new Map(),drops=[],movers=[],news=[]
 let serial=0,dirty=true,moving=false,nextRare=0,began=null
 const say=(...row)=>{if(news.length<60)news.push(row)}
 const has=(c,name,now)=>(c.fx[name]??0)>now
 const wrapped=d=>((d+L/2)%L+L)%L-L/2
 function give(c,name,now,seconds=LAST[name]){c.fx[name]=now+seconds*1000;dirty=true}
 function known(car){
   let c=cars.get(car)
   if(!c)cars.set(car,c={car,fx:{},item:null,uses:0,ready:0,spare:null,spareReady:0,trail:false,since:0,safe:0,luck:0,struck:0,p:null,last:null,v:{x:0,y:0,z:0},at:0,side:0,up:0,far:0,rank:0,gap:0,to:null,epoch:null,plan:0,yaw:0,flying:false})
   return c
 }
 const active=c=>c.p&&!c.car.done&&c.flying
 // The point of the lap a plane is at, near the hoops it is between, and how far
 // off the line it flies.
 function locate(c){
   const {path,start}=track,passed=c.car.passed??0,from=passed?start[(passed-1)%n]:0,to=passed?(passed%n?start[passed%n]:L):8
   let best=Infinity
   for(let i=from-6;i<to+10;i++){const q=path[(i+L)%L],d=(q[0]-c.p.x)**2+(q[1]-c.p.y)**2+(q[2]-c.p.z)**2;if(d<best){best=d;c.at=(i+L)%L}}
   const q=airPoint(track,c.at),dx=-sin(q.a),dz=-cos(q.a)
   c.side=clamp(-(c.p.x-q.x)*dz+(c.p.z-q.z)*dx,-6,6);c.up=clamp(c.p.y-q.y,-4,5)
 }
 function spend(c,now){
   if(--c.uses>0)return
   c.item=c.spare;c.uses=c.item?AIR_ITEMS[c.item].uses??1:0;c.ready=max(now+250,c.spareReady);c.spare=null;c.trail=false;c.since=now
   if(c.item)c.plan=max(c.plan,c.ready)
 }
 function lose(c){c.item=c.spare=null;c.uses=0;c.trail=false}
 // Something reached a plane. Returns true when it was used up.
 function strike(c,effect,kind,by,now){
   if(!active(c)||now<c.safe)return false
   if(has(c,'wrap',now)){
     delete c.fx.wrap;c.safe=now+900;give(c,'nitro',now,.6)
     say('block',c.car.id,kind,by?.id??0);return true
   }
   for(const k of ['lipo','nitro','pull'])delete c.fx[k]
   give(c,effect,now);c.trail=false
   c.safe=safeAfter(c,effect,now,REST.air)
   say('hit',c.car.id,kind,by?.id??0,0)
   return true
 }
 const ahead=c=>[...cars.values()].filter(o=>o!==c&&active(o)&&o.rank<c.rank)
 const nextUp=c=>ahead(c).sort((a,b)=>b.rank-a.rank)[0]
 const inRange=(c,o)=>{const d=o&&wrapped(o.at-c.at);return !!o&&d>0&&d<pace*2.6}
 const busy=(c,now)=>knocks.some(k=>has(c,k,now))
 const last=c=>(c.rank>0||[...cars.values()].some(o=>o.car.done))&&![...cars.values()].some(o=>active(o)&&o.rank>c.rank)
 // As in items.js: in last place, an item with nobody to use it on turns into a boost.
 function lonely(c,kind,way){
   const target=nextUp(c),others=[...cars.values()].filter(o=>o!==c&&active(o)),gap=o=>wrapped(o.at-c.at)
   if(kind==='magnet')return !inRange(c,target)
   if(kind==='zapper')return !target
   if(kind==='dart'){const v=target?hypot(target.v.x,target.v.y,target.v.z):0;return !target||(target.far-c.far)*L/n>9*(max(v*1.75,pace*1.85)-v)}
   if(kind==='horn')return !others.some(o=>between(o.p,c.p)<7)&&!drops.some(d=>between(d,c.p)<10)&&!movers.some(m=>between(m,c.p)<14)
   if(kind==='balloons')return !others.some(o=>way>0?gap(o)>0&&gap(o)<pace*4:o.rank>c.rank)
   return false
 }
 function hold(car,now){
   const c=cars.get(car)
   if(!c?.item||c.trail||now<c.ready||!AIR_ITEMS[c.item].trail||!active(c)||busy(c,now))return false
   c.trail=dirty=true;return true
 }
 function use(car,now,way=0){
   const c=cars.get(car)
   if(!c?.item||now<c.ready||!active(c)||busy(c,now))return false
   const kind=c.item,target=nextUp(c)
   const none=lonely(c,kind,way)
   if(none&&!last(c)&&(!target||kind==='magnet')&&NEEDY.includes(kind)){
     c.trail=false;c.ready=now+350;say('keep',c.car.id,kind);dirty=true
     if(c.spare&&c.uses===(AIR_ITEMS[kind].uses??1)){c.item=c.spare;c.uses=AIR_ITEMS[c.item].uses??1;c.ready=max(c.ready,c.spareReady);c.spare=kind;c.spareReady=now;c.since=now}
     return false
   }
   if(none&&last(c)){
     c.trail=false;c.ready=now+280;spend(c,now)
     give(c,'nitro',now,max(alone(kind,c.gap,pace),((c.fx.nitro??0)-now)/1000))
     say('alone',car.id,kind);return true
   }
   const speed=hypot(c.v.x,c.v.y,c.v.z)||1
   c.trail=false;c.ready=now+280;spend(c,now);dirty=true
   say('use',car.id,kind)
   if(kind==='lipo'||kind==='nitro'||kind==='wrap')give(c,kind,now)
   else if(kind==='zapper'){
     nextRare=now+22000
     for(const o of ahead(c)){
       if(now<o.safe-900)continue
       if(has(o,'wrap',now)){delete o.fx.wrap;say('block',o.car.id,kind,car.id);continue}
       lose(o);give(o,'tiny',now,LAST.tiny*(1-.45*o.rank/max(1,cars.size-1)));say('hit',o.car.id,kind,car.id,0)
     }
   }else if(kind==='horn'){
     for(let i=movers.length-1;i>=0;i--)if(between(movers[i],c.p)<14){say('blast',movers[i].id);movers.splice(i,1)}
     for(let i=drops.length-1;i>=0;i--)if(between(drops[i],c.p)<10)drops.splice(i,1)
     for(const o of cars.values())if(o!==c&&active(o)&&between(o.p,c.p)<7)strike(o,'spin','horn',car,now)
   }else if(kind==='magnet'){c.to=target;give(c,'pull',now)}
   else if(kind==='balloons'){
     const far=way>0?airPoint(track,c.at+pace*1.3+speed*.55,clamp(c.side,-3,3),clamp(c.up,-1,2)):{x:c.p.x-c.v.x/speed*3,y:c.p.y-c.v.y/speed*3,z:c.p.z-c.v.z/speed*3,a:c.yaw}
     drops.push({id:++serial,kind,x:far.x,y:far.y,z:far.z,a:far.a,by:c.car,from:way>0?car.id:0,born:now+(way>0?THROW:0)})
     if(drops.length>DROPS)drops.shift()
   }else movers.push({id:++serial,kind,by:car,at:c.at+3,side:c.side,up:c.up,speed:max(speed,pace)+pace*.5,to:target,until:now+11000,x:c.p.x,y:c.p.y,z:c.p.z,a:c.yaw})
   return true
 }
 function look(list,now){
   for(const [car] of cars)if(!list.includes(car)){cars.delete(car);dirty=true}
   for(const car of list){
     const c=known(car),s=car.state
     if(!s){c.p=c.last=null;continue}
     c.last=c.p;c.p={x:s[1],y:s[7],z:s[2]};c.yaw=s[3];c.v={x:s[5],y:s[53]||0,z:s[6]}
     // It counts as flying once it is off the runway.
     c.flying=(car.passed??0)>0
     if(c.epoch!==null&&c.epoch!==s[52]){c.last=null;c.safe=max(c.safe,now+2500);for(const k of knocks)if(c.fx[k]){delete c.fx[k];dirty=true}}
     c.epoch=s[52];c.last??=c.p
     locate(c);c.far=progress(track,car.passed??0,c.p)
     if(car.done&&(c.item||Object.keys(c.fx).length)){lose(c);c.fx={};dirty=true}
     for(const k in c.fx)if(c.fx[k]<=now){delete c.fx[k];dirty=true}
   }
   const order=[...cars.values()].filter(c=>c.p&&!c.car.done).sort((a,b)=>b.far-a.far)
   order.forEach((c,i)=>{c.rank=i;c.gap=(order[0].far-c.far)*L/n})
   return order
 }
 function collect(order,now){
   for(const c of order)for(let i=0;i<spots.length;i++){
     if(taken[i]>now||near(c.last,c.p,spots[i])>REACH)continue
     taken[i]=now+RETURN;dirty=true
     say('box',c.car.id,i)
     if(c.item&&c.spare)continue
     const share=order.length>1?min(1,.5*c.rank/(order.length-1)+c.gap/(pace*9)):.5
     const kind=draw(share,{table:AIR_ITEMS,leading:!c.rank,random,not:c.item,rare:now>nextRare&&now-began>20000&&order.length>2})
     if(c.item){c.spare=kind;c.spareReady=now+OPEN}
     else{c.item=kind;c.uses=AIR_ITEMS[kind].uses??1;c.ready=now+OPEN;c.since=now;c.plan=c.ready+[2500,1200,350][level]*(.4+random())}
   }
   for(let i=0;i<taken.length;i++)if(taken[i]&&taken[i]<=now){taken[i]=0;dirty=true}
 }
 function trapped(order,now){
   for(let i=drops.length-1;i>=0;i--){
     const d=drops[i]
     let gone=now-d.born>DROP_LIFE
     if(now>=d.born&&!gone)for(const c of order)if(!(c.car===d.by&&now-d.born<1200)&&near(c.last,c.p,d)<BALLOONS&&strike(c,'spin','balloons',d.by,now)){gone=true;break}
     if(gone){drops.splice(i,1);dirty=true}
   }
 }
 // The dart follows the lap, then goes for the plane it is after.
 function roll(m,now,dt){
   const target=cars.has(m.to.car)&&active(m.to)?m.to:null
   if(now>m.until||!target)return false
   m.hunts=target.car.id;m.was={x:m.x,y:m.y,z:m.z}
   const gap=wrapped(target.at-m.at),pull=hypot(target.v.x,target.v.y,target.v.z)
   if(gap<-4)return false
   m.speed+=clamp(max(pull*1.75,pace*1.85)-m.speed,-pace*5*dt,pace*5*dt)
   m.at=(m.at+m.speed*dt)%L
   const close=gap<pace*.9,k=min(1,dt*(close?5:1.5))
   m.side+=((close?target.side:0)-m.side)*k;m.up+=((close?target.up:0)-m.up)*k
   Object.assign(m,airPoint(track,m.at,m.side,m.up))
   if(near(m.was,m,target.p)>1.9)return true
   if(target.trail){say('guard',target.car.id,m.kind,m.by.id);spend(target,now);dirty=true;return false}
   strike(target,'spin',m.kind,m.by,now)
   return false
 }
 function contact(order,now){
   for(const c of order)if(has(c,'pull',now)){
     const o=c.to
     if(!active(o)||wrapped(o.at-c.at)<-1){delete c.fx.pull;dirty=true}
     else if(between(o.p,c.p)<5.5){
       delete c.fx.pull;dirty=true
       if(has(o,'wrap',now)){delete o.fx.wrap;say('block',o.car.id,'magnet',c.car.id)}
       else if(o.item&&now>=o.ready&&!(c.item&&c.spare)){
         const kind=o.item
         if(c.item){c.spare=kind;c.spareReady=now+400}
         else Object.assign(c,{item:kind,uses:o.uses,ready:now+500,since:now,plan:now+1500})
         o.uses=0;spend(o,now);say('steal',c.car.id,kind,o.car.id)
       }
     }
   }
 }
 // ---- Computer pilots
 // How far the lap turns in the next second or so.
 function bend(at){
   let most=0
   const from=airPoint(track,at+6).a
   for(let d=12;d<=36;d+=6){const w=airPoint(track,at+d).a-from;most=max(most,Math.abs(atan2(sin(w),cos(w))))}
   return most
 }
 function wise(c,order,now){
   const kind=c.item,chaser=min(...order.filter(o=>o.rank>c.rank).map(o=>wrapped(c.at-o.at)).filter(d=>d>0),Infinity),to=nextUp(c)
   if(kind==='lipo'||kind==='nitro'||last(c)&&lonely(c,kind,0))return bend(c.at)<.6
   if(kind==='dart')return !!to&&wrapped(to.at-c.at)>0&&wrapped(to.at-c.at)<pace*4
   if(kind==='magnet')return inRange(c,to)
   if(kind==='balloons')return chaser>3&&chaser<pace*1.4
   if(kind==='wrap')return level<2||chaser<pace*2||movers.some(m=>m.to===c)
   if(kind==='zapper')return c.rank>1
   if(kind==='horn')return order.some(o=>o!==c&&active(o)&&between(o.p,c.p)<6.5)||movers.some(m=>m.to===c&&between(m,c.p)<12)
   return true
 }
 function think(order,now){
   for(const c of order){
     if(!c.car.bot||!c.item||now<c.plan||now<c.ready||!active(c))continue
     if(level>1||level&&c.car.id%2)hold(c.car,now)
     if(level&&now-c.since<[0,7000,11000][level]&&!wise(c,order,now))continue
     c.plan=use(c.car,now,c.item==='balloons'&&c.rank&&level&&random()<.35?1:0)?now+[1800,1200,900][level]*(.5+random()):now+700
   }
 }
 return {use,hold,
   step(list,now,dt){
     began??=now
     const order=look(list,now)
     collect(order,now);trapped(order,now)
     for(let i=movers.length-1;i>=0;i--)if(!roll(movers[i],now,dt)){say('gone',movers[i].id);movers.splice(i,1)}
     contact(order,now);think(order,now)
   },
   cars,drops,movers,taken,
   // What the browsers need. Null when nothing changed.
   report(now,all=false){
     const full=dirty||all,out={}
     if(full){
       out.gone=taken.flatMap((t,i)=>t?[i]:[]);out.cogs=[]
       out.drops=drops.map(d=>[d.id,d.kind,d.x,d.y,d.z,d.a,d.from].map(short))
       out.cars=Object.fromEntries([...cars.values()].filter(c=>c.item||Object.keys(c.fx).length).map(c=>[c.car.id,{
         ...c.item&&{item:c.item,uses:c.uses,wait:max(0,Math.round(c.ready-now))},
         ...c.spare&&{spare:c.spare,open:max(0,Math.round(c.spareReady-now))},
         ...c.trail&&{trail:true},...c.fx.pull&&{to:c.to.car.id},
         fx:Object.fromEntries(Object.entries(c.fx).map(([k,t])=>[k,max(1,Math.round(t-now))]))}]))
     }
     if(full||moving||movers.length)out.at=now%CLOCK,out.movers=movers.map(m=>[m.id,m.kind,m.x,m.y,m.z,m.a??0,-(m.hunts??0)].map(short))
     if(news.length&&!all)out.news=news.splice(0)
     if(!all){moving=movers.length>0;dirty=false}
     return Object.keys(out).length?out:null
   }}
}
const short=v=>typeof v==='number'?Math.round(v*1000)/1000:v
