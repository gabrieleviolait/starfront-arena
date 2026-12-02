// Mirrored cargo wings on the main deck, with open joins through the hangar walls.
export const CARGO_ROOT=290;
export const CARGO_FLOOR=-55,CARGO_CEILING=55;
export const CARGO_MOUTH_HEIGHT=36;
export const CARGO_MOUTHS=[[-244,-156],[156,244]];
const outline=[[CARGO_ROOT,-287],[425,-214],[610,90],[648,207],[603,300],[430,306],[CARGO_ROOT,286]];
const sides=outline.map(([x,z],i)=>{
 const [u,v]=outline[(i+1)%outline.length];
 const length=Math.hypot(u-x,v-z);
 const nx=(v-z)/length,nz=(x-u)/length;
 return {nx,nz,limit:nx*x+nz*z};
});
const outerSides=sides.slice(0,-1);

// Each placement is [outboard position, fore-aft position, half-width, half-length, stack height].
const placements=[
 [329,-119,15,34,2], [366,-83,18,37,1], [409,-23,18,37,2],
 [454,41,20,34,2], [501,112,20,32,1], [543,179,18,30,2],
 [580,231,17,26,1], [390,222,22,32,1], [435,255,18,25,2],
 [489,264,21,26,2], [543,269,17,20,1],
];
export const CONTAINER_HEIGHT=24;
export const CARGO_WINGS=[-1,1].map(side=>({
 id:side<0?'cargo-port':'cargo-starboard',
 name:side<0?'Magazzino di babordo':'Magazzino di tribordo',
 side,polygon:outline.map(([x,z])=>[x*side,z]),
 min:[side<0?-648:CARGO_ROOT,CARGO_FLOOR,-287],
 max:[side<0?-CARGO_ROOT:648,CARGO_CEILING,306],
 center:[side*438,16,113],
 containers:placements.map(([x,z,w,d,levels],index)=>({
  min:[x*side-w,CARGO_FLOOR,z-d],max:[x*side+w,CARGO_FLOOR+levels*CONTAINER_HEIGHT,z+d],
  levels,index,
 })),
}));
export const CARGO_NODES=CARGO_WINGS.flatMap(({side})=>[
 ...CARGO_MOUTHS.flatMap(([z0,z1])=>{
  const z=(z0+z1)/2;
  return [[side*(CARGO_ROOT-30),0,z],[side*(CARGO_ROOT+38),12,z]];
 }),
 [side*380,16,10],[side*535,16,226],
]);

export function cargoOpening(y,z){
 return Math.abs(y)<CARGO_MOUTH_HEIGHT&&CARGO_MOUTHS.some(([left,right])=>z>left&&z<right);
}
export function cargoWingAt([x,y,z]){
 const u=Math.abs(x);
 if(u<CARGO_ROOT||u>648||y<CARGO_FLOOR||y>CARGO_CEILING||z<-287||z>306)return undefined;
 if(outerSides.some(({nx,nz,limit})=>nx*u+nz*z>limit+1e-8))return undefined;
 return CARGO_WINGS[x<0?0:1];
}
function containerGap({min,max},p,axis){
 return Math.max(min[axis]-p[axis],0,p[axis]-max[axis]);
}
export function cargoClear(wing,p,r){
 const [x,y,z]=p,u=Math.abs(x);
 if(y<CARGO_FLOOR+r-1e-8||y>CARGO_CEILING-r+1e-8)return false;
 if(outerSides.some(({nx,nz,limit})=>nx*u+nz*z>limit-r+1e-8))return false;
 const edge=Math.max(0,...CARGO_MOUTHS.map(([left,right])=>Math.min(CARGO_MOUTH_HEIGHT-Math.abs(y),z-left,right-z)));
 if(Math.hypot(u-CARGO_ROOT,edge)<r-1e-8)return false;
 return wing.containers.every(container=>{
  const distance=Math.hypot(...p.map((_,axis)=>containerGap(container,p,axis)));
  return r?distance>=r-1e-8:distance>0;
 });
}

function containerHit({min,max},a,delta,first){
 let open=0,close=first;
 for(let axis=0;axis<3;axis++){
  const speed=delta[axis];
  if(Math.abs(speed)<1e-9){
   if(a[axis]<min[axis]||a[axis]>max[axis])return first;
   continue;
  }
  const lo=(min[axis]-a[axis])/speed,hi=(max[axis]-a[axis])/speed;
  open=Math.max(open,Math.min(lo,hi));
  close=Math.min(close,Math.max(lo,hi));
  if(open>close)return first;
 }
 return open;
}

export function cargoWallHit(a,b,first){
 if(Math.max(Math.abs(a[0]),Math.abs(b[0]))<CARGO_ROOT||
    Math.min(a[1],b[1])>CARGO_CEILING||Math.max(a[1],b[1])<CARGO_FLOOR)return first;
 const delta=b.map((value,i)=>value-a[i]);
 for(const {side,containers} of CARGO_WINGS){
  if(Math.max(a[0]*side,b[0]*side)<CARGO_ROOT)continue;
  let enter=-Infinity,exit=Infinity,miss=false;
  for(const {nx,nz,limit} of sides){
   const distance=nx*a[0]*side+nz*a[2]-limit;
   const speed=nx*delta[0]*side+nz*delta[2];
   if(speed<-1e-9)enter=Math.max(enter,-distance/speed);
   else if(speed>1e-9)exit=Math.min(exit,-distance/speed);
   else if(distance>1e-8){miss=true;break;}
  }
  if(miss)continue;
  if(Math.abs(delta[1])>1e-9){
   const floor=(CARGO_FLOOR-a[1])/delta[1],ceiling=(CARGO_CEILING-a[1])/delta[1];
   enter=Math.max(enter,Math.min(floor,ceiling));
   exit=Math.min(exit,Math.max(floor,ceiling));
  }
  if(enter>exit+1e-9||enter>=first||exit<0)continue;
  for(const t of [enter,exit]){
   if(t<0||t>=first)continue;
   const x=a[0]+delta[0]*t,y=a[1]+delta[1]*t,z=a[2]+delta[2]*t;
   if(Math.abs(x*side-CARGO_ROOT)<=1e-7&&cargoOpening(y,z))continue;
   first=t;
  }
  for(const container of containers)first=containerHit(container,a,delta,first);
 }
 return first;
}

export function cargoAltitude(wing,p,r){
 const [x,y,z]=p;
 let floor=CARGO_FLOOR+r,ceiling=CARGO_CEILING-r;
 const rootGap=Math.abs(x)-CARGO_ROOT;
 if(rootGap<r&&cargoOpening(y,z)){
  const clearance=Math.sqrt(r*r-rootGap*rootGap);
  floor=Math.max(floor,-CARGO_MOUTH_HEIGHT+clearance);
  ceiling=Math.min(ceiling,CARGO_MOUTH_HEIGHT-clearance);
 }
 for(const container of wing.containers){
  const gap=r*r-containerGap(container,p,0)**2-containerGap(container,p,2)**2;
  if(gap>0||!r&&gap===0)floor=Math.max(floor,container.max[1]+Math.sqrt(gap));
 }
 return floor<=y+1e-8&&ceiling>=y-1e-8?[floor,ceiling]:[y,y];
}
