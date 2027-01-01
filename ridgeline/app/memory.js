// Gives back what a scene or a vehicle holds on the graphics card. three.js
// never does this by itself. Everything freed here can still be drawn: it is
// sent to the card again when it is next needed.
const parts=material=>material?Array.isArray(material)?material:[material]:[]
// `used` asks the renderer for the uniforms a material was compiled with. Our own
// shader code adds pictures there that the material itself does not list.
function* maps(material,used){
 for(const v of Object.values(material))if(v?.isTexture)yield v
 for(const u of Object.values(material.uniforms??{}))if(u?.value?.isTexture)yield u.value
 for(const u of Object.values(used?.(material)??{}))if(u?.value?.isTexture)yield u.value
}
function gather(roots,used){
 const held={geometries:new Set(),materials:new Set(),textures:new Set(),others:new Set()}
 for(const root of roots)root?.traverse(o=>{
   for(const t of [o.background,o.environment,(o.userData.studio??o.userData.lit)?.pano])if(t?.isTexture)held.textures.add(t)
   if(o.geometry)held.geometries.add(o.geometry)
   // Versions of it for other distances, see distance.js. One that was let go is empty.
   for(const {shapes} of o.userData.far??[])for(const g of shapes)if(g)held.geometries.add(g)
   for(const list of [o.material,o.customDepthMaterial,o.customDistanceMaterial])for(const m of parts(list)){
     if(held.materials.has(m))continue
     held.materials.add(m)
     for(const t of maps(m,used))held.textures.add(t)
   }
   if(o.isInstancedMesh)held.others.add(o)
   if(o.isBatchedMesh)for(const t of [o._matricesTexture,o._indirectTexture,o._colorsTexture])if(t)held.textures.add(t)
   if(o.isLight&&o.shadow?.map)held.others.add(o.shadow)
 })
 return held
}
// Frees everything under `roots` that nothing under `kept` still uses.
export function free(roots,kept=[],gl=null){
 const used=gl&&(m=>gl.properties.get(m).uniforms),old=gather(roots,used),live=gather(kept,used)
 for(const key of ['geometries','materials','textures'])for(const item of old[key])if(!live[key].has(item)&&!item.isRenderTargetTexture)item.dispose()
 for(const o of old.others){
   if(live.others.has(o))continue
   if(o.isInstancedMesh)o.dispose()
   else{o.map.dispose();o.map=null}
 }
}
