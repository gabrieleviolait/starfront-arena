// Original procedural terrain and ice detail. No physics dependency.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function icePanels(points,normal,planes,seed=0){
 // All new vertices are recessed into the authoritative convex solid;
 // original edges stay exactly aligned. No displacement across apertures.
 if(points.length<3)return [];
 const center=points[0].map((_,k)=>points.reduce((s,p)=>s+p[k],0)/points.length);
 const size=Math.max(...points.map(p=>Math.hypot(...sub(p,center))));
 if(size<7)return [points];
 const recess=(p,scale)=>{
  let limit=Math.min(2.4,size*.035)*scale;
  for(const {n,d} of planes){
   const slope=-dot(n,normal);
   if(slope>1e-8)limit=Math.min(limit,Math.max(0,(d-dot(n,p))/slope)*.9);
  }
  return p.map((v,i)=>v-normal[i]*limit);
 };
 const mid=recess(center,.52+.40*Math.sin(seed*2.7+1.6));
 const inside=points.map((p,i)=>recess(mix(p,center,.36+.20*(.5+.5*Math.sin(i*2.39+seed*3))),.22+.72*(.5+.5*Math.sin(i*3.1+seed))));
 const out=[];
 for(let i=0;i<points.length;i++){
  const j=(i+1)%points.length;
  out.push([points[i],points[j],inside[j]],[points[i],inside[j],inside[i]],[inside[i],inside[j],mid]);
 }
 return out;
}
export function orientedNormal(points,reference){
 const raw=cross(sub(points[1],points[0]),sub(points[2],points[0])),l=Math.hypot(...raw);
 if(l<1e-8)return reference;
 return raw.map(v=>v/l*(dot(raw,reference)<0?-1:1));
}
export function mountainProfile(angle,seed){
 return .81+.105*Math.sin(angle*3+seed*9)+.075*Math.sin(angle*7+seed*23)+.045*Math.cos(angle*11+seed*7)+.035*Math.sin(angle*17+seed*31);
}
export function coastFoam(x,z,time,coast){
 const side=x<0?-1:1,dist=(coast(z,side)-x)*side;
 if(dist<0||dist>27)return 0;
 const swell=.5+.5*Math.sin(z*.047-time*.87+Math.sin(z*.022)*1.5);
 const ripple=.5+.5*Math.sin(dist*.23-z*.021-time*.92);
 return Math.max(0,1-dist/27)*(.48+.52*swell)*(.60+.40*ripple);
}
