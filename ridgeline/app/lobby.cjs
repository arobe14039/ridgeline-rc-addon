// Lobby rules shared by the server and its tests. Room keys stay the join
// credential: a private room is never returned by the list.
const {randomInt}=require('node:crypto')
const {apart,rude}=require('./manners.cjs')
// Sixteen drive together in free roam, eight in a race.
const seatsOf=room=>room.mode==='race'?8:16
const MAX_NAME=24,MAX_LISTED=50,MAX_KEY=64
const OPEN={room:'public',name:'Open session'}
// Older race links lead here. New race rooms have a code instead.
const RACE={room:'race',name:'Open race'}
function cleanName(value,limit=MAX_NAME){
 if(typeof value!=='string')return ''
 const text=value.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim()
 return Array.from(text).slice(0,limit).join('').trim()
}
// Name, visibility and starting course apply only when the room is created. `on`
// is the course a room was on before the server restarted, also for the open one.
function createRoom(key,params){
 const open=key===OPEN.room||key===RACE.room,race=key===RACE.room||key!==OPEN.room&&params.get('mode')==='race'
 const from=params.get('on')??(open?null:params.get('course'))
 return {
  drivers:new Set(),revision:0,
  ...race&&{mode:'race'},
  course:!race&&['0','2','3','4'].includes(from)?+from:1,
  listed:open||(params.get('listed')==='1'&&key.length<=MAX_KEY),
  name:open?(race?RACE:OPEN).name:(name=>name&&!rude(name)?name:'Unnamed lobby')(cleanName(params.get('name')))
 }
}
// who: the visitor's print and blocks, see manners.cjs. kept: the owner keeps them out of public lobbies.
function listLobbies(rooms,who){
 if(who?.kept)return []
 const open=rooms.get(OPEN.room)
 const list=[]
 for(const [room,r] of rooms)if(r.listed&&r.drivers.size&&room!==OPEN.room&&!apart(r,who))list.push({room,name:r.name,course:r.course,drivers:r.drivers.size,...r.mode&&{mode:r.mode}})
 list.sort((a,b)=>b.drivers-a.drivers||a.name.localeCompare(b.name))
 return [...open&&apart(open,who)?[]:[{...OPEN,course:open?open.course:1,drivers:open?open.drivers.size:0}],...list].slice(0,MAX_LISTED)
}
// Every room has a code that is easy to read out and type: no vowels,
// so it never spells a word, and no digits, so phones keep one keyboard.
const LETTERS='BCDFGHJKLMNPQRSTVWXZ',CODE=4
const isCode=text=>typeof text==='string'&&/^[A-Z]{4}$/.test(text)
function newCode(rooms,random=randomInt){
 let code
 do code=Array.from({length:CODE},()=>LETTERS[random(LETTERS.length)]).join('')
 while(rooms.has(code)||standing.has(code)||[...rooms.values()].some(r=>r.code===code))
 return code
}
// Rooms made on the home screen use their code as the key. The open rooms and
// rooms from older links get one here. The open rooms keep theirs.
const standing=new Map()
function codeOf(rooms,key){
 if(isCode(key))return key
 const open=key===OPEN.room||key===RACE.room
 for(const [code,room] of standing)if(room===key)return code
 const code=newCode(rooms)
 if(open)standing.set(code,key)
 return code
}
// What someone typing a code needs to know, and the key, to join.
function findRoom(rooms,code){
 if(!isCode(code))return {found:false}
 const [key,room]=rooms.has(code)?[code,rooms.get(code)]:[...rooms].find(([,r])=>r.code===code)??[]
 return room?.drivers.size?{found:true,full:room.drivers.size>=seatsOf(room),room:key,...room.mode&&{mode:room.mode}}:{found:false}
}
// Quick play: the fullest public lobby with room for everybody at this screen. A
// lobby whose host sent this browser away does not count. With none, a new one.
function quickPlay(rooms,{count=1,seat,who}={}){
 if(who?.kept)return {room:newCode(rooms),create:true,name:'Free roam',listed:false,course:1}
 const fits=r=>r.mode!=='race'&&r.drivers.size+count<=seatsOf(r)&&!r.removed?.has(seat)&&!apart(r,who,true)
 const [best]=[...rooms].filter(([,r])=>r.listed&&r.drivers.size&&fits(r)).sort(([,a],[,b])=>b.drivers.size-a.drivers.size)
 if(best)return {room:best[0]}
 const open=rooms.get(OPEN.room)
 return !open||fits(open)?{room:OPEN.room}:{room:newCode(rooms),create:true,name:'Free roam',listed:true,course:1}
}
// The host opens the lobby to everybody, or closes it. Returns whether that changed something.
function setListed(key,room,on,host){
 if(key===OPEN.room||room.mode==='race'||key.length>MAX_KEY||room.listed===on)return false
 room.listed=on
 if(on&&room.name==='Unnamed lobby')room.name=rude(host)?'Free roam':cleanName(host+'’s lobby')
 return true
}
module.exports={seatsOf,quickPlay,setListed,OPEN,cleanName,createRoom,listLobbies,newCode,codeOf,findRoom,MAX_NAME,MAX_LISTED}
