// Infinite Horizons foundation. Scenic geometry never changes with camera distance.
export const SCENIC_GEOMETRY=Object.freeze({planetMesh:2,rockMesh:3,canvasRockMesh:1});

// Render-only layers. Keep all future scenery outside gameplay collision,
// spawning, targeting and navigation. The infinite sky uses camera rotation only.
export const SCENIC_LAYERS=Object.freeze({
 gameplay:'world', exterior:'world', horizon:'world', sky:'direction'
});
export const SCENIC_PROFILES=Object.freeze(Object.fromEntries([
 ['space',341,'orbital fleets, asteroid belts, galactic panorama'],
 ['carrier',9182,'external fleet, shipyard, galactic panorama'],
 ['city',7131,'permanent skyline, aerial traffic'],
 ['arctic',8041,'mountains, glaciers, remote forests'],
 ['jungle',812031,'canopy, ridges, distant waterfalls'],
 ['egypt',6026001,'Nile extension, dunes, settlements'],
 ['inferno',707071,'volcanic cones, ash layers, lava plains']
].map(([id,seed,theme])=>[id,Object.freeze({seed,theme})])));

// Deterministic placement for future exterior objects. A caller supplies the
// clearance radius measured from the entire playable volume (including camera).
// No camera, quality setting, time or random global state enters placement.
export function scenicRing({seed,count,inner,outer,minY,maxY}){
 if(![seed,count,inner,outer,minY,maxY].every(Number.isFinite)||
    !Number.isInteger(count)||count<0||count>10000||inner<0||outer<inner||maxY<minY)
  throw new RangeError('Invalid scenic ring');
 let state=seed>>>0;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 return Object.freeze(Array.from({length:count},(_,i)=>{
  const angle=(i+random()*.85)/count*Math.PI*2;
  const r=inner+(outer-inner)*random(),y=minY+(maxY-minY)*random();
  return Object.freeze({id:i,position:Object.freeze([Math.cos(angle)*r,y,Math.sin(angle)*r]),yaw:random()*Math.PI*2});
 }));
}
