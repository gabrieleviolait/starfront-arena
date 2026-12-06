// Presentation-only workspaces: same effects, limits and order.
export function retainCombatParticles(particles,players){
 if(!particles.length)return particles;
 let normalCount=0,storms=null;
 for(const p of particles){
  if(p.kind!=='storm'){normalCount++;continue;}
  if(players.some(q=>q.id===p.owner&&!q.dead)){storms??=[];storms.push(p);}
 }
 let skip=Math.max(0,normalCount-240),write=0;
 for(let i=0;i<particles.length;i++){
  const p=particles[i];if(p.kind==='storm')continue;
  if(skip){skip--;continue;}particles[write++]=p;
 }
 if(storms)for(let i=Math.max(0,storms.length-16);i<storms.length;i++)particles[write++]=storms[i];
 particles.length=write;return particles;
}
// Same distance and stable ordering, evaluated once per incoming projectile.
export function sortedIncomingMissiles(shots,id,pos){
 const incoming=[];
 for(const s of shots)if(s.missile&&s.target===id)incoming.push({s,distance:Math.hypot(s.pos[0]-pos[0],s.pos[1]-pos[1],s.pos[2]-pos[2])});
 incoming.sort((a,b)=>a.distance-b.distance);return incoming.map(x=>x.s);
}
// Reusable CPU Float32 backing storage, exact-length upload view.
// The view is valid until the next copy: upload immediately.
export function createFloatStaging(){
 let storage=new Float32Array(0);
 return {copy(values){
  if(values.length>storage.length){
   let capacity=Math.max(256,storage.length);
   while(capacity<values.length)capacity*=2;
   storage=new Float32Array(capacity);
  }
  storage.set(values,0);return storage.subarray(0,values.length);
 },get capacity(){return storage.length;}};
}
