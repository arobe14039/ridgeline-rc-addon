// Dares in the browser: one player sets a start where they stand, drives anywhere in the Kitchen and marks the end; the others try to
// be faster by any way. The room's server asks and keeps it (roamroom.js), rules in roamdarerules.js. From ridgeline-unreal, Roam/RidgeDare.cpp.
import * as T from 'three'
import {roamModel,roamShape,roamMaterial} from './roammodels.js'
import {DARE,apart,createTrail,lane,hundredths} from './roamdarerules.js'
const {abs,ceil,floor,hypot,sin,cos,min,max,round,PI}=Math
// A mark bent to the ground below it. Felt: no edge longer than this, and heights every CELL metres.
const EDGE=.25,CELL=.16,HALF=10
export function drape(g,x,y,z,turn,height){
 const N=2*HALF+1,h=new Float32Array(N*N).fill(NaN),k=(i,j)=>(j+HALF)*N+i+HALF
 // From the middle outward, at most 30 cm up or down from one to the next: over an edge the felt lies out level.
 h[k(0,0)]=0
 for(let r=1;r<=HALF;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
   if(max(abs(i),abs(j))!==r)continue
   const a=round(i*(r-1)/r),b=round(j*(r-1)/r),from=h[k(a,b)],at=height(x+i*CELL,z+j*CELL,y+from+.35)-y
   h[k(i,j)]=abs(at-from)<=.3?at:from
 }
 const over=(u,v)=>{const a=max(0,min(N-1.001,u/CELL+HALF)),b=max(0,min(N-1.001,v/CELL+HALF)),i=floor(a),j=floor(b),s=a-i,t=b-j;return (h[j*N+i]*(1-s)+h[j*N+i+1]*s)*(1-t)+(h[(j+1)*N+i]*(1-s)+h[(j+1)*N+i+1]*s)*t}
 const names=Object.keys(g.attributes),sizes=names.map(n=>g.attributes[n].itemSize),out=names.map(()=>[]),P=g.attributes.position,ix=g.index
 const corner=i=>names.map((n,e)=>{const a=g.attributes[n],l=[];for(let c=0;c<sizes[e];c++)l.push(a.getComponent(i,c));return l}),at=names.indexOf('position')
 const half=(a,b)=>a.map((l,e)=>l.map((n,c)=>(n+b[e][c])/2)),long=(a,b)=>hypot(...a[at].map((n,c)=>n-b[at][c]))
 const cut=(a,b,c)=>{
   const l=[[long(a,b),a,b,c],[long(b,c),b,c,a],[long(c,a),c,a,b]].sort((x,y)=>y[0]-x[0])[0]
   if(l[0]<=EDGE){for(const v of [a,b,c])v.forEach((n,e)=>out[e].push(...n));return}
   const [,u,v,w]=l,m=half(u,v);cut(u,m,w);cut(m,v,w)
 }
 for(let i=0;i<(ix?ix.count:P.count);i+=3)cut(...[0,1,2].map(e=>corner(ix?ix.getX(i+e):i+e)))
 const c=cos(turn),s=sin(turn),p=out[at];for(let i=0;i<p.length;i+=3){const u=p[i]*c+p[i+2]*s,v=p[i+2]*c-p[i]*s;p[i]=u;p[i+2]=v;p[i+1]+=over(u,v)}
 const o=new T.BufferGeometry();names.forEach((n,e)=>o.setAttribute(n,new T.Float32BufferAttribute(out[e],sizes[e])));o.computeVertexNormals();o.computeBoundingSphere();return o
}
// `o`: what roamgames.js knows of the game. `tools`: {root, ground, way, say, play, now, company,
// dare: the one this is about, near: the one whose start is nearest, rerun: once more, for who drove alone}.
export function createDares(o,{root,ground,way,say,play,now,company,dare,near,rerun}){
 let set=null,ask=0,word='',shown='',marks=[]
 const v3=([x,y,z])=>({x,y,z}),me=()=>o.me(),mine=d=>d.by===me()
 const pos=()=>{const {x,y,z}=o.sim().p;return {x,y,z}}
 const title=(d=dare())=>!d?'A dare':mine(d)?'Your dare':d.name+"'s dare"
 const best=d=>d.best===me()?'You':d.bestName
 const line=(d=dare())=>(d.best===me()?'Your':d.bestName+"'s")+' time to beat: '+o.clock(d.time)
 const busy=()=>{const n=now();return !!(n.invite||n.game||n.party||n.run&&n.run.stage!=='result')}
 const may=()=>o.course()===1&&!o.flying()&&!o.trial()
 // The ground below, when the vehicle stands on something that stays there.
 function stands(){
   const s=o.sim(),{x,y,z}=s.p,up=1-2*(s.q.x*s.q.x+s.q.z*s.q.z),g=o.height(x,z,y+.2)
   if(s.air||up<.6||!(abs(y-g)<1.5)||o.moves(x,z,g))return null
   return {x,y:g,z}
 }
 function begin(){
   if(!may())return say('Only for vehicles on the ground, and not during a trial or a game','',4)
   const at=stands(),flat=at&&ground(at,at.x,at.z,true)
   // Up to eight will stand here.
   if(!flat||abs(flat.y-at.y)>.5)return say('Not here. Start on flat ground that does not move','bad',4)
   set={stage:'count',left:DARE.count,time:0,start:flat,yaw:o.sim().yaw,rig:o.car(),said:0};ask=0
   o.close();o.teleport({...flat,a:set.yaw})
 }
 function finish(){
   const at=stands()
   if(!at)return say('Only with the wheels on something that does not move','bad',3)
   if(set.time<DARE.quick||apart(at,set.start)<DARE.least)return say('Too close to the start. Go on a bit','bad',3)
   set.end=at;set.stage='ready';set.sent=false;play('done',.9)
 }
 // D-pad right and left, or B and N.
 function press(yes){
   if(!set){ask=0;if(yes&&!rerun())again();return}
   if(set.stage==='on'&&yes)return finish()
   if(set.stage==='ready'&&yes){set.sent=false;return}
   if(yes)return
   set=null;say('No dare this time')
 }
 // Everybody is asked for it: number n of the list, or the last one.
 function again(n){
   if(!may())return say('Only for vehicles on the ground, and not during a trial or a game','',4)
   if(busy())return say('One thing at a time: somebody has already asked for something','',4)
   o.send({do:'dare',n})
 }
 const triple=p=>[p.x,p.y,p.z].map(n=>round(n*100)/100)
 function step(dt){
   const d=dare(),free=may()&&!busy()
   ask=may()&&d&&!busy()?max(0,ask-dt):0
   if(!set)return
   // Gone on to something else, or into another vehicle.
   if(!may()||set.rig!==o.car()){set=null;return}
   if(set.stage==='ready'){
     // Asks everybody by itself as soon as it can. When somebody else was first, the card has the button for it.
     if(set.sent)return
     set.sent=true
     if(!free)return say('One thing at a time: somebody has already asked for something','',4)
     o.send({do:'dare',time:hundredths(set.time),start:triple(set.start),end:triple(set.end),yaw:set.yaw})
     if(!company()){say('Your dare is set: '+o.clock(set.time)+'. Can you beat it? It is in the list of dares now','good',6);ask=DARE.again;word=''}
     set=null;return
   }
   if(set.stage==='count'){
     set.left-=dt;const n=ceil(set.left)
     if(set.left<=0){set.stage='on';set.time=-set.left;set.trail=createTrail(pos());say('Go! Drive anywhere, then mark the end','good',3);play('done',.9)}
     else if(n!==set.said){set.said=n;play('cog',.7)}
     return
   }
   set.time+=dt
   if(set.time>DARE.longest){set=null;say('That took too long for a dare. Three minutes at most','bad',4)}
   else if(!set.trail.step(pos(),hypot(o.sim().v.x,o.sim().v.y,o.sim().v.z),dt)){set=null;say('You were put somewhere else, so this dare is off','bad',4)}
 }
 // Side by side at its start, by turn.
 function line_(turn){
   const d=dare(),s=v3(d.start),[ahead,right]=lane(turn),x=s.x-sin(d.yaw)*ahead+cos(d.yaw)*right,z=s.z-cos(d.yaw)*ahead-sin(d.yaw)*right
   const p=turn?ground(s,x,z,true):null
   o.close();o.teleport({...(p&&abs(p.y-s.y)<.6&&way(s,p)?p:s),a:d.yaw})
 }
 function draw(){
   const d=o.course()===1?near():null,key=d?d.n+':'+d.start+d.end:''
   if(key!==shown&&(!d||roamShape('DareStart'))){
     shown=key;for(const m of marks){m.removeFromParent();m.geometry.dispose()}marks=[]
     if(d)for(const [name,[x,y,z]] of [['DareStart',d.start],['DareEnd',d.end]]){
       // Their arrows and the flag look along +x, a vehicle along -z.
       const m=new T.Mesh(drape(roamShape(name),x,y,z,-(d.yaw+PI/2),(X,Z,Y)=>o.height(X,Z,Y)),roamMaterial())
       m.name='roam '+name;m.receiveShadow=true;m.position.set(x,y+.02,z);root.add(m);marks.push(m)
     }
   }
   return marks.length>0
 }
 return {begin,press,step,line:line_,draw,title,lineOf:line,best,again,
   get set(){return set},get ask(){return ask},get word(){return word},over(w=''){ask=DARE.again;word=w},rest(){ask=0},
   get held(){return set?.stage==='count'},
   // Whether the two buttons are for a dare right now.
   get asks(){return !!set||ask>0},
   // For the card at its start, for the pin and for the menu.
   get offer(){return may()&&!busy()&&!set&&ask<=0?near()??null:null},
   clear(){set=null;ask=0;shown='';for(const m of marks){m.removeFromParent();m.geometry.dispose()}marks=[]}}
}
