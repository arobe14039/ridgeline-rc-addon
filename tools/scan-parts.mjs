// The bare shapes in scans.bin, without a renderer: for tools and tests.
export function solidParts(buffer,name){
 const size=new DataView(buffer).getUint32(0,true),at=4+size,{parts}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size)))[name]
 return parts.map(p=>({cut:p.cut,positions:Float32Array.from(new Int16Array(buffer,at+p.p,p.verts*3),v=>v/32000),index:Array.from(new (p.wide?Uint32Array:Uint16Array)(buffer,at+p.i,p.count))}))
}
