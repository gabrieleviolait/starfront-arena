// Seeded volumetric asteroid geology. Exposed convex cell faces are the render mesh;
// the same cells are used by authoritative collision, with local spatial indexing.
export function buildAsteroid(seed,size,wide){
 const originalSeed=seed>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const phase=Array.from({length:8},()=>rand()*Math.PI*2),side=rand()<.5?-1:1;
 const sx=wide*(.91+rand()*.10),sy=.74+rand()*.13,sz=.68+rand()*.12;
 const branchZ=(rand()-.5)*.50,branchY=-.12+(rand()-.5)*.12;
 const secondaryX=-.49+(rand()-.5)*.08,secondaryY=.28+(rand()-.5)*.10;
 const mainR=.325+rand()*.025,branchR=.225+rand()*.022,secondaryR=.210+rand()*.018;
 const branchA=[side*1.52,branchY-.06,branchZ+.17],branchB=[0,branchY,branchZ];
 const holes=[
  {a:[0,0,-1.45],b:[0,0,1.45],radius:mainR,name:'main'},
  {a:branchA,b:branchB,radius:branchR,name:'branch'},
  {a:[secondaryX,secondaryY,-1.35],b:[secondaryX+.025,secondaryY+.025,1.35],radius:secondaryR,name:'secondary'}
 ];
 const pits=Array.from({length:7},()=>{
  const y=rand()*2-1,theta=rand()*Math.PI*2,k=Math.sqrt(1-y*y),d=[k*Math.cos(theta),y,k*Math.sin(theta)],r=.10+rand()*.13;
  return {c:[d[0]*sx*.96,d[1]*sy*.98,d[2]*sz*.98],r};
 });
 function tubeDistance(p,a,b){
  const ab=sub(b,a),t=clamp(dot(sub(p,a),ab)/dot(ab,ab),0,1);
  return Math.hypot(...sub(p,add(a,mul(ab,t))));
 }
 function field(p){
  const [x,y,z]=p;
  const X=(x+.055*Math.sin(z*3+phase[0]))/sx,Y=(y-.07*Math.sin(x*3+phase[1]))/sy,Z=(z+.04*Math.sin(y*4+phase[2]))/sz;
  const radial=Math.hypot(X,Y,Z),q=radial>1e-8?[X/radial,Y/radial,Z/radial]:[0,0,0];
  const terrain=.095*Math.sin(q[0]*5.4+q[1]*3.1+phase[0])+.073*Math.cos(q[2]*6.7-q[0]*2.2+phase[1])+.043*Math.sin(q[1]*12.4+q[2]*8.1+phase[2])+.026*Math.cos(q[0]*21+q[2]*13+phase[3]);
  let value=(1+terrain-radial)*.72;
  const cx=.055*Math.sin(z*3.1+phase[4]),cy=.045*Math.cos(z*4.2+phase[5]);
  const theta=Math.atan2(y-cy,x-cx),mouth=.022*Math.sin(theta*3+z*4+phase[6])+.017*Math.cos(theta*5-z*5+phase[7]);
  value=Math.min(value,Math.hypot(x-cx,(y-cy)*1.12)-mainR-mouth);
  value=Math.min(value,tubeDistance(p,branchA,branchB)-branchR-.014*Math.sin(x*12+y*9+phase[2]));
  value=Math.min(value,tubeDistance(p,holes[2].a,holes[2].b)-secondaryR-.014*Math.sin(z*9+phase[3]));
  for(const pit of pits)value=Math.min(value,Math.hypot(...sub(p,pit.c))-pit.r);
  return value;
 }
 const step=size/9.5,origin=[-1.6*size,-1.2*size,-1.1*size],dims=[Math.ceil(3.2*size/step),Math.ceil(2.4*size/step),Math.ceil(2.2*size/step)];
 const [nx,ny,nz]=dims,vid=(x,y,z)=>(z*(ny+1)+y)*(nx+1)+x,cellId=(x,y,z)=>(z*ny+y)*nx+x;
 const vertices=new Array((nx+1)*(ny+1)*(nz+1)),values=new Float64Array(vertices.length);
 // Field samples and convex cells are evaluated only on demand. A browser
 // requesting the complete render mesh still materializes the identical cells.
 function vertex(x,y,z){
  const i=vid(x,y,z);
  if(!vertices[i]){
   const p=origin.map((v,k)=>v+[x,y,z][k]*step);
   vertices[i]=p;const v=field(mul(p,1/size));values[i]=Math.abs(v)<1e-7?(v<0?-1e-7:1e-7):v;
  }
  return i;
 }
 let parts,computedCells=0;
 const cells=new Array(nx*ny*nz),tets=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
 const cubeFaces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]],tetFaces=[[0,1,2],[0,3,1],[0,2,3],[1,3,2]];
 function makePart(polygons){
  const points=polygons.flatMap(p=>p.points),center=mul(points.reduce(add),1/points.length),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of points)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}
  const faces=[];
  for(const poly of polygons){
   let pts=poly.points,normal=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
   if(dot(normal,sub(pts[0],center))<0){normal=mul(normal,-1);pts=[...pts].reverse();}
   faces.push({points:pts,normal,d:dot(normal,pts[0]),visible:poly.visible});
  }
  return {min,max,faces,material:'rock'};
 }
 function clippedTetra(ids){
  const pv=ids.map(i=>vertices[i]),sv=ids.map(i=>values[i]),positive=sv.filter(v=>v>0).length;
  if(!positive)return null;
  if(positive===4)return makePart(tetFaces.map(face=>({points:face.map(i=>pv[i]),visible:false})));
  const cut=new Map();
  function intersection(a,b){
   const key=Math.min(a,b)*4+Math.max(a,b);
   if(!cut.has(key)){const lo=Math.min(a,b),hi=Math.max(a,b);cut.set(key,mix(pv[lo],pv[hi],sv[lo]/(sv[lo]-sv[hi])));}
   return cut.get(key);
  }
  const polygons=[];
  for(const face of tetFaces){
   const points=[];
   for(let j=0;j<3;j++){
    const a=face[j],b=face[(j+1)%3];
    if(sv[a]>0)points.push(pv[a]);
    if((sv[a]>0)!==(sv[b]>0))points.push(intersection(a,b));
   }
   if(points.length>=3)polygons.push({points,visible:false});
  }
  const cap=[...cut.values()],c=mul(cap.reduce(add),1/cap.length);
  const u=unit(sub(cap[0],c)),n=unit(cross(sub(cap[1],cap[0]),sub(cap[2],cap[0]))),v=cross(n,u);
  cap.sort((a,b)=>Math.atan2(dot(sub(a,c),v),dot(sub(a,c),u))-Math.atan2(dot(sub(b,c),v),dot(sub(b,c),u)));
  polygons.push({points:cap,visible:true});
  return makePart(polygons);
 }
 function getCell(x,y,z){
  const index=cellId(x,y,z);
  if(cells[index]!==undefined)return cells[index];
  computedCells++;
  const ids=Array.from({length:8},(_,i)=>vertex(x+(i&1),y+((i>>1)&1),z+((i>>2)&1))),count=ids.filter(i=>values[i]>0).length;
  if(!count)return cells[index]=null;
  const cell=[];
  if(count===8){const p=ids.map(i=>vertices[i]);cell.push(makePart(cubeFaces.map(face=>({points:face.map(i=>p[i]),visible:false}))));}
  else for(const tet of tets){const part=clippedTetra(tet.map(i=>ids[i]));if(part)cell.push(part);}
  return cells[index]=cell;
 }
 return {
  get parts(){
   if(parts===undefined){
    const all=[];
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
     const cell=getCell(x,y,z);if(cell)for(const part of cell)all.push(part);
    }
    parts=all;
   }
   return parts;
  },
  grid:{origin,step,dims,cells,getCell,get computedCells(){return computedCells;}},
  passages:holes.map(h=>({name:h.name,a:mul(h.a,size),b:mul(h.b,size),radius:h.radius*size})),seed:originalSeed
 };
}

export function* asteroidCandidates(grid,a,b,r){
 const {origin,step,dims,cells,getCell}=grid,[nx,ny]=dims;
 const delta=b.map((v,i)=>v-a[i]),parallel=delta.map(v=>Math.abs(v)<1e-12);
 const lo=a.map((v,i)=>Math.max(0,Math.floor((Math.min(v,b[i])-r*2-origin[i])/step)));
 const hi=a.map((v,i)=>Math.min(dims[i]-1,Math.floor((Math.max(v,b[i])+r*2-origin[i])/step)));
 for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
  // Reject cells outside the swept segment before sampling their scalar field.
  // Conservative expansion matches the original candidate bounds.
  let enter=0,exit=1;
  for(let i=0;i<3;i++){
   const index=i===0?x:i===1?y:z,min=origin[i]+index*step-r*2-1e-7,max=origin[i]+(index+1)*step+r*2+1e-7,d=delta[i];
   if(parallel[i]){if(a[i]<min||a[i]>max){enter=2;break;}}
   else{const t0=(min-a[i])/d,t1=(max-a[i])/d;enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));if(enter>exit)break;}
  }
  if(enter>exit)continue;
  const cell=getCell?getCell(x,y,z):cells[(z*ny+y)*nx+x];if(cell)yield* cell;
 }
}
