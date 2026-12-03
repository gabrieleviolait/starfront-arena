// Shared by the renderer and authoritative simulation. +Z points toward the temple approach.
export const JUNGLE_EXTENT = 1120;
export const JUNGLE_FLOOR = -76;
export const JUNGLE_CEILING = 475;
export const TEMPLE_Z = -230;
export const JUNGLE_STONE = [];
export const JUNGLE_WOOD = [];
export const JUNGLE_CROWNS = [];
export const JUNGLE_LANDMARKS = [
 {x:0,z:TEMPLE_Z,w:344,d:320},{x:-455,z:85,w:212,d:162},
 {x:310,z:268,w:312,d:48},{x:310,z:-512,w:258,d:38},
];
export function jungleRiver(z){
 return 310 + 49*Math.sin((z-268)*.0063) + 32*Math.sin((z-268)*.0031);
}

export function jungleRandom(seed){
 let state=seed>>>0;
 return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
const random=jungleRandom(82411);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const length=Math.hypot(...v);return v.map(x=>x/length);};
const cellSize=128;
const cells=new Map();
const cellKey=(x,z)=>x*128+z;
function index(min,max,planes){
 const solid={min,max,planes};
 for(let x=Math.floor(min[0]/cellSize);x<=Math.floor(max[0]/cellSize);x++){
  for(let z=Math.floor(min[2]/cellSize);z<=Math.floor(max[2]/cellSize);z++){
   const key=cellKey(x,z);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(solid);
  }
 }
}

function stone(x0,x1,y0,y1,z0,z1,style='stone'){
 const min=[x0,y0,z0],max=[x1,y1,z1];
 JUNGLE_STONE.push({min,max,style,seed:random()});
 index(min,max,[
  [1,0,0,x1],[-1,0,0,-x0],[0,1,0,y1],[0,-1,0,-y0],[0,0,1,z1],[0,0,-1,-z0],
 ]);
}
function templeStone(x0,x1,y0,y1,z0,z1,style){
 stone(x0,x1,y0,y1,TEMPLE_Z+z0,TEMPLE_Z+z1,style);
}
// Four entrances share a central chamber. Each stone course is built around the empty volumes.
templeStone(-172,172,JUNGLE_FLOOR,-68,-158,162,'foundation');
for(const side of [-1,1]){
 const band=(a,b,y0,y1,z0,z1,style)=>templeStone(Math.min(side*a,side*b),Math.max(side*a,side*b),y0,y1,z0,z1,style);
 for(const [z0,z1] of [[-158,-54],[54,158]])band(26,169,-68,-10,z0,z1);
 for(const [z0,z1] of [[-54,-26],[26,54]])band(66,169,-68,-10,z0,z1);
 band(66,153,-10,31,-143,143);
 band(58,138,31,53,-128,128);
 band(49,66,14,31,-47,47,'vault');
 band(35,49,25,31,-47,47,'trim');
}
for(const [z0,z1] of [[-143,-54],[54,143]])templeStone(-66,66,-10,31,z0,z1);
for(const [z0,z1] of [[-128,-47],[47,128]])templeStone(-58,58,31,53,z0,z1);
templeStone(-57,57,31,53,-47,47,'vault');
for(let tier=0;tier<5;tier++){
 const w=123-tier*15,d=112-tier*14,y=53+tier*19;
 templeStone(-w,w,y,y+16,-d,d);
 templeStone(-w-2,w+2,y+16,y+19,-d-2,d+2,'trim');
}
templeStone(-54,54,148,154,-49,49,'trim');
for(const [x0,x1] of [[-48,-28],[28,48]])templeStone(x0,x1,154,199,-45,45);
templeStone(-48,48,199,209,-45,45,'vault');
templeStone(-53,53,209,215,-50,50,'trim');
templeStone(-44,44,215,223,-41,41);
templeStone(-35,35,223,227,-31,31,'trim');
for(const side of [-1,1]){
 for(const [near,far] of [[27,38],[69,78]]){
  templeStone(side>0?near:-far,side>0?far:-near,-68,-8,158,168,'carving');
 }
 for(let step=0;step<24;step++){
  const y=-71+step*8.94,z=258-step*8.1;
  templeStone(side>0?41:-84,side>0?84:-41,y,y+9,z-8.5,z,'stair');
 }
}
templeStone(-30,30,-10,2,155,169,'carving');
templeStone(-31,31,199,209,45,46,'carving');

function bridge(x,z,length,width,y){
 const l=x-length/2,r=x+length/2,f=z-width/2,b=z+width/2;
 stone(l,r,y-9,y,f,b,'trim');
 stone(l,r,y,y+6,f,f+4);
 stone(l,r,y,y+6,b-4,b);
 for(let i=0;i<5;i++){
  const cx=l+i*length/4;
  stone(cx-8,cx+8,JUNGLE_FLOOR,y-9,f+4,b-4,'foundation');
  stone(cx-12,cx+12,y-19,y-9,f+1,b-1,'trim');
  if(i===4)continue;
  const next=cx+length/4;
  for(let step=0;step<4;step++){
   const a=cx+8+step*6;
   const low=y-36+step*5;
   stone(a,a+6,low,y-9,f+4,b-4);
   stone(next-(a-cx)-6,next-(a-cx),low,y-9,f+4,b-4);
  }
 }
 for(const px of [l+14,r-14])for(const pz of [f+5,b-5]){
  stone(px-4,px+4,y,y+18,pz-4,pz+4,'carving');
  stone(px-5,px+5,y+18,y+21,pz-5,pz+5,'trim');
 }
}
bridge(310,268,312,48,19);
bridge(310,-512,258,38,-1);

for(let i=0;i<4;i++){
 // Widen the small shrine terraces so every outer column is supported by stone.
 const x=-455,z=85,w=104-i*10,d=79-i*10,y=JUNGLE_FLOOR+i*14;
 stone(x-w,x+w,y,y+11,z-d,z+d);
 stone(x-w-2,x+w+2,y+11,y+14,z-d-2,z+d+2,'trim');
}
for(const x of [-512,-482,-428,-398]){
 stone(x-7,x+7,-20,32,49,63,'carving');
 stone(x-9,x+9,32,38,47,65,'trim');
}
stone(-521,-389,38,45,47,65,'vault');
for(let i=0;i<17;i++){
 const x=-865+random()*1680,z=-810+random()*1610;
 if(Math.abs(x)<205||Math.abs(x-jungleRiver(z))<110)continue;
 const w=9+random()*18, h=10+random()*23;
 stone(x-w,x+w,JUNGLE_FLOOR,JUNGLE_FLOOR+h,z-9,z+11,'foundation');
}

// Each tapered timber segment uses the same rings for its surface and collision planes.
function timber(a,b,r0,r1,style='bark',solid=true,sides=8){
 const axis=unit(sub(b,a));
 const u=unit(cross(Math.abs(axis[1])>.9?[0,0,1]:[0,1,0],axis));
 const v=cross(axis,u);
 const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
  const angle=i*Math.PI*2/sides;
  return p.map((c,j)=>c+r*(u[j]*Math.cos(angle)+v[j]*Math.sin(angle)));
 });
 const start=ring(a,r0),end=ring(b,r1),points=[...start,...end];
 JUNGLE_WOOD.push({start,end,style,seed:random()});
 if(!solid)return;
 const opposite=axis.map(x=>-x);
 const planes=[[...opposite,dot(opposite,a)],[...axis,dot(axis,b)]];
 for(let i=0;i<sides;i++){
  const j=(i+1)%sides,n=unit(cross(sub(start[j],start[i]),sub(end[i],start[i])));
  planes.push([...n,dot(n,start[i])]);
 }
 index(a.map((_,i)=>Math.min(...points.map(p=>p[i]))),a.map((_,i)=>Math.max(...points.map(p=>p[i]))),planes);
}
function vine(points,r){
 for(let i=1;i<points.length;i++){
  const taper=1-(i-1)/points.length*.6;
  timber(points[i-1],points[i],r*taper,r*(taper-.6/points.length),'vine',false,5);
 }
}
function tree(x,z,h,r,branches=5){
 const pos=(dx,y,dz)=>[x+dx,JUNGLE_FLOOR+y,z+dz];
 const bend=(random()-.5)*r*1.6;
 const foot=pos(0,0,0),fork=pos(bend*.4,h*.58,bend*.35),top=pos(bend,h,bend*.75);
 timber(foot,fork,r,r*.49);
 timber(pos(bend*.37,h*.55,bend*.33),top,r*.51,r*.15);
 const offset=random()*Math.PI*2;
 for(let i=0;i<branches;i++){
  const a=offset+i*Math.PI*2/branches,dx=Math.cos(a),dz=Math.sin(a);
  const reach=r*(2.5+random()*1.7);
  const elbow=pos(dx*reach*.52,h*(.58+random()*.14),dz*reach*.52);
  const end=pos(dx*reach,h*(.72+random()*.25),dz*reach);
  timber(fork,elbow,r*.33,r*.22);
  timber(elbow,end,r*.23,r*.06);
  JUNGLE_CROWNS.push({p:end,r:r*(1.15+random()*.75),seed:random()});
  if(r>26){
   const len=50+random()*h*.38;
   vine([end,[end[0]+dx*8,end[1]-len*.33,end[2]+dz*8],[end[0]-dx*5,end[1]-len*.71,end[2]-dz*5],[end[0]+dz*5,end[1]-len,end[2]-dx*5]],1.6+random()*1.3);
  }
 }
 JUNGLE_CROWNS.push({p:top,r:r*1.8,seed:random()});
 for(let i=0;i<Math.min(5,branches);i++){
  const a=offset+i*2.39996,dx=Math.cos(a),dz=Math.sin(a),reach=r*(2.6+random()*2);
  const knee=pos(dx*reach*.41,r*(.71+random()*.5),dz*reach*.41);
  timber(pos(0,r*1.65,0),knee,r*.42,r*.27);
  timber(knee,pos(dx*reach,1,dz*reach),r*.28,r*.055);
 }
}
for(const [x,z,h,r] of [[-165,266,326,43],[150,207,298,37],[-291,-149,322,39],[130,-435,348,42],
 [-482,616,306,39],[572,399,341,39],[615,-248,340,46],[-565,-430,363,42],[704,-688,363,40],
 [-222,-698,306,34],[30,685,266,29],[-700,150,320,36],[785,160,287,32]]){
 tree(x,z,h,r);
}
// A fallen strangler fig forms a clear bank-to-bank gate under two raised roots.
for(const dz of [-27,27]){
 const at=(x,y)=>[x,y,502+dz];
 const left=at(-383,-66),crest=at(-257,68),right=at(-115,-66);
 timber(left,at(-352,6),25,17);
 timber(at(-354,0),at(-321,54),18,13);
 timber(at(-325,50),crest,14,12);
 timber(crest,at(-193,48),12,16);
 timber(at(-198,51),at(-153,4),16,20);
 timber(at(-156,9),right,20,27);
 vine([at(-259,61),at(-276,39),at(-279,9),at(-273,-19)],2.3);
}
// Keep the major avenues and the galleries free of scattered trees.
for(let i=0;i<119;i++){
 const x=(random()-.5)*2160,z=(random()-.5)*2180;
 if(z>-460&&z<590&&Math.abs(x)<185)continue;
 if(z>215&&z<324&&x>135&&x<490)continue;
 if(z>-572&&z<-451&&x>160&&x<464)continue;
 if(Math.abs(x-jungleRiver(z))<80||Math.abs(x+455)<110&&Math.abs(z-85)<100)continue;
 if(Math.abs(x+253)<155&&Math.abs(z-505)<110)continue;
 tree(x,z,82+random()*116,9+random()*13,3);
}
const decorationRandom=jungleRandom(31551);
for(let i=0;i<18;i++){
 const x=(i%2===0?-1:1)*(91+decorationRandom()*51),z=TEMPLE_Z;
 const reach=17+decorationRandom()*37;
 vine([[x,29,z+143],[x+2,1,z+145],[x-3,-8,z+160],[x+4,-8-reach,z+160]],1.15+decorationRandom()*1.25);
}

function nearby(a,b,r,visit){
 const x0=Math.floor((Math.min(a[0],b[0])-r)/cellSize),x1=Math.floor((Math.max(a[0],b[0])+r)/cellSize);
 const z0=Math.floor((Math.min(a[2],b[2])-r)/cellSize),z1=Math.floor((Math.max(a[2],b[2])+r)/cellSize);
 const minY=Math.min(a[1],b[1])-r,maxY=Math.max(a[1],b[1])+r;
 const minX=Math.min(a[0],b[0])-r,maxX=Math.max(a[0],b[0])+r;
 const minZ=Math.min(a[2],b[2])-r,maxZ=Math.max(a[2],b[2])+r;
 const seen=x0!==x1||z0!==z1?new Set():null;
 for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
  const solids=cells.get(cellKey(x,z));
  if(!solids)continue;
  for(const s of solids){
   if(s.max[1]<minY||s.min[1]>maxY||s.max[0]<minX||s.min[0]>maxX||s.max[2]<minZ||s.min[2]>maxZ||seen?.has(s))continue;
   seen?.add(s);
   if(visit(s))return true;
  }
 }
 return false;
}
const worldMin=[-JUNGLE_EXTENT,JUNGLE_FLOOR,-JUNGLE_EXTENT];
const worldMax=[JUNGLE_EXTENT,JUNGLE_CEILING,JUNGLE_EXTENT];
const planeDistance=(p,v)=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2]-p[3];
export function jungleClear(p,r=0){
 return p.every((v,i)=>v>=worldMin[i]+r&&v<=worldMax[i]-r)
  && !nearby(p,p,r*2,s=>s.planes.every(plane=>planeDistance(plane,p)<r));
}
function trace(a,b,r){
 const delta=sub(b,a);
 let t=1,normal=null;
 for(let i=0;i<3;i++){
  if(Math.abs(delta[i])<1e-8)continue;
  const limit=delta[i]>0?worldMax[i]-r:worldMin[i]+r;
  const contact=(limit-a[i])/delta[i];
  if(contact>=0&&contact<t){
   t=contact;normal=[0,0,0];normal[i]=delta[i]>0?-1:1;
  }
 }
 nearby(a,a.map((v,i)=>v+delta[i]*t),r*2,({planes})=>{
  let enter=0,exit=t,face=null;
  for(const p of planes){
   const start=planeDistance(p,a)-r,d=dot(p,delta);
   if(Math.abs(d)<1e-8){
    if(start>=0)return false;
    continue;
   }
   const at=-start/d;
   if(d<0&&at>=enter){enter=at;face=p;}
   if(d>0)exit=Math.min(exit,at);
   if(enter>=exit)return false;
  }
  t=enter;normal=face;
  return t===0;
 });
 return {t,normal};
}
export function jungleWallHit(a,b,r=0){return trace(a,b,r).t;}

export function jungleAltitude(p,r){
 return [JUNGLE_FLOOR+r,JUNGLE_CEILING-r].map(y=>p[1]+(y-p[1])*jungleWallHit(p,[p[0],y,p[2]],r));
}

export function jungleZone([x,y,z]){
 const relZ=Math.abs(z-TEMPLE_Z);
 if(y>154&&y<199&&Math.abs(x)<28&&relZ<45)return 'Santuario sommitale';
 if(y<-10&&relZ<158&&Math.abs(x)<169){
  if(relZ<54&&Math.abs(x)<66)return 'Camera del Sole';
  if(Math.abs(x)<26||relZ<26)return 'Gallerie del tempio';
 }
 if(x>-375&&x<-120&&Math.abs(z-502)<52&&y<82)return 'Arco delle radici';
 if(x>150&&x<467&&Math.abs(z-268)<42&&y<83)return 'Ponte delle arcate';
 if(y>265)return 'Sopra la chioma';
 return 'Selva del Sole';
}

export function moveJungle(pos,vel,dt,r){
 let p=pos,v=vel,remaining=dt,hit=false;
 for(let i=0;i<4&&remaining>0;i++){
  const end=p.map((x,j)=>x+v[j]*remaining);
  const {t,normal}=trace(p,end,r);
  if(t===1)return {pos:end,vel:v,hit};
  hit=true;
  p=p.map((x,j)=>x+(end[j]-x)*Math.max(0,t-.0001));
  if(!normal)return {pos:p,vel:[0,0,0],hit};
  const inward=Math.min(0,dot(v,normal));
  v=v.map((x,j)=>x-inward*normal[j]);
  remaining*=1-t;
 }
 return {pos:p,vel:v,hit};
}

const starts=[
 [[0,47,535],[0,20,-170]],[[103,104,475],[0,80,-190]],[[-95,137,414],[0,90,-230]],
 [[407,204,710],[0,95,-160]],[[-485,185,474],[-50,85,-180]],[[102,343,-598],[0,174,-220]],
 [[472,268,-484],[150,180,120]],[[-725,293,-294],[0,120,-174]],[[661,143,265],[227,85,185]],
 [[-85,15,-524],[0,28,-170]],[[224,236,99],[30,186,-230]],[[-520,112,-731],[-100,92,-230]],
];
export const JUNGLE_SPAWN_COUNT=starts.length;
export function jungleSpawn(slot){
 const [pos,goal]=starts[slot%starts.length];
 const [dx,dy,dz]=sub(goal,pos);
 return {pos:[...pos],yaw:Math.atan2(dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))};
}
const route=[
 [0,-38,-427],[0,-38,TEMPLE_Z],[0,-38,-19],[-195,-38,TEMPLE_Z],[196,-38,TEMPLE_Z],
 [0,175,-342],[0,175,-113],[-256,11,571],[-256,11,430],[271,-29,316],[271,-29,215],
];
export function jungleWaypoint(a,b,r){
 const clear=p=>jungleClear(p,r)&&jungleWallHit(a,p,r)>=1;
 if(clear(b))return b;
 const candidates=[...route];
 for(const step of [81,182]){
  candidates.push([a[0],a[1]+step,a[2]],[a[0],a[1]-step,a[2]]);
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   candidates.push([a[0]+step*Math.cos(angle),a[1],a[2]+step*Math.sin(angle)]);
  }
 }
 let best=a,cost=Infinity;
 for(const p of candidates){
  const score=Math.hypot(...sub(p,b))+.12*Math.hypot(...sub(p,a));
  if(score<cost&&clear(p)){best=p;cost=score;}
 }
 return best;
}
