// Copied by tools/sync-mega-ramp.mjs from ridgeline-unreal, scripts/kitchen-ramp, 501d326e. Change it there.
// The Big Dipper: the Kitchen's mega ramp. One line in plan, one profile along it, everything else follows.
// Web axes: metres, y up, z south. Used by the test drives (drive.mjs), the models (models.js) and the export.
const {sin,cos,tan,abs,min,max,hypot,PI,sqrt,atan2}=Math,RAD=PI/180
export const FLOOR=-28
// ---- Profile: arcs and straights in the upright plane. Every piece starts where the last one ended.
// bend(to,R): turn the slope to `to` degrees with radius R. run(L): straight on for L along the slope.
export function profile(x,y,a,list){
 const pieces=[];let d=x,h=y,s=a*RAD
 for(const [kind,p,q,r] of list){
  if(kind==='bend'){const to=p*RAD,R=q*Math.sign(to-s),d0=d,h0=h,s0=s;if(to===s)continue
   // Circle: d=d0+R(sin t-sin s0), h=h0-R(cos t-cos s0)
   const d1=d0+R*(sin(to)-sin(s0)),h1=h0-R*(cos(to)-cos(s0))
   pieces.push({d0,d1,at:D=>{const u=max(-1,min(1,(D-d0)/R+sin(s0))),t=Math.asin(u);return h0-R*(cos(t)-cos(s0))}});d=d1;h=h1;s=to}
  else if(kind==='run'){const d0=d,h0=h,t=tan(s);d+=p*cos(s);h+=p*sin(s);pieces.push({d0,d1:d,at:D=>h0+(D-d0)*t})}
  else if(kind==='gap'){const g={gap:true,...(list.gaps?.[pieces.filter(p=>p.gap).length]??{}),d0:d,d1:d+p,h0:h,h1:h+q,a0:s/RAD,a1:r,name:p};pieces.push(g);d+=p;h+=q;s=r*RAD}
  // Eased climb or drop by q over p metres; n waves of length q and height r; down (or up) the present slope until bend(0,R) ends at height p.
  else if(kind==='ease'){const d0=d,h0=h,L=p,H=q;d+=L;h+=H;s=0;pieces.push({d0,d1:d,at:D=>{const t=max(0,min(1,(D-d0)/L));return h0+H*t*t*(3-2*t)}})}
  else if(kind==='waves'){const d0=d,h0=h,l=q,H=r;d+=p*q;s=0;pieces.push({d0,d1:d,at:D=>h0+H/2*(1-cos((D-d0)/l*2*PI))})}
  else if(kind==='to'){const v=p-h-Math.sign(p-h)*q*(1-cos(s)),d0=d,h0=h,t=tan(s),l=v/t;if(l<0)throw new Error('no room for a slope to '+p);d+=l;h+=v;pieces.push({d0,d1:d,at:D=>h0+(D-d0)*t});
   const R=q*Math.sign(-s),d1=d,h1=h,s1=s;d+=-R*sin(s1);h+=-R*(1-cos(s1));pieces.push({d0:d1,d1:d,at:D=>{const t=Math.asin(max(-1,min(1,(D-d1)/R+sin(s1))));return h1-R*(cos(t)-cos(s1))}});s=0}
  else if(kind==='until'){if(p<d)throw new Error('the straight is too short by '+(d-p));const d0=d,h0=h;d=p;pieces.push({d0,d1:d,at:()=>h0});s=0}
  else if(kind==='flat'){const d0=d,h0=h;d+=p;pieces.push({d0,d1:d,at:()=>h0});s=0}
 }
 return {pieces,d,h,a:s/RAD}
}

// ---- The line in plan: straights and quarter turns. heading 0 looks toward -x (west), 90 toward -z (north), 180 toward +x (east).
export function plan(x,z,heading,list){
 const parts=[];let s=0,a=heading*RAD
 for(const [kind,p,q] of list){
  if(kind==='straight'){const [x0,z0,a0,s0]=[x,z,a,s];parts.push({s0,s1:s+p,at:S=>({x:x0-cos(a0)*(S-s0),z:z0-sin(a0)*(S-s0),a:a0})});x-=cos(a)*p;z-=sin(a)*p;s+=p}
  else if(kind==='left'){const [a0,s0]=[a,s],cx=x-sin(a)*q,cz=z+cos(a)*q,L=q*p*RAD;parts.push({s0,s1:s+L,R:-q,at:S=>{const t=a0-(S-s0)/q;return {x:cx+sin(t)*q,z:cz-cos(t)*q,a:t}}})
   a-=p*RAD;s+=L;x=cx+sin(a)*q;z=cz-cos(a)*q}
  else{ // turn right by p degrees with radius q
   const [a0,s0]=[a,s],cx=x+sin(a)*q,cz=z-cos(a)*q,L=q*p*RAD;parts.push({s0,s1:s+L,R:q,at:S=>{const t=a0+(S-s0)/q;return {x:cx-sin(t)*q,z:cz+cos(t)*q,a:t}}})
   a+=p*RAD;s+=L;x=cx-sin(a)*q;z=cz+cos(a)*q}
 }
 return {parts,length:s,end:{x,z,a},at:S=>{const p=parts.find(p=>S<=p.s1)??parts.at(-1);return p.at(S)}}
}
