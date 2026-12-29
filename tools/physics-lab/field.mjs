// The ground the tests are driven on: the Physics Lab at the Proving Ground, exactly as
// the game has it, and `open`, an endless level floor with the same grip as the flat field.
// A turn at top speed needs more room than the hall has, and level floor is level floor.
import {labHeight} from '../../ridgeline/app/lab.js'
import {layout,physicsSlabs} from '../../ridgeline/app/physicslab.js'
import {solids,solidField,border,debris} from '../../ridgeline/app/props.js'
const posts=solids(3,labHeight),fixed=solidField(posts)
const level=()=>0
level.grip=()=>1
export const version=layout.version
export const stations={open:{x:0,y:0,z:0,yaw:0},...Object.fromEntries(layout.stations.map(s=>[s.id,s.start]))}
export function fieldOf(station){
 if(station==='open')return {version,height:level,stations}
 return {version,height:labHeight,stations,posts,slabs:physicsSlabs,
  bump:rig=>{const plane=/heli|plane/.test(rig.model.body);return Math.max(fixed.bump(rig),border(rig,3,plane))},
  loose:id=>debris[3].filter(o=>o.id===id)}
}
