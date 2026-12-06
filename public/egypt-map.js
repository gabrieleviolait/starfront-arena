// Sun of Khemet: deterministic scenery and authoritative convex collision solids.
export const EGYPT_EXTENT=1800,EGYPT_FLOOR=-76,EGYPT_CEILING=680;
export const GREAT_PYRAMID={x:-570,z:-390,half:312};
export const EGYPT_SOLIDS=[],EGYPT_PALMS=[],EGYPT_ROUTES=[],EGYPT_LANDMARKS=[];
export const nile=z=>900+78*Math.sin(z*.0028)+39*Math.sin(z*.0061);
export const nileHalf=z=>145+19*Math.sin(z*.004);
export function egyptRandom(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
const random=egyptRandom(6026),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dist=(a,b)=>Math.hypot(...sub(a,b));
const cells=new Map(),cell=160,key=(x,z)=>x+','+z;
// Additional architectural detail must not reshuffle the existing random scenery.
const detailRandom=egyptRandom(606060),guardianRandom=egyptRandom(6151040);let fineCourse=false,guardianBuilding=false;
export const EGYPT_PYRAMIDS=[],NILE_BRIDGE_RAMP_LENGTH=325;
export const nileBridgeRampHeight=t=>65*Math.max(0,Math.min(1,t));
function solid(faces,style){
 const points=faces.flat(),center=[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
 const min=[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...points.map(p=>p[i])));
 const surfaces=faces.map(points=>{
  let p=points,n=cross(sub(p[1],p[0]),sub(p[2],p[0])),l=Math.hypot(...n);
  n=n.map(v=>v/l);
  if(dot(n,sub(p[0],center))<0){n=n.map(v=>-v);p=[...p].reverse();}
  return {points:p,normal:n};
 });
 const obj={min,max,faces:surfaces,planes:surfaces.map(({points,normal:n})=>[...n,dot(n,points[0])]),style,seed:(guardianBuilding?guardianRandom:fineCourse?detailRandom:random)()};
 EGYPT_SOLIDS.push(obj);
 for(let x=Math.floor(min[0]/cell);x<=Math.floor(max[0]/cell);x++)for(let z=Math.floor(min[2]/cell);z<=Math.floor(max[2]/cell);z++){
  const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(obj);
 }
 return obj;
}
function rings(a,b,style){
 const faces=[a,b];for(let i=0;i<a.length;i++){const j=(i+1)%a.length;faces.push([a[i],a[j],b[j],b[i]]);}
 return solid(faces,style);
}
function box(x0,x1,y0,y1,z0,z1,style='stone'){
 const ring=y=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]];
 return rings(ring(y0),ring(y1),style);
}
function taper(x,z,y0,y1,w,d,scale,style='stone',sides=4,dx=0,dz=0){
 const ring=(y,s,xx,zz)=>sides===4?[[xx-w*s,y,zz-d*s],[xx+w*s,y,zz-d*s],[xx+w*s,y,zz+d*s],[xx-w*s,y,zz+d*s]]:Array.from({length:sides},(_,i)=>[xx+w*s*Math.cos(i*2*Math.PI/sides),y,zz+d*s*Math.sin(i*2*Math.PI/sides)]);
 return rings(ring(y0,1,x,z),ring(y1,scale,x+dx,z+dz),style);
}
const F=EGYPT_FLOOR,G=GREAT_PYRAMID;
function landmark(name,x,z,w,d){EGYPT_LANDMARKS.push({name,x,z,w,d});}
landmark('Grande piramide',G.x,G.z,624,624);
// Subtract real rectangular galleries from each course. The 72-unit
// corridors and 176-unit central hall stay open; no decorative black portals.
function carvedCourse(h,y0,y1,upper){
 const cuts=[-h,-88,-36,36,88,h];
 for(let i=0;i<cuts.length-1;i++)for(let j=0;j<cuts.length-1;j++){
  const x=(cuts[i]+cuts[i+1])/2,z=(cuts[j]+cuts[j+1])/2;
  const hall=Math.abs(x)<88&&Math.abs(z)<88;
  const open=hall||Math.abs(x)<36||(!upper&&Math.abs(z)<36);
  if(!open)box(G.x+cuts[i],G.x+cuts[i+1],y0,y1,G.z+cuts[j],G.z+cuts[j+1],'pyramid');
 }
}
// Every course is an authoritative solid with a horizontal tread and
// vertical riser. Keep the original internal cross-shaped voids, including
// the exact 130-unit transition between lower and upper galleries.
const greatCourses=[];
EGYPT_PYRAMIDS.push({x:G.x,z:G.z,half:G.half,courses:greatCourses});
for(let i=0;i<8;i++)for(let j=0;j<5;j++){
 const h=G.half-(i+j/5)*22,y0=F+(i+j/5)*26,y1=F+(i+(j+1)/5)*26;
 fineCourse=j!==0;
 carvedCourse(h,y0,y1,i>=5);
 greatCourses.push({half:h,y0,y1});
}
fineCourse=false;
// Upper gallery floor leaves the central vertical hall open. Ships fly
// between levels; no solid steep wedge protrudes into the lower gallery.
for(const s of [-1,1]){
 const z0=G.z+s*88,z1=G.z+s*202;
 box(G.x-36,G.x+36,F+130,F+134,Math.min(z0,z1),Math.max(z0,z1),'limestone');
}
// Preserve the original scenery RNG sequence after removing the old wedge.
random();
let h=G.half-8*22;
for(let i=0;i<5;i++)for(let j=0;j<6;j++){
 const w=h-(i+j/6)*25,y0=F+208+(i+j/6)*29,y1=F+208+(i+(j+1)/6)*29;
 fineCourse=j!==0;
 box(G.x-w,G.x+w,y0,y1,G.z-w,G.z+w,'pyramid');
 greatCourses.push({half:w,y0,y1});
}
fineCourse=false;
taper(G.x,G.z,F+353,F+365,11,11,.10,'limestone');
for(const [x,z] of [[-1200,-660],[-990,480]]){
 landmark('Piramide minore',x,z,340,340);
 const courses=[];
 EGYPT_PYRAMIDS.push({x,z,half:170,courses});
 for(let i=0;i<8;i++)for(let j=0;j<5;j++){
  const w=170-(i+j/5)*20,y0=F+(i+j/5)*23,y1=F+(i+(j+1)/5)*23;
  fineCourse=j!==0;
  box(x-w,x+w,y0,y1,z-w,z+w,'pyramid');courses.push({half:w,y0,y1});
 }
 fineCourse=false;
 // A surviving pale casing cap, rather than a giant gold ornament.
 taper(x,z,F+184,F+200,10,10,.08,'limestone');
}
// Solid monumental entrance jambs, layered lintels and cornices. The
// lower passages retain 72 units of width and at least 88 of headroom.
fineCourse=true;
for(const axis of [0,2])for(const side of [-1,1]){
 const local=(u0,u1,v0,v1,y0,y1,style)=>{
  const a=side>0?v0:-v1,b=side>0?v1:-v0;
  return axis===2?box(G.x+u0,G.x+u1,F+y0,F+y1,G.z+a,G.z+b,style):
   box(G.x+a,G.x+b,F+y0,F+y1,G.z+u0,G.z+u1,style);
 };
 for(const s of [-1,1]){
  const a=s>0?36:-64,b=s>0?64:-36;
  local(a,b,280,326,0,9,'limestone');
  local(s>0?39:-60,s>0?60:-39,269,321,9,92,'temple');
  local(a,b,263,326,82,92,'limestone');
 }
 local(-64,64,263,325,92,104,'limestone');
 local(-70,70,260,329,104,111,'temple');
 local(-67,67,259,326,111,115,'limestone');
}
fineCourse=false;
// Two sloped ceremonial ramps outside the entrances. Convex wedge meshes
// match their collision planes. They leave the open flight corridors unobstructed.
for(const s of [-1,1]){
 const z0=G.z+s*320,z1=G.z+s*445;
 const x=G.x+65,lo=Math.min(z0,z1),hi=Math.max(z0,z1);
 const yA=s>0?F+13:F+1,yB=s>0?F+1:F+13;
 solid([[[x-15,F,lo],[x+15,F,lo],[x+15,F,hi],[x-15,F,hi]],[[x-15,yA,lo],[x+15,yA,lo],[x+15,yB,hi],[x-15,yB,hi]],[[x-15,F,lo],[x-15,F,hi],[x-15,yB,hi],[x-15,yA,lo]],[[x+15,F,lo],[x+15,yA,lo],[x+15,yB,hi],[x+15,F,hi]],[[x-15,F,lo],[x-15,yA,lo],[x+15,yA,lo],[x+15,F,lo]],[[x-15,F,hi],[x+15,F,hi],[x+15,yB,hi],[x-15,yB,hi]]],'limestone');
}
// Monolithic column drums and capitals with a genuinely open hypostyle hall.
const T={x:170,z:470};landmark('Tempio di Ra',T.x,T.z,460,480);
function column(x,z,height=100,r=11){
 taper(x,z,F,F+7,r*1.5,r*1.5,.92,'limestone',12);
 taper(x,z,F+7,F+height-13,r,r,.86,'column',12);
 taper(x,z,F+height-13,F+height-4,r*.86,r*.86,1.58,'gold',12);
 box(x-r*1.45,x+r*1.45,F+height-4,F+height,z-r*1.45,z+r*1.45,'limestone');
}
for(const x of [-176,-90,90,176])for(const z of [-152,-50,52,154])column(T.x+x,T.z+z,107,13);
for(const s of [-1,1]){
 // Twin battered pylons, open between them; a lintel above usable clearance.
 taper(T.x+s*149,T.z+237,F,F+143,72,29,.72,'temple');
 box(T.x-75,T.x+75,F+111,F+143,T.z+213,T.z+260,'temple');
 box(T.x+s*132-50,T.x+s*132+50,F+107,F+130,T.z-178,T.z+178,'limestone');
 for(const z of [-179,179])box(T.x+s*132-50,T.x+s*132+50,F+130,F+145,T.z+z-16,T.z+z+16,'gold');
}
// Inner sanctuary and two open side corridors.
box(T.x-215,T.x-197,F,F+67,T.z-206,T.z+193,'temple');
box(T.x+197,T.x+215,F,F+67,T.z-206,T.z+193,'temple');
for(const s of [-1,1])box(T.x+s*100-57,T.x+s*100+57,F,F+83,T.z-228,T.z-206,'temple');
box(T.x-55,T.x+55,F+69,F+83,T.z-228,T.z-206,'gold');
// Ancient alien guardian: original plinth and flight underpass, carved
// elongated mask, raised cheek ridges, mineral inlays and a swept crown.
const S={x:-160,z:1040};landmark('Guardiano del deserto',S.x,S.z,210,330);
for(const s of [-1,1]){
 taper(S.x+s*73,S.z,F,F+30,30,125,.86,'limestone');
 taper(S.x+s*56,S.z+113,F+30,F+49,24,57,.76,'limestone');
 taper(S.x+s*56,S.z+157,F,F+26,26,38,.85,'limestone');
}
box(S.x-96,S.x+96,F+30,F+49,S.z-142,S.z+143,'limestone');
taper(S.x,S.z-36,F+49,F+98,81,105,.72,'statue',12,0,-13);
taper(S.x,S.z+51,F+49,F+126,60,55,.66,'statue',12,0,9);
// Every new head segment is an actual convex solid. The independent stream
// leaves the original palm, pyramid and other architecture seeds untouched.
guardianBuilding=true;
const headLevels=[[120,.61,64],[137,.83,65],[156,1,63],[178,1.02,59],[197,.75,54],[211,.42,48],[216,.14,46]];
const guardianRing=([height,scale,z])=>Array.from({length:24},(_,i)=>{
 const a=i*2*Math.PI/24;return [S.x+48*scale*Math.cos(a),F+height,S.z+z+36*scale*Math.sin(a)];
});
for(let i=0;i<headLevels.length-1;i++)rings(guardianRing(headLevels[i]),guardianRing(headLevels[i+1]),'guardian');
// Front-facing planar relief panels follow the curvature of the sculpted
// head. Deep backs embed inside the skull; no floating rectangular parts.
function guardianPanel(side,outline,style,depth=12){
 const [a,b,c]=outline,dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
 const gx=((b[2]-a[2])*ey-(c[2]-a[2])*dy)/det,gy=(dx*(c[2]-a[2])-ex*(b[2]-a[2]))/det;
 const front=outline.map(([x,y])=>[S.x+side*x,F+y,S.z+a[2]+gx*(x-a[0])+gy*(y-a[1])]);
 rings(front,front.map(([x,y,z])=>[x,y,z-depth]),style);
}
for(const side of [-1,1]){
 // Oblique eye sockets with thick, weathered orbital rims.
 guardianPanel(side,[[7,157,99],[33,163,86],[39,174,83],[8,166,96]],'guardianInset',15);
 guardianPanel(side,[[10,160,100],[29,165,90.5],[32,170,89],[11,165,99.5]],'guardianInlay',13);
 guardianPanel(side,[[5,168,99],[39,177,82],[40,182,81.5],[7,174,98]],'guardian',15);
 // Long angular cheekbone and a carved jaw seam.
 guardianPanel(side,[[13,138,91],[32,147,84],[38,159,81],[22,151,87.5]],'guardian',15);
 // Swept temple ridges, narrower than the former headdress.
 taper(S.x+side*40,S.z+43,F+149,F+196,8,16,.48,'guardian',8,-side*5,-9);
}
// Central tapered facial keel instead of a human nose and mouth.
taper(S.x,S.z+92,F+141,F+178,8.5,9,.42,'guardian',8,0,-1);
taper(S.x,S.z+86,F+128,F+144,11,8,.50,'guardianInset',8,0,4);
guardianBuilding=false;
// Consume the same nine original head RNG draws before creating the bridges.
for(let i=0;i<9;i++)random();
// Nile bridges: real shallow segmental masonry arches and clear lower flight lanes.
for(const z of [-850,830]){
 const x=nile(z),w=nileHalf(z)+65;
 landmark('Ponte sul Nilo',x,z,w*2,64);
 box(x-w,x+w,F+55,F+65,z-29,z+29,'limestone');
 for(const s of [-1,1]){
  box(x+s*w-20,x+s*w+20,F,F+55,z-30,z+30,'temple');
  box(x+s*75-9,x+s*75+9,F,F+55,z-15,z+15,'column');
  box(x-w,x+w,F+65,F+69,z+s*27-2,z+s*27+2,'gold');
 }
 // Structural arch haunches occupy only the upper fifteen units of each
 // bay. Use the independent detail RNG so existing palms, scenery and
 // spawn locations do not move. The opening at F+25/F+28 remains clear.
 fineCourse=true;
 for(const [left,right] of [[x-w+20,x-84],[x-66,x+66],[x+84,x+w-20]]){
  const segments=12,under=t=>F+40+13.5*Math.sin(Math.PI*t);
  for(let i=0;i<segments;i++){
   const t=i/segments,u=(i+1)/segments,a=left+(right-left)*t,b=left+(right-left)*u;
   const side=zz=>[[a,under(t),zz],[b,under(u),zz],[b,F+55,zz],[a,F+55,zz]];
   rings(side(z-28.85),side(z+28.85),'bridgeArch');
  }
 }
 // Continuous 1:5 approach from the desert to the deck, with a solid
 // triangular cross-section and sloped masonry parapets on both edges.
 for(const side of [-1,1]){
  const inner=x+side*w,outer=inner+side*NILE_BRIDGE_RAMP_LENGTH;
  const section=zz=>[[outer,F,zz],[inner,F,zz],[inner,F+nileBridgeRampHeight(1),zz]];
  rings(section(z-29),section(z+29),'bridgeRamp');
  for(const edge of [-1,1]){
   const zz=z+edge*27;
   // Low parapet starts at ground and matches the existing deck coping.
   const wall=q=>[[outer,F,q],[inner,F+65,q],[inner,F+69,q],[outer,F+1,q]];
   rings(wall(zz-2),wall(zz+2),'bridgeParapet');
  }
 }
 fineCourse=false;
}
for(const [x,z] of [[-280,-790],[-280,-50],[80,760],[260,205],[600,950],[600,-955]]){
 const size=10+random()*5,height=105+random()*42;
 taper(x,z,F,F+9,size*1.65,size*1.65,.85,'limestone');
 taper(x,z,F+9,F+height,size,size,.65,'column');
 taper(x,z,F+height,F+height+17,size*.65,size*.65,.05,'gold');
}
// Palms and riverbank ruins. Trunks are actual obstacle geometry; fronds are
// decorative and sufficiently soft-looking not to obstruct narrow flight.
for(let i=0;i<78;i++){
 const z=-1620+random()*3240,s=i%2?1:-1,x=nile(z)+s*(nileHalf(z)+28+random()*84);
 if(Math.abs(z+850)<85||Math.abs(z-830)<85)continue;
 const height=29+random()*32,r=2.2+random()*1.8,bend=(random()-.5)*9;
 // Preserve the original realistic in-arena palms and their physical trunks.
 taper(x,z,F,F+height,r,r,.70,'palm',10,bend,0);
 EGYPT_PALMS.push({x:x+bend,y:F+height,z,size:height*.43,seed:random()});
}
for(let i=0;i<25;i++){
 const x=-1630+random()*650,z=-1570+random()*3100;
 if(EGYPT_LANDMARKS.some(p=>Math.abs(p.x-x)<p.w/2+155&&Math.abs(p.z-z)<p.d/2+155))continue;
 const w=60+random()*115,d=75+random()*135,h=9+random()*27;
 taper(x,z,F,F+h,w,d,.38,'dune',12,(random()-.5)*w*.28,0);
}
for(let i=0;i<30;i++){
 const x=1300+random()*365,z=-1600+random()*3200;
 if(Math.abs(z+850)<100||Math.abs(z-830)<100)continue;
 const w=12+random()*23,d=12+random()*30;
 taper(x,z,F,F+7+random()*25,w,d,.78,'limestone',4);
}
// Architectural collars and cornices are actual collision geometry.
fineCourse=true;
for(const x of [-176,-90,90,176])for(const z of [-152,-50,52,154]){
 const cx=T.x+x,cz=T.z+z,r=13;
 taper(cx,cz,F+8,F+12,r*1.12,r*1.12,.96,'limestone',16);
 for(const y of [26,54,80]){
  const rad=r*(1-.14*(y-7)/87)+.28;
  taper(cx,cz,F+y,F+y+1.6,rad,rad,.985,'limestone',16);
 }
 taper(cx,cz,F+88,F+94,r*.94,r*.94,1.10,'column',16);
 taper(cx,cz,F+94,F+99,r*1.04,r*1.04,1.30,'temple',16);
}
for(const side of [-1,1]){
 const cx=T.x+side*149,cz=T.z+237;
 box(cx-55,cx+55,F+139,F+146,cz-26,cz+26,'limestone');
 box(cx-61,cx+61,F+146,F+151,cz-30,cz+30,'temple');
 box(cx-57,cx+57,F+151,F+154,cz-27,cz+27,'limestone');
 // Preserve the original carved pedestal details and their collision.
 for(let toe=0;toe<3;toe++){
  const xx=S.x+side*56+(toe-1)*12;
  taper(xx,S.z+188,F+3,F+17,5.6,11,.75,'statue',8);
 }
 detailRandom(); // old brow seed, retained for deterministic later details
}
fineCourse=false;
const minWorld=[-EGYPT_EXTENT,F,-EGYPT_EXTENT],maxWorld=[EGYPT_EXTENT,EGYPT_CEILING,EGYPT_EXTENT];
function nearby(a,b,r,fn){
 const lo=a.map((v,i)=>Math.min(v,b[i])-r),hi=a.map((v,i)=>Math.max(v,b[i])+r),seen=new Set();
 for(let x=Math.floor(lo[0]/cell);x<=Math.floor(hi[0]/cell);x++)for(let z=Math.floor(lo[2]/cell);z<=Math.floor(hi[2]/cell);z++){
  for(const s of cells.get(key(x,z))||[]){
   if(seen.has(s)||s.max.some((v,i)=>v<lo[i])||s.min.some((v,i)=>v>hi[i]))continue;
   seen.add(s);if(fn(s))return true;
  }
 }
 return false;
}
const planeDistance=(p,v)=>dot(p.slice(0,3),v)-p[3];
export function egyptClear(p,r=0){
 return p.every((v,i)=>v>=minWorld[i]+r&&v<=maxWorld[i]-r)&&!nearby(p,p,r,s=>s.planes.every(q=>planeDistance(q,p)<r-1e-8));
}
function trace(a,b,r){
 const d=sub(b,a);let t=1,normal=null;
 for(let i=0;i<3;i++){
  if(Math.abs(d[i])<1e-9)continue;
  const at=((d[i]>0?maxWorld[i]-r:minWorld[i]+r)-a[i])/d[i];
  if(at>=0&&at<t){t=at;normal=[0,0,0];normal[i]=d[i]>0?-1:1;}
 }
 nearby(a,b,r,s=>{
  let enter=0,exit=t,face=null;
  for(const p of s.planes){
   const start=planeDistance(p,a)-r,v=dot(p.slice(0,3),d);
   if(Math.abs(v)<1e-9){if(start>=0)return false;continue;}
   const at=-start/v;
   if(v<0&&at>=enter){enter=at;face=p.slice(0,3);}
   if(v>0)exit=Math.min(exit,at);
   if(enter>=exit)return false;
  }
  t=enter;normal=face;return t===0;
 });
 return {t,normal};
}
export const egyptWallHit=(a,b,r=0)=>trace(a,b,r).t;
export const egyptAltitude=(p,r=0)=>[F+r,EGYPT_CEILING-r].map(y=>p[1]+(y-p[1])*egyptWallHit(p,[p[0],y,p[2]],r));
export function moveEgypt(pos,vel,dt,r){
 let p=[...pos],v=[...vel],remaining=dt,hit=false;
 for(let i=0;i<4&&remaining>1e-7;i++){
  const end=p.map((x,j)=>x+v[j]*remaining),{t,normal}=trace(p,end,r);
  if(t===1)return {pos:end,vel:v,hit};
  hit=true;p=p.map((x,j)=>x+(end[j]-x)*Math.max(0,t-.0001));
  if(!normal)return {pos:p,vel:[0,0,0],hit};
  const inward=Math.min(0,dot(v,normal));v=v.map((x,j)=>x-inward*normal[j]);remaining*=1-t;
 }
 return {pos:p,vel:v,hit};
}
export function egyptZone([x,y,z]){
 const a=Math.abs(x-G.x),b=Math.abs(z-G.z);
 if(a<88&&b<88&&y<F+208)return y>F+130?'Camera del Faraone':'Grande sala di Khemet';
 if(a<312&&b<312&&y<F+130&&(a<36||b<36))return 'Gallerie della piramide';
 if(a<202&&b<202&&a<36&&y<F+208)return 'Galleria superiore';
 if(Math.abs(x-T.x)<240&&Math.abs(z-T.z)<270)return 'Tempio di Ra';
 if(Math.abs(x-S.x)<135&&Math.abs(z-S.z)<210)return 'Guardiano del deserto';
 if(Math.abs(x-nile(z))<nileHalf(z)+45)return 'Nilo';
 if(y>410)return 'Cielo di Khemet';
 return 'Deserto di Khemet';
}
for(const y of [F+64,F+165]){
 EGYPT_ROUTES.push([G.x,y,G.z]);
 for(const s of [-1,1]){
  EGYPT_ROUTES.push([G.x,y,G.z+s*(y<F+130?350:230)]);
  if(y<F+130)EGYPT_ROUTES.push([G.x+s*350,y,G.z]);
 }
}
EGYPT_ROUTES.push([G.x,430,G.z],[G.x,90,G.z],[T.x,F+52,T.z],[T.x,F+52,T.z+310],[T.x,130,T.z],[S.x,F+15,S.z],[S.x,F+15,S.z+190]);
for(const z of [-850,830])for(const y of [F+28,F+95])EGYPT_ROUTES.push([nile(z),y,z+60],[nile(z)-250,y,z],[nile(z)+250,y,z]);
for(const x of [-1450,-1050,-100,480,1180,1480])for(const z of [-1250,0,1350])EGYPT_ROUTES.push([x,155,z],[x,410,z]);
const starts=[
 [[G.x,F+64,G.z+350],[G.x,F+64,G.z]],[[G.x-350,F+64,G.z],[G.x,F+64,G.z]],
 [[G.x,F+165,G.z-230],[G.x,F+165,G.z]],[[G.x,F+64,G.z-350],[G.x,F+64,G.z]],
 [[G.x+350,F+64,G.z],[G.x,F+64,G.z]],[[T.x,F+52,T.z+315],[T.x,F+52,T.z]],
 [[T.x,160,T.z-300],[T.x,130,T.z]],[[S.x,F+15,S.z+215],[S.x,F+15,S.z]],
 [[nile(-1050),80,-1050],[nile(-500),80,-500]],[[nile(1120),95,1120],[nile(500),95,500]],
 [[-1450,220,1100],[-1000,220,500]],[[1250,190,-1200],[500,190,-400]],
 [[G.x,460,G.z],[G.x+320,460,G.z]],[[450,210,-1100],[-150,210,-700]]
];
export const EGYPT_SPAWN_COUNT=starts.length;
export function egyptSpawn(i){
 const [p,q]=starts[((i%starts.length)+starts.length)%starts.length],d=sub(q,p);
 return {pos:[...p],yaw:Math.atan2(d[0],-d[2]),pitch:Math.atan2(d[1],Math.hypot(d[0],d[2]))};
}
let graph=null;
export function egyptWaypoint(a,b,r){
 const clear=(x,y)=>egyptClear(y,r)&&egyptWallHit(x,y,r)>=1;
 if(clear(a,b))return b;
 if(!graph){
  const nodes=EGYPT_ROUTES.filter(p=>egyptClear(p,9));
  graph={nodes,edges:nodes.map((p,i)=>nodes.map((q,j)=>i!==j&&egyptWallHit(p,q,9)>=1?j:-1).filter(j=>j>=0))};
 }
 const {nodes,edges}=graph,cost=nodes.map(p=>clear(a,p)?dist(a,p):Infinity),prev=nodes.map(()=>-1),seen=new Set();
 let goal=-1,best=Infinity;
 for(let k=0;k<nodes.length;k++){
  let i=-1;for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&(i<0||cost[j]<cost[i]))i=j;
  if(i<0||!Number.isFinite(cost[i]))break;seen.add(i);
  if(clear(nodes[i],b)&&cost[i]+dist(nodes[i],b)<best){goal=i;best=cost[i]+dist(nodes[i],b);}
  for(const j of edges[i]){const n=cost[i]+dist(nodes[i],nodes[j]);if(n<cost[j]){cost[j]=n;prev[j]=i;}}
 }
 if(goal>=0){while(prev[goal]>=0)goal=prev[goal];return nodes[goal];}
 const candidates=[...nodes];for(const d of [75,180]){candidates.push([a[0],a[1]+d,a[2]],[a[0],a[1]-d,a[2]]);for(let i=0;i<8;i++)candidates.push([a[0]+d*Math.cos(i*Math.PI/4),a[1],a[2]+d*Math.sin(i*Math.PI/4)]);}
 return candidates.filter(p=>dist(p,a)>12&&clear(a,p)).sort((p,q)=>dist(p,b)+.12*dist(p,a)-dist(q,b)-.12*dist(q,a))[0]||a;
}
