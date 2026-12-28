// Red Rock Pass's landmarks: a stone arch over the east wash, a spring in the
// sand and a camper beside the camp. Where they are and what is solid.
// landmarkscape.js draws them.
const {sin,cos,PI,abs,max,min,hypot}=Math
// The arch stands across the wash with room below for everything that drives.
// `half`: from the middle of the wash to the middle of each foot, `y`: the sand
// below it, `rise`: from there to the middle of the stone at the top.
export const arch={x:24,z:5.6,a:PI/2+.5,half:11,y:.4,rise:11.6}
export function archAt(t){
 const u=-cos(PI*t),v=sin(PI*t)**.62
 return {x:arch.x+cos(arch.a)*arch.half*u,z:arch.z-sin(arch.a)*arch.half*u,y:arch.y-1+(arch.rise+1)*v,r:1.75+1.5*abs(u)**2.4}
}
// Upright slices of it, each from its underside to its top: [x, z, r, y0, y1].
export const archPosts=Array.from({length:23},(_,i)=>{
 const t=(i+.5)/23,p=archAt(t),steep=abs(cos(PI*t))
 return [p.x,p.z,p.r*.92,steep>.8?-3:p.y-p.r*(1+steep*1.1),p.y+p.r*(1+steep*.9)]
})
// The spring: x, z, how far the water reaches, its level and how deep it is.
export const spring={x:26,z:42,r:5.4,level:.62,depth:.62}
// How far the edge of the water is from its middle, this way out.
export const shore=a=>spring.r*(1+.13*sin(2*a+.6)+.07*sin(3*a+2)+.03*sin(7*a))
export const springGap=(x,z)=>{const u=x-spring.x,v=z-spring.z;return hypot(u,v)-shore(Math.atan2(v,u))}
// The camper: middle, the level it stands on, heading of its door side, and size.
export const camper={x:-33.2,z:15.4,y:1.6,a:PI/2,l:12.4,w:5.4,h:7}
export const camperAt=(u,v)=>[camper.x+u*cos(camper.a)+v*sin(camper.a),camper.z+v*cos(camper.a)-u*sin(camper.a)]
// Poles of its awning, along its door side.
export const awning=[[-3.6,5.9],[3.4,5.9]].map(p=>camperAt(...p))
export const camperPosts=[...[-4,-1.4,1.4,4].map(u=>[...camperAt(u,0),2.75,camper.h]),...awning.map(p=>[...p,.12,4.4]),
 // The step, the folding table, two chairs, and the hitch with its gas bottle.
 ...[[1.4,3.7,.55,.75],[2.5,3.7,.55,.75],[-3.6,4.6,.72,1.75],[-2.4,4.6,.72,1.75],[-.7,4.7,.68,2.1],[-5.2,4.7,.68,2.1],[7,0,.45,2.6],[8,0,.25,1.4]].map(([u,v,r,h])=>[...camperAt(u,v),r,h])]
