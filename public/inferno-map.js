// Primal Inferno: deterministic shared collision geometry and navigation.
export const INFERNO_EXTENT=1500,INFERNO_FLOOR=-90,INFERNO_CEILING=650;
export const INFERNO_LAKE={x:0,z:0,rx:260,rz:210};
export const lavaRiver=z=>480+105*Math.sin(z*.0028)+44*Math.sin(z*.0061);
export const lavaWidth=z=>66+18*Math.sin(z*.004);
export const INFERNO_ROCKS=[],INFERNO_ROUTES=[],INFERNO_PASSAGES=[];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),norm=v=>mul(v,1/(Math.hypot(...v)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function basaltRock(x,z,w,d,bottom,top,seed=0,sides=8,taper=.73){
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
const rock=(...args)=>{const s=basaltRock(...args);INFERNO_ROCKS.push(s);return s;};
const F=INFERNO_FLOOR;
// Broken caldera rim: four generous gateways, with clear central airspace.
for(const [x,z,w,d,h,angle] of [[-325,-225,125,94,105,.24],[-320,225,120,105,128,.5],[325,-225,125,90,118,.2],[310,220,110,95,98,.7],[-150,-340,100,75,82,.31],[165,340,104,75,100,.42]])rock(x,z,w,d,F,h,angle,9,.70);
// Basalt canyon walls; 190+ units of free corridor between the faces.
for(let i=0;i<5;i++){const z=-840+i*240;rock(-950+36*Math.sin(i),z,135,151,F,135+28*Math.sin(i*1.7),.12+i*.27,8,.78);rock(-485+35*Math.cos(i),z,112,150,F,155+33*Math.cos(i*1.4),.2+i*.25,8,.76);}
// Natural rock bridge over the lava rift, pillars and elevated span use the same physical faces.
rock(335,680,68,76,F,158,.2,8,.85);rock(745,680,68,76,F,158,.4,8,.85);
rock(540,680,272,74,136,188,Math.PI/8,8,.92);
INFERNO_PASSAGES.push([[540,25,490],[540,25,870]],[[-716,30,-1000],[-716,30,260]]);
for(const [x,z,w,d,h] of [[-1030,750,95,100,260],[-755,830,76,80,330],[-950,1060,85,80,190],[930,-620,94,90,245],[1120,-350,78,100,315],[880,30,82,75,210],[1050,760,110,95,200],[160,-980,130,100,155]])rock(x,z,w,d,F,h,.33+x*.001,7,.49);
const bounds=(p,r)=>Math.abs(p[0])<=INFERNO_EXTENT-r&&Math.abs(p[2])<=INFERNO_EXTENT-r&&p[1]>=F+r&&p[1]<=INFERNO_CEILING-r;
function trace(a,b,r=0){
 const delta=sub(b,a);let first=1,normal=null;
 const hit=(t,n)=>{if(t>=0&&t<first){first=t;normal=n;}};
 for(let i=0;i<3;i++){
  const lo=i===1?F+r:-INFERNO_EXTENT+r,hi=i===1?INFERNO_CEILING-r:INFERNO_EXTENT-r;
  if(delta[i]<0&&b[i]<lo){const n=[0,0,0];n[i]=1;hit((lo-a[i])/delta[i],n);}
  if(delta[i]>0&&b[i]>hi){const n=[0,0,0];n[i]=-1;hit((hi-a[i])/delta[i],n);}
 }
 for(const s of INFERNO_ROCKS){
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
export function infernoClear(p,r=0){return bounds(p,r)&&!INFERNO_ROCKS.some(s=>s.planes.every(q=>dot(q.n,p)<q.d+r-1e-6));}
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
export function infernoSpawn(i){const angle=(i%16)*Math.PI/8,band=Math.floor(i/16)%3,r=1080+band*95,pos=[Math.sin(angle)*r,380+band*70,Math.cos(angle)*r];return {pos,yaw:Math.atan2(-pos[0],pos[2])};}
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
 if(Math.hypot(x,z)<350)return 'Heart Pit';
 if(x<-440&&z<400)return 'Ash Corridor';
 if(Math.abs(z-680)<190&&x>260&&x<820)return 'The Shattered Bridge';
 if(Math.abs(x-lavaRiver(z))<170)return 'Molten Rift';
 if(Math.abs(x)>800)return 'Obsidian Spires';
 return 'Primal Inferno';
}
