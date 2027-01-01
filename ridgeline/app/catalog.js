// Everything the owner can put behind a payment or hide, by a name that never
// changes. The order of vehicles and courses is the one the game uses, so an
// item's index is also its number in the room messages. No DOM or server imports.
import {vehicles,START} from './models.js'
const names={'summit-01':'Summit 01','thistlejack':'Mud Newt','kestrel-h1':'Kestrel H1','apex-27':'Apex 27','furrowby':'Hay Bale','swift-a1':'Swift A1','crumpet':'Crumpet','whirligust-88':'Gravel Hare 88','tussock-500':'Bog Badger 500','nettlewasp-200':'Dirt Cricket 200','balsa-biplane':'Balsa Biplane','brackenback':'Rock Toad','paper-plane':'Paper Plane','tall-order':'Tall Order','skitter-8':'Skitter 8','clay-comet':'Clay Comet 14','cragjack':'Cragjack 4','dust-baron':'Dust Baron 52','fernowl-71':'Quick Finch 71'}
// The last value: no longer in the game, but old purchases can still name it.
const courses=[['red-rock','Red Rock Pass','',true],['kitchen','Kitchen','card-map-kitchen.webp'],['playroom','Playroom Speedway','',true],['proving','Proving Ground','card-map-proving.webp'],['backyard','The Backyard','',true]]
const items=[
 ...vehicles.map(({id,retired=false},index)=>({key:'vehicle:'+id,kind:'vehicle',index,retired,name:names[id]??id,picture:'card-'+id+'.webp'})),
 ...courses.map(([id,name,picture,retired=false],index)=>({key:'course:'+id,kind:'course',index,retired,name,picture}))
]
// What is in the game. Best times and old purchases can still name the rest.
export const catalog=items.filter(item=>!item.retired)
const byKey=new Map(items.map(item=>[item.key,item]))
export const itemOf=key=>byKey.get(key)
export const keyOf=(kind,index)=>items.find(item=>item.kind===kind&&item.index===index)?.key
// The game starts here, and falls back to these when something else is locked.
export const ALWAYS_FREE=['vehicle:'+vehicles[START].id,'course:kitchen']
export const price=(amount,currency)=>new Intl.NumberFormat(undefined,{style:'currency',currency:currency.toUpperCase()}).format(amount/100)
