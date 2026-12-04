// Conservative Nile corridor for all scenery, including the river's full
// meander outside the playable arena. Centre = 900 ± (78+39), half-width
// <= 145+19. Keep the whole footprint on one bank, never only its centre.
export const NILE_SCENIC_BOUNDS=Object.freeze([619,1181]);
export const NILE_SCENIC_MARGIN=65;
export function egyptDryFootprint(points,margin=NILE_SCENIC_MARGIN){
 if(!points.length)return false;
 const lo=Math.min(...points.map(p=>p[0])),hi=Math.max(...points.map(p=>p[0]));
 return hi<=NILE_SCENIC_BOUNDS[0]-margin+1e-8||lo>=NILE_SCENIC_BOUNDS[1]+margin-1e-8;
}
export function egyptDryX(x,halfWidth,margin=NILE_SCENIC_MARGIN){
 const west=NILE_SCENIC_BOUNDS[0]-margin-halfWidth,east=NILE_SCENIC_BOUNDS[1]+margin+halfWidth;
 return x<=west||x>=east?x:x-west<=east-x?west:east;
}
export function egyptDryArcCenter(center,radius,span,accept=()=>true){
 const dry=a=>{
  if(!accept(a))return false;
  const lo=a-span/2,hi=a+span/2,angles=[lo,hi];
  for(let k=Math.ceil(lo/Math.PI);k*Math.PI<hi;k++)angles.push(k*Math.PI);
  return egyptDryFootprint(angles.map(t=>[Math.cos(t)*radius,0,Math.sin(t)*radius]));
 };
 if(dry(center))return center;
 for(let i=1;i<=80;i++)for(const sign of [1,-1]){
  const candidate=center+sign*i*.025;
  if(dry(candidate))return candidate;
 }
 throw Error('No dry Nile horizon placement');
}
