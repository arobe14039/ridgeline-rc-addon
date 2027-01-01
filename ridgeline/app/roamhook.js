import {vehicles} from './models.js'
import {outline} from './props.js'
// State arrays have the server-assigned driver ID first. The end of the
// vehicle's own body, where the spool of the tow line sits.
export function hook(state,rear=false){
 const b=outline(vehicles[state[18]]??vehicles[0]),d=(rear?b.rear:b.front)*(rear?1:-1)
 return [state[1]+d*Math.sin(state[3]),state[7]+.04,state[2]+d*Math.cos(state[3])]
}
