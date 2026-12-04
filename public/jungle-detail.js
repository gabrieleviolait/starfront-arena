// Original procedural scenery. No external model or texture dependency.
export const JUNGLE_SUN=Object.freeze([-.49,.76,-.42]);
export const SHADOW_SIZE=256,SHADOW_EXTENT=1536;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function buildCanopyShadow(crowns,floor,size=SHADOW_SIZE,extent=SHADOW_EXTENT){
 const data=new Uint8Array(size*size),[sx,sy,sz]=JUNGLE_SUN,scale=size/(extent*2);
 for(const {p,r,seed} of crowns){
  const height=Math.max(0,p[1]-floor);
  const x=(p[0]-sx/sy*height+extent)*scale,z=(p[2]-sz/sy*height+extent)*scale;
  const radius=(r*1.12+height*.065)*scale;
  const rx=radius*1.05,rz=radius*.87;
  for(let j=Math.max(0,Math.floor(z-rz));j<Math.min(size,Math.ceil(z+rz));j++)for(let i=Math.max(0,Math.floor(x-rx));i<Math.min(size,Math.ceil(x+rx));i++){
   const dx=(i+.5-x)/rx,dz=(j+.5-z)/rz,d=Math.hypot(dx,dz);
   const edge=.77+.10*Math.sin(Math.atan2(dz,dx)*5+seed*19);
   const gaps=.83+.17*Math.sin(dx*9.5+seed*24)*Math.cos(dz*8.3-seed*13);
   const opacity=(1-smooth(edge,1,d))*(.53+.25*seed)*gaps;
   const k=j*size+i;data[k]=Math.round(255*(1-(1-data[k]/255)*(1-opacity)));
  }
 }
 return data;
}
// Intermediate vertices recess into the original convex timber volume.
export function barkPanels(a,b,c,d,centerA,centerB,seed,side){
 const width=Math.hypot(...a.map((v,i)=>v-b[i]));
 if(width<5)return [[a,b,c,d]];
 const ring=(u,v)=>{
  const p=lerp(lerp(a,b,u),lerp(d,c,u),v),axis=lerp(centerA,centerB,v);
  const depth=(u===0||u===1||v===0||v===1)?0:(.012+.028*(.5+.5*Math.sin(seed*31+side*2.7+v*7+u*19)));
  return lerp(p,axis,depth);
 };
 const us=[0,.29,.63,1],vs=[0,.37,.73,1],out=[];
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const p=ring(us[i],vs[j]),q=ring(us[i+1],vs[j]),r=ring(us[i+1],vs[j+1]),s=ring(us[i],vs[j+1]);
  out.push([p,q,r],[p,r,s]);
 }
 return out;
}
export function ridgeProfile(angle,seed){
 return .73+.17*Math.sin(angle*3+seed*13)+.09*Math.sin(angle*7+seed*27)+.05*Math.cos(angle*11+seed*4);
}
export function groundDetailAllowed(x,z,river,templeZ){
 return Math.abs(x-river(z))>69&&!(Math.abs(x)<185&&Math.abs(z-templeZ)<185)&&!(Math.abs(x)<42&&z>-440&&z<760);
}

// All fixtures derive from actual exposed temple wall coordinates, not arbitrary
// points in the flight volume. The mount sits just inside stone, flame faces aisle.
export function templeTorches(stones,templeZ){
 const solid=p=>stones.some(({min,max})=>p.every((v,k)=>v>min[k]+.001&&v<max[k]-.001));
 const out=[];
 for(const side of [-1,1])for(const [wall,offset] of [[26,-126],[26,-86],[26,86],[26,126],[66,-40],[66,40]]){
  const mount=[side*wall,-36,templeZ+offset],normal=[-side,0,0];
  const at=(depth,y=0)=>mount.map((v,k)=>v+normal[k]*depth+(k===1?y:0));
  if(!solid(at(-.35))||solid(at(.35))||solid(at(2.0,7)))continue;
  out.push({mount,normal,flame:at(1.7,7)});
 }
 return out;
}
export function torchLightGLSL(torches){
 // Analytic local lights, limited to the wall-facing half-space and nearby surface.
 const f=v=>Number(v).toFixed(3);
 return torches.map(({flame,normal})=>'lamp=max(lamp,torchGlow(p,vec3('+flame.map(f).join(',')+'),'+f(normal[0])+'));').join('\n ');
}
export function smoothTimberNormal(p,a,b,faceNormal){
 const axis=b.map((v,i)=>v-a[i]),d=axis.reduce((s,v)=>s+v*v,0)||1;
 const t=clamp(p.reduce((s,v,i)=>s+(v-a[i])*axis[i],0)/d,0,1);
 const r=p.map((v,i)=>v-a[i]-axis[i]*t),len=Math.hypot(...r)||1;
 const n=r.map((v,i)=>v/len*.72+faceNormal[i]*.28),nl=Math.hypot(...n)||1;
 return n.map(v=>v/nl);
}

// Reserve the footprint of every existing ruin, including the small shrine.
export function jungleFloorDetailAllowed(x,z,river,templeZ,stones,padding=6){
 return groundDetailAllowed(x,z,river,templeZ)&&!stones.some(({min,max})=>x>=min[0]-padding&&x<=max[0]+padding&&z>=min[2]-padding&&z<=max[2]+padding);
}
