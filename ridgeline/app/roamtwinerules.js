// The shape of the tow line that is drawn: a few soft bends between its two ends, which lie on whatever is under them and go round what stands in the
// way. No swinging: it is worked out anew from its ends in every picture and only settles softly, so it cannot get out of step at any frame rate.
// From ridgeline-unreal, Roam/RidgeTwineRules.h. Points are [x, z, height], metres and seconds.
const {min,max,hypot,abs,exp,sqrt,sin,round,PI}=Math,clamp=(v,a,b)=>min(b,max(a,v))
export const BENDS=12,FINE=3,THICK=.05,NONE=-1e9
const FIRM=.7,BOW=1.1,CLIMB=7,DROP=7,SHIFT=8,GAP=.06,MOST=6,rows=()=>new Float64Array(BENDS+1)
// How far to the side something reaches along the piece from..to of the way. Corners: [along, aside].
function reach(o,from,to){
 let lo=1e9,hi=-1e9;const add=y=>{lo=min(lo,y);hi=max(hi,y)}
 for(let i=0;i<o.length;i++){const p=o[i];if(p[0]>=from&&p[0]<=to)add(p[1])
   for(let j=0;j<i;j++){const q=o[j];for(const s of [from,to])if(p[0]<s!==q[0]<s)add(p[1]+(q[1]-p[1])*(s-p[0])/(q[0]-p[0]))}}
 return hi>=lo?[lo,hi]:null
}
// Pulled tight it follows quickly, slack it gives in slowly.
const near=(is,to,dt)=>to+(is-to)*exp(-(to<is?18:5)*dt)
export class TwineLine{
 at=Array.from({length:BENDS+1},()=>[0,0,0]);sag=0;side=0;detour=0;rest=0;ax=0;ay=1;fresh=true
 up=rows();before=rows();way=rows();aside=rows();met=[]
 lay(){this.fresh=true}
 // Called from within `floor`: something too high to climb stands in the way. From then on the line goes round it, until it no longer touches it.
 meet(id){if(this.met.length<MOST&&!this.rounds(id))this.met.push({id,side:0,idle:0})}
 rounds(id){return this.met.some(m=>m.id===id)}
 // floor(from, x, z, height): how high the ground is under a point, seen from the one before it, or NONE. shape(id): the corners of what was met, seen from above, or null.
 step(a,b,long,dt,floor,shape){
   if(!this.fresh)return this.settle(a,b,long,dt,floor,shape)
   // Just tied: it looks for its way round things before it is seen.
   this.met=[];this.aside.fill(0);this.way.fill(0);this.detour=0
   for(let k=0;k<4;k++){this.fresh=true;this.settle(a,b,long,0,floor,shape)}
 }
 // For drawing: k from 0 to BENDS*FINE, a soft curve through the bends that never dips below them.
 point(k,out=[0,0,0]){
   const i=min(k/FINE|0,BENDS-1),t=(k-i*FINE)/FINE,b=this.at[i],c=this.at[i+1],a=this.at[max(i-1,0)],d=this.at[min(i+2,BENDS)]
   for(let e=0;e<3;e++)out[e]=b[e]+.5*t*(c[e]-a[e]+t*(2*a[e]-5*b[e]+4*c[e]-d[e]+t*(3*(b[e]-c[e])+d[e]-a[e])))
   out[2]=max(out[2],min(b[2],c[2]));return out
 }
 // The shortest way from end to end that leaves out what stands there: how far each bend goes to the side.
 round(a,dx,dy,flat,dt,shape){
   const {way,aside,ax,ay}=this,lo=rows().fill(-1e9),hi=rows().fill(1e9),piece=flat/BENDS
   this.met=this.met.filter(m=>{
     const seen=flat<.5?null:shape(m.id);if(!seen?.length)return false
     const o=seen.map(([X,Y])=>{const x=X-a[0],y=Y-a[1];return [(x*dx+y*dy)/flat,x*ax+y*ay]}),all=reach(o,0,flat);if(!all)return false
     const [low,high]=all
     // The nearer side, seen from where the line is now.
     if(!m.side){const mid=o.reduce((s,p)=>s+p[0],0)/o.length,is=way[clamp(round(mid/piece),1,BENDS-1)];m.side=high-is<is-low?1:-1}
     // Slipped off, or it would be a detour that no cord makes.
     if((m.side>0?-low:high)<-GAP||(m.side>0?high:-low)>.4*flat+.5)return false
     let touched=false
     for(let i=1;i<BENDS;i++){const r=reach(o,(i-.5)*piece,(i+.5)*piece);if(!r)continue
       if(m.side>0){touched||=way[i]<r[1]+GAP+.01;lo[i]=max(lo[i],r[1]+GAP)}else{touched||=way[i]>r[0]-GAP-.01;hi[i]=min(hi[i],r[0]-GAP)}}
     m.idle=touched?0:m.idle+dt;return m.idle<=.3
   })
   for(let k=0;k<60;k++)for(let j=1;j<BENDS;j++){const i=k%2?BENDS-j:j;way[i]=max(min((way[i-1]+way[i+1])/2,hi[i]),lo[i])}
   let goes=0;for(let i=1;i<=BENDS;i++)goes+=hypot(piece,way[i]-way[i-1]);this.detour=max(0,goes-flat)
   // The bow of a slack line gives way too.
   for(let i=1;i<BENDS;i++){const t=i/BENDS,bowed=way[i]+this.side*sin(2*PI*t)*sin(PI*t),off=max(min(bowed,hi[i]),lo[i])-bowed
     aside[i]=this.fresh?way[i]+off:aside[i]+clamp((way[i]+off-aside[i])*(1-exp(-14*dt)),-SHIFT*dt,SHIFT*dt)}
 }
 settle(a,b,long,dt,floor,shape){
   const {at,up,before,aside}=this,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],flat=hypot(dx,dy),apart=hypot(flat,dz)+this.detour
   const slack=max(0,long-apart)*FIRM,hangs=sqrt(.1875*slack*(slack+2*apart)),soon=this.fresh?1:dt // just tied, it lies on things at once
   if(this.fresh){this.sag=this.side=this.rest=0;up.fill(0);before.fill(1e9)}
   this.sag=near(this.sag,hangs,dt);this.side=near(this.side,this.rest,dt)
   if(flat>.05){this.ax=-dy/flat;this.ay=dx/flat}
   this.round(a,dx,dy,flat,dt,shape)
   const raw=rows(),least=rows();at[0]=[...a];at[BENDS]=[...b];let last=a
   for(let i=1;i<BENDS;i++){
     const t=i/BENDS,w=aside[i]+this.side*sin(2*PI*t)*sin(PI*t),p=[a[0]+dx*t+this.ax*w,a[1]+dy*t+this.ay*w,a[2]+dz*t-4*this.sag*t*(1-t)]
     raw[i]=p[2];const ground=floor(last,p[0],p[1],p[2]);least[i]=ground>NONE/2?ground+THICK/2:NONE;p[2]=max(p[2],least[i]);at[i]=last=p
   }
   floor(last,b[0],b[1],b[2]) // the last piece can meet something too
   // Over an edge it bends no harder than where it hangs.
   const bent=4*this.sag/BENDS**2+.01
   for(let k=0;k<10;k++)for(let j=1;j<BENDS;j++){const i=k%2?BENDS-j:j;at[i][2]=max(at[i][2],(at[i-1][2]+at[i+1][2])/2-bent)}
   // Whatever comes to lie on something higher is there within a few pictures, without a jump; everything else goes softly.
   let lies=0
   for(let i=1;i<BENDS;i++){
     const to=at[i][2]-raw[i],must=least[i]-raw[i],held=up[i]+max(0,before[i]-raw[i]),soft=max(to+(up[i]-to)*exp(-14*soon),up[i]-DROP*soon)
     up[i]=max(soft,min(must,held+max(CLIMB,10*(must-held))*soon));before[i]=raw[i];at[i][2]=raw[i]+up[i];if(up[i]>.02)lies+=1/(BENDS-1)
   }
   // So much bow as uses up what neither hangs nor is stretched, only for what lies.
   const used=8*this.sag**2/(3*max(apart,.3)),over=max(0,slack-used*(1-lies))*lies
   this.rest=min(sqrt(over*max(flat,0))/PI*1.4,BOW,.25*flat);this.fresh=false
 }
}
