// Everything in the Kitchen's room that is solid and moves (seesaws, the lazy Susan, a dome on ropes, parts in the fridge):
// one list, so that ground, roofs and walls ask in one place. No renderer imports: tests read it in Node.
//   const off=addPart({box:{x0,x1,z0,z1},top(x,z,y,head),roof(x,z,y,head),hold(rig,outline),flow(x,z,y),move(dt,rigs,time)})
// `box` is the area it can ever reach, all else is optional. `top`: its highest surface below y+head there, or -Infinity.
// `roof`: its lowest underside above y+head, or Infinity. `hold`: pushes a vehicle out of it, returns how hard it hit.
// `flow`: how fast a floor that turns runs there, as [x, z], or nothing.
// `move`: once per physics step. `rigs` are the vehicles in the room; `time` is the clock that every player shares.
// Asked for all corners of all vehicles, 180 times a second: keep them light.
export const parts=[]
export const addPart=part=>{parts.push(part);return ()=>{const i=parts.indexOf(part);if(i>=0)parts.splice(i,1)}}
const at=(p,x,z,pad=0)=>x>=p.box.x0-pad&&x<=p.box.x1+pad&&z>=p.box.z0-pad&&z<=p.box.z1+pad
export function partTop(x,z,y=Infinity,head=1.2){let h=-Infinity;for(const p of parts)if(p.top&&at(p,x,z)){const t=p.top(x,z,y,head);if(t>h)h=t}return h}
export function partRoof(x,z,y,head=1.2){let h=Infinity;for(const p of parts)if(p.roof&&at(p,x,z)){const t=p.roof(x,z,y,head);if(t<h)h=t}return h}
export function partFlow(x,z,y){for(const p of parts)if(p.flow&&at(p,x,z)){const f=p.flow(x,z,y);if(f)return f}}
export function holdParts(rig,outline){let hard=0;for(const p of parts)if(p.hold&&at(p,rig.p.x,rig.p.z,3))hard=Math.max(hard,p.hold(rig,outline)||0);return hard}
export function moveParts(dt,rigs,time){for(const p of parts)p.move?.(dt,rigs,time)}

// Horns that were just blown in the Kitchen, as [x, y, z, until, in seconds]: the people near one cheer (movers.js).
export const horns=[]
export const honk=(x,y,z,long=2.5)=>{horns.push([x,y,z,Date.now()/1000+long]);if(horns.length>20)horns.shift()}
