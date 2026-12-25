// Lobby rules shared by the server and its tests. Room keys stay the join
// credential: a private room is never returned by the list.
const MAX_NAME=24,MAX_LISTED=50,MAX_KEY=64
const OPEN={room:'public',name:'Open session'}
// The race room that the Race button on the home screen joins.
const RACE={room:'race',name:'Open race'}
function cleanName(value,limit=MAX_NAME){
 if(typeof value!=='string')return ''
 const text=value.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim()
 return Array.from(text).slice(0,limit).join('').trim()
}
// Name, visibility and starting course apply only when the room is created.
function createRoom(key,params){
 const open=key===OPEN.room||key===RACE.room,race=key===RACE.room||key!==OPEN.room&&params.get('mode')==='race'
 return {
  drivers:new Set(),revision:0,
  ...race&&{mode:'race'},
  course:!open&&!race&&['0','2','3','4'].includes(params.get('course'))?+params.get('course'):1,
  listed:open||(params.get('listed')==='1'&&key.length<=MAX_KEY),
  name:open?(race?RACE:OPEN).name:cleanName(params.get('name'))||'Unnamed lobby'
 }
}
function listLobbies(rooms){
 const open=rooms.get(OPEN.room)
 const list=[]
 for(const [room,r] of rooms)if(r.listed&&r.drivers.size&&room!==OPEN.room)list.push({room,name:r.name,course:r.course,drivers:r.drivers.size,...r.mode&&{mode:r.mode}})
 list.sort((a,b)=>b.drivers-a.drivers||a.name.localeCompare(b.name))
 return [{...OPEN,course:open?open.course:1,drivers:open?open.drivers.size:0},...list].slice(0,MAX_LISTED)
}
module.exports={cleanName,createRoom,listLobbies,MAX_NAME,MAX_LISTED}
