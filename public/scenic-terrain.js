import {egyptOasisClear,egyptRemoteVegetation} from './egypt-oases.js?v=1';
// Permanent exterior geometry. Shared by the native WebGL and Canvas scenes.
// Independent RNG streams ensure existing playable assets never move.
import {scenicRing,SCENIC_PROFILES} from './scenic-world.js?v=1';
import {jungleCaveInterior,jungleCaveMouth} from './jungle-cave.js?v=1';
import {waterfallRidgeProfile,jungleWaterfallFaces,waterfallSceneryClear} from './jungle-waterfall.js?v=jungle-water5';
import {egyptDryFootprint,egyptDryX} from './egypt-dry-banks.js?v=2';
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
// Two staggered bands of low-cost permanent towers bridge the existing
// geometry and the panoramic backdrop. Independent RNG, no collision changes.
export function cityConnectionTowers(floor){
 const random=rng(SCENIC_PROFILES.city.seed+1457),out=[];
 for(const [row,count,radius] of [[0,72,4970],[1,80,5680]])for(let i=0;i<count;i++){
  const angle=(i+.5*row+(random()-.5)*.24)*tau/count;
  const r=radius+(random()-.5)*180;
  const w=91+random()*68,d=68+random()*49;
  const h=(row?130:170)+random()*(row?210:290);
  out.push({x:Math.cos(angle)*r,y:floor,z:Math.sin(angle)*r,w,d,h,style:(i+row)%3,seed:1400+row*100+i,burning:row===0&&i%9===4});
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
 const q=(z+4400)/110;if(q<0||q>80)return null;
 const j=Math.min(79,Math.floor(q)),v=q-j,side=x<0?-1:1,values=[];
 for(const [belt,inner,outer] of [[0,2050,3660],[1,3590,5030]]){
  const t=(Math.abs(x)-inner)/(outer-inner)*16;if(t<0||t>16)continue;
  const i=Math.min(15,Math.floor(t)),u=t-i;
  const H=(a,b)=>arcticRidgeHeight(side,belt,a/16,-4400+b*110);
  const a=H(i,j),b=H(i+1,j),c=H(i+1,j+1),d=H(i,j+1);
  values.push(u+v<=1?a+(b-a)*u+(d-a)*v:c+(d-c)*(1-u)+(b-c)*(1-v));
 }
 return values.length?Math.max(...values):null;
}
export function arcticRemoteTreeLayout(){
 const random=rng(SCENIC_PROFILES.arctic.seed+97),out=[];
 for(const side of [-1,1])for(let row=0;row<20;row++)for(let j=0;j<76;j++){
  const x=side*(2200+row*130+(random()-.5)*126),z=-4125+j*110+(random()-.5)*106,y=arcticBankSurface(x,z);
  if(y===null||y<12||y>380)continue;
  const grove=.50+.24*Math.sin(z*.004+x*.007)+.21*Math.cos(x*.016-z*.009);
  if(random()>(.22+.42*grove)*(y>245?.65:1))continue;
  const h=13+random()*18,phase=random()*tau;
  out.push({x,y,z,h,phase,priority:random()});
 }
 return out.sort((a,b)=>a.priority-b.priority).slice(0,1050).map(({priority,...p})=>p);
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
 }
 for(const {x,y,z,h,phase} of arcticRemoteTreeLayout()){
  const tone=[.17,.30,.30];
  for(let k=0;k<3;k++)cone(out,x,y-1+k*h*.25,z,h*(.26-k*.058),h*.51,tint(tone,.92+k*.26),24,phase+k*.28,6);
 }

 return out;
}
// A compact tropical tree: three trunk sides, five crown sides and five
// roof triangles. No textures, collision objects or camera-dependent LOD.
// Tapered branches, flattened multi-lobe crowns and the arena foliage palette.
function distantJungleTree(out,x,y,z,h,r,phase,green){
 const lean=Math.sin(phase)*r*.16,root=r*.14,wood=[.30,.234,.14];
 const fork=[x+lean,y+h*.61,z+r*.08],top=[x+lean*.9,y+h*.88,z];
 function limb(a,b,r0,r1){
  const A=i=>[a[0]+Math.cos(phase+i*tau/3)*r0,a[1],a[2]+Math.sin(phase+i*tau/3)*r0];
  const B=i=>[b[0]+Math.cos(phase+i*tau/3)*r1,b[1],b[2]+Math.sin(phase+i*tau/3)*r1];
  for(let i=0;i<3;i++)out.push({points:[A(i),B(i),B(i+1),A(i+1)],color:wood,material:2});
 }
 limb([x,y,z],top,root,root*.30);
 function crown(p,rx,ry,rz,a){
  const ring=i=>{const ang=a+i*tau/5,k=.9+.13*Math.sin(i*3.1+a);return [p[0]+rx*Math.cos(ang)*k,p[1]+ry*.10*Math.sin(i*2.8+a),p[2]+rz*Math.sin(ang)*k];};
  const hi=[p[0]+rx*.14,p[1]+ry,p[2]],lo=[p[0],p[1]-ry*.55,p[2]];
  for(let i=0;i<5;i++){
   const c=tint(green,.91+.09*Math.sin(i*2.4+a));
   out.push({points:[ring(i),hi,ring(i+1)],color:c,material:3});
   out.push({points:[ring(i+1),lo,ring(i)],color:tint(c,.79),material:3});
  }
 }
 crown(top,r*.74,r*.32,r*.70,phase);
 for(let i=0;i<2;i++){
  const a=phase+i*Math.PI*.86,end=[x+Math.cos(a)*r*.79,y+h*(.73+i*.07),z+Math.sin(a)*r*.79];
  limb(fork,end,root*.42,root*.12);
  crown(end,r*.65,r*.27,r*.58,a);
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
  if(edge<1340||edge>2820||Math.abs(x-river)<184||random()>density)continue;
  const h=96+random()*103,r=33+random()*32,phase=random()*tau;
  const green=[[.13,.30,.105],[.18,.38,.12],[.29,.43,.115],[.105,.32,.19],[.32,.46,.17]][Math.min(4,Math.floor(random()*5))];random();random();
  candidates.push({x,z,h,r,phase,green,priority:random()+(edge<2050?.55:0)});
 }
 // Bounded geometry, with coverage spread in all four directions.
 candidates.sort((a,b)=>b.priority-a.priority);
 for(const {x,z,h,r,phase,green} of candidates.slice(0,900))distantJungleTree(out,x,floor,z,h,r,phase,green);
 const ridges=jungleRidges(floor);
 return out.concat(ridges,jungleWaterfallFaces(ridges,floor),jungleCaveInterior(floor),jungleCaveMouth(ridges,floor));
}
// Reusable world-space mountain shaping: broad summits, secondary crests,
// drainage gullies and asymmetric shoulders. All parameters are visual only.
export function scenicMountainRelief(angle,t,{height=390,phase=0}={}){
 const a=angle+phase;
 const envelope=Math.pow(Math.max(0,Math.sin(Math.PI*t)),1.12);
 const crest=.43+.075*Math.sin(5*a+.8)+.045*Math.sin(11*a-1.1);
 const back=.72+.045*Math.sin(7*a+1.3);
 const summits=.52+.26*Math.sin(9*a+.7)+.15*Math.sin(17*a+2.1)+.07*Math.sin(25*a);
 const primary=Math.exp(-((t-crest)**2)/.022);
 const secondary=Math.exp(-((t-back)**2)/.015);
 const gullies=Math.pow(.5+.5*Math.sin(31*a+t*8+1.7*Math.sin(7*a)),3);
 const ribs=.5+.5*Math.sin(19*a-t*10+.9);
 return envelope*height*(primary*(.55+.45*summits)+secondary*(.38+.23*ribs)-gullies*.17);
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
  const original=floor-24+envelope*clamp(170+main*(220+220*peaks)+lower*95+530*ribs,0,610);
  // Preserve the complete upstream waterfall and downstream cave sectors,
  // including their adjacent normals and the river corridor.
  const gate=clamp((Math.abs(Math.cos(a))-.24)/.28,0,1);
  const relief=scenicMountainRelief(a,t,{height:390,phase:.21});
  return original+gate*gate*(3-2*gate)*relief;
 };
 const sample=(a,t)=>{const [radius,y]=waterfallRidgeProfile(a,t,floor,inner+(outer-inner)*t,height(a,t));return [Math.cos(a)*radius,y,Math.sin(a)*radius];};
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
  // Consume the same RNG values even when a hill overlaps the waterfall,
  // so all other scenery remains in exactly the same place.
  const clear=waterfallSceneryClear(x,z,w+90,d+90);
  const rings=clear?hill(out,x,y,z,w,d,h,item.yaw,[.18,.32,.16],4,12):null;
  for(let i=0;i<3;i++){
   const c=30+r()*20,height=78+r()*58,green=[.15+r()*.09,.30+r()*.12,.10];
   if(!rings)continue;
   const [px,py,pz]=rings[1][i*4];
   distantJungleTree(out,px,py-5,pz,height,c,item.yaw+i,green);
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
  const faces=local.map(face=>({...face,points:face.points.map(transform)}));
  if(!egyptDryFootprint(faces.flatMap(face=>face.points)))continue;
  out.push(...faces);
 }
 return out;
}

export function egyptExterior(floor,nile,nileHalf){
 const out=[],r=rng(SCENIC_PROFILES.egypt.seed+73);
 // Settlements along both banks outside the arena; no overlap with the river.
 for(const sign of [-1,1])for(let i=0;i<4;i++){
  const z=sign*(2520+i*690),side=i%2===0?1:-1,x=egyptDryX(nile(z)+side*(nileHalf(z)+210),28);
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
  const [originalX,y,z]=item.position,w=150+r()*130;
  // A rotated dune extends in X by both local axes, not just its centre.
  const height=35+r()*78,angle=item.yaw,cs=Math.cos(angle),sn=Math.sin(angle),rows=10,cols=12;
  const x=egyptDryX(originalX,w*(Math.abs(cs)+.68*Math.abs(sn)));
  if(!egyptOasisClear(x,z,w*1.25,w*1.25))continue;
  const sample=(i,j)=>{
   const u=2*i/cols-1,v=2*j/rows-1,crest=.18+.16*Math.sin(u*2.6+angle);
   const env=Math.max(0,1-u*u)**1.5*Math.max(0,1-v*v)**1.5;
   const lift=height*env*Math.exp(-((v-crest)**2)*1.8);
   const px=u*w,pz=v*w*.68;
   return [x+px*cs-pz*sn,y+lift,z+px*sn+pz*cs];
  };
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=sample(i,j),b=sample(i+1,j),c=sample(i+1,j+1),d=sample(i,j+1);
   for(const points of [[a,d,b],[b,d,c]])out.push({points,color:[.86,.68,.44],material:8});
  }
 }
 out.push(...egyptRemoteVegetation(floor,nile,nileHalf));
 return out;
}
