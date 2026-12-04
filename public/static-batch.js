// Pack a single source mesh in original local coordinates and submission order.
// Only adjacent runs of the same opaque shader kind are merged.
export function packStaticBatches(batches){
 const length=batches.reduce((n,b)=>n+b.vertices.length,0);
 const vertices=new Float32Array(length),ranges=[];
 let offset=0;
 for(const batch of batches){
  if(batch.vertices.length%27!==0)throw Error('Incomplete triangle');
  vertices.set(batch.vertices,offset);
  const count=batch.vertices.length/9,last=ranges.at(-1);
  if(last?.kind===batch.kind)last.count+=count;
  else ranges.push({kind:batch.kind,first:offset/9,count});
  offset+=batch.vertices.length;
 }
 return {vertices,ranges};
}
