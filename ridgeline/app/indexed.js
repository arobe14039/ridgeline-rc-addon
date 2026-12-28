// Keeps a shape's corners once where triangles share them, so that a room full of
// boxes takes a third of the memory. Every shape comes back with an index, which
// lets shapes of all kinds be merged. The shape given is used up or copied.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
const boxes=new Map()
// RoundedBoxGeometry gives every triangle its own corners. This is the order they
// came from, by the number of corners: 6 sides of n x n squares.
function order(count){
 if(!boxes.has(count)){
   const n=Math.sqrt(count/36)
   if(!Number.isInteger(n))boxes.set(count,null)
   else{
     const index=new T.BoxGeometry(1,1,1,n,n,n).index.array,first=[]
     index.forEach((v,i)=>{first[v]??=i})
     boxes.set(count,{index:Array.from(index),first})
   }
 }
 return boxes.get(count)
}
export function indexed(g){
 if(g.index)return g.clone()
 const count=g.attributes.position.count,known=g instanceof RoundedBoxGeometry?order(count):null
 if(!known){g.setIndex(Array.from({length:count},(_,i)=>i));return g}
 for(const [name,{array,itemSize}] of Object.entries(g.attributes)){
   const kept=new array.constructor(known.first.length*itemSize)
   known.first.forEach((from,to)=>{for(let k=0;k<itemSize;k++)kept[to*itemSize+k]=array[from*itemSize+k]})
   g.setAttribute(name,new T.BufferAttribute(kept,itemSize))
 }
 g.setIndex(known.index)
 return g
}
