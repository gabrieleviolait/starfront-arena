// Cosmetic laser cannon geometry in hull-local coordinates, front +Z.
// Profiles preserve the original receiver, muzzle location and class silhouette.
// Each ring: normalized distance from the root, radius, incoming steel shade.
const profile=(length,aspect,sides,rings,bore,depth,flutes=0)=>Object.freeze({length,aspect,sides,rings,bore,depth,flutes});
export const LASER_CANNON_PROFILES=Object.freeze({
 interceptor:profile(1.54,.88,16,[[0,.20,.32],[.09,.21,.56],[.17,.185,.37],[.28,.19,.59],[.34,.16,.28],[.72,.16,.48],[.78,.19,.67],[.82,.245,.37],[.93,.26,.59],[1,.26,.73]],.145,.19,4),
 sentinel:profile(1.54,.88,16,[[0,.21,.33],[.10,.23,.60],[.22,.23,.48],[.28,.185,.28],[.40,.19,.66],[.69,.19,.43],[.75,.235,.63],[.81,.27,.39],[.94,.27,.60],[1,.26,.75]],.15,.20,4),
 assault:profile(1.06,1,12,[[0,.09,.37],[.11,.105,.60],[.23,.105,.45],[.29,.076,.25],[.64,.073,.53],[.70,.093,.65],[.78,.115,.40],[.94,.115,.58],[1,.10,.72]],.055,.15,3),
 falcon:profile(1.06,1,12,[[0,.09,.35],[.12,.096,.60],[.19,.079,.35],[.39,.068,.51],[.46,.079,.66],[.52,.066,.30],[.79,.070,.52],[.86,.105,.64],[1,.098,.72]],.052,.13,3),
 raptor:profile(1.75,1,16,[[0,.16,.32],[.14,.20,.56],[.25,.20,.48],[.30,.135,.29],[.45,.14,.62],[.51,.115,.30],[.79,.115,.52],[.84,.18,.66],[.94,.18,.49],[1,.17,.76]],.095,.18,4),
 renegade:profile(1.40,1,12,[[0,.15,.36],[.12,.15,.58],[.25,.13,.36],[.42,.145,.57],[.49,.12,.29],[.72,.12,.53],[.79,.15,.65],[.92,.14,.42],[1,.12,.73]],.067,.16,3),
 heavy:profile(1.30,1,12,[[0,.12,.35],[.10,.14,.58],[.22,.14,.44],[.28,.12,.29],[.59,.12,.52],[.68,.145,.65],[.73,.12,.33],[.79,.16,.58],[.94,.16,.48],[1,.14,.73]],.092,.15,3),
 heavyDorsal:profile(.93,1,12,[[0,.13,.29],[.08,.145,.56],[.19,.145,.43],[.25,.12,.27],[.33,.115,.60],[.39,.088,.32],[.65,.083,.50],[.73,.11,.68],[.80,.10,.34],[.94,.123,.61],[1,.115,.76]],.062,.13,3),
 turtleDorsal:profile(1.70,1,12,[[0,.18,.30],[.07,.22,.52],[.18,.22,.43],[.25,.18,.28],[.32,.19,.65],[.38,.145,.32],[.51,.14,.53],[.56,.166,.66],[.63,.133,.30],[.72,.133,.51],[.79,.188,.62],[.85,.19,.38],[.94,.19,.60],[1,.18,.78]],.10,.23,4)
});
// A second fixed-metal tag distinguishes the new machined finish from other
// existing steel components (-2, shade, 0). Never tinted by ship liveries.
const steel=shade=>[-2,shade,1];
export function laserCannonFaces(x,y,muzzleZ,type,detail=true,scale=1){
 const p=LASER_CANNON_PROFILES[type];
 if(!p)throw new RangeError('unknown laser cannon profile');
 const sides=detail?p.sides:8,faces=[];
 const ring=(z,r,fluted=false)=>Array.from({length:sides},(_,j)=>{
  const a=j*2*Math.PI/sides;
  // Shallow longitudinal machining facets, confined to the barrel jacket.
  const k=fluted&&p.flutes&&j%(sides/p.flutes)<1?.92:1;
  return [x+r*scale*k*Math.cos(a),y+r*scale*p.aspect*k*Math.sin(a),z];
 });
 const outer=p.rings.map(([t,r],i)=>ring(muzzleZ+(t-1)*p.length*scale,r,t>.32&&t<.75&&i%2===0));
 const join=(a,b,shade,fluted=false)=>{
  for(let j=0;j<sides;j++){
   const k=(j+1)%sides;
   const shadeAt=fluted&&p.flutes&&j%(sides/p.flutes)<1?shade*.72:shade;
   faces.push({points:[a[j],a[k],b[k],b[j]],color:steel(shadeAt)});
  }
 };
 faces.push({points:[...outer[0]].reverse(),color:steel(.24)});
 for(let i=1;i<outer.length;i++)join(outer[i-1],outer[i],p.rings[i][2],p.rings[i][0]>.32&&p.rings[i][0]<.75);
 // Annular metal lip, real inward-facing bore, and recessed focusing aperture.
 // No front-facing polygon spans the open muzzle at the emission plane.
 const lip=ring(muzzleZ,p.bore);
 const back=ring(muzzleZ-p.depth*scale,p.bore*.92);
 const aperture=ring(muzzleZ-p.depth*scale,p.bore*.47);
 const lens=ring(muzzleZ-(p.depth+.025)*scale,p.bore*.47);
 join(outer.at(-1),lip,.74);
 join(lip,back,.105);
 join(back,aperture,.27);
 join(aperture,lens,.12);
 faces.push({points:lens,color:steel(.075)});
 return faces;
}
export function appendLaserCannonVertices(out,faces){
 for(const {points,color} of faces)for(let i=1;i<points.length-1;i++){
  const a=points[0],b=points[i],c=points[i+1];
  const u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...normal);
  if(length<1e-10)continue;
  const n=normal.map(v=>v/length);
  for(const p of [a,b,c])out.push(...p,...n,...color);
 }
 return out;
}
