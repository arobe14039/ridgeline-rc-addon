// What the wheels throw up in races: dust, clods, grass, water, crumbs or lint,
// whatever the floor under them is made of. Drawn in the batch of racefx.js.
const {min,max,hypot,random,floor}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// dust: [color, size, opacity]: the cloud behind each wheel.
// bits: [picture, size, share, colors, height]: what flies out of it. `share` is how
// many of them there are, 1 for a loose floor.
const kick=(dust,bits)=>({dust,bits})
export const KICKS={
 // The Kitchen
 slate:kick([0xdfe9ea,.4,.34],['clod',.07,.45,[0xf4f7f5,0xf2c9d3,0xcfe3f2],2.2]),
 board:kick([0xf6e4c2,.36,.28],['curl',.13,.5,[0xe0b173,0xc98f4e,0xf1cf97],2.6]),
 steel:kick([0xe6f6ff,.38,.34],['drop',.13,1,[0xffffff,0xbfe6fa,0x8fd0f2],3.4]),
 cloth:kick([0xf3d9d2,.32,.24],['lint',.15,.45,[0xf6efe6,0xd9645a,0xf3b9ae],1.8]),
 iron:kick([0x5b5753,.38,.3],['ember',.1,.55,[0xffb14a,0xff7a2a,0xffd98a],2.8]),
 flour:kick([0xfffaf0,.62,.5],['clod',.12,.8,[0xffffff,0xf3e8d6],2.6]),
 sugar:kick([0xffffff,.44,.36],['clod',.075,1,[0xffffff,0xeef6ff,0xfff3d8],3]),
 suds:kick([0xf4fbff,.42,.36],['drop',.15,1,[0xffffff,0xd9f1ff,0xf3d9ff],2.6]),
 // The garden
 clay:kick([0xf0c497,.54,.42],['clod',.12,.9,[0x9c5c33,0xb97442,0x7e4527],3]),
 loam:kick([0xb08a68,.5,.42],['clod',.15,1,[0x4c301e,0x65432b,0x3a2416],3.2]),
 turf:kick([0xd5e2a4,.38,.24],['blade',.19,1,[0x6fa83c,0x8cc04e,0x4f8a30,0xb6d67a],3.2]),
 garden:kick([0xd19a7c,.42,.32],['clod',.08,.5,[0xb5614a,0xd98a6c],2.4]),
 sand:kick([0xf0d59f,.62,.48],['clod',.07,1,[0xe2bd7c,0xf6e2b4],3]),
 deck:kick([0xdcc09a,.36,.26],['curl',.12,.45,[0xb98850,0xe0b983],2.4]),
 // The canyon
 dust:kick([0xf4d3a4,.62,.46],['clod',.09,.8,[0xa9693c,0xc98a56],2.8]),
 rock:kick([0xf0b893,.46,.34],['clod',.1,.6,[0x9c4f34,0xc77650,0x7d3d29],2.8]),
 mine:kick([0xc4ad94,.5,.4],['clod',.1,.7,[0x6a5646,0x4c3d32,0xd9a944],2.6]),
 salt:kick([0xfaf0da,.56,.44],['clod',.08,.8,[0xffffff,0xeeddb8],2.6]),
 // The playroom
 rug:kick([0xc9cbe0,.34,.24],['lint',.14,.5,[0xf0d36a,0xe8745c,0x7fb7e8,0xf6efe6],1.8]),
 planks:kick([0xf0d9b4,.34,.24],['curl',.11,.35,[0xe3b87c,0xf4d8a6],2.2]),
 books:kick([0xf2e8d6,.32,.24],['scrap',.12,.5,[0xfdf7ea,0xe9574a,0x4f9bd9,0xf0c14b],2.4]),
 quilt:kick([0xe4ecfa,.36,.26],['lint',.17,.55,[0xffffff,0x9fc3f2,0xf4c4d2],2]),
 orange:kick([0xffc49a,.3,.2],['glint',.12,.4,[0xffe2b8,0xffffff,0xff9a4a],2.4]),
 card:kick([0xe3c79f,.36,.28],['scrap',.11,.5,[0xc79a62,0xe6c796,0xa87a48],2.4]),
 toys:kick([0xe6efe2,.3,.2],['brick',.11,.5,[0xe8483c,0xf4c430,0x3f8fdc,0x55b05a],2.8]),
 piano:kick([0xfff4dc,.3,.2],['glint',.15,.5,[0xffe08a,0xff9fc0,0x9fd8ff,0xc6f29a],2.6])
}
// Other names for the same.
Object.assign(KICKS,{
 pool:KICKS.steel,slide:KICKS.steel,wet:KICKS.steel,water:KICKS.steel,timber:KICKS.deck,wood:KICKS.board,chalk:KICKS.slate,mud:KICKS.loam,grass:KICKS.turf,
 paper:KICKS.books,plastic:KICKS.toys,carpet:KICKS.rug,keys:KICKS.piano,tile:KICKS.slate,concrete:KICKS.slate
})
// Beside the road, and on second roads, where the track does not say.
const VERGE={5:'sugar',6:'turf',7:'sand',8:'rug'}
const BRICK={6:'garden',8:'toys'}
// The name of the floor at a place on a race track.
export function floorOf(course,{layout,sectionAt},x,z){
 const own=layout.surfaceAt?.(x,z)
 let name=own
 if(!own){
   const s=layout.near(x,z)
   if(!s)return VERGE[course]
   const wide=s.off>0?s.p.right??s.p.half:s.p.left??s.p.half
   name=s.p.cut!==undefined?layout.cuts?.[s.p.cut]?.surface??VERGE[course]
     :Math.abs(s.off)>min(wide,s.p.half)+.2?layout.verge??VERGE[course]:sectionAt(s.p.distance)[3]
 }
 return name==='brick'?BRICK[course]:KICKS[name]?name:VERGE[course]
}
// How one vehicle throws it up. Call it once a frame. `rear` is where its rear tires
// touch the floor, `nose` which way it points, `hard` 0 to 1 for a drift or a boost.
export function createKicks(show){
 const cars=new WeakMap()
 return function throwUp(rig,rear,{x,z,vx,vz,dt,nose,hard=0,ground,far=0,simple=false,floor:name}){
   const c=cars.get(rig)??cars.set(rig,{gone:0,crumbs:0,air:0,side:0,crumb:0}).get(rig),pace=hypot(vx,vz),kick=KICKS[name]
   if(!kick)return
   const low=min(...rear.map(p=>p.y-ground(p.x,p.z,p.y+.4)))
   if(low>.28){c.air+=dt;return}
   const {dust:[tint,size,alpha],bits:[cell,bit,share,colors,high]}=kick,wet=cell==='drop'
   const pick=()=>colors[floor(random()*colors.length)]
   const spread=i=>(i%2?1:-1)*(.6+random()*1.5)
   const cloud=(p,k=1,out=0)=>show.add('puff',[p.x+show.off(.08),p.y+size*.42*k,p.z+show.off(.08)],{
     v:[vx*.7+show.off(.5)+out*nose.z,.7+random()*.7+size,vz*.7+show.off(.5)-out*nose.x],size:size*(.75+random()*.5)*k,grow:size*2.6,life:.4+random()*.25,alpha:min(.85,alpha*(1.15+.45*k)),tint,turn:random()*6,spin:show.off(1.2),drag:1.1})
   // Thrown back and out by the tread, but the car's own speed still carries it along.
   const crumb=(p,k=1,out=0)=>show.add(cell,[p.x+show.off(.09),p.y+.06,p.z+show.off(.09)],{
     v:[vx*.8-nose.x*1.2+show.off(1)+out*nose.z,high*(.55+random()*.65)*k,vz*.8-nose.z*1.2+show.off(1)-out*nose.x],
     size:bit*1.25*(.7+random()*.7),life:wet?.42:.6,tint:pick(),turn:random()*6,spin:wet?0:show.off(14),fall:cell==='lint'?5:13,drag:cell==='lint'?2.2:.5,glow:cell==='ember'||cell==='glint'?.9:0,wide:cell==='blade'?.42:1})
   // ---- A landing: a ring of it bursts from under the car.
   if(c.air>.3){
     const n=clamp(floor(4+c.air*9),5,simple?6:13)
     for(let i=0;i<n;i++){const p=rear[i%rear.length],out=(i%2?1:-1)*(1.5+random()*2.6);cloud(p,1.2,out);if(share>.4||i%2)crumb(p,1.15,out)}
   }
   c.air=0
   if(pace<2.5)return
   // ---- Rolling: by the way it has come, so that it looks the same at any frame rate.
   const lively=clamp(pace/16,.25,1.15)*(1+.9*hard),step=(far>45?1.7:far>22?.85:.38)*(simple?1.8:1)
   c.gone+=min(pace*dt,3);c.crumbs+=min(pace*dt,3)*share*lively
   while(c.gone>step){c.gone-=step;const i=c.side++%rear.length;cloud(rear[i],.6+.5*lively,spread(i))}
   if(far>45){c.crumbs=0;return}
   while(c.crumbs>step*.8){c.crumbs-=step*.8;const i=c.crumb++%rear.length;crumb(rear[i],.75+.3*lively,spread(i)*1.2)}
 }
}
