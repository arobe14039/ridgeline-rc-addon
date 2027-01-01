import {cans,books,rollers,fruit} from './tabletop.js'

// Asset order is also the snapshot index. Body coordinates use Y up.
export const items=[
 ...cans.slice(4).map(([x,z])=>({kind:'can',x,y:1.58,z,r:1,h:1.575,mass:.24})),
 ...fruit.map(([x,z])=>({kind:'fruit',x,y:1.65,z,r:1.65,mass:.58})),
 ...rollers.map(([x,r])=>({kind:'pencil',x,y:r,z:6,r,h:3.1,mass:.075})),
 ...books.map(([x,z,w,d,h])=>({kind:'book',x,y:h-.1175,z,w:w/2,h:.1175,d:d/2,mass:1.15}))
]
export function span(z){
 return Math.max(0,1-((z+11)/2.4)**2)
}
export function ramp(z){
 const t=(Math.abs(z+11)-2.4)/5.6
 return t>0&&t<1?Math.sin(t*Math.PI):0
}
