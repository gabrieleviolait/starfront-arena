// Pure jobs use exactly the same algorithms as the synchronous fallback.
export async function runGeometryJob(type,args){
 if(type==='rock'){
  const {asteroidGeometry}=await import('./asteroid-geometry.js?v=4');
  return {vertices:new Float32Array(asteroidGeometry(args))};
 }
 if(type==='glb'){
  const {decodeGLB}=await import('./asset-loader.js?v=2');
  return decodeGLB(args.buffer,args.size,args.ship);
 }
 if(type==='structures'){
  const {buildStructureMeshData}=await import('./space-structures.js?v=10');
  const shapes=args.fleet?(await import('./open-space-fleet.js?v=4')).OPEN_SPACE_FLEET:undefined;
  return buildStructureMeshData(shapes);
 }
 throw Error('Unknown geometry job');
}
export function geometryTransfers(result){
 if(result.vertices)return [result.vertices.buffer];
 return result.groups.flatMap(group=>group.map(batch=>batch.vertices.buffer));
}
