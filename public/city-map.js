export const CITY_EXTENT = 1050;
export const CITY_FLOOR = -64;
export const CITY_CEILING = 462;

export const CITY_BUILDINGS = [];
export const CITY_SOLIDS = [];
export const CITY_BEACONS = [];
const identity = [[1,0,0],[0,1,0],[0,0,1]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const norm = v => {const length=Math.hypot(...v); return v.map(x=>x/length);};
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function solid(center,half,kind,seed,axes=identity){
 const reach = center.map((_,i)=>axes.reduce((size,axis,j)=>size+Math.abs(axis[i])*half[j],0));
 const part = {center,half,kind,seed,axes,min:center.map((v,i)=>v-reach[i]),max:center.map((v,i)=>v+reach[i])};
 CITY_SOLIDS.push(part);
 return part;
}

function tower(x,z,w,d,top,style,damage=0){
 const seed = CITY_BUILDINGS.length+1;
 const base = CITY_FLOOR;
 const breached = seed===7;
 const lower = damage ? damage-22 : top-28;
 const sections = [];
 const section=(cx,cz,sx,sz,y0,y1,kind)=>sections.push(solid([cx,(y0+y1)/2,cz],[sx,(y1-y0)/2,sz],kind,seed));
 section(x,z,w*.54,d*.54,base,base+22,'podium');
 if(breached){
  section(x,z,w*.50,d*.50,base+22,73,'facade');
  for(const side of [-1,1])section(x+side*w*.365,z,w*.135,d*.50,73,141,'concrete');
  section(x,z,w*.50,d*.50,141,lower,'facade');
 }else{
  section(x,z,w*.50,d*.50,base+22,lower,'facade');
 }
 if(damage){
  // The missing corner stays open. Exposed slabs step up to an intact core.
  const side=seed%2?1:-1;
  section(x-side*w*.25,z,w*.25,d*.50,lower,top-28,'facade');
  section(x-side*w*.30,z+d*.05,w*.17,d*.36,top-28,top,'facade');
  section(x+side*w*.17,z-d*.27,w*.17,d*.17,lower,damage+10,'concrete');
 }else{
  section(x,z,w*(style===2?.33:.44),d*.43,lower,top,'crown');
 }
 CITY_BUILDINGS.push({x,z,w,d,top,lower,style,damage,seed,sections});
 const crown=sections.at(damage?-2:-1);
 CITY_BEACONS.push({pos:[crown.center[0],top+2,crown.center[2]],color:'red',phase:seed*.63});
}

tower(-167,360,122,114,244,1,154);
tower(203,442,138,122,302,0);
tower(-192,88,154,144,332,0);
tower(182,46,132,142,252,1,146);
tower(-285,-240,172,168,383,2,246);
tower(242,-271,156,147,385,0);
tower(30,-444,157,122,219,1,180);
tower(-50,-735,174,132,403,2);
tower(-555,430,168,158,259,0,132);
tower(556,354,182,155,289,2,183);
tower(-592,-37,152,146,340,2);
tower(551,-67,169,172,352,1,238);
tower(-582,-457,196,168,397,0);
tower(570,-477,188,153,314,0,176);
tower(-336,-715,136,157,286,1,159);
tower(328,-708,156,143,319,2);
tower(-824,640,170,155,240,2);
tower(804,573,158,149,328,1,225);
tower(-841,156,125,155,306,1);
tower(822,75,154,167,278,2);
tower(-798,-270,141,168,355,0,224);
tower(839,-300,156,148,375,0);
tower(-708,-773,164,136,277,2);
tower(716,-784,124,145,339,1);
tower(-350,768,153,144,284,2,185);
tower(359,791,155,147,273,0);
tower(-49,875,129,109,153,1,67);
tower(-615,804,100,104,125,1,63);

function beam(a,b,width,kind='steel',seed=0,depth=width){
 const up=norm(sub(b,a));
 const right=norm(cross(up,Math.abs(up[2])>.9?[1,0,0]:[0,0,1]));
 return solid(a.map((v,i)=>(v+b[i])/2),[width/2,Math.hypot(...sub(b,a))/2,depth/2],kind,seed,[right,up,cross(right,up)]);
}

export const CITY_BRIDGES = [];
function bridge(z,y,left,right,gapLeft,gapRight,seed){
 const deck=(start,end)=>solid([(start+end)/2,y,z],[(end-start)/2,6,20],'deck',seed);
 const spans=[deck(left,gapLeft),deck(gapRight,right)];
 for(const edge of [z-19,z+19]){
  for(const [a,b] of [[left,gapLeft],[gapRight,right]]){
   beam([a,y+15,edge],[b,y+15,edge],3.2,'steel',seed);
   for(let x=a;x+25<b;x+=31)beam([x,y+6,edge],[x+24,y+15,edge],2.7,'steel',seed);
  }
  beam([gapLeft-4,y,edge],[gapLeft+13,y-13,edge+4],4,'steel',seed);
  beam([gapRight+6,y,edge],[gapRight-15,y-21,edge-5],4,'steel',seed);
 }
 CITY_BRIDGES.push({spans,z,y});
 CITY_BEACONS.push({pos:[gapLeft-5,y+7,z+20],color:'white',phase:seed*.8});
 CITY_BEACONS.push({pos:[gapRight+5,y+7,z+20],color:'red',phase:seed*.7});
}
bridge(105,131,-192,182,-48,42,1);
bridge(-253,227,-285,242,-128,-29,2);
bridge(386,76,-167,203,-22,82,3);

function gantry(x,z,top,reach,seed){
 const base=CITY_FLOOR;
 const end=x+reach, sign=Math.sign(reach);
 for(const dx of [-17,17]){
  for(const dz of [-16,16])beam([x+dx,base,z+dz],[x+dx,top,z+dz],5,'crane',seed);
  for(let y=base;y+37<top;y+=38){
   beam([x+dx,y,z-16],[x+dx,y+37,z+16],3.2,'crane',seed);
   beam([x+dx,y+37,z-16],[x+dx,y+37,z+16],3.2,'crane',seed);
  }
 }
 for(const dz of [-16,16]){
  beam([x-sign*43,top,z+dz],[end,top,z+dz],5,'crane',seed);
  beam([x-sign*43,top+22,z+dz],[end,top+22,z+dz],4,'crane',seed);
  for(let span=0;span+26<Math.abs(reach);span+=31){
   beam([x+sign*span,top,z+dz],[x+sign*(span+26),top+22,z+dz],3.2,'crane',seed);
   beam([x+sign*span,top,z-16],[x+sign*span,top,z+16],3.5,'crane',seed);
  }
 }
 beam([end-sign*33,top,z],[end-sign*29,top-42,z+4],1.6,'steel',seed);
 CITY_BEACONS.push({pos:[end-sign*2,top+23,z+16],color:'red',phase:seed});
 CITY_BEACONS.push({pos:[x,top+2,z+17],color:'white',phase:seed+1});
}
gantry(-100,533,140,187,1);
gantry(115,-128,186,-198,2);
gantry(-465,-301,151,108,3);
gantry(475,610,174,-126,4);

// Torn cross-bracing frames the freight yard and leaves gaps between individual beams.
for(const [x,z,height,seed] of [[-361,282,90,1],[371,-140,114,2],[365,567,97,3],[-379,-510,148,4]]){
 const y=CITY_FLOOR;
 for(const dx of [-32,32]){
  beam([x+dx,y,z-24],[x+dx,y+height,z-24],6,'steel',seed);
  beam([x+dx,y,z+24],[x+dx,y+height-13,z+24],5,'steel',seed);
  beam([x+dx,y+height,z-24],[x+dx,y+height-13,z+24],4,'steel',seed);
 }
 beam([x-32,y+height,z-24],[x+32,y+height,z-24],5,'steel',seed);
 beam([x-32,y+26,z-24],[x+7,y+height-11,z-24],3,'steel',seed);
 beam([x+32,y+42,z+24],[x-11,y+height-17,z+24],3,'steel',seed);
 CITY_BEACONS.push({pos:[x+32,y+height+2,z-24],color:'white',phase:seed*.78});
}

for(const [x,z,w,h,d,seed] of [
 [-68,251,27,17,14,1],[115,208,19,23,29,2],[73,332,22,18,17,3],
 [-57,-178,21,24,16,4],[393,96,23,31,34,5],[-401,67,31,27,33,6],
 [93,593,18,14,29,7],[-212,627,34,31,22,8],[404,-354,30,18,22,9],
 [-475,-601,25,22,32,10],[746,-618,31,15,19,11]
]){
 for(const side of [-1,0,1]){
  const angle=side*.37+seed*.61,c=Math.cos(angle),s=Math.sin(angle);
  const height=h*(side===0?.81:.39+((seed+side)%3)*.10);
  solid([x+side*w*.67,CITY_FLOOR+height*.31,z+side*d*.24],
   [w*.56,height*.44,d*.67],'rubble',seed+side,[[c,0,s],[0,1,0],[-s,0,c]]);
 }
 beam([x-w*.7,CITY_FLOOR+h,z-d*.65],[x+w*.91,CITY_FLOOR+h*.3,z+d*.62],4,'steel',seed);
}

function projected(part,point){
 const offset=sub(point,part.center);
 return part.axes.map(axis=>dot(axis,offset));
}

const cellSize=144, cells=new Map();
for(const part of CITY_SOLIDS){
 for(let x=Math.floor(part.min[0]/cellSize);x<=Math.floor(part.max[0]/cellSize);x++){
  for(let z=Math.floor(part.min[2]/cellSize);z<=Math.floor(part.max[2]/cellSize);z++){
   const key=x*97+z;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(part);
  }
 }
}

function nearby(a,b,r,visit){
 const x0=Math.floor((Math.min(a[0],b[0])-r)/cellSize),x1=Math.floor((Math.max(a[0],b[0])+r)/cellSize);
 const z0=Math.floor((Math.min(a[2],b[2])-r)/cellSize),z1=Math.floor((Math.max(a[2],b[2])+r)/cellSize);
 const minY=Math.min(a[1],b[1])-r,maxY=Math.max(a[1],b[1])+r;
 const visited=x0!==x1||z0!==z1?new Set():null;
 for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
  for(const part of cells.get(x*97+z)||[]){
   if(part.max[1]<minY||part.min[1]>maxY||visited?.has(part))continue;
   visited?.add(part);
   if(visit(part))return true;
  }
 }
 return false;
}

function bounds(i,r){
 if(i===1)return [CITY_FLOOR+r,CITY_CEILING-r];
 return [-CITY_EXTENT+r,CITY_EXTENT-r];
}

export function cityClear(pos,r=0){
 for(let i=0;i<3;i++){
  const [min,max]=bounds(i,r);
  if(pos[i]<min||pos[i]>max)return false;
 }
 return !nearby(pos,pos,r,part=>projected(part,pos).every((v,i)=>Math.abs(v)<part.half[i]+r));
}

// Slab intersection in the local axes of each beam or building section.
function intersect(part,a,b,r){
 const start=projected(part,a),end=projected(part,b);
 let enter=0,exit=1,normal=null;
 for(let i=0;i<3;i++){
  const h=part.half[i]+r,d=end[i]-start[i];
  if(Math.abs(d)<1e-8){
   if(Math.abs(start[i])>=h)return null;
   continue;
  }
  const t0=(-h-start[i])/d,t1=(h-start[i])/d;
  const near=Math.min(t0,t1);
  if(near>=enter){enter=near;normal=part.axes[i].map(v=>d>0?-v:v);}
  exit=Math.min(exit,Math.max(t0,t1));
  if(enter>=exit)return null;
 }
 return {t:enter,normal};
}

function trace(a,b,r){
 let hit={t:1,normal:null};
 for(let i=0;i<3;i++){
  const [min,max]=bounds(i,r),d=b[i]-a[i];
  if(Math.abs(d)<1e-8)continue;
  const limit=d>0?max:min,t=(limit-a[i])/d;
  if(t>=0&&t<hit.t){
   const normal=[0,0,0];normal[i]=d>0?-1:1;
   hit={t,normal};
  }
 }
 const end=a.map((v,i)=>v+(b[i]-v)*hit.t);
 nearby(a,end,r,part=>{
  const contact=intersect(part,a,b,r);
  if(contact&&contact.t<hit.t)hit=contact;
  return hit.t===0;
 });
 return hit;
}

export function cityWallHit(a,b,r=0){return trace(a,b,r).t;}

export function moveCity(pos,vel,dt,r){
 let p=pos,v=vel,time=dt,hit=false;
 for(let attempt=0;attempt<4&&time>0;attempt++){
  const end=p.map((x,i)=>x+v[i]*time);
  const contact=trace(p,end,r);
  if(contact.t===1){p=end;break;}
  hit=true;
  const fraction=Math.max(0,contact.t-1e-4);
  p=p.map((x,i)=>x+(end[i]-x)*fraction);
  if(!contact.normal){v=[0,0,0];break;}
  const inward=Math.min(0,dot(v,contact.normal));
  v=v.map((x,i)=>x-inward*contact.normal[i]);
  time*=1-contact.t;
 }
 return {pos:p,vel:v,hit};
}

const starts=[
 [0,116,695,0,-300],[-400,110,550,-100,-320],[404,160,590,340,-250],
 [461,252,-690,370,30],[-438,224,-675,-385,40],
 [75,282,-520,70,500],[700,184,-166,700,660],
 [-700,148,-160,-700,670],[36,388,540,36,-420],
 [707,117,675,720,-610],[-705,160,700,-703,-620],[-430,380,9,425,9]
];
export const CITY_SPAWN_COUNT=starts.length;
export function citySpawn(slot){
 const [x,y,z,tx,tz]=starts[slot%starts.length];
 return {pos:[x,y,z],yaw:Math.atan2(tx-x,z-tz)};
}

export function cityWaypoint(a,b,r){
 const candidate = [];
 for(const offset of [105,230]){
  candidate.push([a[0],a[1]+offset,a[2]],[a[0],a[1]-offset,a[2]]);
  for(const dx of [-offset,0,offset])for(const dz of [-offset,0,offset]){
   if(dx||dz)candidate.push([a[0]+dx,a[1],a[2]+dz]);
  }
 }
 let best=a,cost=Infinity;
 for(const point of candidate){
  if(!cityClear(point,r)||cityWallHit(a,point,r)<1)continue;
  const distance=Math.hypot(...sub(b,point));
  if(distance>=cost)continue;
  best=point;cost=distance;
 }
 return best;
}
