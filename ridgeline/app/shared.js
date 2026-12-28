import {cans,books,rollers,fruit} from './tabletop.js'
import {playAnchors} from './playroom.js'
import {yardAnchors} from './yard.js'

// Asset order is also the snapshot index. Body coordinates use Y up.
export const items=[
 ...cans.slice(4).map(([x,z])=>({kind:'can',x,y:1.58,z,r:1,h:1.575,mass:.24})),
 ...fruit.map(([x,z])=>({kind:'fruit',x,y:1.65,z,r:1.65,mass:.58})),
 ...rollers.map(([x,r])=>({kind:'pencil',x,y:r,z:6,r,h:3.1,mass:.075})),
 ...books.map(([x,z,w,d,h])=>({kind:'book',x,y:h-.1175,z,w:w/2,h:.1175,d:d/2,mass:1.15}))
]
export const anchors=[
 [[-6,-9],[7,8],[-12,15],[13,-19],[-42,-51],[41,-52],[-57.5,46],[57.5,48],[4,-81],[0,73.4]],
 [[-4,-5],[4,-16],[-14,-12],[15.6,-12],[-43,-18],[-33,-31],[0,-41],[29,-23],[46,8],[-26,13],[20,13],[0,36],[-37,34],[47,33],[-40,56],[-36,93],[1,95],[38,74],[-11,54],[-33,-59.8],[-29,-86],[4.2,-64],[12,-86],[32,-113],[57.6,-68],[4.4,-112.4]],
 playAnchors,[[0,7],[-51,-7],[30,-6],[52,30]],yardAnchors,[],[],[],[]
]
export function span(z){
 return Math.max(0,1-((z+11)/2.4)**2)
}
export function ramp(z){
 const t=(Math.abs(z+11)-2.4)/5.6
 return t>0&&t<1?Math.sin(t*Math.PI):0
}

// State arrays have the server-assigned driver ID first. Tow from the
// leader's rear bumper to the follower's front. Winch from the nose.
export function hook(state,rear=false){
 const d=({3:1.17,7:1.64,9:1}[state[18]]??1.55)*(rear?1:-1)
 return [state[1]+d*Math.sin(state[3]),state[7]+.04,state[2]+d*Math.cos(state[3])]
}
