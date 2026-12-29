// How close a rebuild should come for its difference not to be felt: the largest of
//  - a share of the value,
//  - a smallest step nobody notices, by unit,
//  - twice what the browser game itself changes from a slightly different start.
const step={m:.15,'m/s':.3,'m/s2':1,s:.08,rad:.05,'rad/s':.15,share:.05,'':.15}
// Driving on a level floor can be matched closely. Contact, bumps and tumbling depend on
// how each engine meets an edge.
const share={'Straight line':.05,Turning:.07,Plane:.07,Helicopter:.07,Standing:.05,Drifting:.1,'In the air':.1,Climbs:.1,'Side slopes':.1,Curved:.1,Jumps:.1,'Low grip':.1,Wheelie:.1}
export const goal=(test,m,value,spread)=>value===null?null:+Math.max((share[test.group]??.2)*Math.abs(value),step[m.unit]??.15,2*(spread??0)).toFixed(4)
