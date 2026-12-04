// Permanent exterior geometry. Shared by the native WebGL and Canvas scenes.
// Independent RNG streams ensure existing playable assets never move.
import {scenicRing,SCENIC_PROFILES} from './scenic-world.js?v=1';
const tau=Math.PI*2;
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const tint=(c,t)=>c.map(v=>Math.min(1,v*t));
const point=(x,y,z)=>[x,y,z];
function box(out,x,y,z,w,h,d,color,material){
 const p=(a,b,c)=>point(x+a*w,y+b*h,z+c*d);
 for(const face of [[p(-1,0,1),p(1,0,1),p(1,1,1),p(-1,1,1)],[p(1,0,-1),p(-1,0,-1),p(-1,1,-1),p(1,1,-1)],
 [p(1,0,1),p(1,0,-1),p(1,1,-1),p(1,1,1)],[p(-1,0,-1),p(-1,0,1),p(-1,1,1),p(-1,1,-1)],
 [p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1)]])out.push({points:face,color,material});
}
function cone(out,x,y,z,r,h,color,material,phase=0,sides=7){
 const p=i=>[x+Math.cos(i*tau/sides+phase)*r,y,z+Math.sin(i*tau/sides+phase)*r];
 for(let i=0;i<sides;i++)out.push({points:[p(i),[x,y+h,z],p(i+1)],color:tint(color,.89+.12*Math.sin(i*2.7+phase)),material});
}
function hill(out,x,y,z,w,d,h,phase,color,material,sides=16){
 const rings=[0,.30,.64,.86].map(t=>Array.from({length:sides},(_,i)=>{
  const a=i*tau/sides,rad=(1-t*.88)*(.91+.09*Math.sin(a*3+phase)+.055*Math.cos(a*5-phase));
  return [x+Math.cos(a)*w*rad+t*w*.10,y+h*t*(.94+.06*Math.sin(a*4+phase)),z+Math.sin(a)*d*rad];
 }));
 for(let k=0;k<rings.length;k++)for(let i=0;i<sides;i++){
  const j=(i+1)%sides,a=rings[k],b=rings[k+1],top=[x+w*.1,y+h,z];
  out.push({points:b?[a[i],b[i],b[j],a[j]]:[a[i],top,a[j]],color:tint(color,.85+.14*Math.sin(i*1.7+phase)+.08*k),material});
 }
 return rings;
}
export function cityExterior(floor){
 const r=rng(SCENIC_PROFILES.city.seed),out=[];
 for(const item of scenicRing({seed:SCENIC_PROFILES.city.seed,count:84,inner:4190,outer:4640,minY:floor,maxY:floor})){
  const [x,y,z]=item.position,w=45+r()*52,d=45+r()*45,h=350+r()*620;
  out.push({x,y,z,w,d,h,style:item.id%3,seed:item.id+900,spire:item.id%5===0,light:item.id%3===0});
 }
 return out;
}
export function arcticRidgeHeight(side,belt,t,z){
   const end=Math.pow(Math.max(0,Math.cos(z/4400*Math.PI*.5)),.8);
   const env=Math.pow(Math.max(0,Math.sin(t*Math.PI)),1.15);
   const p=.47+.12*Math.sin(z*.0023+side)+.065*Math.cos(z*.0051+belt);
   const ridge=Math.exp(-((t-p)**2)/.025);
   const peaks=.62+.18*Math.sin(z*.0047+side*2+belt)+.13*Math.cos(z*.0091+side)+.07*Math.sin(z*.0173);
   const gullies=.05*Math.sin(z*.039+t*12)+.035*Math.cos(z*.027-t*17);
   return -18+end*env*(130+ridge*((belt?440:310)+(belt?260:180)*peaks)+gullies*400);
  }
 // Interpolate the actual 16 x 80 triangulated surface (same diagonal as mesh).
export function arcticBankSurface(x,z){
 const t=(Math.abs(x)-2050)/1610*16,q=(z+4400)/110;
 if(t<0||t>16||q<0||q>80)return null;
 const i=Math.min(15,Math.floor(t)),j=Math.min(79,Math.floor(q)),u=t-i,v=q-j,side=x<0?-1:1;
 const H=(a,b)=>arcticRidgeHeight(side,0,a/16,-4400+b*110);
 const a=H(i,j),b=H(i+1,j),c=H(i+1,j+1),d=H(i,j+1);
 return u+v<=1?a+(b-a)*u+(d-a)*v:c+(d-c)*(1-u)+(b-c)*(1-v);
}
// Broad continuous ridges on both fjord banks. No single apex or radial cones.
export function arcticExterior(){
 const out=[],random=rng(SCENIC_PROFILES.arctic.seed),rows=16,cols=80;
 for(const side of [-1,1])for(const belt of [0,1]){
  const inner=belt?3590:2050,outer=belt?5030:3660;
  const height=(t,z)=>arcticRidgeHeight(side,belt,t,z);
  const grid=Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>{
   const t=i/rows,z=-4400+8800*j/cols;
   return [side*(inner+(outer-inner)*t),height(t,z),z];
  }));
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
   const shade=.93+.07*Math.sin(j*.37+i*.72);
   for(const p of [[a,d,b],[b,d,c]])out.push({points:side>0?p:p.slice().reverse(),color:[.69,.79,.86].map(v=>v*shade),material:22});
  }
  // Permanent, irregular woodland on the lower slopes, rather than a sparse
  // row of isolated conical silhouettes. Native geometry and fixed seed.
  if(!belt)for(let row=0;row<8;row++)for(let j=0;j<68;j++){
   const x=side*(2185+row*105+(random()-.5)*82);
   const z=-3750+j*110+(random()-.5)*91;
   const density=.62+.24*Math.sin(z*.004+side+row*.53);
   if(random()>density)continue;
   const y=arcticBankSurface(x,z),h=13+random()*18,phase=random()*tau;
   if(y===null||y<8||y>340)continue;
   const tone=[.17,.30,.30];
   // Dark exposed lower branches, snow-laden middle and upper tiers.
   for(let k=0;k<3;k++)cone(out,x,y-1+k*h*.25,z,h*(.26-k*.058),h*.51,tint(tone,.92+k*.26),24,phase+k*.28,6);
  }
 }
 return out;
}
// A compact tropical tree: three trunk sides, five crown sides and five
// roof triangles. No textures, collision objects or camera-dependent LOD.
function distantJungleTree(out,x,y,z,h,r,phase,green){
 const trunk=h*.61,root=r*.095,lean=r*.10;
 const base=i=>[x+Math.cos(phase+i*tau/3)*root,y,z+Math.sin(phase+i*tau/3)*root];
 const tip=i=>[x+lean+Math.cos(phase+i*tau/3)*root*.56,y+trunk,z+Math.sin(phase+i*tau/3)*root*.56];
 for(let i=0;i<3;i++)out.push({points:[base(i),tip(i),tip(i+1),base(i+1)],color:[.24,.24,.14],material:2});
 const ring=(i,upper)=>{
  const a=phase+i*tau/5,k=1+.13*Math.sin(i*2.7+phase);
  return [x+lean+Math.cos(a)*r*k*(upper?.70:1),y+h*(upper?.91:.58)+Math.sin(a*2+phase)*h*.035,z+Math.sin(a)*r*k*(upper?.70:1)];
 };
 const top=[x+lean+r*.14,y+h,z-r*.07];
 for(let i=0;i<5;i++){
  const color=tint(green,.91+.11*Math.sin(i*2.4+phase));
  out.push({points:[ring(i,false),ring(i,true),ring(i+1,true),ring(i+1,false)],color,material:3});
  out.push({points:[ring(i,true),top,ring(i+1,true)],color:tint(color,1.08),material:3});
 }
}
export function jungleHorizon(floor){
 const out=[],seed=SCENIC_PROFILES.jungle.seed;
 const random=rng(seed+341),candidates=[];
 // A jittered world-space grid fills the gap from the real forest to the
 // distant hills. The entire tree bound stays outside the playable square
 // and the extended river remains visible. More density near the valley.
 for(let ix=-22;ix<=22;ix++)for(let iz=-22;iz<=22;iz++){
  const x=ix*125+(random()-.5)*95,z=iz*125+(random()-.5)*95;
  const edge=Math.max(Math.abs(x),Math.abs(z));
  const river=310+49*Math.sin((z-268)*.0063)+32*Math.sin((z-268)*.0031);
  const density=edge<2050?.87:.50;
  if(edge<1300||edge>2820||Math.abs(x-river)<126||random()>density)continue;
  const h=46+random()*77,r=20+random()*30,phase=random()*tau;
  const green=[.085+random()*.10,.29+random()*.16,.085+random()*.085];
  candidates.push({x,z,h,r,phase,green,priority:random()+(edge<2050?.55:0)});
 }
 // Bounded geometry, with coverage spread in all four directions.
 candidates.sort((a,b)=>b.priority-a.priority);
 for(const {x,z,h,r,phase,green} of candidates.slice(0,900))distantJungleTree(out,x,floor,z,h,r,phase,green);
 return out.concat(jungleRidges(floor));
}
// Continuous forested limestone relief, rather than stacked conical peaks.
// A fixed annular mesh, with a closed angular seam and smooth vertex normals.
export function jungleRidges(floor){
 const angular=144,radial=14,inner=2700,outer=4750,out=[];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const wave=(a,k,p)=>Math.sin(k*a+p);
 const height=(a,t)=>{
  const envelope=Math.pow(Math.max(0,Math.sin(Math.PI*t)),1.12);
  const crest=.48+.11*wave(a,3,.9)+.065*wave(a,7,2.1);
  const shoulder=.27+.055*wave(a,5,1.3);
  const main=Math.exp(-((t-crest)**2)/.024);
  const lower=Math.exp(-((t-shoulder)**2)/.018);
  const peaks=.62+.18*wave(a,9,.7)+.13*wave(a,17,1.9)+.07*wave(a,29,3.1);
  const ribs=wave(a,38,t*13+1.4)*.045+wave(a,53,-t*17)*.025;
  return floor-24+envelope*clamp(170+main*(220+220*peaks)+lower*95+530*ribs,0,610);
 };
 const sample=(a,t)=>{const radius=inner+(outer-inner)*t;return [Math.cos(a)*radius,height(a,t),Math.sin(a)*radius];};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const grid=Array.from({length:radial+1},(_,j)=>Array.from({length:angular},(_,i)=>{
  const a=i*tau/angular,t=j/radial,p=sample(a,t);
  const tangent=sub(sample(a+.001,t),sample(a-.001,t)),slope=sub(sample(a,Math.min(1,t+.001)),sample(a,Math.max(0,t-.001)));
  const n=cross(tangent,slope),len=Math.hypot(...n);
  return {p,n:n.map(v=>v/len)};
 }));
 for(let j=0;j<radial;j++)for(let i=0;i<angular;i++){
  const k=(i+1)%angular,a=grid[j][i],b=grid[j][k],c=grid[j+1][k],d=grid[j+1][i];
  const color=[.16,.29,.145].map((v,k)=>v*(.94+.08*Math.sin(i*.39+j*.82+k*.4)));
  for(const vs of [[a,b,c],[a,c,d]])out.push({points:vs.map(v=>v.p),normals:vs.map(v=>v.n),color,material:4});
 }
 return out;
}

export function jungleExterior(floor){
 const out=[],r=rng(SCENIC_PROFILES.jungle.seed+31);
 // Clusters on permanent forested hills, beyond even the corner of the arena.
 for(const item of scenicRing({seed:SCENIC_PROFILES.jungle.seed+31,count:62,inner:2600,outer:5450,minY:floor,maxY:floor})){
  const [x,y,z]=item.position,w=135+r()*125,d=125+r()*130,h=35+r()*115;
  const rings=hill(out,x,y,z,w,d,h,item.yaw,[.18,.32,.16],4,12);
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<12;i+=2){
   const [px,py,pz]=rings[j][i],c=18+r()*22;
   hill(out,px,py-5,pz,c,c*.85,c*.95,item.yaw+i,[.17+r()*.09,.36+r()*.12,.105],3,6);
  }
 }
 return out.concat(jungleHorizon(floor));
}
// Solid, opaque temple complexes replace the semi-transparent architecture
// strip. Model geometry is outside gameplay and has no collision registration.
export function egyptScenicTemples(floor,nile,nileHalf){
 const out=[];
 const locations=[[3000,1750],[-1800,3000],[-3000,-1750],[1800,-3000]];
 for(let k=0;k<locations.length;k++){
  const [x,z]=locations[k],yaw=Math.atan2(-x,-z),cs=Math.cos(yaw),sn=Math.sin(yaw);
  const local=[],s=1+k*.11,col=[.76,.61,.41],shade=[.67,.51,.32];
  const block=(px,y,pz,w,h,d,c=col)=>box(local,px,y,pz,w,h,d,c,2);
  // Platforms, two rows of tapered shafts, plinths, capitals, lintels and pylons.
  block(0,0,0,180,9,79,shade);block(0,9,0,174,7,74);
  for(const row of [-40,40])for(let i=0;i<8;i++){
   const px=(i-3.5)*43,pz=row,H=83+(i%3)*7;
   block(px,16,pz,14,9,14);
   const rings=[[25,11],[32,9],[H+10,8],[H+15,13],[H+22,15]];
   for(let j=0;j<rings.length-1;j++)for(let m=0;m<14;m++){
    const p=(ring,n)=>{const [y,r]=ring,a=n*tau/14;return [px+Math.cos(a)*r,y,pz+Math.sin(a)*r];};
    local.push({points:[p(rings[j],m),p(rings[j+1],m),p(rings[j+1],m+1),p(rings[j],m+1)],color:col,material:3});
   }
   block(px,H+22,pz,15,7,15,col);
  }
  for(const row of [-40,40]){
   block(-86,119,row,80,11,15,shade);block(87,119,row,79,11,15,shade);
   block(0,130,row,170,7,17,col);
  }
  for(const side of [-1,1]){
   block(side*119,16,-66,40,86,23,shade);
   block(side*119,102,-66,44,12,25,col);
  }
  const transform=([px,py,pz])=>[x+s*(px*cs+pz*sn),floor+py*s,z+s*(-px*sn+pz*cs)];
  // Entire complex clears the river and the playable square.
  if(Math.abs(x-nile(z))<nileHalf(z)+400)continue;
  for(const face of local)out.push({...face,points:face.points.map(transform)});
 }
 return out;
}

export function egyptExterior(floor,nile,nileHalf){
 const out=[],r=rng(SCENIC_PROFILES.egypt.seed+73);
 // Settlements along both banks outside the arena; no overlap with the river.
 for(const sign of [-1,1])for(let i=0;i<4;i++){
  const z=sign*(2520+i*690),side=i%2===0?1:-1,x=nile(z)+side*(nileHalf(z)+210);
  for(let j=0;j<12;j++){
   const pz=z+(j%4-1.5)*42,px=x+side*(Math.floor(j/4)*51+r()*8);
   const h=12+r()*16,w=13+r()*6,d=12+r()*7;
   box(out,px,floor,pz,w,h,d,[.72,.59,.42],2);
   box(out,px,floor+h,pz,w+1,2.4,d+1,[.78,.65,.46],2);
   if(j%4===0)box(out,px,floor+h+2.4,pz,w*.48,7,d*.55,[.69,.55,.39],2);
  }
  // A remote small temple with two pylons and a shaded entrance.
  box(out,x+side*205,floor,z,38,33,24,[.76,.66,.48],2);
  for(const dz of [-31,31])box(out,x+side*205,floor,z+dz,26,48,13,[.78,.68,.50],2);
 }
 out.push(...egyptScenicTemples(floor,nile,nileHalf));
 // Independent distant dunes, outside the playable square and away from the Nile.
 for(const item of scenicRing({seed:SCENIC_PROFILES.egypt.seed+73,count:26,inner:3900,outer:5350,minY:floor,maxY:floor})){
  const [x,y,z]=item.position,w=150+r()*130;
  if(Math.abs(x-nile(z))<nileHalf(z)+w+130)continue;
  hill(out,x,y,z,w,w*.64,52+r()*110,item.yaw,[.86,.68,.44],8,14);
 }
 return out;
}
