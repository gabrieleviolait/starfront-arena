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
export function arcticExterior(){
 const out=[],r=rng(SCENIC_PROFILES.arctic.seed),range=scenicRing({seed:SCENIC_PROFILES.arctic.seed,count:20,inner:3650,outer:5000,minY:-18,maxY:-18});
 for(const item of range){
  const [x,y,z]=item.position,w=260+r()*180,d=260+r()*160,h=270+r()*390,phase=item.yaw;
  const rings=hill(out,x,y,z,w,d,h,phase,[.73,.83,.89],22,20);
  // Conifers rooted in actual mountain vertices, not floating billboards.
  for(let i=0;i<rings[1].length;i+=2){
   const [px,py,pz]=rings[1][i],height=23+r()*22;
   for(let j=0;j<3;j++)cone(out,px,py-2+j*height*.22,pz,height*(.27-j*.045),height*.62,[.28,.43,.43],24,phase,6);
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
 // Two broad, overlapping mountain belts, layered from green foothills to
 // cool distant limestone ridges. Vary width, peak height and silhouette.
 const mountains=rng(seed+719);
 for(const [layer,count,inner,outer] of [[0,22,2950,3820],[1,24,4380,5480]]){
  for(const item of scenicRing({seed:seed+719+layer*91,count,inner,outer,minY:floor-24,maxY:floor-24})){
   const [x,y,z]=item.position,w=390+mountains()*350,d=320+mountains()*310;
   const h=(layer?680:430)+mountains()*(layer?520:460);
   const color=layer?[.26,.39,.33]:[.16,.31,.20];
   hill(out,x,y,z,w,d,h,item.yaw,color,4,12);
   // Off-center secondary summit breaks the repeated single-cone silhouette.
   const a=item.yaw+Math.PI*.45;
   hill(out,x+Math.cos(a)*w*.45,y,z+Math.sin(a)*d*.45,w*.66,d*.70,h*(.50+mountains()*.30),a,color,4,9);
  }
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
 // Independent distant dunes, outside the playable square and away from the Nile.
 for(const item of scenicRing({seed:SCENIC_PROFILES.egypt.seed+73,count:26,inner:3900,outer:5350,minY:floor,maxY:floor})){
  const [x,y,z]=item.position,w=150+r()*130;
  if(Math.abs(x-nile(z))<nileHalf(z)+w+130)continue;
  hill(out,x,y,z,w,w*.64,52+r()*110,item.yaw,[.86,.68,.44],8,14);
 }
 return out;
}
