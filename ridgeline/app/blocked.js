// The players this browser blocked. Kept here and told to the server, which keeps them
// apart. It only ever sees a print of a player, never anything that says who they are.
const MAX=100,KEY='blocked'
const right=b=>b&&/^[a-f0-9]{16}$/.test(b.print)&&typeof b.name==='string'
export function createBlocked(store=globalThis.localStorage){
 const read=()=>{try{const list=JSON.parse(store.getItem(KEY));return Array.isArray(list)?list.filter(right).slice(-MAX):[]}catch{return []}}
 const write=list=>{try{store.setItem(KEY,JSON.stringify(list.slice(-MAX)))}catch{}}
 return {
   get list(){return read()},
   add({print,name}){if(right({print,name}))write([...read().filter(b=>b.print!==print),{print,name:name.slice(0,40)}])},
   remove(print){write(read().filter(b=>b.print!==print))},
   // A message to the server may not be long.
   parts(){const all=read().map(b=>b.print),out=[];while(all.length)out.push(all.splice(0,40));return out},
   // For the list of lobbies and Quick play.
   headers(player){return {'x-driver':player??'','x-blocks':read().map(b=>b.print).join()}}
 }
}
