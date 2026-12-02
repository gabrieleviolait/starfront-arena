// Shared map geometry: union of open rectangular flight volumes, not a maze of invisible walls.
export const SPACE_RADIUS=900, SPACE_ALTITUDE=350;
export const MAPS={space:{name:'Open Space'},carrier:{name:'Mothership / Leviathan'}};
const room=(id,name,x,z)=>({id,name,min:[x-90,-55,z-90],max:[x+90,55,z+90],center:[x,0,z]});
const passage=(id,name,x0,x1,z0,z1)=>({id,name,min:[x0,-32,z0],max:[x1,32,z1],center:[(x0+x1)/2,0,(z0+z1)/2]});
export const CHAMBERS=[room('nw','Hangar Alpha',-200,-200),room('ne','Hangar Bravo',200,-200),room('sw','Sala motori',-200,200),room('se','Hangar Delta',200,200),{id:'hub',name:'Nucleo centrale',min:[-85,-65,-80],max:[85,65,80],center:[0,0,0]}];
export const PASSAGES=[passage('north','Tunnel prua',-112,112,-238,-162),passage('south','Tunnel poppa',-112,112,162,238),passage('west','Tunnel babordo',-238,-162,-112,112),passage('east','Tunnel tribordo',162,238,-112,112),passage('cross','Transito centrale',-238,238,-38,38)];
export const VOLUMES=[...CHAMBERS,...PASSAGES];
export const cleanMap=id=>Object.hasOwn(MAPS,id)?id:'space';
const contains=(v,p)=>p.every((x,i)=>x>=v.min[i]&&x<=v.max[i]);
const inside=p=>VOLUMES.some(v=>contains(v,p));
const range=(a,b)=>Array.from(new Set(VOLUMES.flatMap(v=>[v.min[a],v.max[a]]))).sort((x,y)=>x-y);
const cuts=[range(0),range(1),range(2)];
// Generate ONLY exposed faces of the union. Tunnel mouths have no wall polygons.
export const WALLS=[];
for(let axis=0;axis<3;axis++){
 const u=(axis+1)%3,v=(axis+2)%3;
 for(const plane of cuts[axis])for(let i=0;i<cuts[u].length-1;i++)for(let j=0;j<cuts[v].length-1;j++){
  const p=[0,0,0];p[axis]=plane;p[u]=(cuts[u][i]+cuts[u][i+1])/2;p[v]=(cuts[v][j]+cuts[v][j+1])/2;
  const a=[...p],b=[...p];a[axis]-=.01;b[axis]+=.01;const left=inside(a),right=inside(b);if(left===right)continue;
  const min=[...p],max=[...p];min[u]=cuts[u][i];max[u]=cuts[u][i+1];min[v]=cuts[v][j];max[v]=cuts[v][j+1];WALLS.push({axis,u,v,plane,min,max,normal:left?-1:1,center:p});
 }
}
export function clearPosition(p,r=0){if(!inside(p))return false;if(!r)return true;const rr=r*r;for(const w of WALLS){const d=p[w.axis]-w.plane;if(Math.abs(d)>=r)continue;const a=Math.max(w.min[w.u]-p[w.u],0,p[w.u]-w.max[w.u]),b=Math.max(w.min[w.v]-p[w.v],0,p[w.v]-w.max[w.v]);if(d*d+a*a+b*b<rr-1e-8)return false}return true}
// Exact wall intersection for rays and projectiles (with tiny epsilon for edge contacts).
export function wallHit(a,b){let first=1;for(const w of WALLS){const d=b[w.axis]-a[w.axis];if(Math.abs(d)<1e-9)continue;const t=(w.plane-a[w.axis])/d;if(t<0||t>=first)continue;const u=a[w.u]+(b[w.u]-a[w.u])*t,v=a[w.v]+(b[w.v]-a[w.v])*t;if(u>=w.min[w.u]-1e-7&&u<=w.max[w.u]+1e-7&&v>=w.min[w.v]-1e-7&&v<=w.max[w.v]+1e-7)first=t}return first}
export function lineClear(a,b){return inside(a)&&inside(b)&&wallHit(a,b)>=1}
export function clipCamera(a,b){const t=wallHit(a,b);const len=Math.hypot(...b.map((x,i)=>x-a[i]));const f=Math.max(0,t-(t<1?2/Math.max(len,1):0));return a.map((x,i)=>x+(b[i]-x)*f)}
// Substep and slide: sphere stays inside the union even at boost speed and corners.
export function moveInside(pos,vel,dt,r){let p=[...pos],v=[...vel],hit=false;const n=Math.max(1,Math.ceil(Math.hypot(...v)*dt/Math.max(1,r*.45)));for(let k=0;k<n;k++){const next=p.map((x,i)=>x+v[i]*dt/n);if(clearPosition(next,r)&&lineClear(p,next)){p=next;continue}hit=true;for(let i=0;i<3;i++){const q=[...p];q[i]+=v[i]*dt/n;if(clearPosition(q,r)&&lineClear(p,q))p=q;else v[i]=0;}}return {pos:p,vel:v,hit}}
export function zoneName(p){return CHAMBERS.find(v=>contains(v,p))?.name||PASSAGES.find(v=>contains(v,p))?.name||'Scafo'}
const nodes=[...CHAMBERS.map(v=>v.center),[-200,0,0],[200,0,0],[0,0,-200],[0,0,200]];
const edges=nodes.map((a,i)=>nodes.map((b,j)=>i!==j&&lineClear(a,b)?j:-1).filter(j=>j>=0));
export function nextWaypoint(a,b){if(lineClear(a,b))return b;const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));const dist=nodes.map(n=>lineClear(a,n)?distance(a,n):Infinity),prev=nodes.map(()=>-1),seen=new Set();let goal=-1,cost=Infinity;for(let k=0;k<nodes.length;k++){let i=-1;for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&(i<0||dist[j]<dist[i]))i=j;if(i<0||!Number.isFinite(dist[i]))break;seen.add(i);if(lineClear(nodes[i],b)&&dist[i]+distance(nodes[i],b)<cost){goal=i;cost=dist[i]+distance(nodes[i],b)}for(const j of edges[i]){const d=dist[i]+distance(nodes[i],nodes[j]);if(d<dist[j]){dist[j]=d;prev[j]=i}}}if(goal<0)return nodes.reduce((x,y)=>distance(a,x)<distance(a,y)?x:y);while(prev[goal]>=0)goal=prev[goal];return nodes[goal]}
export function carrierSpawn(index=0){const room=CHAMBERS[index%CHAMBERS.length],slot=Math.floor(index/CHAMBERS.length)%4,dx=slot===0?-25:slot===1?25:slot===2?-25:25,dz=slot<2?-18:18;const pos=[room.center[0]+dx,0,room.center[2]+dz];const goal=room.id==='hub'?[200,0,0]:[room.center[0],0,0];return {pos,yaw:Math.atan2(goal[0]-pos[0],-(goal[2]-pos[2]))}}

// Flush surface detail: does not introduce hidden obstacles.
export function wallQuad(w,inset=0,u0=w.min[w.u],u1=w.max[w.u],v0=w.min[w.v],v1=w.max[w.v]){const p=(u,v)=>{let a=[0,0,0];a[w.axis]=w.plane+w.normal*inset;a[w.u]=u;a[w.v]=v;return a};const q=[p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)];return w.normal>0?q:q.reverse()}
export const PANELS=[],LIGHTS=[];
for(const w of WALLS){const du=w.max[w.u]-w.min[w.u],dv=w.max[w.v]-w.min[w.v],nu=Math.max(1,Math.ceil(du/24)),nv=Math.max(1,Math.ceil(dv/24));const ceiling=w.axis===1&&w.normal<0,floor=w.axis===1&&w.normal>0;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u0=w.min[w.u]+du*i/nu,u1=w.min[w.u]+du*(i+1)/nu,v0=w.min[w.v]+dv*j/nv,v1=w.min[w.v]+dv*(j+1)/nv;const shade=.78+((Math.abs(Math.round(u0+v0+w.plane))%5)*.045);const base=floor?[.22,.27,.32]:ceiling?[.32,.37,.42]:[.30,.37,.44];PANELS.push({points:wallQuad(w,.0,u0,u1,v0,v1),color:base.map(x=>x*shade),wall:w});if((ceiling||!floor&&w.axis!==1)&&du/nu>5&&dv/nv>5&&(i+j)%3===0){const c=(v0+v1)/2;LIGHTS.push({points:wallQuad(w,.025,u0+1.5,u1-1.5,c-.36,c+.36),color:ceiling?[.60,.87,1]:[.12,.66,.85],wall:w})}}}

export function altitudeLimits(map,pos,r=0){if(map!=='carrier')return [-SPACE_ALTITUDE+r,SPACE_ALTITUDE-r];if(!clearPosition([pos[0],0,pos[2]],r))return [0,0];let lo=0,hi=65;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(clearPosition([pos[0],m,pos[2]],r))lo=m;else hi=m}return [-lo,lo]}
export function moveSpace(pos,vel,dt,r=0){const p=pos.map((x,i)=>x+vel[i]*dt),v=[...vel],max=SPACE_RADIUS-r,alt=SPACE_ALTITUDE-r;const h=Math.hypot(p[0],p[2]);let hit=false;if(h>max){const x=p[0]/h,z=p[2]/h,d=Math.max(0,v[0]*x+v[2]*z);p[0]=x*max;p[2]=z*max;v[0]-=d*x;v[2]-=d*z;hit=true}if(Math.abs(p[1])>alt){const sign=Math.sign(p[1]);p[1]=sign*alt;if(v[1]*sign>0)v[1]=0;hit=true}return {pos:p,vel:v,hit}}
