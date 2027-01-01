// The tow line in free roam: marks what the hook would go to, a job's handle, a loose thing, an anchor or a friend, and hooks on with
// one press. The room's server holds the line (room.js), rescue.js draws it and pulls. From ridgeline-unreal, Roam/RidgeTow.cpp.
import {hook} from './roamhook.js'
const {hypot,abs,sin,cos,min,max}=Math,REACH=9,SLOW=1.5,AGAIN=2500
// Which of several things the hook goes to, the lowest first. out: metres straight out from the bumper, below 0 beside the vehicle;
// side: metres off the vehicle's own line. What lies in line wins over what is only nearer.
export const rank=(out,side,vehicle)=>((out<0?2-4*out:out)+2.5*abs(side)+.6)*(vehicle?.6:1)
// `list`: {x, y, z, vehicle}. The best first, seen from the nose or the tail, whichever suits it better.
export function sorted(list,{x,y,z,yaw,kind}){
 const state=[];state[1]=x;state[2]=z;state[3]=yaw;state[7]=y;state[18]=kind
 const s=sin(yaw),c=cos(yaw),ends=[[hook(state),-1],[hook(state,true),1]]
 return list.map(t=>{let best=Infinity
   for(const [p,way] of ends){const dx=t.x-p[0],dz=t.z-p[2];if(hypot(dx,t.y-p[1],dz)>(t.reach??REACH))continue;best=min(best,rank((dx*s+dz*c)*way,dx*c-dz*s,t.vehicle))}
   return {t,best}}).filter(o=>o.best<Infinity).sort((a,b)=>a.best-b.best).map(o=>o.t)
}
// A light ring with a dot around what the line would take. Its key stands in the row of keys; a phone has a word at the ring instead, which is the button.
const CSS=`#towMark{position:absolute;left:0;top:0;z-index:1;pointer-events:none;min-height:0;padding:0;border:0;background:none;width:48px;height:48px;margin:-24px 0 0 -24px}
#towMark:before{content:'';position:absolute;left:50%;top:50%;width:27px;height:27px;margin:-13.5px;box-sizing:border-box;border:2.5px solid #fff6e6;border-radius:50%;box-shadow:0 0 0 2px #10161dcc;animation:towRing 1.57s ease-in-out infinite}
#towMark:after{content:'';position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:var(--hot)}@keyframes towRing{0%,100%{transform:scale(.9)}50%{transform:scale(1.1)}}#towMark span:empty{display:none}
#towMark span{position:absolute;left:50%;top:50px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:4px 9px;border-radius:11px;background:var(--plate);color:#fff;font:700 13px/1.2 A;white-space:nowrap}
.touch:not(.controller) #towMark{pointer-events:auto;width:56px;height:56px;margin:-28px 0 0 -28px}.touch:not(.controller) #towMark span{top:58px}
:is(.home,.editing,.staged,.race,.carded,.cheering) #towMark{display:none}`
export function createTow(o){
 document.head.append(Object.assign(document.createElement('style'),{textContent:CSS}))
 const mark=document.createElement('button'),words=document.createElement('span');mark.id='towMark';mark.type='button';mark.hidden=true;mark.setAttribute('aria-label','Hook the tow line on');mark.append(words);document.body.append(mark)
 let aim=null,look=0,tried=[],at=0,shown='',more=false,v=o.point
 const slow=()=>o.sim().v.length()<SLOW
 function all(){
   const l=[]
   for(const [i,x,y,z,reach] of o.hooks())l.push({key:'job'+i,action:'hook',target:-1-i,x,y,z,reach})
   for(const [i,p] of o.loose())l.push({key:'toy'+i,action:'hook',target:-101-i,x:p.x,y:p.y,z:p.z})
   for(const [id,p] of o.friends())l.push({key:'car'+id,action:'hook',target:id,x:p.x,y:p.y,z:p.z,vehicle:true})
   const p=o.sim().p;return sorted(l.filter(t=>hypot(t.x-p.x,t.y-p.y,t.z-p.z)<(t.reach??REACH)+2.5),{x:p.x,y:p.y,z:p.z,yaw:o.sim().yaw,kind:o.kind()}).filter(open)
 }
 // Not through a wall or a floor. What stands close around the thing itself does not count.
 function open(t){
   const p=o.sim().p,d=hypot(t.x-p.x,t.y-p.y,t.z-p.z)
   for(let s=.8;s<d-.9;s+=.35){const k=s/d;if(o.wall(p.x+(t.x-p.x)*k,p.y+.1+(t.y-p.y)*k,p.z+(t.z-p.z)*k))return false}
   return true
 }
 const go=t=>{tried.push(t.key);at=performance.now();o.send({action:t.action,target:t.target});o.sound('cog',.5);aim=null;mark.hidden=true;return true}
 // True when it did something. Soon again while standing, it goes to the next thing.
 function press(){
   if(!o.may())return false
   if(o.attached()){
     if(performance.now()-at>AGAIN||!slow())return false
     // All round: from the first again.
     const l=all(),now=tried.at(-1);let next=l.find(t=>!tried.includes(t.key));if(!next){tried=[now];next=l.find(t=>t.key!==now)}
     return next?go(next):false
   }
   const l=all(),t=aim&&l.find(t=>t.key===aim.key)||l[0];if(!t){o.say('Nothing near to hook onto');return true}
   tried=[];return go(t)
 }
 mark.onclick=()=>press()
 // Where the mark may stand: beside the wheel and the buttons on a phone on its side, above them on one held upright.
 let room=[]
 function free(w,h,how){
   room=[w*.14,w*.86,h*.3,h*.62,w];const card=document.getElementById('rgTask'),low=card?.getClientRects().length?card.getBoundingClientRect().bottom+34:0;room[2]=max(room[2],low);room[3]=max(room[2],room[3]);if(how!=='tap')return
   const box=id=>{const e=document.getElementById(id),r=e?.getClientRects().length?e.getBoundingClientRect():null;return r},buttons=box('recover'),wheel=box('steeringWheel')
   if(w>h){if(buttons)room[1]=min(room[1],buttons.left-54);if(wheel)room[0]=max(room[0],wheel.right+54)}
   else if(buttons)room[3]=max(room[2],min(room[3],buttons.top-62))
 }
 return {press,get aim(){return aim},
   // Hooked on just now, and there is more around: the same button takes the next thing instead.
   get more(){return more},
   update(dt,visible){
     if((look-=dt)<=0){look=.12;const ready=visible&&o.may()&&!o.attached()&&slow()&&performance.now()-at>700;aim=ready?all()[0]??null:null;room[4]=0;more=!!visible&&o.attached()&&slow()&&performance.now()-at<AGAIN&&all().some(t=>t.key!==tried.at(-1))}
     if(aim)for(const t of [aim]){
       v.set(t.x,t.y,t.z).applyMatrix4(o.cam.matrixWorldInverse)
       if(v.z>-.3||!visible){mark.hidden=true;continue}
       v.applyMatrix4(o.cam.projectionMatrix);const {clientWidth:w,clientHeight:h}=o.canvas,x=(v.x+1)*w/2,y=(1-v.y)*h/2
       // Never over the pedals, the wheel or what stands along the top.
       if(x<-60||x>w+60){mark.hidden=true;continue}
       const how=o.how();if(mark.hidden||room[4]!==w)free(w,h,how)
       mark.hidden=false;mark.style.transform='translate('+max(room[0],min(room[1],x)).toFixed(1)+'px,'+max(room[2],min(room[3],y)).toFixed(1)+'px)'
       if(how!==shown){shown=how;words.textContent=how==='tap'?'Hook on':''}
     }else mark.hidden=true
   },
   get room(){return room},free,
   clear(){aim=null;more=false;tried=[];mark.hidden=true}}
}
