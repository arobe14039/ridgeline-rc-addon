// Raised things with open space underneath: decks, planks and leaning ramps.
// A course is a height field with one surface per point, so each cover answers
// by chassis height: a floor when driven over, nothing when there is room to
// pass below, and a wall in between, where it comes down too low.
const {max,min,floor}=Math
// Room needed above the chassis origin when the caller does not say.
export const HEAD=1.2
// The same for one vehicle. The least value keeps the nose of a low car from
// slipping under the ramp it is climbing.
export const headOf=model=>max(.8,(model.roof??(model.body==='thistlejack'?1:1.17))+.1)
export const clears=(low,y,head=HEAD)=>low>y+head

const SPAN=6,NONE=-Infinity
// list: {x, z, reach, top(x, z), low(x, z)}. `top` is -Infinity outside the cover.
export function createCovers(list){
 const bins=new Map(),key=(i,j)=>(i+64)*256+j+64
 for(const o of list)for(let i=floor((o.x-o.reach)/SPAN);i<=floor((o.x+o.reach)/SPAN);i++)for(let j=floor((o.z-o.reach)/SPAN);j<=floor((o.z+o.reach)/SPAN);j++){
   const k=key(i,j)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(o)
 }
 const near=(x,z)=>bins.get(key(floor(x/SPAN),floor(z/SPAN)))
 return {list,
   // Highest cover that is a floor or a wall for a chassis at height y.
   top(x,z,y=Infinity,head=HEAD){
     let h=NONE
     const found=near(x,z)
     if(found)for(const o of found){
       const top=o.top(x,z)
       if(top>h&&!clears(o.low(x,z),y,head))h=top
     }
     return h
   },
   // Underside of the lowest cover the chassis is beneath, or Infinity.
   roof(x,z,y,head=HEAD){
     let h=Infinity
     const found=near(x,z)
     if(found)for(const o of found)if(o.top(x,z)>NONE){
       const low=o.low(x,z)
       if(clears(low,y,head))h=min(h,low)
     }
     return h
   },
   // Is a point inside the material? `pad` thickens it.
   inside(x,y,z,pad=0){
     return !!near(x,z)?.some(o=>y<o.top(x,z)+pad&&y>o.low(x,z)-pad)
   }}
}
// A flat or sloping rectangle, turned by `a`: x, z, width across, depth along,
// top at v=-depth/2 and at v=+depth/2, thickness. `box` is for rigid bodies.
export function plank({x,z,w,d,from,to=from,thick,a=0}){
 const c=Math.cos(a),s=Math.sin(a),rise=(to-from)/d
 const along=(X,Z)=>(X-x)*s+(Z-z)*c
 const height=(X,Z)=>(from+to)/2+rise*along(X,Z)
 return {x,z,reach:Math.hypot(w,d)/2,
   top:(X,Z)=>Math.abs((X-x)*c-(Z-z)*s)<=w/2&&Math.abs(along(X,Z))<=d/2?height(X,Z):NONE,
   low:(X,Z)=>height(X,Z)-thick,
   box:{x,y:(from+to)/2-thick/2,z,half:[w/2,thick/2*Math.cos(Math.atan(rise)),d/2*Math.hypot(1,rise)],turn:a,pitch:-Math.atan(rise)}}
}

// Hold a vehicle below the deck it is under. Take the roof before a step, then
// apply it afterwards. Without it, a bounce or the low end of a ramp would put
// the chassis inside the deck, and the height field would throw it out on top.
// `half` and `length` reach from the origin to the sides and ends.
export function roofOver(rig,height,head,half=0,length=0){
 const {roof}=height
 if(!roof)return Infinity
 const {p,yaw}=rig
 let low=roof(p.x,p.z,p.y,head)
 rig.below=low<Infinity
 if(half){
   const c=Math.cos(yaw),s=Math.sin(yaw)
   for(const u of [-half,half])for(const v of [-length,length])low=min(low,roof(p.x+u*c+v*s,p.z+v*c-u*s,p.y,head))
 }
 return low
}
const ROOM=.03,STEP=.1
export function keepUnder(rig,height,low,head,half=0,length=0){
 if(low===Infinity)return
 const {p,v,yaw}=rig,most=low-head-1e-4
 if(p.y>most){p.y=most;v.y=min(0,v.y)}
 if(!half||!rig.below)return
 // Where a ramp comes down ahead, the bodywork meets it and slides back.
 const under=(x,z)=>height.roof(x,z,NONE,0),c=Math.cos(yaw),s=Math.sin(yaw)
 // Its middle stands on that ramp: then this is the underside of what it drives on.
 if(under(p.x,p.z)<height(p.x,p.z,p.y-.3,0)-.05)return
 for(const a of [-half,half])for(const b of [-length,length]){
   const x=p.x+a*c+b*s,z=p.z+b*c-a*s,over=p.y+head+ROOM-under(x,z)
   if(!(over>0))continue
   const slope=(l,h)=>l<Infinity&&h<Infinity?(h-l)/.2:0
   const gx=slope(under(p.x-.1,p.z),under(p.x+.1,p.z)),gz=slope(under(p.x,p.z-.1),under(p.x,p.z+.1)),g=Math.hypot(gx,gz)
   if(g<.05)continue
   const nx=gx/g,nz=gz/g,back=min(STEP,over/g),into=min(0,v.x*nx+v.z*nz)
   p.x+=nx*back;p.z+=nz*back
   v.x-=nx*into;v.z-=nz*into;v.y=min(0,v.y)
 }
}

// Tops of upright discs {x, z, r, y0, y1}, such as those of kitchensolids.js. Discs
// that start on the ground or on another disc make one column. What begins higher
// up is a floor only for whoever is above it.
export function createTops(list){
 const CELL=2,bins=new Map(),key=(i,j)=>(i+256)*1024+j+256
 for(const o of list)for(let i=floor((o.x-o.r)/CELL);i<=floor((o.x+o.r)/CELL);i++)for(let j=floor((o.z-o.r)/CELL);j<=floor((o.z+o.r)/CELL);j++){
   const k=key(i,j);bins.has(k)?bins.get(k).push(o):bins.set(k,[o])
 }
 for(const l of bins.values())l.sort((a,b)=>a.y0-b.y0)
 // `ground`: the surface below. y: the chassis, if there is one.
 return (x,z,ground=0,y=NONE)=>{
   const found=bins.get(key(floor(x/CELL),floor(z/CELL)))
   let h=ground
   if(found)for(const o of found)if(o.y1>h&&(o.y0<=h+.25||o.y1<=y+.3)&&(o.x-x)**2+(o.z-z)**2<o.r*o.r)h=o.y1
   return h
 }
}
