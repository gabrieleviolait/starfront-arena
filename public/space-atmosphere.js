// Stable star field, with dim galactic dust points and warm/cool spectral
// variation. Positions represent directions, never translated by the camera.
export const STAR_COUNT=4200,STAR_LOW_COUNT=1700;
export function spaceStarField(seed=341){
 let s=seed>>>0;
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),out=[];
 for(let i=0;i<STAR_COUNT;i++){
  const a=rand()*Math.PI*2,band=i%3===0;
  let y=band?(rand()+rand()+rand()-1.5)*.25:rand()*2-1;
  const k=Math.sqrt(1-y*y),x=Math.cos(a)*k,z=Math.sin(a)*k;
  // Incline the galactic plane instead of a horizontal stripe.
  const c=Math.cos(.535),d=Math.sin(.535),yy=c*y-d*z,zz=d*y+c*z;
  const brightness=(band?.045:.09)+Math.pow(rand(),3.4)*(band?.60:.86);
  out.push(x*3000,yy*3000,zz*3000,brightness,rand());
 }
 return out;
}
