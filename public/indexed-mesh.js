// Lossless static WebGL mesh indexing. Compare all nine Float32 attribute
// bit patterns (position, normal, color), including signed zero. No welding,
// rounding, triangle reordering, geometry generation or shader changes.
// Restrict work to medium meshes and only retain representations saving >=10%.
export function indexExactMesh(source){
 const stride=9,count=source.length/stride;
 if(!(source instanceof Float32Array)||source.length%27!==0||count<96||count>60000)return null;
 const bits=new Uint32Array(source.buffer,source.byteOffset,source.length);
 const unique=new Uint32Array(bits.length),links=new Uint32Array(count),indices=new Uint16Array(count),heads=new Map();
 let used=0;
 for(let i=0;i<count;i++){
  const at=i*stride;let hash=2166136261;
  for(let k=0;k<stride;k++)hash=Math.imul(hash^bits[at+k],16777619)>>>0;
  let found=-1;
  for(let link=heads.get(hash)||0;link;link=links[link-1]){
   const j=link-1,offset=j*stride;let equal=true;
   for(let k=0;k<stride;k++)if(bits[at+k]!==unique[offset+k]){equal=false;break;}
   if(equal){found=j;break;}
  }
  if(found<0){
   found=used++;const offset=found*stride;
   for(let k=0;k<stride;k++)unique[offset+k]=bits[at+k];
   links[found]=heads.get(hash)||0;heads.set(hash,found+1);
  }
  indices[i]=found;
 }
 const bytes=used*stride*4+indices.byteLength;
 if(bytes>source.byteLength*.9)return null;
 return {vertices:new Float32Array(unique.buffer,0,used*stride),indices};
}
// Offsets are measured in original vertex/index units, preserving packed
// material ranges. WebGL1 supports UNSIGNED_SHORT without an extension.
export function drawMesh(gl,model){
 const first=model.first??0;
 if(model.index){
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.index);
  try{gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,first*2);}
  finally{gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);}
 }else gl.drawArrays(gl.TRIANGLES,first,model.count);
}
