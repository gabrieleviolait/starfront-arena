// The flight volume and the glass mesh share a faceted half ellipsoid.
export const DOME_BASE=276;
const centerX=-6,centerZ=-105,radiusX=296,radiusZ=445,height=220;
const sectors=40,tiers=10;
export const DOME_HATCH=45;
export const DOME_ROOM={
 id:'crown',name:'Osservatorio della Corona',
 min:[centerX-radiusX,DOME_BASE,centerZ-radiusZ],
 max:[centerX+radiusX,DOME_BASE+height,centerZ+radiusZ],
 center:[centerX,DOME_BASE+85,centerZ],
};

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rises=Array.from({length:tiers},(_,tier)=>{
 const elev=tier*Math.PI/(2*tiers),r=Math.cos(elev);
 return Array.from({length:sectors},(_,i)=>{
  const az=i*Math.PI*2/sectors;
  return [centerX+radiusX*r*Math.cos(az),DOME_BASE+height*Math.sin(elev),centerZ+radiusZ*r*Math.sin(az)];
 });
});
const apex=[centerX,DOME_BASE+height,centerZ];
export const DOME_GLASS=[],DOME_FRAMES=[];
const roofPlanes=[];
for(let tier=0;tier<tiers;tier++){
 const lower=rises[tier],upper=rises[tier+1];
 for(let i=0;i<sectors;i++){
  const j=(i+1)%sectors;
  const points=upper?[lower[i],lower[j],upper[j],upper[i]]:[lower[i],lower[j],apex];
  const crossProduct=cross(sub(points[1],points[0]),sub(points[2],points[0]));
  const length=Math.hypot(...crossProduct);
  const normal=crossProduct.map(value=>value/length);
  const outward=normal.map(v=>-v);
  roofPlanes.push({normal:outward,limit:dot(outward,points[0])});
  DOME_GLASS.push({points,normal});


 }
}


// Visual-only canopy profiles: shared cross-sections eliminate the gaps between segments.
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const scale=(a,k)=>a.map(v=>v*k);
const unit=a=>scale(a,1/Math.hypot(...a));
const inward=p=>unit([(centerX-p[0])/(radiusX*radiusX),
 (DOME_BASE-p[1])/(height*height),(centerZ-p[2])/(radiusZ*radiusZ)]);
const graphite=[.115,.17,.22],titanium=[.27,.36,.44],bevel=[.17,.25,.32];
function emit(points,toward,color,lit=false){
 let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
 if(dot(normal,toward)<0){points=points.slice().reverse();normal=scale(normal,-1);}
 DOME_FRAMES.push({points,normal,color,lit});
}
function profilePath(path,closed,width,offset,depth,accent=false){
 const n=path.length;
 const sections=path.map((p,i)=>{
  const prev=path[closed?(i+n-1)%n:Math.max(0,i-1)],next=path[closed?(i+1)%n:Math.min(n-1,i+1)];
  const N=inward(p),side=unit(cross(unit(sub(next,prev)),N));
  const root=add(p,scale(N,offset));
  const point=(w,h)=>add(add(root,scale(side,w*width)),scale(N,h));
  return {N,points:[point(-1,0),point(-.61,depth),point(.61,depth),point(1,0)]};
 });
 for(let i=0;i<(closed?n:n-1);i++){
  const a=sections[i],b=sections[(i+1)%n],N=unit(add(a.N,b.N)),A=a.points,B=b.points;
  emit([A[0],B[0],B[1],A[1]],N,bevel);
  emit([A[1],B[1],B[2],A[2]],N,titanium);
  emit([A[2],B[2],B[3],A[3]],N,graphite);
  if(accent&&i%4===0){
   const p=(u,v)=>add(mix(mix(A[1],A[2],v),mix(B[1],B[2],v),u),scale(N,.07));
   emit([p(.06,.27),p(.21,.27),p(.21,.73),p(.06,.73)],N,[.20,.72,.92],true);
  }
 }
}
for(let i=0;i<sectors;i+=4)profilePath(rises.map(row=>row[i]),false,.78,1.05,.48);
// Keep a clear panoramic cap above the crown ring. Rings sit forward of ribs.
for(const tier of [3,6,9])profilePath(rises[tier],true,tier===9?.82:1.04,1.72,.55,true);

// Low continuous plinth with mitred joints, bevels and recessed cyan light pipes.
const rimProfile=[[1.4,.16],[1.4,3.55],[2.25,4.35],[4.0,4.35],[5.3,3.05],[5.3,.16]];
const rim=rises[0].map(p=>{
 const dir=unit([centerX-p[0],0,centerZ-p[2]]);
 return {dir,points:rimProfile.map(([inset,y])=>[p[0]+dir[0]*inset,DOME_BASE+y,p[2]+dir[2]*inset])};
});
for(let i=0;i<sectors;i++){
 const a=rim[i],b=rim[(i+1)%sectors],A=a.points,B=b.points;
 const N=unit(add(a.dir,b.dir)),up=[0,1,0],slope=unit(add(N,up));
 emit([A[0],B[0],B[1],A[1]],scale(N,-1),graphite);
 emit([A[1],B[1],B[2],A[2]],up,bevel);
 emit([A[2],B[2],B[3],A[3]],up,titanium);
 emit([A[3],B[3],B[4],A[4]],slope,bevel);
 emit([A[4],B[4],B[5],A[5]],N,graphite);
 const face=(u,v,offset)=>add(mix(mix(A[4],A[5],v),mix(B[4],B[5],v),u),scale(N,offset));
 const band=(u0,u1,v0,v1,offset,color,lit)=>emit(
  [face(u0,v0,offset),face(u1,v0,offset),face(u1,v1,offset),face(u0,v1,offset)],N,color,lit);
 band(.035,.965,.16,.63,.055,[.035,.075,.105],false);
 band(.075,.86,.27,.39,.11,[.10,.66,.92],true);
 band(.075,.86,.40,.48,.12,[.38,.86,1],true);
 band(.90,.935,.27,.48,.12,[.17,.48,.66],true);
}

function clip(poly,axis,position,sign){
 const result=[];
 let a=poly.at(-1),d=(a[axis]-position)*sign;
 for(const b of poly){
  const distance=(b[axis]-position)*sign;
  if((d>=0)!==(distance>=0))result.push(mix(a,b,d/(d-distance)));
  if(distance>=0)result.push(b);
  a=b;d=distance;
 }
 return result;
}

const deck=rises[0].slice().reverse();
const hatchBand=clip(clip(deck,0,-DOME_HATCH,1),0,DOME_HATCH,-1);
export const DOME_FLOOR=[
 clip(deck,0,-DOME_HATCH,-1),clip(deck,0,DOME_HATCH,1),
 clip(hatchBand,2,-DOME_HATCH,-1),clip(hatchBand,2,DOME_HATCH,1),
];

function domeRoofClear(p,r){
 return roofPlanes.every(({normal,limit})=>dot(normal,p)<=limit-r+1e-8);
}
export const domeContains=(p,r=0)=>p[1]>=DOME_BASE&&p[1]<=DOME_ROOM.max[1]&&domeRoofClear(p,r);
export const hatchClearance=p=>DOME_HATCH-Math.max(Math.abs(p[0]),Math.abs(p[2]));

export function domeCeiling(p,r){
 let ceiling=Infinity;
 for(const {normal:[x,y,z],limit} of roofPlanes){
  ceiling=Math.min(ceiling,(limit-r-x*p[0]-z*p[2])/y);
 }
 return ceiling;
}

const planes=[...roofPlanes,{normal:[0,-1,0],limit:-DOME_BASE}];
export function domeWallHit(a,b){
 if(Math.max(a[1],b[1])<DOME_BASE)return 1;
 // Clip the ray to the convex hull, then let it cross the hatch if it meets the base there.
 const delta=sub(b,a);
 let enter=-Infinity,exit=Infinity;
 for(const {normal,limit} of planes){
  const d=dot(normal,a)-limit,v=dot(normal,delta);
  if(Math.abs(v)<1e-9){
   if(d>1e-8)return 1;
   continue;
  }
  const t=-d/v;
  if(v<0)enter=Math.max(enter,t);
  else exit=Math.min(exit,t);
  if(enter>exit+1e-9)return 1;
 }
 for(const t of [enter,exit]){
  if(t<0||t>=1)continue;
  const point=mix(a,b,t);
  if(Math.abs(point[1]-DOME_BASE)>1e-6||hatchClearance(point)<-1e-7)return t;
 }
 return 1;
}
