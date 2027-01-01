// What finds in free roam earn: paints for the garage and toppers for the antenna. A find is a golden nut, a Kitchen job done for the
// first time, a whole party, or a card of Specials. Numbers from ridgeline-unreal, Roam/RidgeLooks.cpp. No renderer imports up here.
import {earned} from './tuning.js'
export const toppers=[['None','',0],['Cherry','TopCherry',1],['Cheese','TopCheese',5],['Doughnut','TopDoughnut',8],['Star Cookie','TopStar',12],["Chef's Hat",'TopHat',20],['Crown','TopCrown',30]]
export const prizes=[...earned.map(([name,,at])=>({name:name+' paint',at})),...toppers.slice(1).map(([name,,at])=>({name:name+' for the antenna',at}))].sort((a,b)=>a.at-b.at)
export const open=finds=>prizes.filter(p=>p.at<=finds)
export const next=finds=>prizes.find(p=>p.at>finds)
// What to say when there is more to have than was last told of.
export function news(told,finds){
 const now=open(finds);if(now.length<=told)return null
 const fresh=now.slice(told).map(p=>p.name),more=fresh.length-3 // paints before toppers, and never a long list
 return 'New: '+fresh.sort((a,b)=>+a.endsWith('antenna')-b.endsWith('antenna')).slice(0,3).join(' and ')+(more>0?' and '+more+' more':'')+'. In the menu under Vehicle'
}
// `o`: nuts() how many are found, kept: what this player keeps, keep(), say(text, tone, seconds), model(name), tops(): by driver, me(), send(packet)
export function createLooks(o){
 const {kept}=o,worn=new WeakMap();let look=0,wait=0,said=null
 kept.top??=0;kept.told??=0
 const finds=()=>o.nuts()+kept.done.length+(kept.card?.cards??0),may=()=>toppers.flatMap(([,,at],i)=>at<=finds()?[i]:[]),mine=()=>may().includes(kept.top)?kept.top:0
 // One model on the tip of the antenna. It sways with it.
 function wear(rig,top){
   if(!rig?.whip||worn.get(rig)?.top===top)return
   const old=worn.get(rig)?.o,name=toppers[top]?.[1],o_=name?o.model(name):null
   if(name&&!o_)return // not here yet
   old?.removeFromParent();worn.set(rig,{top,o:o_})
   if(o_){o_.position.set(0,1.04,.16);o_.rotation.x=.27;o_.scale.setScalar(1/rig.whip.scale.x);rig.whip.add(o_)}
 }
 return {finds,mine,wear,
   turn(by){const l=may(),i=l.indexOf(mine());kept.top=l[(i+by+l.length)%l.length];o.keep();look=0;return toppers[kept.top][0]},
   get name(){return toppers[mine()][0]},
   pick(i){if(may().includes(i)){kept.top=i;o.keep();look=0}},
   get line(){const n=finds(),up=next(n);return n+(n===1?' find':' finds')+(up?'. '+up.name+' at '+up.at:'. You have it all')},
   update(dt,car,others,quiet){
     if((look-=dt)>0)return
     look=.5;wear(car,mine())
     const tops=o.tops();for(const [id,rig] of others)wear(rig,tops[id]??0)
     if((tops[o.me()]??0)!==mine())o.send({do:'wear',top:mine()})
     // What a find has opened, a moment after the news of the find itself.
     const n=finds(),t=quiet?null:news(kept.told,n);if(t!==said){said=t;wait=7}if(t&&wait--<=0){kept.told=open(n).length;said=null;o.keep();o.say(t,'good',5);return true}
   }}
}
