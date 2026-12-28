// The Playroom's floor piano: two octaves of keys for wheels, and songs to play
// by following the light. Rules only: pianoscape.js draws it, audio.js sounds it.
import {outline} from './props.js'
import {piano} from './playthings.js'
const {abs,cos,sin,floor,max,min}=Math
export const NOTES=25
const scale=[0,2,4,5,7,9,11],white=i=>scale[i%7]+12*floor(i/7)
export const whites=Array.from({length:piano.keys},(_,i)=>white(i))
// A black key lies on the line before white key b, except before F and C.
export const blackBefore=b=>b>0&&b<piano.keys&&b%7!==0&&b%7!==3?white(b-1)+1:-1
// Which note lies at a spot on the floor, as half tones above the lowest C. -1: none.
export function keyAt(x,z){
 const w=(x-piano.x+piano.long/2)/piano.long*piano.keys,v=(z-piano.z+piano.deep/2)/piano.deep
 if(w<0||w>=piano.keys||v<0||v>=1)return -1
 const b=Math.round(w),wide=piano.long/piano.keys
 if(v<piano.black&&abs(w-b)*wide<piano.half&&blackBefore(b)>=0)return blackBefore(b)
 return white(floor(w))
}
// The keys under the wheels of a vehicle that stands or rolls on the floor.
export function pressed(movers,down=new Set()){
 for(const {p,yaw,model} of movers){
   if(!model||abs(p.x-piano.x)>piano.long/2+4||abs(p.z-piano.z)>piano.deep/2+4)continue
   const b=outline(model)
   if(p.y+b.low>.5)continue
   const c=cos(yaw),s=sin(yaw)
   for(const u of [-.8*b.w,.8*b.w])for(const w of [-.7*b.front,.7*b.rear]){
     const key=keyAt(p.x+u*c+w*s,p.z-u*s+w*c)
     if(key>=0)down.add(key)
   }
 }
 return down
}
// Old tunes that belong to everybody: [half tones above C, beats].
const tune=(name,beat,text)=>({name,beat,notes:text.trim().split(/\s+/).map(t=>t.split(':').map(Number)).map(([n,b=1])=>[n,b])})
export const songs=[
 tune('Twinkle Twinkle',.42,'0 0 7 7 9 9 7:2 5 5 4 4 2 2 0:2'),
 tune('Ode to Joy',.4,'4 4 5 7 7 5 4 2 0 0 2 4 4:1.5 2:.5 2:2'),
 tune('Brother John',.4,'0 2 4 0 0 2 4 0 4 5 7:2 4 5 7:2'),
 tune('When the Saints',.36,'0 4 5 7:3 0 4 5 7:3 0 4 5 7:2 4:2 0:2 4:2 2:3')
]
// A note that comes again right away belongs to the same key press.
export const steps=song=>song.notes.reduce((list,n)=>{const last=list.at(-1);last?.[0][0]===n[0]?last.push(n):list.push([n]);return list},[])

// sound(note, loudness) plays one key. done(song) tells that a song was finished.
export function createPiano({sound,done}){
 const lit=new Float32Array(NOTES)
 let down=new Set(),queue=[],song=0,step=0,time=0,quiet=0,encore=0,parts=steps(songs[0])
 const strike=(key,loud)=>{lit[key]=1;sound(key,loud)}
 // Queue notes from now on, and tell when the last of them has died away.
 function play(notes,beat,wait=0,loud=1){
   let at=time+wait
   for(const [key,beats] of notes){queue.push({at,key,loud});at+=beats*beat}
   return at
 }
 return {
   lit,
   get song(){return songs[song]},
   get step(){return step},
   get steps(){return parts.length},
   get encore(){return encore>0},
   // The key that glows. None while the finished song plays.
   get next(){return encore?-1:parts[step][0][0]},
   update(dt,movers){
     time+=dt;quiet+=dt
     const now=pressed(movers)
     let fresh=0
     for(const key of now)if(!down.has(key)){
       quiet=0
       if(!encore&&key===parts[step][0][0]){
         const end=play(parts[step],songs[song].beat)
         if(++step===parts.length){
           // The whole song once more, as it should sound.
           encore=play(songs[song].notes,songs[song].beat,end-time+.5)+.6
           done(songs[song])
         }
       }else if(fresh++<2)strike(key,encore?.25:.6)
     }
     down=now
     for(let i=0;i<NOTES;i++)lit[i]=max(down.has(i)?.75:0,lit[i]-dt*2.2)
     queue=queue.filter(n=>{if(n.at>time)return true;strike(n.key,n.loud);return false})
     if(encore&&time>encore){encore=0;step=0;song=(song+1)%songs.length;parts=steps(songs[song])}
     // Left alone, a song starts over.
     if(step&&!encore&&quiet>45)step=0
   }}
}
