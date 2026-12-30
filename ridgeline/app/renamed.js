// Vehicles that got a new id in 1.270.0. Players keep their builds, best times
// and unlocks: whatever was saved under an old id moves to the new one, in the
// browser, in the member file and on the leaderboards. No DOM or server imports.
import {merge} from './saves.js'
export const renamed={'cj5-1976':'thistlejack','scx30-k10':'furrowby','scx30-rubicon':'brackenback','mg-midget-1972':'crumpet',
 'gymkhana-sti':'whirligust-88','sportsman-570':'tussock-500','kdx200-1987':'nettlewasp-200','red-bull-rb22':'fernowl-71'}
export const currentId=id=>Object.hasOwn(renamed,id)?renamed[id]:id
// The key something is saved under: 'build:<id>', 'trial:3:<id>', 'p2:race:<id>'.
export const currentKey=key=>key.split(':').map(currentId).join(':')
export const currentValue=(key,value)=>/^(p[2-4]:)?rig$/.test(key)?currentId(value):value
// Moves one browser's storage. Safe to run again, and in a browser without any.
export function moveSaved(store){
 try{
   for(const rig of ['rig','p2:rig','p3:rig','p4:rig']){const id=store.getItem(rig);if(id&&currentId(id)!==id)store.setItem(rig,currentId(id))}
   for(const key of Array.from({length:store.length},(_,i)=>store.key(i))){
     const to=currentKey(key)
     if(to===key)continue
     const old=store.getItem(key),here=store.getItem(to)
     const best=here===null?old:/^(p[2-4]:)?trial:/.test(to)?merge(to.replace(/^p[2-4]:/,''),here,old):here
     // The old one goes first: a full browser has no room for both.
     store.removeItem(key)
     if(best!==here)try{store.setItem(to,best)}catch{store.setItem(key,old)}
   }
   // What the account has seen of them moves along, so nothing is sent twice.
   const note=JSON.parse(store.getItem('ridgeline.account'))
   if(note?.seen&&Object.keys(note.seen).some(key=>currentKey(key)!==key)){
     note.seen=Object.fromEntries(Object.entries(note.seen).map(([key,mark])=>[currentKey(key),mark]))
     store.setItem('ridgeline.account',JSON.stringify(note))
   }
 }catch{/* Private windows and broken storage have nothing to move. */}
}
