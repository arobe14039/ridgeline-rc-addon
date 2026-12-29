// Everything the owner can put behind a payment or hide, by a name that never
// changes. The order of vehicles and courses is the one the game uses, so an
// item's index is also its number in the room messages. No DOM or server imports.
import {vehicles,START} from './models.js'
const names={'summit-01':'Summit 01','cj5-1976':'SCX30 Jeep CJ-7','kestrel-h1':'Kestrel H1','apex-27':'Apex 27','scx30-k10':'SCX30 Chevrolet K10','swift-a1':'Swift A1','mg-midget-1972':'1972 MG Midget','gymkhana-sti':'Gymkhana Subaru STI','sportsman-570':'Polaris Sportsman 570','kdx200-1987':'1987 Kawasaki KDX200','balsa-biplane':'Balsa Biplane','scx30-rubicon':'SCX30 Jeep Wrangler','paper-plane':'Paper Plane','tall-order':'Tall Order','skitter-8':'Skitter 8','clay-comet':'Clay Comet 14','cragjack':'Cragjack 4','dust-baron':'Dust Baron 52','red-bull-rb22':'Red Bull RB22'}
const courses=[['red-rock','Red Rock Pass','red-rock.jpg'],['kitchen','Kitchen Workshop','workshop.jpg'],['playroom','Playroom Speedway','playroom.jpg'],['proving','Proving Ground','card-training.webp'],['backyard','The Backyard','backyard.jpg']]
const items=[
 ...vehicles.map(({id,retired=false},index)=>({key:'vehicle:'+id,kind:'vehicle',index,retired,name:names[id]??id,picture:'card-'+id+'.webp'})),
 ...courses.map(([id,name,picture],index)=>({key:'course:'+id,kind:'course',index,name,picture}))
]
// What is in the game. Best times and old purchases can still name the rest.
export const catalog=items.filter(item=>!item.retired)
const byKey=new Map(items.map(item=>[item.key,item]))
export const itemOf=key=>byKey.get(key)
export const keyOf=(kind,index)=>items.find(item=>item.kind===kind&&item.index===index)?.key
// The game starts here, and falls back to these when something else is locked.
export const ALWAYS_FREE=['vehicle:'+vehicles[START].id,'course:kitchen']
export const price=(amount,currency)=>new Intl.NumberFormat(undefined,{style:'currency',currency:currency.toUpperCase()}).format(amount/100)
