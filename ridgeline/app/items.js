// Race items: what they are, who gets which, and what happens to them on the
// road. The room server runs createItems. Cars only report where they are.
// No renderer or DOM imports, and nothing here may import physics.js.
import {tracks,roadSpot,Tracker,progress} from './race.js'
const {hypot,sin,cos,atan2,min,max,abs,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// `odds` are for the leader, the middle and the back of the field.
// `ahead`: only for someone with a car to catch. `uses`: more than one go.
export const ITEMS={
 lipo:{name:'Fresh LiPo',note:'A burst of speed',odds:[2,6,5]},
 nitro:{name:'Nitro Can',note:'Three short boosts',odds:[1,4,6],uses:3},
 mouse:{name:'Wind-up Mouse',note:'Chases the car ahead',odds:[0,6,4],ahead:true},
 band:{name:'Rubber Band',note:'Fires ahead and bounces',odds:[2,5,3],uses:3},
 jammer:{name:'Signal Jammer',note:'Loosens steering for everyone ahead',odds:[0,2,4],ahead:true},
 vacuum:{name:'Robot Vacuum',note:'Hunts down the leader',odds:[0,.6,3],ahead:true},
 peel:{name:'Banana Peel',note:'Drops behind you',odds:[7,3,1]},
 marbles:{name:'Spilled Marbles',note:'Scatter behind you',odds:[5,3,1]},
 tape:{name:'Sticky Tape',note:'A slow strip behind you',odds:[4,3,1]},
 wrap:{name:'Bubble Wrap',note:'Blocks one hit',odds:[6,2,1]},
 magnet:{name:'Magnet',note:'Pulls you in and steals an item',odds:[0,4,4],ahead:true},
 monster:{name:'Monster Tires',note:'Grow and squash everything',odds:[0,1.5,5]}
}
export const KINDS=Object.keys(ITEMS)
// Seconds that each effect lasts.
export const LAST={lipo:1.5,nitro:.8,spin:1.15,bump:.75,slide:1.1,skid:1.2,stuck:1.8,jam:2,held:1.1,pull:2.6,wrap:30,monster:6}
// How long the parcel takes to open, and to come back.
export const OPEN=900,RETURN=3000
// Rows of boxes round each lap, in units from the start line: straight, level
// places clear of posts and of jumps that need speed.
const rows=[[34,162,332],[86,227,309],[22,188,353,512,653,772,940,1066,1222,1335,1535],null,[50,188,315]]
export const boxes=rows.map((list,course)=>list?.flatMap(d=>{
 const track=tracks[course],half=roadSpot(track,d)&&(track.path.find(p=>p.distance>=d)?.half??track.gates[0].half-3),n=half>5?5:3,gap=min(2.4,(2*half-1.6)/(n-1))
 return Array.from({length:n},(_,i)=>{
   const {x,z,y,a}=roadSpot(track,d,(i-(n-1)/2)*gap)
   // Null where the ground has one level and the browser can look it up.
   return {x,z,y:course===2?y-1:null,a}
 })
}))
const REACH=1.3,DROPS=24,DROP_LIFE=50000
const traps={peel:{radius:1.05,hits:1,effect:'slide'},marbles:{radius:1.9,hits:3,effect:'skid'},tape:{radius:2.2,hits:3,effect:'stuck'}}
export const trapRadius=kind=>traps[kind].radius
// Places before a stunt that cannot be done from a standstill. No hits there.
const stunts=tracks.map(t=>t?.path.flatMap((p,i)=>{const q=t.path[i+1];return q&&hypot(q.x-p.x,q.z-p.z)>2.5?[q.distance]:[]}))
export const safeZone=(course,at)=>stunts[course].some(d=>at>d-30&&at<d+4)
// Distance from a point to the stretch a car drove since the last look.
function near(a,b,p){
 const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
 return hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)
}
// `share` is 0 for the leader and 1 for the last car.
export function draw(share,{leading=false,rare=true,random=Math.random}={}){
 const list=KINDS.filter(k=>!(leading&&ITEMS[k].ahead)&&(rare||k!=='vacuum')).map(k=>{
   const [a,b,c]=ITEMS[k].odds
   return [k,share<.5?a+(b-a)*share*2:b+(c-b)*(share*2-1)]
 })
 let at=random()*list.reduce((n,[,w])=>n+w,0)
 for(const [k,w] of list)if((at-=w)<0)return k
 return list.at(-1)[0]
}

// One race. `pace` is the top speed of the cars, which sets how fast things
// that chase them go. Every car is an object the caller keeps:
// {id, state, passed, done, bot, skill}, state as the browsers send it.
export function createItems({course,pace,level=0,random=Math.random}){
 const track=tracks[course],spots=boxes[course],taken=spots.map(()=>0),L=track.length,flat=course!==2
 const cars=new Map(),drops=[],movers=[],news=[]
 let serial=0,dirty=true,moving=false,nextVacuum=0,began=null
 const say=(...row)=>{if(news.length<40)news.push(row)}
 const has=(c,name,now)=>(c.fx[name]??0)>now
 const wrapped=d=>((d+L/2)%L+L)%L-L/2
 function give(c,name,now,seconds=LAST[name]){c.fx[name]=now+seconds*1000;dirty=true}
 function known(car){
   let c=cars.get(car)
   if(!c)cars.set(car,c={car,fx:{},item:null,uses:0,ready:0,since:0,safe:0,tracker:new Tracker(track),p:null,last:null,at:0,far:0,rank:0,to:null,epoch:null,plan:0,vx:0,vz:0,yaw:0})
   return c
 }
 const active=c=>c.p&&!c.car.done
 // Something reached a car. Returns true when it was used up.
 function strike(c,effect,kind,by,now){
   if(c.car.done||now<c.safe||safeZone(course,c.at))return false
   if(has(c,'monster',now)&&effect!=='held'&&effect!=='jam')return true
   if(has(c,'wrap',now)){
     delete c.fx.wrap;c.safe=now+700;dirty=true
     say('block',c.car.id,kind,by?.id??0);return true
   }
   delete c.fx.lipo;delete c.fx.nitro;delete c.fx.pull
   give(c,effect,now)
   if(effect!=='jam')c.safe=now+LAST[effect]*1000+1600
   say('hit',c.car.id,kind,by?.id??0)
   return true
 }
 function drop(c,kind){
   const back=2.3,x=c.p.x+back*sin(c.yaw),z=c.p.z+back*cos(c.yaw)
   drops.push({id:++serial,kind,x,z,y:flat?null:c.p.y-.5,level:c.p.y,a:c.yaw,by:c.car,born:c.now,hits:traps[kind].hits})
   if(drops.length>DROPS)drops.shift()
 }
 const ahead=c=>[...cars.values()].filter(o=>o!==c&&active(o)&&o.rank<c.rank)
 const nextUp=c=>ahead(c).sort((a,b)=>b.rank-a.rank)[0]
 // Pulls only work on a car that is within a couple of seconds.
 const inRange=(c,o)=>o&&!!(o=wrapped(o.at-c.at))&&o>0&&o<pace*2.6
 function use(car,now){
   const c=cars.get(car)
   if(!c?.item||now<c.ready||!active(c)||has(c,'spin',now)||has(c,'bump',now)||has(c,'held',now))return false
   const kind=c.item,target=nextUp(c)
   c.now=now
   if(kind==='magnet'&&!inRange(c,target)||(kind==='mouse'||kind==='jammer'||kind==='vacuum')&&!target){say('deny',car.id);return false}
   if(--c.uses<=0)c.item=null
   c.ready=now+350;dirty=true
   say('use',car.id,kind)
   const forward={x:-sin(c.yaw),z:-cos(c.yaw)},speed=hypot(c.vx,c.vz)
   if(kind==='lipo'||kind==='nitro'||kind==='wrap'||kind==='monster')give(c,kind,now)
   else if(kind==='jammer'){for(const o of ahead(c))strike(o,'jam','jammer',car,now)}
   else if(kind==='magnet'){c.to=target;give(c,'pull',now)}
   else if(traps[kind])drop(c,kind)
   else if(kind==='band')movers.push({id:++serial,kind,by:car,x:c.p.x+forward.x*1.9,z:c.p.z+forward.z*1.9,y:flat?null:c.p.y,level:c.p.y,dx:forward.x,dz:forward.z,
     speed:max(pace*.9,speed)+pace*.75,until:now+2600,own:now+500,bounces:0,tracker:new Tracker(track)})
   else{
     const here=track.path[c.tracker.at],side=-(c.p.x-here.x)*here.dz+(c.p.z-here.z)*here.dx
     movers.push({id:++serial,kind,by:car,at:c.at+2.2,side,speed,to:kind==='mouse'?target:null,until:now+(kind==='mouse'?12000:35000),x:c.p.x,z:c.p.z,y:null,a:c.yaw})
     if(kind==='vacuum')nextVacuum=now+25000
   }
   return true
 }
 function look(list,now){
   for(const [car,c] of cars)if(!list.includes(car)){cars.delete(car);dirty=true}
   for(const car of list){
     const c=known(car),s=car.state
     c.now=now
     if(!s){c.p=c.last=null;continue}
     c.last=c.p;c.p={x:s[1],y:s[7],z:s[2]};c.yaw=s[3];c.vx=s[5];c.vz=s[6]
     // Put back on the road: a moment to get going, and no line drawn to it.
     if(c.epoch!==null&&c.epoch!==s[52]){c.last=null;c.safe=max(c.safe,now+2500);for(const k of ['spin','bump','slide','skid','held','stuck'])if(c.fx[k]){delete c.fx[k];dirty=true}}
     c.epoch=s[52];c.last??=c.p
     c.at=c.tracker.find(c.p).distance;c.far=progress(track,car.passed,c.p)
     if(car.done&&(c.item||Object.keys(c.fx).length)){c.item=null;c.fx={};dirty=true}
     for(const k in c.fx)if(c.fx[k]<=now){delete c.fx[k];dirty=true}
   }
   const order=[...cars.values()].filter(active).sort((a,b)=>b.far-a.far)
   order.forEach((c,i)=>c.rank=i)
   return order
 }
 function collect(order,now){
   for(const c of order)for(let i=0;i<spots.length;i++){
     const b=spots[i]
     if(taken[i]>now||b.y!==null&&abs(b.y+.5-c.p.y)>1.6||near(c.last,c.p,b)>REACH)continue
     taken[i]=now+RETURN;dirty=true
     say('box',c.car.id,i)
     if(c.item)continue
     // Alone, or with one other car, the field has no middle to speak of.
     const share=order.length>1?c.rank/(order.length-1):.5
     c.item=draw(share,{leading:!c.rank,random,rare:now>nextVacuum&&now-began>20000&&order.length>2&&!movers.some(m=>m.kind==='vacuum')})
     c.uses=ITEMS[c.item].uses??1;c.ready=now+OPEN;c.since=now
     c.plan=c.ready+[2500,1200,350][level]*(.4+random())
   }
   for(let i=0;i<taken.length;i++)if(taken[i]&&taken[i]<=now){taken[i]=0;dirty=true}
 }
 function trapped(order,now){
   for(let i=drops.length-1;i>=0;i--){
     const d=drops[i],{radius,effect}=traps[d.kind]
     let gone=now-d.born>DROP_LIFE
     for(const c of order){
       if(gone)break
       if(abs(c.p.y-d.level)>1.7||c.car===d.by&&now-d.born<900)continue
       if(d.kind==='tape'){
         // A strip across the direction it was laid in.
         const hits=[c.last,c.p,{x:(c.last.x+c.p.x)/2,z:(c.last.z+c.p.z)/2}].some(p=>{
           const x=p.x-d.x,z=p.z-d.z
           return abs(x*sin(d.a)+z*cos(d.a))<.6&&abs(x*cos(d.a)-z*sin(d.a))<radius+.4
         })
         if(!hits)continue
       }else if(near(c.last,c.p,d)>radius)continue
       if(strike(c,effect,d.kind,d.by,now)){dirty=true;gone=--d.hits<=0||has(c,'monster',now)}
     }
     if(gone){drops.splice(i,1);dirty=true}
   }
 }
 // Something on the road in the way of a mouse or a rubber band.
 function snag(m,now){
   const i=drops.findIndex(d=>d.kind!=='tape'&&now-d.born>300&&hypot(d.x-m.x,d.z-m.z)<.9&&(flat||abs(m.level-d.level)<1.7))
   if(i<0)return false
   drops.splice(i,1);dirty=true;say('snag',m.id);return true
 }
 function roll(m,order,now,dt){
   if(now>m.until)return false
   if(m.kind==='band'){
     const from={x:m.x,z:m.z}
     m.x+=m.dx*m.speed*dt;m.z+=m.dz*m.speed*dt
     const p=m.tracker.find({x:m.x,z:m.z,y:m.level}),half=(p.half??track.gates[0].half-3)+.5,off=-(m.x-p.x)*p.dz+(m.z-p.z)*p.dx,out=-m.dx*p.dz+m.dz*p.dx
     if(p.y!==undefined)m.level=p.y+.5
     if(!flat)m.y=p.y+.45
     if(abs(off)>half&&off*out>0){
       // Off the edge of the road and back.
       m.dx+=2*out*p.dz;m.dz-=2*out*p.dx
       m.x+=p.dz*(off-Math.sign(off)*half);m.z-=p.dx*(off-Math.sign(off)*half)
       say('bounce',m.id)
       if(++m.bounces>7)return false
     }
     m.a=atan2(-m.dx,-m.dz)
     for(const c of order)if((c.car!==m.by||now>m.own)&&abs(c.p.y-(flat?c.p.y:m.level))<1.7&&near(from,m,c.p)<1.15&&strike(c,'bump','band',m.by,now))return false
     return !snag(m,now)
   }
   if(m.prey){
     // The vacuum has somebody: stay with them until it spits them out.
     const {p,yaw}=m.prey
     if(p){m.x=p.x;m.z=p.z;m.y=flat?null:p.y-.4;m.a=yaw}
     return has(m.prey,'held',now)
   }
   const target=m.kind==='vacuum'?order[0]:active(m.to)&&cars.has(m.to.car)?m.to:null
   if(m.kind==='vacuum'&&!target)return false
   // Whoever it is after gets a warning.
   m.hunts=target?.car.id??0
   // Just past somebody: let them catch up. Anyone else is ahead, however far.
   let gap=target?((target.at-m.at)%L+L)%L:Infinity
   if(gap>L-pace*1.6&&target)gap-=L
   const wanted=gap<0?pace*.25:max(target?hypot(target.vx,target.vz)*1.35:0,pace*(m.kind==='vacuum'?1.9:1.45))
   m.speed+=clamp(wanted-m.speed,-pace*4*dt,pace*2.5*dt)
   m.at=(m.at+m.speed*dt)%L
   const goal=target&&gap<pace*.7?-(target.p.x-track.path[target.tracker.at].x)*track.path[target.tracker.at].dz+(target.p.z-track.path[target.tracker.at].z)*track.path[target.tracker.at].dx:0
   m.side+=clamp(goal-m.side,-5*dt,5*dt)
   const {x,z,y,a}=roadSpot(track,m.at,m.side),before={x:m.x,z:m.z}
   Object.assign(m,{x,z,y:flat?null:y-1,level:y-.5,a})
   for(const c of order){
     if(c.car===m.by||m.kind==='vacuum'&&c!==target||!flat&&abs(c.p.y-m.level)>1.9)continue
     if(near(before,m,c.p)<1.3&&strike(c,m.kind==='vacuum'?'held':'spin',m.kind,m.by,now)){
       if(m.kind==='vacuum'&&has(c,'held',now)){m.prey=c;return true}
       return false
     }
   }
   return m.kind==='vacuum'||!snag(m,now)
 }
 function contact(order,now){
   for(const c of order){
     if(has(c,'pull',now)){
       const o=c.to
       if(!active(o)||wrapped(o.at-c.at)<-1){delete c.fx.pull;dirty=true}
       else if(hypot(o.p.x-c.p.x,o.p.z-c.p.z)<4.2){
         delete c.fx.pull;dirty=true
         if(has(o,'wrap',now)){delete o.fx.wrap;say('block',o.car.id,'magnet',c.car.id)}
         else if(o.item&&now>=o.ready&&!c.item){
           Object.assign(c,{item:o.item,uses:o.uses,ready:now+500,since:now,plan:now+1500});o.item=null
           say('steal',c.car.id,c.item,o.car.id)
         }
       }
     }
     if(has(c,'monster',now))for(const o of order)
       if(o!==c&&!has(o,'monster',now)&&abs(o.p.y-c.p.y)<1.8&&hypot(o.p.x-c.p.x,o.p.z-c.p.z)<2.5)strike(o,'spin','monster',c.car,now)
   }
 }
 // ---- Computer drivers. Easy ones just press the button after a while.
 const bend=(at,far)=>{const n=track.path.length,i=Math.floor(at/L*n),p=track.path[i%n],q=track.path[(i+Math.round(far/L*n))%n];return abs(p.dx*q.dz-p.dz*q.dx)}
 function wise(c,order,now){
   const kind=c.item,behind=order.filter(o=>o.rank>c.rank).map(o=>wrapped(c.at-o.at)).filter(d=>d>0)
   const before=order.filter(o=>o.rank<c.rank).map(o=>[wrapped(o.at-c.at),o]).filter(([d])=>d>0)
   const chaser=behind.length?min(...behind):Infinity
   if(kind==='lipo'||kind==='nitro')return bend(c.at,pace*1.1)<.35&&!safeZone(course,c.at+8)
   if(kind==='mouse')return inRange(c,nextUp(c))||before.some(([d])=>d<pace*5)
   if(kind==='band')return before.some(([d,o])=>{
     if(d>pace*1.1)return false
     const x=o.p.x-c.p.x,z=o.p.z-c.p.z,n=hypot(x,z)||1
     return (-sin(c.yaw)*x-cos(c.yaw)*z)/n>.96
   })
   if(kind==='jammer')return before.length>=min(2,c.rank)
   if(kind==='magnet')return inRange(c,nextUp(c))&&(level<2||!!nextUp(c).item||wrapped(nextUp(c).at-c.at)>pace*.6)
   if(traps[kind])return chaser>2&&chaser<pace*(level>1?.8:1.6)
   if(kind==='wrap')return level<2||chaser<pace*2||movers.some(m=>m.kind==='vacuum'?!c.rank:m.to===c||m.kind==='band')
   if(kind==='monster')return before.some(([d])=>d<pace*1.6)||chaser<pace*.5
   return true
 }
 function think(order,now){
   for(const c of order){
     if(!c.car.bot||!c.item||now<c.plan||now<c.ready)continue
     // Nobody holds on to one for ever.
     const patience=[0,7000,11000][level]
     if(level&&now-c.since<patience&&!wise(c,order,now))continue
     if(use(c.car,now))c.plan=now+[1800,1200,900][level]*(.5+random())
     else c.plan=now+700
   }
 }
 return {use,
   // `list`: the cars in the race. Call it about thirty times a second.
   step(list,now,dt){
     began??=now
     const order=look(list,now)
     collect(order,now);trapped(order,now)
     for(let i=movers.length-1;i>=0;i--)if(!roll(movers[i],order,now,dt)){say('gone',movers[i].id);movers.splice(i,1)}
     contact(order,now);think(order,now)
   },
   cars,drops,movers,taken,
   // What the browsers need. Null when nothing changed.
   report(now,all=false){
     const full=dirty||all,out={}
     if(full){
       out.gone=taken.flatMap((t,i)=>t?[i]:[])
       out.drops=drops.map(d=>[d.id,d.kind,d.x,d.y,d.z,d.a].map(short))
       out.cars=Object.fromEntries([...cars.values()].filter(c=>c.item||Object.keys(c.fx).length).map(c=>[c.car.id,{
         ...c.item&&{item:c.item,uses:c.uses,wait:max(0,Math.round(c.ready-now))},
         ...c.fx.pull&&{to:c.to.car.id},
         fx:Object.fromEntries(Object.entries(c.fx).map(([k,t])=>[k,Math.max(1,Math.round(t-now))]))}]))
     }
     if(full||moving||movers.length)out.movers=movers.map(m=>[m.id,m.kind,m.x,m.y,m.z,m.a??0,m.prey?m.prey.car.id:-(m.hunts??0)].map(short))
     if(news.length&&!all)out.news=news.splice(0)
     if(!all){moving=movers.length>0;dirty=false}
     return Object.keys(out).length?out:null
   }}
}
const short=v=>typeof v==='number'?Math.round(v*1000)/1000:v
