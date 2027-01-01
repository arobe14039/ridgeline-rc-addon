// The tow line in free roam: marks what the hook would go to, a job's handle, a loose thing, an anchor or a friend, and hooks on with
// one press. The room's server holds the line (room.js), rescue.js draws it and pulls. From ridgeline-unreal, Roam/RidgeTow.cpp.
import {hook} from './shared.js'
import {symbols} from './pad.js'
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
const CSS=`#towMark{position:absolute;left:0;top:0;z-index:1;pointer-events:none;min-height:0;padding:0;border:0;background:none;width:48px;height:48px;margin:-24px 0 0 -24px}
#towMark:before{content:'';position:absolute;inset:3px;border:4px solid var(--hot);border-radius:50%;box-shadow:0 0 0 2px #10161dcc,inset 0 0 0 2px #10161dcc}
#towMark span{position:absolute;left:50%;top:50px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:4px 9px;border-radius:11px;background:var(--plate);color:#fff;font:700 13px/1.2 A;white-space:nowrap}
#towMark kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;border:0;border-radius:5px;background:#e8edf2;color:#10161d;font:700 12px A}#towMark .dpad{width:20px;height:20px}
.touch:not(.controller) #towMark{pointer-events:auto;width:56px;height:56px;margin:-28px 0 0 -28px}.touch:not(.controller) #towMark span{top:58px}
:is(.home,.editing,.staged,.race,.carded,.cheering) #towMark{display:none}`
export function createTow(o){
 document.head.append(Object.assign(document.createElement('style'),{textContent:CSS}))
 const mark=document.createElement('button'),words=document.createElement('span');mark.id='towMark';mark.type='button';mark.hidden=true;mark.setAttribute('aria-label','Hook the tow line on');mark.append(words);document.body.append(mark)
 let aim=null,look=0,tried=[],at=0,shown='',v=o.point
 const slow=()=>o.sim().v.length()<SLOW
 function all(){
   const l=[]
   for(const [i,x,y,z,reach] of o.hooks())l.push({key:'job'+i,action:'hook',target:-1-i,x,y,z,reach})
   for(const [i,p] of o.loose())l.push({key:'toy'+i,action:'hook',target:-101-i,x:p.x,y:p.y,z:p.z})
   for(const [id,p] of o.friends())l.push({key:'car'+id,action:'hook',target:id,x:p.x,y:p.y,z:p.z,vehicle:true})
   for(const [i,x,y,z] of o.anchors())l.push({key:'post'+i,action:'anchor',target:i,x,y,z})
   const p=o.sim().p;return sorted(l.filter(t=>hypot(t.x-p.x,t.y-p.y,t.z-p.z)<(t.reach??REACH)+2.5),{x:p.x,y:p.y,z:p.z,yaw:o.sim().yaw,kind:o.kind()})
 }
 const go=t=>{tried.push(t.key);at=performance.now();o.send({action:t.action,target:t.target});o.sound('cog',.5);aim=null;mark.hidden=true;return true}
 // True when it did something. Soon again while standing, it goes to the next thing.
 function press(){
   if(!o.may())return false
   if(o.attached()){
     if(performance.now()-at>AGAIN||!slow())return false
     const next=all().find(t=>!tried.includes(t.key));return next?go(next):false
   }
   if(!slow())return false
   const t=aim&&all().find(t=>t.key===aim.key)||all()[0];if(!t)return false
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
   update(dt,visible){
     if((look-=dt)<=0){look=.12;const ready=visible&&o.may()&&!o.attached()&&slow()&&performance.now()-at>700;aim=ready?all()[0]??null:null;room[4]=0}
     if(aim)for(const t of [aim]){
       v.set(t.x,t.y,t.z).applyMatrix4(o.cam.matrixWorldInverse)
       if(v.z>-.3||!visible){mark.hidden=true;continue}
       v.applyMatrix4(o.cam.projectionMatrix);const {clientWidth:w,clientHeight:h}=o.canvas,x=(v.x+1)*w/2,y=(1-v.y)*h/2
       // Never over the pedals, the wheel or what stands along the top.
       if(x<-60||x>w+60){mark.hidden=true;continue}
       const how=o.how();if(mark.hidden||room[4]!==w)free(w,h,how)
       mark.hidden=false;mark.style.transform='translate('+max(room[0],min(room[1],x)).toFixed(1)+'px,'+max(room[2],min(room[3],y)).toFixed(1)+'px)'
       if(how!==shown){shown=how;words.textContent='';if(how==='tap')words.textContent='Hook on';else if(how.length===1)words.append(Object.assign(document.createElement('kbd'),{textContent:how}),'Hook on');else words.append(symbols(how),'Hook on')}
     }else mark.hidden=true
   },
   get room(){return room},free,
   clear(){aim=null;tried=[];mark.hidden=true}}
}
