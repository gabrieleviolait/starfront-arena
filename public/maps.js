import {INFERNO_SPAWN_COUNT,INFERNO_PASSAGES,infernoAltitude,infernoClear,infernoSpawn,infernoWallHit,infernoWaypoint,moveInferno} from './inferno-map.js';
import {EGYPT_SPAWN_COUNT,EGYPT_ROUTES,egyptAltitude,egyptClear,egyptSpawn,egyptWallHit,egyptWaypoint,moveEgypt} from './egypt-map.js?v=7';
import {CITY_FLOOR,CITY_CEILING,CITY_SPAWN_COUNT,cityClear,citySpawn,cityWallHit,cityWaypoint,moveCity} from './city-map.js';
import {ARCTIC_SPAWN_COUNT,ICE_TUNNELS,arcticAltitude,arcticClear,arcticSpawn,arcticWallHit,arcticWaypoint,moveArctic} from './arctic-map.js?v=2';
import {JUNGLE_SPAWN_COUNT,jungleAltitude,jungleClear,jungleSpawn,jungleWallHit,jungleWaypoint,moveJungle} from './jungle-map.js?v=2';
import {slideSpaceObstacles,spaceObstacleHit,spaceObstacleTrace} from './space-obstacles.js?v=2';
import {DOME_BASE,DOME_HATCH,DOME_ROOM,domeContains,domeWallHit,domeCeiling,hatchClearance} from './carrier-dome.js';
import {CARGO_ROOT,CARGO_MOUTHS,CARGO_MOUTH_HEIGHT,CARGO_WINGS,CARGO_NODES,cargoOpening,cargoWingAt,cargoClear,cargoWallHit,cargoAltitude} from './carrier-cargo.js';

export const SPACE_RADIUS=1500, SPACE_ALTITUDE=550;
export const MAPS={
 space:{name:'Open Space',description:'OPEN SPACE · Astronavi, stazioni orbitali e asteroidi attraversabili. Diametro 3.000 u / quota ±550 u.'},
 carrier:{name:'Mothership / Leviathan',description:'LEVIATHAN · 14 sale su quattro livelli, con due ali cargo, tunnel di servizio e cupola panoramica.'},
 city:{name:'Neon Ruins',description:'NEON RUINS · 2.100 × 2.100 u di città in rovina. Torri, gru e ponti spezzati.'},
 arctic:{name:'Fiordo Boreale',description:'FIORDO BOREALE · Ponte sospeso, gallerie glaciali e iceberg alla deriva nel Mare del Nord. Perimetro ampliato: 2.464 × 2.464 u, passaggi esterni attorno ai rilievi.'},
 jungle:{name:'Selva del Sole',description:'SELVA DEL SOLE · Sorvola la chioma, passa sotto i ponti e attraversa le gallerie del Tempio del Sole.'},
 egypt:{name:'Sun of Khemet',description:'SUN OF KHEMET · 3.600 × 3.600 u. Piramidi attraversabili, Nilo, tempio monumentale, gallerie e Guardiano del deserto.'},
 inferno:{name:'Primal Inferno',description:'PRIMAL INFERNO · 3.600 × 3.600 u. Una caldera primordiale, canyon basaltici, fiumi di lava e archi naturali sotto vulcani in eruzione.'}
};
// Rectangular flight volumes overlap at every tunnel or shaft opening.
const volume=(id,name,min,max)=>({id,name,min,max,center:min.map((x,i)=>(x+max[i])/2)});
const room=(id,name,x,z)=>volume(id,name,[x-90,-55,z-90],[x+90,55,z+90]);
const passage=(id,name,x0,x1,z0,z1)=>volume(id,name,[x0,-32,z0],[x1,32,z1]);
export const CHAMBERS=[
 room('nw','Hangar Alpha',-200,-200),
 room('ne','Hangar Bravo',200,-200),
 room('sw','Sala motori',-200,200),
 room('se','Hangar Delta',200,200),
 volume('hub','Nucleo centrale',[-85,-65,-80],[85,65,80]),
 volume('bow-port','Hangar di prua',[-290,-55,-510],[-110,55,-366]),
 volume('bow-starboard','Sala sensori',[110,-55,-510],[290,55,-366]),
 volume('upper-command','Ponte di comando',[-85,94,-80],[85,204,80]),
 volume('upper-observation','Sala osservazione',[-85,94,-290],[85,204,-110]),
 volume('lower-engines','Sala motori ausiliari',[-302,-208,190],[-98,-100,340]),
 volume('lower-command','Comando panoramico',[-294,-208,-550],[-106,-100,-386]),
 DOME_ROOM,
 ...CARGO_WINGS,
];
export const PASSAGES=[
 passage('north','Tunnel trasversale',-112,112,-238,-162),
 passage('south','Tunnel poppa',-112,112,162,238),
 passage('west','Tunnel babordo',-238,-162,-112,112),
 passage('east','Tunnel tribordo',162,238,-112,112),
 passage('cross','Transito centrale',-238,238,-38,38),
 passage('bow-west','Accesso prua babordo',-190,-114,-368,-288),
 passage('bow-east','Accesso prua tribordo',114,190,-368,-288),
 passage('bow-cross','Tunnel di prua',-112,112,-476,-400),
 volume('upper-link','Corridoio superiore',[-38,117,-112],[38,181,-78]),
 volume('central-shaft','Pozzo centrale',[-38,63,-38],[38,96,38]),
 volume('forward-shaft','Pozzo di prua',[-38,30,-238],[38,96,-162]),
 volume('lower-aft-shaft','Pozzo inferiore di poppa',[-240,-156,190],[-160,-53,270]),
 volume('lower-tunnel','Tunnel di servizio',[-238,-185,-388],[-162,-123,192]),
 volume('lower-bow-shaft','Pozzo inferiore di prua',[-240,-156,-478],[-160,-53,-398]),
 volume('crown-shaft','Pozzo della Corona',[-DOME_HATCH,202,-DOME_HATCH],[DOME_HATCH,DOME_BASE,DOME_HATCH]),
];
export const VOLUMES=[...CHAMBERS,...PASSAGES];
const boxVolumes=VOLUMES.filter(v=>v!==DOME_ROOM&&!v.polygon);
export const CARRIER_BOUNDS=volume('carrier','Leviathan',
 [0,1,2].map(axis=>Math.min(...VOLUMES.map(v=>v.min[axis]))),
 [0,1,2].map(axis=>Math.max(...VOLUMES.map(v=>v.max[axis]))));
export const CARRIER_FAR=Math.hypot(...CARRIER_BOUNDS.max.map((x,i)=>x-CARRIER_BOUNDS.min[i]))+20;
export const cleanMap=id=>Object.hasOwn(MAPS,id)?id:'space';
const contains=(v,p)=>p[0]>=v.min[0]&&p[0]<=v.max[0]&&p[1]>=v.min[1]&&p[1]<=v.max[1]&&p[2]>=v.min[2]&&p[2]<=v.max[2];
const insideBoxes=p=>boxVolumes.some(v=>contains(v,p));
const inside=p=>p[1]>=DOME_BASE?domeContains(p):insideBoxes(p)||Boolean(cargoWingAt(p));
const range=(axis,extra=[])=>Array.from(new Set([...boxVolumes.flatMap(v=>[v.min[axis],v.max[axis]]),...extra])).sort((x,y)=>x-y);
const cuts=[range(0),range(1,[-CARGO_MOUTH_HEIGHT,CARGO_MOUTH_HEIGHT]),range(2,CARGO_MOUTHS.flat())];
// Generate ONLY exposed faces of the union. Tunnel mouths have no wall polygons.
export const WALLS=[];
const wallPlanes=[[],[],[]];
for(let axis=0;axis<3;axis++){
 const u=(axis+1)%3,v=(axis+2)%3;
 for(const plane of cuts[axis]){
  // The shaft opens into the dome floor, whose collision and mesh are handled together.
  if(axis===1&&plane===DOME_BASE)continue;
  const faces=[];
  for(let i=0;i<cuts[u].length-1;i++)for(let j=0;j<cuts[v].length-1;j++){
   const p=[0,0,0];p[axis]=plane;p[u]=(cuts[u][i]+cuts[u][i+1])/2;p[v]=(cuts[v][j]+cuts[v][j+1])/2;
   if(axis===0&&Math.abs(plane)===CARGO_ROOT&&cargoOpening(p[1],p[2]))continue;
   const a=[...p],b=[...p];a[axis]-=.01;b[axis]+=.01;const left=insideBoxes(a),right=insideBoxes(b);if(left===right)continue;
   const min=[...p],max=[...p];min[u]=cuts[u][i];max[u]=cuts[u][i+1];min[v]=cuts[v][j];max[v]=cuts[v][j+1];
   faces.push({axis,u,v,plane,min,max,normal:left?-1:1,center:p});
  }
  if(faces.length)wallPlanes[axis].push({plane,faces});
  WALLS.push(...faces);
 }
}
export function clearPosition(p,r=0){
 const cargo=cargoWingAt(p);
 if(cargo)return cargoClear(cargo,p,r);
 if(!(p[1]>=DOME_BASE?domeContains(p,r):insideBoxes(p)))return false;
 if(!r)return true;
 const rr=r*r;
 const deckGap=Math.abs(p[1]-DOME_BASE);
 if(deckGap<r&&Math.hypot(deckGap,Math.max(0,hatchClearance(p)))<r-1e-8)return false;
 if(p[1]>=DOME_BASE+r)return true;
 for(let axis=0;axis<3;axis++)for(const {plane,faces} of wallPlanes[axis]){
  const d=p[axis]-plane;
  if(Math.abs(d)>=r)continue;
  for(const {u,v,min,max} of faces){
   const a=Math.max(min[u]-p[u],0,p[u]-max[u]),b=Math.max(min[v]-p[v],0,p[v]-max[v]);
   if(d*d+a*a+b*b<rr-1e-8)return false;
  }
 }
 return true;
}
// Exact wall intersection for rays and projectiles (with tiny epsilon for edge contacts).
export function wallHit(a,b){
 let first=domeWallHit(a,b);
 if(Math.min(a[1],b[1])>=DOME_BASE)return first;
 first=cargoWallHit(a,b,first);
 for(let axis=0;axis<3;axis++){
  const d=b[axis]-a[axis];
  if(Math.abs(d)<1e-9)continue;
  const u=(axis+1)%3,v=(axis+2)%3,du=b[u]-a[u],dv=b[v]-a[v];
  for(const {plane,faces} of wallPlanes[axis]){
   const t=(plane-a[axis])/d;
   if(t<0||t>=first)continue;
   const x=a[u]+du*t,y=a[v]+dv*t;
   for(const {min,max} of faces)if(x>=min[u]-1e-7&&x<=max[u]+1e-7&&y>=min[v]-1e-7&&y<=max[v]+1e-7){first=t;break;}
  }
 }
 return first;
}
export function lineClear(a,b){return inside(a)&&inside(b)&&wallHit(a,b)>=1}
function carrierFlightClear(a,b,r){
 if(!clearPosition(b,r)||!lineClear(a,b))return false;
 if(!r||!clearPosition(a,r))return true;
 const distance=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 const steps=Math.ceil(distance/r);
 for(let i=1;i<steps;i++){
  if(!clearPosition(a.map((x,axis)=>x+(b[axis]-x)*i/steps),r))return false;
 }
 return true;
}
export function clipCamera(a,b){const t=wallHit(a,b);const len=Math.hypot(...b.map((x,i)=>x-a[i]));const f=Math.max(0,t-(t<1?2/Math.max(len,1):0));return a.map((x,i)=>x+(b[i]-x)*f)}
// Substep and slide: sphere stays inside the union even at boost speed and corners.
export function moveInside(pos,vel,dt,r){let p=[...pos],v=[...vel],hit=false;const n=Math.max(1,Math.ceil(Math.hypot(...v)*dt/Math.max(1,r*.45)));for(let k=0;k<n;k++){const next=p.map((x,i)=>x+v[i]*dt/n);if(clearPosition(next,r)&&lineClear(p,next)){p=next;continue}hit=true;for(let i=0;i<3;i++){const q=[...p];q[i]+=v[i]*dt/n;if(clearPosition(q,r)&&lineClear(p,q))p=q;else v[i]=0;}}return {pos:p,vel:v,hit}}
export function zoneName(p){
 if(p[1]>=DOME_BASE)return domeContains(p)?DOME_ROOM.name:'Scafo';
 return cargoWingAt(p)?.name||CHAMBERS.find(v=>!v.polygon&&contains(v,p))?.name||PASSAGES.find(v=>contains(v,p))?.name||'Scafo';
}
const nodes=VOLUMES.map(v=>v.center).filter((p,i,centers)=>
 centers.findIndex(q=>q.every((x,j)=>x===p[j]))===i);
nodes.push([-200,0,0],[200,0,0]);
nodes.push([0,DOME_BASE+46,0]);
nodes.push(...CARGO_NODES);
// Align approaches with the lower shaft openings before crossing either deck.
for(const shaft of PASSAGES.filter(v=>v.id.startsWith('lower-')&&v.id.endsWith('-shaft'))){
 const [x,,z]=shaft.center;
 nodes.push([x,0,z],[x,-154,z]);
}
const edges=nodes.map((a,i)=>nodes.map((b,j)=>i!==j&&lineClear(a,b)?j:-1).filter(j=>j>=0));
export function nextWaypoint(a,b){if(lineClear(a,b))return b;const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));const dist=nodes.map(n=>lineClear(a,n)?distance(a,n):Infinity),prev=nodes.map(()=>-1),seen=new Set();let goal=-1,cost=Infinity;for(let k=0;k<nodes.length;k++){let i=-1;for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&(i<0||dist[j]<dist[i]))i=j;if(i<0||!Number.isFinite(dist[i]))break;seen.add(i);if(lineClear(nodes[i],b)&&dist[i]+distance(nodes[i],b)<cost){goal=i;cost=dist[i]+distance(nodes[i],b)}for(const j of edges[i]){const d=dist[i]+distance(nodes[i],nodes[j]);if(d<dist[j]){dist[j]=d;prev[j]=i}}}if(goal<0)return nodes.reduce((x,y)=>distance(a,x)<distance(a,y)?x:y);while(prev[goal]>=0)goal=prev[goal];return nodes[goal]}
export function carrierSpawn(index=0){
 const {id,side,center:[x,y,z]}=CHAMBERS[index%CHAMBERS.length];
 const slot=Math.floor(index/CHAMBERS.length)%4;
 const pos=[x+(slot%2?25:-25),y,z+(slot<2?-18:18)];
 const goal=id==='hub'?[200,0,0]:[x,y,0];
 if(id==='upper-command')goal[2]=-200;
 if(id==='lower-command')goal[2]=-550;
 if(id==='lower-engines')goal[2]=-386;
 if(id===DOME_ROOM.id)goal[2]=DOME_ROOM.min[2];
 if(side){goal[0]=side*535;goal[2]=226;}
 if(id==='bow-port'||id==='bow-starboard'){
  const approach=PASSAGES.find(p=>p.id===(id==='bow-port'?'bow-west':'bow-east'));
  goal[0]=approach.center[0];
  goal[2]=approach.center[2];
 }
 return {pos,yaw:Math.atan2(goal[0]-pos[0],pos[2]-goal[2])};
}

// Flush surface detail: does not introduce hidden obstacles.
export function wallQuad(w,inset=0,u0=w.min[w.u],u1=w.max[w.u],v0=w.min[w.v],v1=w.max[w.v]){const p=(u,v)=>{let a=[0,0,0];a[w.axis]=w.plane+w.normal*inset;a[w.u]=u;a[w.v]=v;return a};const q=[p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)];return w.normal>0?q:q.reverse()}
export const PANELS=[],LIGHTS=[];
for(const w of WALLS){const du=w.max[w.u]-w.min[w.u],dv=w.max[w.v]-w.min[w.v],nu=Math.max(1,Math.ceil(du/24)),nv=Math.max(1,Math.ceil(dv/24));const ceiling=w.axis===1&&w.normal<0,floor=w.axis===1&&w.normal>0;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u0=w.min[w.u]+du*i/nu,u1=w.min[w.u]+du*(i+1)/nu,v0=w.min[w.v]+dv*j/nv,v1=w.min[w.v]+dv*(j+1)/nv;const shade=.78+((Math.abs(Math.round(u0+v0+w.plane))%5)*.045);const base=floor?[.22,.27,.32]:ceiling?[.32,.37,.42]:[.30,.37,.44];PANELS.push({points:wallQuad(w,.0,u0,u1,v0,v1),color:base.map(x=>x*shade),wall:w});if((ceiling||!floor&&w.axis!==1)&&du/nu>5&&dv/nv>5&&(i+j)%3===0){const c=(v0+v1)/2;LIGHTS.push({points:wallQuad(w,.025,u0+1.5,u1-1.5,c-.36,c+.36),color:ceiling?[.60,.87,1]:[.12,.66,.85],wall:w})}}}

function carrierAltitude(pos,r){
 const [x,y,z]=pos;
 const cargo=cargoWingAt(pos);
 if(cargo)return cargoAltitude(cargo,pos,r);
 if(!inside(pos))return [y,y];
 const hatch=hatchClearance(pos);
 if(y>=DOME_BASE&&hatch<r){
  const floor=DOME_BASE+Math.sqrt(r*r-Math.max(0,hatch)**2);
  return [floor,domeCeiling(pos,r)];
 }
 let floor=-Infinity,ceiling=Infinity;
 for(const {axis,normal,min,max} of WALLS){
  const dx=Math.max(min[0]-x,0,x-max[0]),dz=Math.max(min[2]-z,0,z-max[2]);
  const gap=r*r-dx*dx-dz*dz;
  if(gap<=0){
   if(r||axis!==1||gap<0)continue;
   if(normal>0&&min[1]<=y)floor=Math.max(floor,min[1]);
   if(normal<0&&max[1]>=y)ceiling=Math.min(ceiling,max[1]);
   continue;
  }
  // The wall excludes a vertical interval expanded by the ship's radius.
  const clearance=Math.sqrt(gap);
  const below=min[1]-clearance,above=max[1]+clearance;
  if(y>=above-1e-8)floor=Math.max(floor,above);
  else if(y<=below+1e-8)ceiling=Math.min(ceiling,below);
  else return [y,y];
 }
 if(hatch>=r&&ceiling>DOME_BASE)ceiling=Math.min(ceiling,domeCeiling(pos,r));
 return [floor,ceiling];
}
export function altitudeLimits(map,pos,r=0,time=0){
 if(map==='inferno')return infernoAltitude(pos,r);
 if(map==='egypt')return egyptAltitude(pos,r);
 if(map==='jungle')return jungleAltitude(pos,r);
 if(map==='arctic')return arcticAltitude(pos,r,time);
 if(map==='city')return [CITY_FLOOR+r,CITY_CEILING-r];
 if(map==='carrier')return carrierAltitude(pos,r);
 return [-SPACE_ALTITUDE+r,SPACE_ALTITUDE-r].map(y=>pos[1]+(y-pos[1])*spaceObstacleHit(pos,[pos[0],y,pos[2]],r));
}
export function moveSpace(pos,vel,dt,r=0){
 const moved=slideSpaceObstacles(pos,vel,dt,r),p=[...moved.pos],v=[...moved.vel];
 const max=SPACE_RADIUS-r,alt=SPACE_ALTITUDE-r,h=Math.hypot(p[0],p[2]);
 let hit=moved.hit;
 if(h>max){
  const x=p[0]/h,z=p[2]/h,d=Math.max(0,v[0]*x+v[2]*z);
  p[0]=x*max;p[2]=z*max;v[0]-=d*x;v[2]-=d*z;hit=true;
 }
 if(Math.abs(p[1])>alt){
  const sign=Math.sign(p[1]);p[1]=sign*alt;
  if(v[1]*sign>0)v[1]=0;
  hit=true;
 }
 return {pos:p,vel:v,hit,obstacle:moved.hit};
}

export const hasCover=map=>Object.hasOwn(MAPS,map);
const spaceSpawnDirections=12;
const outerSpawnRadius=SPACE_RADIUS*.87, spawnAltitude=SPACE_ALTITUDE*.8;
const spaceInitialBands=[
 [210,0],[SPACE_RADIUS*.28,spawnAltitude*.3],[SPACE_RADIUS*.28,-spawnAltitude*.3]
];
const spaceSpawnBands=[
 ...spaceInitialBands,[SPACE_RADIUS*.45,0],[outerSpawnRadius,0],
 [outerSpawnRadius,spawnAltitude],[outerSpawnRadius,-spawnAltitude]
];
const spaceSpawnCount=spaceSpawnDirections*spaceSpawnBands.length;
const spawnCounts={
 carrier:CHAMBERS.length*4,city:CITY_SPAWN_COUNT,arctic:ARCTIC_SPAWN_COUNT,jungle:JUNGLE_SPAWN_COUNT,egypt:EGYPT_SPAWN_COUNT,inferno:INFERNO_SPAWN_COUNT
};

export function mapSpawn(map,slot){
 if(map==='inferno')return infernoSpawn(slot);
 if(map==='egypt')return egyptSpawn(slot);
 if(map==='jungle')return jungleSpawn(slot);
 if(map==='arctic')return arcticSpawn(slot);
 if(map==='city')return citySpawn(slot);
 if(map==='carrier')return carrierSpawn(slot);
 const [radius,y]=spaceSpawnBands[Math.floor(slot/spaceSpawnDirections)%spaceSpawnBands.length];
 const angle=slot%spaceSpawnDirections/spaceSpawnDirections*2*Math.PI;
 return {pos:[radius*Math.sin(angle),y,radius*Math.cos(angle)],yaw:-angle};
}

export function* mapSpawnCandidates(map,slot,respawn){
 const count=spawnCounts[map]??(respawn?spaceSpawnCount:spaceSpawnDirections*spaceInitialBands.length);
 for(let offset=0;offset<count;offset++)yield mapSpawn(map,(slot+offset)%count);
}
export function moveOnMap(map,pos,vel,dt,r,time=0){
 if(map==='inferno')return moveInferno(pos,vel,dt,r);
 if(map==='egypt')return moveEgypt(pos,vel,dt,r);
 if(map==='jungle')return moveJungle(pos,vel,dt,r);
 if(map==='arctic')return moveArctic(pos,vel,dt,r,time);
 if(map==='city')return moveCity(pos,vel,dt,r);
 return map==='carrier'?moveInside(pos,vel,dt,r):moveSpace(pos,vel,dt,r);
}
export function mapWallHit(map,a,b,time=0,endTime=time){
 if(map==='inferno')return infernoWallHit(a,b);
 if(map==='egypt')return egyptWallHit(a,b);
 if(map==='jungle')return jungleWallHit(a,b);
 if(map==='arctic')return arcticWallHit(a,b,0,time,endTime);
 if(map==='city')return cityWallHit(a,b);
 if(map==='carrier')return wallHit(a,b);
 return map==='space'?spaceObstacleHit(a,b):1;
}
export function mapLineClear(map,a,b,time=0){
 return map==='carrier'?lineClear(a,b):mapWallHit(map,a,b,time)>=1;
}
export function mapFlightClear(map,a,b,r,time=0){
 if(map==='inferno')return infernoClear(b,r)&&infernoWallHit(a,b,r)>=1;
 if(map==='egypt')return egyptClear(b,r)&&egyptWallHit(a,b,r)>=1;
 if(map==='jungle')return jungleClear(b,r)&&jungleWallHit(a,b,r)>=1;
 if(map==='arctic')return arcticClear(b,r,time)&&arcticWallHit(a,b,r,time)>=1;
 if(map==='city')return cityClear(b,r)&&cityWallHit(a,b,r)>=1;
 if(map==='carrier')return carrierFlightClear(a,b,r);
 return Math.hypot(b[0],b[2])<SPACE_RADIUS-r&&Math.abs(b[1])<SPACE_ALTITUDE-r&&spaceObstacleHit(a,b,r)>=1;
}

 // Traversable pairs are derived from actual collision geometry, not decorative meshes.
 const carrierCombatPassages=PASSAGES.map(v=>{
  const span=v.max.map((x,i)=>x-v.min[i]),axis=span.indexOf(Math.max(...span));
  const a=[...v.center],b=[...v.center];a[axis]=v.min[axis]+8;b[axis]=v.max[axis]-8;
  return [a,b];
 });
 const iceCombatPassages=ICE_TUNNELS.map(t=>[[t.x,t.floor+t.height*.48,t.z0-18],[t.x,t.floor+t.height*.48,t.z1+18]]);
 const egyptCombatPassages=[];
 // The first route points are pyramid cross-sections and their open approaches.
 for(const a of EGYPT_ROUTES.slice(0,20))for(const b of EGYPT_ROUTES.slice(0,20)){
  const d=Math.hypot(...a.map((x,i)=>x-b[i]));
  if(d>=80&&d<=420&&Math.abs(a[1]-b[1])<1&&(a[0]===b[0]||a[2]===b[2]))egyptCombatPassages.push([a,b]);
 }
 export function mapCombatPassages(map){
  if(map==='carrier')return carrierCombatPassages;
  if(map==='arctic')return iceCombatPassages;
  if(map==='city')return [[[30,107,-525],[30,107,-363]]];
  if(map==='jungle')return [[[0,-38,-427],[0,-38,-19]],[[-195,-38,-230],[196,-38,-230]]];
  if(map==='inferno')return INFERNO_PASSAGES;
  if(map==='egypt')return egyptCombatPassages;
  return [];
 }

export function mapWaypoint(map,a,b,r,time=0){
 if(map==='inferno')return infernoWaypoint(a,b,r);
 if(map==='egypt')return egyptWaypoint(a,b,r);
 if(map==='jungle')return jungleWaypoint(a,b,r);
 if(map==='arctic')return arcticWaypoint(a,b,r,time);
 if(map==='city')return cityWaypoint(a,b,r);
 if(map==='carrier')return nextWaypoint(a,b);
 const {obstacle}=spaceObstacleTrace(a,b,r);
 if(!obstacle)return b;
 const pad=r+28;
 const bounds=obstacle.min.map((x,i)=>[x-pad,(x+obstacle.max[i])/2,obstacle.max[i]+pad]);
 const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
 let best=a,cost=Infinity;
 for(const x of bounds[0])for(const y of bounds[1])for(const z of bounds[2]){
  const p=[x,y,z];
  const fromDistance=distance(a,p),baseScore=fromDistance+distance(p,b);
  if(baseScore>=cost)continue; // Remaining obstacle penalty cannot improve the score.
  const score=baseScore+(spaceObstacleHit(p,b,r)<1?175:0);
  if(score<cost&&fromDistance>12&&mapFlightClear('space',a,p,r)){best=p;cost=score;}
 }
 return best;
}
export function mapCamera(map,a,b,time=0){
 if(map==='carrier')return clipCamera(a,b);
 if(!hasCover(map))return b;
 const t=map==='space'?spaceObstacleHit(a,b,.6):map==='inferno'?infernoWallHit(a,b,.6):map==='egypt'?egyptWallHit(a,b,.6):map==='jungle'?jungleWallHit(a,b,.6):map==='arctic'?arcticWallHit(a,b,.6,time):cityWallHit(a,b,.6);
 if(t>=1)return b;
 const length=Math.hypot(...b.map((x,i)=>x-a[i]));
 const f=Math.max(0,t-1.6/Math.max(1,length));
 return a.map((v,i)=>v+(b[i]-v)*f);
}
