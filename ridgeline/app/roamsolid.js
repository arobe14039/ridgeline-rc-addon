// Solid shapes made from the drawn models of the free roam jobs: seen from above in small cells, every cell knows from which
// height to which it is filled. So what is drawn is what a car meets, also under a dome or inside a chest. No renderer imports.
const {floor,ceil,min,max,abs,cos,sin,tan}=Math
// positions: x, y, z of every corner; put: where a corner stands, as [x, y, z]. `gap`: openings lower than this count as filled.
export function filled(positions,index,{put=p=>p,step=.16,gap=.5}={}){
 const n=positions.length/3,P=new Float64Array(n*3);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
 for(let i=0;i<n;i++){const [x,y,z]=put([positions[i*3],positions[i*3+1],positions[i*3+2]]);P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)}
 const w=max(1,ceil((x1-x0)/step)),d=max(1,ceil((z1-z0)/step)),hits=Array.from({length:w*d},()=>[])
 for(let t=0;t<index.length;t+=3){
   const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3,ax=P[a],az=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2],area=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
   if(abs(area)<1e-9)continue
   const i0=max(0,ceil((min(ax,bx,cx)-x0)/step-.5)),i1=min(w-1,floor((max(ax,bx,cx)-x0)/step-.5)),j0=max(0,ceil((min(az,bz,cz)-z0)/step-.5)),j1=min(d-1,floor((max(az,bz,cz)-z0)/step-.5))
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     // A hair off the middle, so that no cell lies on the seam of two triangles.
     const x=x0+(i+.5)*step+1.3e-5,z=z0+(j+.5)*step+2.7e-5,u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/area,v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/area
     if(u<0||v<0||u+v>1)continue
     // Seen from above, the corners of a face that looks up run clockwise in x and z.
     hits[j*w+i].push([P[a+1]+u*(P[b+1]-P[a+1])+v*(P[c+1]-P[a+1]),area<0])
   }
 }
 const cells=hits.map(list=>{
   if(!list.length)return null
   list.sort((p,q)=>p[0]-q[0]);const out=[];let deep=0,from=0
   const add=(l,h)=>{const last=out.at(-1);if(last&&l-last[1]<gap)last[1]=max(last[1],h);else out.push([l,h])}
   for(const [y,up] of list){if(!up){if(!deep++)from=y}else if(deep){if(!--deep)add(from,y)}else add(y-.04,y)}
   if(deep)add(from,max(from+.04,list.at(-1)[0]))
   return out
 })
 return {x0,z0,step,w,d,cells}
}
// One solid thing. `at`: where it is now, {x, y, z, lean: metres it rises for each metre along x}. on(): whether it is there at all.
// `wall`: what rises above the middle of a chassis is no ground for it, or a truck with large wheels climbs up it.
export function solidThing(map,at={x:0,y:0,z:0,lean:0},on=()=>true,wall=false){
 const cell=(x,z)=>{const i=floor((x-at.x-map.x0)/map.step),j=floor((z-at.z-map.z0)/map.step);return i<0||j<0||i>=map.w||j>=map.d?null:map.cells[j*map.w+i]}
 const base=x=>at.y+at.lean*(x-at.x)
 // The highest surface of what begins below `high`.
 const face=(x,z,high,y=Infinity)=>{const c=cell(x,z);if(!c)return -Infinity;const b=base(x);let t=-Infinity;for(const [l,h] of c)if(l+b<=high&&(!wall||h+b<=y+.2))t=h+b;return t}
 return {on,
   box:{x0:map.x0,x1:map.x0+map.w*map.step,z0:map.z0,z1:map.z0+map.d*map.step},at,
   top(x,z,high,y){
     if(!on())return -Infinity
     const mid=face(x,z,high,y);if(mid===-Infinity)return mid
     // Smooth between the middles of the cells round it that belong to the same surface.
     const s=map.step,u=(x-at.x-map.x0)/s-.5,v=(z-at.z-map.z0)/s-.5,a=u-floor(u),b=v-floor(v),X=x-a*s,Z=z-b*s;let sum=0,all=0
     for(let e=0;e<4;e++){const t=face(X+(e&1)*s,Z+(e>>1)*s,high,y);if(abs(t-mid)>.3)continue;const k=(e&1?a:1-a)*(e>>1?b:1-b);sum+=t*k;all+=k}
     return all>.001?sum/all:mid
   },
   low(x,z,over){if(!on())return Infinity;const c=cell(x,z);if(!c)return Infinity;const b=base(x);for(const [l] of c)if(l+b>over)return l+b;return Infinity},
   inWay(x,z,low,high){if(!on())return false;const c=cell(x,z);if(!c)return false;const b=base(x);return c.some(([l,h])=>h+b>low&&l+b<high)}}
}
// A plain box that may move: [half x, half y, half z], `at` the middle of its lower face.
export function block([w,h,d],at){
 const span=(X,Z)=>abs(X-at.x)<w&&abs(Z-at.z)<d?[at.y,at.y+h*2]:null
 return {at,box:{x0:-w,x1:w,z0:-d,z1:d},
   top(X,Z,high,y){const s=span(X,Z);return s&&s[1]<=y+.2?s[1]:-Infinity},
   low(X,Z,over){const s=span(X,Z);return s&&s[0]>over?s[0]:Infinity},
   inWay(X,Z,low,high){const s=span(X,Z);return !!s&&s[1]>low&&s[0]<high}}
}
// A flat board on a hinge that runs along x. `up`: how far its tip is above level, radians.
export function board({x,y,z,long,half,thick},up){
 const edge=(X,Z)=>{const a=up(),c=cos(a),r=(Z-z)/c;if(abs(X-x)>half||abs(c)<.05||r<0||r>long)return null;const h=y+r*sin(a),t=thick/max(.2,abs(c));return [h-t,h]}
 // Standing up it is a wall over its own edge.
 const stands=(X,Z)=>{const a=up(),s=sin(a);if(abs(cos(a))>=.3||abs(X-x)>half)return null;return Z>z-thick/2+min(0,long*cos(a))&&Z<z+thick/2+max(0,long*cos(a))?[y,y+long*s]:null}
 const span=(X,Z)=>stands(X,Z)??(abs(cos(up()))<.3?null:edge(X,Z))
 return {at:{x:0,z:0},box:{x0:x-half,x1:x+half,z0:z-long*.2,z1:z+long},
   top(X,Z,high){const s=span(X,Z);return s&&s[0]<=high?s[1]:-Infinity},
   low(X,Z,over){const s=span(X,Z);return s&&s[0]>over?s[0]:Infinity},
   inWay(X,Z,low,high){const s=span(X,Z);return !!s&&s[1]>low&&s[0]<high}}
}
// Several things as one part of the room, see roomparts.js. `out` pushes a vehicle out of a thing (holdOut in moverparts.js).
export function roomPart(things,out,{pad=0,more}={}){
 const box={x0:1e9,x1:-1e9,z0:1e9,z1:-1e9}
 for(const t of things){box.x0=min(box.x0,t.box.x0+t.at.x-pad);box.x1=max(box.x1,t.box.x1+t.at.x+pad);box.z0=min(box.z0,t.box.z0+t.at.z-pad);box.z1=max(box.z1,t.box.z1+t.at.z+pad)}
 const near=(t,p)=>p.x>t.box.x0+t.at.x-2.5&&p.x<t.box.x1+t.at.x+2.5&&p.z>t.box.z0+t.at.z-2.5&&p.z<t.box.z1+t.at.z+2.5,none={spin:0,at:[0,0,0]}
 return {box,
   top(x,z,y=Infinity,head=1.2){let h=-Infinity;for(const t of things)h=max(h,t.top(x,z,y+head,y));return h},
   // Not asked for what comes down ahead (y is -Infinity then).
   roof(x,z,y,head=1.2){let h=Infinity;if(y===-Infinity)return h;for(const t of things)h=min(h,t.low(x,z,y+head));return h},
   hold(rig,outline){let hard=more?.(rig)??0;for(const t of things)if(near(t,rig.p))hard=max(hard,out(rig,outline,none,(_,x,z,l,h)=>t.inWay(x,z,l,h)));return hard}}
}
