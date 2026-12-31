// Things two drivers do together in free roam: slide side by side, jump at once, meet in the air.
// Nobody starts them, they happen. The rules are those of the Unreal version. Metres and seconds, y up.
const {abs,min,max,hypot}=Math
export const moments=[
 {id:'slide',name:'Tandem slide',how:'Drift close to a friend'},
 {id:'jump',name:'Double jump',how:'Fly through the air at the same time'},
 {id:'five',name:'High five',how:'Meet wheel to wheel in the air'},
 {id:'back',name:'Piggyback',how:'Stand on top of a friend’s vehicle'},
 {id:'close',name:'Close one',how:'Race past each other, almost touching'},
 {id:'line',name:'Convoy',how:'Follow a friend closely for a while'},
 {id:'rescue',name:'Rescue',how:'Push or tow a friend back onto the wheels'}
]
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,less=(a,b,k=1)=>({x:a.x-b.x*k,y:a.y-b.y*k,z:a.z-b.z*k}),long=a=>hypot(a.x,a.y,a.z)
// How long something has been going on. A short break does not end it. True once, when it has lasted.
function hold(lasts,pause){
 let time=0,off=0,told=false
 return (on,dt)=>{
   if(on){time+=dt;off=0}else if((off+=dt)>pause){time=0;told=false}
   return !told&&time>=lasts?told=true:false
 }
}
// Somebody on the roof or side, until back on the wheels. Being set down there does not count.
function fallen(){
 let time=0,rising=0,was=1,placed
 return (b,dt)=>{
   const set=b.placed!==placed||abs(b.up.y-was)>1
   placed=b.placed;was=b.up.y
   if(set){time=rising=0;return false}
   if(b.up.y<.3){time+=dt;rising=0;return false}
   if(time<=0)return false
   const enough=time>1.5
   if(b.up.y>.75&&!b.air){time=rising=0;return enough}
   if((rising+=dt)>2.5)time=rising=0
   return false
 }
}
// A vehicle as everybody sees it: {p, v, up, slip, wide, placed, air, fly}. slip: radians between nose and travel.
// step() returns the ids of what this driver and one friend have just done.
export function createPair(){
 const slide=hold(1,.25),jump=hold(.7,.05),five=hold(.03,.5),back=hold(1.5,.3),line=hold(10,1),down=[fallen(),fallen()],moved=[9,9]
 let was=null,passed=-1
 return (a,b,dt)=>{
   const out=[],way=less(b.p,a.p),far=long(way),fast=long(a.v),fast2=long(b.v),along=fast>.1&&fast2>.1?dot(a.v,b.v)/(fast*fast2):0
   const cars=!a.fly&&!b.fly,ground=cars&&!a.air&&!b.air,air=cars&&a.air&&b.air
   if(slide(ground&&far<10&&fast>6&&fast2>6&&along>.5&&abs(a.slip)>.3&&abs(b.slip)>.3,dt))out.push('slide')
   if(jump(air&&far<15&&fast>5&&fast2>5,dt))out.push('jump')
   if(five(air&&far<a.wide+b.wide+.7&&fast>2&&fast2>2,dt))out.push('five')
   // The upper one stands over the lower one's roof and goes where that goes.
   const [low,high]=way.y>0?[a,b]:[b,a],over=less(high.p,low.p),up=dot(over,low.up),beside=long(less(over,low.up,up))
   if(back(!low.fly&&low.up.y>.7&&high.up.y>.5&&up>.45&&up<2.2&&beside<low.wide+.35&&long(less(a.v,b.v))<2.5,dt))out.push('back')
   // The nearest they came between two pictures: at this speed they are metres further in each.
   const rel=less(b.v,a.v)
   if(was&&ground&&fast>9&&fast2>9&&along<-.7&&dot(was,rel)<0&&dot(way,rel)>=0&&long(less(less(way,was),rel,dt))<2){
     const went=less(way,was),of=dot(went,went),t=of>1e-6?min(1,max(0,-dot(was,went)/of)):0,gap=long(less(was,went,-t))-a.wide-b.wide
     if(gap>-.1&&gap<1.2)passed=0
   }else if(passed>=0&&(passed+=dt)>.2){
     passed=-1
     // Neither was stopped by the other.
     if(fast>7&&fast2>7)out.push('close')
   }
   was=way
   // Whoever helps is near and has been driving, whoever is helped lay there.
   moved[0]=fast>1.5?0:moved[0]+dt;moved[1]=fast2>1.5?0:moved[1]+dt
   const righted=down[0](a,dt),righted2=down[1](b,dt)
   if(cars&&far<9&&(righted&&moved[1]<2&&b.up.y>.7||righted2&&moved[0]<2&&a.up.y>.7))out.push('rescue')
   const lead=dot(way,a.v)>0?b:a,k=1/max(.1,long(lead.v)),ahead={x:lead.v.x*k,y:lead.v.y*k,z:lead.v.z*k},behind=dot(way,ahead)
   if(line(cars&&fast>8&&fast2>8&&along>.75&&abs(behind)>2&&abs(behind)<18&&long(less(way,ahead,behind))<6,dt))out.push('line')
   return out
 }
}
const join=list=>list.length<2?list[0]:list.length<3?list.join(' and '):list[0]+' and '+(list.length-1)+' more'
// Watches the own vehicle and everybody else's. tell(text) shows a line. The first time of each is kept on this device.
export function createMoments({tell,name,key='moments'}){
 const pairs=new Map(),met=new Map()
 let found=[],count=0,time=0
 try{found=JSON.parse(localStorage.getItem(key)??'[]').filter(id=>moments.some(m=>m.id===id))}catch{}
 // What the drive was, once it lasted two minutes in company.
 function sum(){
   const minutes=Math.round(time/60),text=time<120?'':minutes+' minutes with '+join([...met].sort((a,b)=>b[1].time-a[1].time).map(([,m])=>m.name))+(count?', '+count+(count>1?' moments':' moment'):'')
   return text
 }
 const forget=()=>{pairs.clear();met.clear();count=time=0}
 return {sum,forget,get found(){return found},
   // own: null while a run or a menu keeps this driver out of it. friends: Map of id to vehicle.
   update(own,friends,dt){
     for(const uid of pairs.keys())if(!friends.has(uid))pairs.delete(uid)
     if(!friends.size){
       if(met.size){const text=sum();forget();if(text)tell(text)}
       return
     }
     time+=dt
     for(const [uid,friend] of friends){
       const m=met.get(uid)??{time:0};m.time+=dt;m.name=name(uid);met.set(uid,m)
       if(!own||!friend.up){pairs.delete(uid);continue}
       if(!pairs.has(uid))pairs.set(uid,createPair())
       for(const id of pairs.get(uid)(own,friend,dt)){
         const {name:what}=moments.find(m=>m.id===id),first=!found.includes(id)
         count++
         if(first){found=[...found,id];try{localStorage.setItem(key,JSON.stringify(found))}catch{}}
         tell(what+' with '+m.name+(first?'. That is '+found.length+' of '+moments.length+' moments':''))
       }
     }
   }}
}
