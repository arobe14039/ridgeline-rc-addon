// Counts every texture, buffer and render target the page creates and deletes.
function meter(){
 const held=new Map(),bound={},P=WebGL2RenderingContext.prototype
 const cost={[0x881A]:8,[0x8814]:16,[0x822D]:2,[0x822F]:4,[0x8229]:1,[0x822B]:2,[0x81A5]:4,[0x81A6]:4,[0x8CAC]:4,[0x88F0]:4,[0x8C3A]:4,[0x8231]:4,[0x8822]:4,[0x822E]:4,
  // Compressed: S3TC and ETC2, plain and sRGB, without and with alpha.
  [0x83F0]:.5,[0x8C4C]:.5,[0x9274]:.5,[0x9275]:.5,[0x83F3]:1,[0x8C4F]:1,[0x9278]:1,[0x9279]:1}
 const add=(o,part,n)=>{if(!o)return;const m=held.get(o)??new Map();m.set(part,n);held.set(o,m)}
 const wrap=(name,fn)=>{const old=P[name];if(old)P[name]=function(...a){fn.apply(this,a);return old.apply(this,a)}}
 const slot=t=>t>=0x8515&&t<=0x851A?0x8513:t
 let unit=0
 wrap('activeTexture',u=>{unit=u})
 wrap('bindTexture',(t,o)=>{bound[unit+':'+t]=o})
 wrap('bindBuffer',(t,o)=>{bound['b'+t]=o})
 wrap('bindRenderbuffer',(t,o)=>{bound.r=o})
 wrap('bufferData',(t,d)=>add(bound['b'+t],0,typeof d==='number'?d:d?.byteLength??0))
 const target=t=>bound[unit+':'+slot(t)]
 wrap('texStorage2D',(t,levels,f,w,h)=>add(target(t),'s',w*h*(cost[f]??4)*(levels>1?4/3:1)*(t===0x8513?6:1)))
 wrap('texStorage3D',(t,levels,f,w,h,d)=>add(target(t),'s',w*h*d*(cost[f]??4)*(levels>1?4/3:1)))
 wrap('texImage2D',(t,level,f,...r)=>{const [w,h]=r.length>4?r:[r.at(-1)?.width??0,r.at(-1)?.height??0];add(target(t),t+':'+level,w*h*(cost[f]??4))})
 wrap('generateMipmap',t=>{const o=target(t),m=held.get(o);if(m&&!m.has('s')){let n=0;for(const [k,v] of m)if(k!=='mips')n+=v;m.set('mips',n/3)}})
 wrap('renderbufferStorage',(t,f,w,h)=>add(bound.r,0,w*h*(cost[f]??4)))
 wrap('renderbufferStorageMultisample',(t,n,f,w,h)=>add(bound.r,0,w*h*Math.max(1,n)*(cost[f]??4)))
 for(const name of ['deleteTexture','deleteBuffer','deleteRenderbuffer'])wrap(name,o=>held.delete(o))
 window.gpuUse=()=>{
   const sum={textures:0,buffers:0,targets:0}
   for(const [o,m] of held){let n=0;for(const v of m.values())n+=v;sum[o instanceof WebGLTexture?'textures':o instanceof WebGLBuffer?'buffers':'targets']+=n}
   for(const k in sum)sum[k]=+(sum[k]/1048576).toFixed(1)
   sum.total=+(sum.textures+sum.buffers+sum.targets).toFixed(1)
   return sum
 }
}
module.exports=meter
