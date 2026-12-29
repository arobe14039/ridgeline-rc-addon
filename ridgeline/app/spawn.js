// Where drivers arrive on the free roam courses, and what has to stay clear for them:
// the places side by side at the start with the way out of them, and the end of each
// runway where planes are set down. Loose things that come to rest there go back to
// where they belong. debris.js does it for the light ones, room.js for its own toys.
import {runways,threshold} from './rings.js'
const {abs,hypot}=Math
export const LANE=2.65
// The eight places of a room: seven side by side, one behind them.
export const place=slot=>({x:[0,1,-1,2,-2,3,-3][slot%7]*LANE,z:Math.floor(slot/7)%3*3.9,a:0})
const strips=runways.map(list=>list.map(strip=>threshold(strip)))
// Does something `r` wide each side of x, z reach into it?
export const atStart=(course,x,z,r=0)=>course<5&&(abs(x)<9.4+r&&z>-7-r&&z<2.3+r||abs(x)<4+r&&z>0&&z<6.3+r||
 strips[course].some(s=>hypot(s.x-x,s.z-z)<3.4+r))
// How long something lies there before it goes, in seconds.
export const LINGER=2
