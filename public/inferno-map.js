import {INFERNO_BASINS,INFERNO_CHANNELS,lavaChannel,lavaChannelWidth,infernoLavaDistance} from './inferno-lava.js';
// Primal Inferno: deterministic shared collision geometry and navigation.
export const INFERNO_EXTENT=1800,INFERNO_FLOOR=-90,INFERNO_CEILING=730;
export const INFERNO_LAKE={x:0,z:0,rx:INFERNO_BASINS[0][2],rz:INFERNO_BASINS[0][3]};
export const lavaRiver=z=>lavaChannel(INFERNO_CHANNELS[0],z);
export const lavaWidth=z=>lavaChannelWidth(INFERNO_CHANNELS[0],z);
export const INFERNO_ROUTES=[],INFERNO_PASSAGES=[[[540,25,490],[540,25,870]],[[-716,30,-1000],[-716,30,260]]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),norm=v=>mul(v,1/(Math.hypot(...v)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function bridgeBasalt(x,z,w,d,bottom,top,seed=0,sides=8,taper=.73){
 const angles=Array.from({length:sides},(_,i)=>2*Math.PI*i/sides+seed);
 const ring=(y,k)=>angles.map(a=>[x+Math.cos(a)*w*k,y,z+Math.sin(a)*d*k]);
 const a=ring(bottom,1),b=ring(top,taper),center=[x,(bottom+top)/2,z];
 const faces=[a,b,...a.map((p,i)=>[p,a[(i+1)%sides],b[(i+1)%sides],b[i]])].map(points=>{
  let n=norm(cross(sub(points[1],points[0]),sub(points[2],points[0])));
  if(dot(n,sub(center,points[0]))>0){points=[...points].reverse();n=mul(n,-1);}
  return {points,normal:n};
 });
 return {faces,planes:faces.map(f=>({n:f.normal,d:dot(f.normal,f.points[0])})),min:[x-w,bottom,z-d],max:[x+w,top,z+d],center};
}
// Convex hull of irregular, inward-tapering strata. Every visible facet
// supplies the very same collision plane; no invisible flat roof.
export function basaltRock(x,z,w,d,bottom,top,seed=0,sides=8,taper=.73){
 const h=top-bottom,angles=Array.from({length:sides},(_,i)=>2*Math.PI*i/sides+seed);
 const points=angles.map(a=>[x+Math.cos(a)*w,bottom,z+Math.sin(a)*d]);
 const shiftX=Math.sin(seed*5.7)*w*.09,shiftZ=Math.cos(seed*4.3)*d*.09;
 for(let i=0;i<sides;i++){
  const a=angles[i],t=.43+.11*Math.sin(a*3+seed*3)+.06*Math.cos(a*5-seed);
  const k=(1-(1-taper)*t)*(.81+.09*Math.sin(a*4+seed));
  points.push([x+Math.cos(a)*w*k,bottom+h*t,z+Math.sin(a)*d*k]);
 }
 for(let i=0;i<5;i++){
  const a=seed+i*Math.PI*2/5,t=.83+.17*(.5+.5*Math.sin(i*2.39+seed*7));
  const k=taper*(.20+.12*(.5+.5*Math.cos(i*3.1+seed)));
  points.push([x+shiftX+Math.cos(a)*w*k,bottom+h*t,z+shiftZ+Math.sin(a)*d*k]);
 }
 // A single irregular summit, kept inside the original footprint and height.
 points.push([x+shiftX*.83,top,z+shiftZ*.83]);
 const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
 const faces=[],planes=[],seen=new Set(),eps=1e-6;
 for(let i=0;i<points.length-2;i++)for(let j=i+1;j<points.length-1;j++)for(let k=j+1;k<points.length;k++){
  const raw=cross(sub(points[j],points[i]),sub(points[k],points[i]));if(Math.hypot(...raw)<eps)continue;
  let n=norm(raw),offset=dot(n,points[i]),positive=false,negative=false;
  for(const p of points){const v=dot(n,p)-offset;if(v>eps)positive=true;if(v< -eps)negative=true;if(positive&&negative)break;}
  if(positive&&negative||!positive&&!negative)continue;
  if(positive){n=mul(n,-1);offset=-offset;}
  const coplanar=points.map((p,id)=>Math.abs(dot(n,p)-offset)<eps?id:-1).filter(id=>id>=0),key=coplanar.join(',');
  if(seen.has(key))continue;seen.add(key);
  const polygon=coplanar.map(id=>points[id]),mid=polygon[0].map((_,axis)=>polygon.reduce((sum,p)=>sum+p[axis],0)/polygon.length);
  const u=norm(sub(polygon[0],mid)),v=cross(n,u);
  polygon.sort((a,b)=>Math.atan2(dot(sub(a,mid),v),dot(sub(a,mid),u))-Math.atan2(dot(sub(b,mid),v),dot(sub(b,mid),u)));
  faces.push({points:polygon,normal:n});planes.push({n,d:offset});
 }
 return {faces,planes,min:[x-w,bottom,z-d],max:[x+w,top,z+d],center};
}
const F=INFERNO_FLOOR;
let cachedRocks;
export function getInfernoRocks(){
 if(cachedRocks)return cachedRocks;
 const rocks=[];
const rock=(...args)=>{const s=basaltRock(...args);rocks.push(s);return s;};
const bridge=(...args)=>{const s=bridgeBasalt(...args);rocks.push(s);return s;};

// Broken caldera rim: four generous gateways, with clear central airspace.
for(const [x,z,w,d,h,angle] of [[-325,-225,125,94,105,.24],[-320,225,120,105,128,.5],[325,-225,125,90,118,.2],[310,220,110,95,98,.7],[-150,-340,100,75,82,.31],[165,340,104,75,100,.42]])rock(x,z,w,d,F,h,angle,9,.70);
// Basalt canyon walls; 190+ units of free corridor between the faces.
for(let i=0;i<5;i++){const z=-840+i*240;rock(-950+36*Math.sin(i),z,135,151,F,135+28*Math.sin(i*1.7),.12+i*.27,8,.78);rock(-485+35*Math.cos(i),z,112,150,F,155+33*Math.cos(i*1.4),.2+i*.25,8,.76);}
// Natural rock bridge over the lava rift, pillars and elevated span use the same physical faces.
bridge(335,680,68,76,F,158,.2,8,.85);bridge(745,680,68,76,F,158,.4,8,.85);
bridge(540,680,272,74,136,188,Math.PI/8,8,.92);

for(const [x,z,w,d,h] of [[-1030,750,95,100,260],[-755,830,76,80,330],[-950,1060,85,80,190],[930,-620,94,90,245],[1120,-350,78,100,315],[880,30,82,75,210],[1050,760,110,95,200],[160,-980,130,100,155]])rock(x,z,w,d,F,h,.33+x*.001,7,.49);
// Buttresses and overlapping eroded ridges: add real physical volumes, not ghost scenery.
for(const [x,z,w,d,h,a] of [[-1420,-1110,235,245,340,.22],[-1440,-650,208,295,280,.5],[-1360,460,200,230,240,.3],[-1220,1250,220,210,310,.7],[1400,-970,210,235,285,.9],[1450,190,195,265,330,.3],[1320,1160,210,220,250,.1],[360,-1400,240,185,210,.45],[-570,1420,190,220,185,.3]]){
 rock(x,z,w,d,F,h*.48,a,11,.83);
 // Upper massif starts at the same floor: interlocking slopes, never a floating shelf.
 rock(x+w*.12,z-d*.08,w*.73,d*.76,F,h,a+.24,9,.54);
}
// Connected foot slopes break up the isolated column silhouettes while leaving routes open.
for(const [x,z,w,d,h,a] of [[-1060,-690,135,180,60,.2],[-1070,-230,140,175,74,.4],[-405,-680,103,145,54,.5],[-400,-180,88,108,38,.3],[1000,-560,125,155,90,.8],[1000,90,120,105,66,.2],[-1040,890,136,135,65,.4]])rock(x,z,w,d,F,h,a,10,.60);

 return cachedRocks=rocks;
}
// Health checks and other maps never construct volcanic collision hulls.
export const infernoGeometryReady=()=>cachedRocks!==undefined;
const bounds=(p,r)=>Math.abs(p[0])<=INFERNO_EXTENT-r&&Math.abs(p[2])<=INFERNO_EXTENT-r&&p[1]>=F+r&&p[1]<=INFERNO_CEILING-r;
function trace(a,b,r=0){
 const delta=sub(b,a);let first=1,normal=null;
 const hit=(t,n)=>{if(t>=0&&t<first){first=t;normal=n;}};
 for(let i=0;i<3;i++){
  const lo=i===1?F+r:-INFERNO_EXTENT+r,hi=i===1?INFERNO_CEILING-r:INFERNO_EXTENT-r;
  if(delta[i]<0&&b[i]<lo){const n=[0,0,0];n[i]=1;hit((lo-a[i])/delta[i],n);}
  if(delta[i]>0&&b[i]>hi){const n=[0,0,0];n[i]=-1;hit((hi-a[i])/delta[i],n);}
 }
 for(const s of getInfernoRocks()){
  if(s.min.some((v,i)=>Math.max(a[i],b[i])<v-r||Math.min(a[i],b[i])>s.max[i]+r))continue;
  let enter=0,exit=first,n=null,valid=true;
  for(const plane of s.planes){
   const q=dot(plane.n,a)-plane.d-r,v=dot(plane.n,delta);
   if(Math.abs(v)<1e-9){if(q>0){valid=false;break;}continue;}
   const t=-q/v;
   if(v<0){if(t>enter){enter=t;n=plane.n;}}
   else exit=Math.min(exit,t);
   if(enter>exit){valid=false;break;}
  }
  if(valid&&enter<=exit&&exit>=0&&enter<first)hit(enter,n||norm(mul(delta,-1)));
 }
 return {t:first,normal};
}
export function infernoClear(p,r=0){return bounds(p,r)&&!getInfernoRocks().some(s=>!s.min.some((v,i)=>p[i]<v-r||p[i]>s.max[i]+r)&&s.planes.every(q=>dot(q.n,p)<q.d+r-1e-6));}
export const infernoWallHit=(a,b,r=0)=>trace(a,b,r).t;
export function moveInferno(pos,vel,dt,r=0){
 let p=[...pos],v=[...vel],left=dt,hit=false;
 for(let i=0;i<5&&left>1e-6;i++){
  const end=add(p,mul(v,left)),c=trace(p,end,r);
  if(c.t>=1){p=end;break;}
  hit=true;p=add(p,mul(sub(end,p),Math.max(0,c.t-.0001)));
  if(!c.normal||Math.hypot(...c.normal)<.5){v=[0,0,0];break;}
  const inward=Math.min(0,dot(v,c.normal));v=sub(v,mul(c.normal,inward));left*=1-c.t;
 }
 return {pos:p,vel:v,hit};
}
export function infernoAltitude(p,r=0){return [F+r,INFERNO_CEILING-r].map(y=>p[1]+(y-p[1])*infernoWallHit(p,[p[0],y,p[2]],r));}
export const INFERNO_SPAWN_COUNT=48;
export function infernoSpawn(i){const angle=(i%16)*Math.PI/8,band=Math.floor(i/16)%3,r=1300+band*115,pos=[Math.sin(angle)*r,415+band*75,Math.cos(angle)*r];return {pos,yaw:Math.atan2(-pos[0],pos[2])};}
for(const [a,b] of INFERNO_PASSAGES)INFERNO_ROUTES.push(a,b);
for(let i=0;i<12;i++){const a=i*Math.PI/6;INFERNO_ROUTES.push([Math.cos(a)*850,450,Math.sin(a)*850]);}
INFERNO_ROUTES.push([0,450,0],[-716,30,-400],[-716,30,0],[540,25,680]);
export function infernoWaypoint(a,b,r=0){
 const clear=(x,y)=>infernoClear(y,r)&&infernoWallHit(x,y,r)>=1;
 if(clear(a,b))return b;
 const points=[...INFERNO_ROUTES,[a[0],Math.min(INFERNO_CEILING-r-10,440),a[2]],[b[0],440,b[2]]];
 let best=null,score=Infinity;
 for(const p of points){if(Math.hypot(...sub(p,a))<15||!clear(a,p))continue;
  const cost=Math.hypot(...sub(p,a))+Math.hypot(...sub(b,p))+(clear(p,b)?0:900);
  if(cost<score){score=cost;best=p;}
 }
 return best||a;
}
export function infernoZone([x,y,z]){
 if(Math.hypot(x,z)<450)return 'Heart Pit';
 if(x<-440&&z<400)return 'Ash Corridor';
 if(Math.abs(z-680)<190&&x>260&&x<820)return 'The Shattered Bridge';
 if(infernoLavaDistance(x,z)<1.25)return 'Molten Rift';
 if(Math.abs(x)>800)return 'Obsidian Spires';
 return 'Primal Inferno';
}

export const INFERNO_ROCKS=new Proxy([], {get(_target,key){const rocks=getInfernoRocks(),value=Reflect.get(rocks,key,rocks);return typeof value==='function'?value.bind(rocks):value;}});
