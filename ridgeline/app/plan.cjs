// Who gets what, as Alex approved it on 2026-12-26. The owner can change every
// part in the control room. Nothing here is locked while locks are off. Names
// that are not in the game yet are skipped.
const suggested={
 free:['vehicle:apex-27','vehicle:skitter-8','vehicle:tall-order','vehicle:paper-plane','course:proving'],
 member:['vehicle:balsa-biplane','vehicle:cragjack','course:red-rock'],
 paid:['vehicle:kestrel-h1','vehicle:swift-a1','vehicle:dust-baron','vehicle:clay-comet','course:playroom','course:backyard']
}
const sky=['vehicle:kestrel-h1','vehicle:swift-a1'],tracks=['course:playroom','course:backyard']
const drafts=[
 {name:'Sky Pack',about:'A helicopter with a winch magnet and a stunt plane.',price:299,items:sky},
 {name:'Track Pack',about:'Two more courses to explore, with their trials.',price:499,items:tracks},
 {name:'Everything Pack',about:'Everything in the shop.',price:699,items:[...sky,...tracks]},
 {name:'Dirt Pack',about:'A desert race truck and a winged sprint car.',price:399,items:['vehicle:dust-baron','vehicle:clay-comet'],also:{name:'Everything Pack',was:699,price:899}}
]
module.exports={suggested,drafts}
