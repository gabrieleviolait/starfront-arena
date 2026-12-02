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
const deckCenter=[centerX,DOME_BASE,centerZ];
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

  const middle=points[0].map((_,axis)=>points.reduce((sum,p)=>sum+p[axis],0)/points.length);
  const edgeIndexes=[];
  if(tier===0||tier%3===0)edgeIndexes.push(0);
  if(j%4===0)edgeIndexes.push(1);
  if(i%4===0)edgeIndexes.push(points.length-1);
  if(upper&&(tier+1)%3===0)edgeIndexes.push(2);
  for(const edge of edgeIndexes){
   const a=points[edge],b=points[(edge+1)%points.length];
   const base=tier===0&&edge===0;
   const width=base?.32:.09;
   const strip=[a,b,mix(b,middle,width),mix(a,middle,width)].map(p=>mix(p,deckCenter,.001));
   DOME_FRAMES.push({points:strip,
    normal,color:base?[.13,.53,.73]:[.30,.42,.52],lit:base});
  }
 }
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
