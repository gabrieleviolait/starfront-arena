// Shared by the authoritative simulation and both renderers.
export const ARCTIC_EXTENT=1232, ARCTIC_CEILING=420, GRID_STEP=28;
export const FJORD_BRIDGE={minX:-548,maxX:548,z:24,y:88,halfWidth:29,towers:[-226,226]};
export const ICE_TUNNELS=[
  {x:-486,z0:-660,z1:-398,floor:37,width:68,height:83,depth:25},
  {x:480,z0:266,z1:500,floor:44,width:64,height:74,depth:24}
];
const ICE_ARCH={x:550,z0:-368,z1:-313,floor:48,width:84,height:104,depth:29};
const arches=[...ICE_TUNNELS,ICE_ARCH];
const PI2=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const len=Math.hypot(...v);return v.map(x=>x/len);};
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function smooth(a,b,v){
  const t=clamp((v-a)/(b-a),0,1);
  return t*t*(3-2*t);
}
export function arcticRandom(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

export function arcticCoast(z,side){
  const center=36*Math.sin(z*.004)+20*Math.sin(z*.009+.8);
  const shore=361+43*Math.sin(z*.006+side*1.35)+26*Math.cos(z*.012-side);
  return center+side*shore;
}

const summits=[
  [-810,-825,303,223,236],[-713,-526,257,174,201],[-925,-348,326,195,225],
  [-780,80,254,178,181],[-865,411,327,236,205],[-704,743,225,199,258],[-963,915,357,190,228],
  [820,-890,319,222,226],[739,-587,264,195,206],[941,-330,342,216,218],
  [786,-149,264,193,201],[900,217,314,178,204],[735,501,257,173,191],[900,811,315,226,240]
];

function relief(x,z){
  const side=x<0?-1:1, inland=(x-arcticCoast(z,side))*side;
  const shelf=smooth(0,142,inland);
  let peak=0;
  for(const [px,pz,height,rx,rz] of summits){
    const dx=(x-px)/rx,dz=(z-pz)/rz;
    const flank=Math.max(0,1-Math.hypot(dx+dz*.22,dz));
    peak=Math.max(peak,height*flank**.88);
  }
  const folds=Math.sin(x*.063+z*.029)*Math.cos(z*.036-x*.047);
  const ridges=Math.abs(Math.sin(x*.020-z*.028+Math.sin(z*.011)*1.6));
  let height=shelf*(28+peak+folds*(8+peak*.038)+ridges*(11+peak*.13));
  for(const a of arches){
    const apron=Math.max(a.z0-z,0,z-a.z1);
    const blend=(1-smooth(a.width*.77,a.width*1.65,Math.abs(x-a.x)))*(1-smooth(44,120,apron));
    height=mix(height,a.floor,blend);
  }
  const landing=(1-smooth(32,112,Math.abs(z-FJORD_BRIDGE.z)))*smooth(340,505,Math.abs(x));
  height=mix(height,76,landing);
  return Math.max(0,height);
}

const cells=ARCTIC_EXTENT*2/GRID_STEP, stride=cells+1;
const heights=Array.from({length:stride*stride},(_,i)=>relief(i%stride*GRID_STEP-ARCTIC_EXTENT,Math.floor(i/stride)*GRID_STEP-ARCTIC_EXTENT));
export function arcticGridPoint(ix,iz){
  return [ix*GRID_STEP-ARCTIC_EXTENT,heights[iz*stride+ix],iz*GRID_STEP-ARCTIC_EXTENT];
}
export const ARCTIC_GRID_CELLS=cells;

export function arcticHeight(x,z){
  const gx=clamp((x+ARCTIC_EXTENT)/GRID_STEP,0,cells);
  const gz=clamp((z+ARCTIC_EXTENT)/GRID_STEP,0,cells);
  const ix=Math.min(Math.floor(gx),cells-1),iz=Math.min(Math.floor(gz),cells-1);
  const u=gx-ix,v=gz-iz,i=iz*stride+ix;
  const a=heights[i],b=heights[i+1],c=heights[i+stride],d=heights[i+stride+1];
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}

function polyhedron(faces,material,origin=[0,0,0]){
  const points=faces.flat();
  const center=origin.map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  const normals=faces.map(face=>{
    const n=unit(cross(sub(face[1],face[0]),sub(face[2],face[0])));
    return dot(n,sub(face[0],center))<0?n.map(v=>-v):n;
  });
  return {
    faces,normals,material,
    planes:normals.map((n,i)=>({n,d:dot(n,faces[i][0])})),
    min:origin.map((_,i)=>Math.min(...points.map(p=>p[i]))),
    max:origin.map((_,i)=>Math.max(...points.map(p=>p[i])))
  };
}

export function arcticBox(min,max,material){
  const points=Array.from({length:8},(_,i)=>min.map((v,j)=>i&(1<<j)?max[j]:v));
  const faces=[[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]];
  return polyhedron(faces.map(face=>face.map(i=>points[i])),material);
}

export const ARCTIC_STRUCTURES=[];
const {minX,maxX,z:bridgeZ,y:deckY,halfWidth,towers}=FJORD_BRIDGE;
ARCTIC_STRUCTURES.push(arcticBox([minX,deckY-8,bridgeZ-halfWidth],[maxX,deckY+5,bridgeZ+halfWidth],'deck'));
for(const x of towers){
  for(const side of [-1,1]){
    const z=bridgeZ+side*(halfWidth-3);
    ARCTIC_STRUCTURES.push(arcticBox([x-9,-3,z-6],[x+9,209,z+6],'steel'));
    ARCTIC_STRUCTURES.push(arcticBox([x-14,-3,z-11],[x+14,21,z+11],'footing'));
  }
  for(const y of [146,197]){
    ARCTIC_STRUCTURES.push(arcticBox([x-8,y,bridgeZ-halfWidth],[x+8,y+7,bridgeZ+halfWidth],'steel'));
  }
}

for(const arch of arches){
  const {x,z0,z1,floor,width,height,depth}=arch;
  const profile=[[width,floor-11],[width,floor+height*.31],[width*.77,floor+height*.69],
    [width*.38,floor+height*.94],[0,floor+height],[-width*.39,floor+height*.91],
    [-width*.80,floor+height*.69],[-width,floor+height*.28],[-width,floor-11]];
  const outer=profile.map(([dx,y],i)=>[dx+(i<4?depth:i>4?-depth:0),y+(i===0||i===8?0:depth*(.72+(i%3)*.29))]);
  // Parallel-sided wedges leave a true open tunnel, including at the portals.
  for(let i=0;i<profile.length-1;i++){
    const section=[profile[i],profile[i+1],outer[i+1],outer[i]];
    const a=section.map(([dx,y])=>[x+dx,y,z0]),b=section.map(([dx,y])=>[x+dx,y,z1]);
    // The wedge ends are partially buried into the banks.
    const walls=[a,b];
    for(let j=0;j<4;j++)walls.push([a[j],a[(j+1)%4],b[(j+1)%4],b[j]]);
    const wedge=polyhedron(walls,'glacier');
    wedge.hiddenFaces=[...(i>0?[5]:[]),...(i<profile.length-2?[3]:[])];
    ARCTIC_STRUCTURES.push(wedge);
  }
}

export const ICE_FLOES=[
  [-174,490,93,67,48],[178,625,69,106,38],[-197,781,51,50,24],[248,334,62,81,37],
  [119,218,49,59,23],[-165,240,54,67,25],[-77,-198,109,66,73],[209,-264,59,77,32],
  [-230,-398,66,84,38],[92,-540,86,69,61],[-137,-743,57,88,42],[236,-795,59,73,28]
].map(([x,z,rx,rz,h],i)=>{
  const random=arcticRandom(27+i*110);
  const sideCount=8;
  const angle=(random()-.5)*1.6,sin=Math.sin(angle),cos=Math.cos(angle);
  const gradeX=(random()-.5)*.24,gradeZ=(random()-.5)*.32;
  const angles=Array.from({length:sideCount},(_,j)=>j*PI2/sideCount+(random()-.5)*.24);
  const bottom=angles.map(a=>{
    const x=Math.cos(a)*rx,z=Math.sin(a)*rz;
    return [x*cos-z*sin,-8,x*sin+z*cos];
  });
  const rim=bottom.map(([x,_,z])=>[x,h*.58+x*gradeX+z*gradeZ,z]);
  const top=bottom.map(([x,_,z])=>[x*.67,h+(x*gradeX+z*gradeZ)*.67,z*.67]);
  const faces=[bottom,top];
  for(let j=0;j<sideCount;j++){
    const k=(j+1)%sideCount;
    faces.push([bottom[j],bottom[k],rim[k],rim[j]],[rim[j],rim[k],top[k],top[j]]);
  }
  return {x,z,h,rx,rz,phase:i*2.39,shape:polyhedron(faces,'floe')};
});

export function floePosition(floe,time){
  const {x,z,phase}=floe;
  return [x+22*Math.sin(time*.084+phase),1.25*Math.sin(time*.49+phase),z+20*Math.sin(time*.062+phase*.63)];
}

const solidCells=new Map(), solidStep=140;
for(const solid of ARCTIC_STRUCTURES){
  for(let x=Math.floor(solid.min[0]/solidStep);x<=Math.floor(solid.max[0]/solidStep);x++){
    for(let z=Math.floor(solid.min[2]/solidStep);z<=Math.floor(solid.max[2]/solidStep);z++){
      const key=x*97+z;
      if(!solidCells.has(key))solidCells.set(key,[]);
      solidCells.get(key).push(solid);
    }
  }
}

function terrainHit(a,b,r,limit){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const gap=t=>a[1]+dy*t-r-arcticHeight(a[0]+dx*t,a[2]+dz*t);
  let t=0,dist=gap(t);
  if(dist< -1e-6)return 0;
  // Evaluate the entry and exit of each triangle of the height field.
  const sx=Math.sign(dx),sz=Math.sign(dz);
  const gx=(a[0]+ARCTIC_EXTENT)/GRID_STEP,gz=(a[2]+ARCTIC_EXTENT)/GRID_STEP;
  let tx=sx?(sx>0?Math.floor(gx)+1:Math.ceil(gx)-1)-gx:Infinity;
  let tz=sz?(sz>0?Math.floor(gz)+1:Math.ceil(gz)-1)-gz:Infinity;
  if(sx)tx*=GRID_STEP/dx;
  if(sz)tz*=GRID_STEP/dz;
  const diagonalRate=(dx+dz)/GRID_STEP;
  while(t<limit){
    const exit=Math.min(tx,tz,limit),mid=(t+exit)/2;
    const u=gx+dx*mid/GRID_STEP,v=gz+dz*mid/GRID_STEP;
    const diagonal=diagonalRate?mid+(1-u%1-v%1)/diagonalRate:Infinity;
    const cross=diagonal>t+1e-8&&diagonal<exit-1e-8;
    const end=cross?diagonal:exit, next=gap(end);
    if(next< -1e-7)return mix(t,end,Math.max(0,dist)/(Math.max(0,dist)-next));
    t=end;dist=next;
    if(!cross){
      if(tx<=exit)tx+=GRID_STEP/Math.abs(dx);
      if(tz<=exit)tz+=GRID_STEP/Math.abs(dz);
    }
  }
  return limit;
}

function hullHit(solid,a,b,r,limit){
  const delta=sub(b,a);
  let first=0,last=limit,normal=null,shallow=null,depth=Infinity;
  for(const {n,d} of solid.planes){
    const gap=d+r-dot(n,a),speed=dot(n,delta);
    if(gap<depth){depth=gap;shallow=n;}
    if(Math.abs(speed)<1e-9){
      if(gap< -1e-8)return null;
    }else if(speed<0){
      const t=gap/speed;
      if(t>=first){first=t;normal=n;}
    }else{
      last=Math.min(last,gap/speed);
    }
    if(first>=last)return null;
  }
  return {t:first,normal:normal||shallow,push:normal?0:Math.max(0,depth)};
}

function traceArctic(a,b,r,time,endTime){
  let hit={t:1,normal:null};
  for(let i=0;i<3;i++){
    const d=b[i]-a[i];
    if(!d)continue;
    const limit=i===1?(d<0?r:ARCTIC_CEILING-r):Math.sign(d)*(ARCTIC_EXTENT-r);
    const fraction=(limit-a[i])/d;
    if(fraction<0||fraction>=hit.t)continue;
    const normal=[0,0,0];
    normal[i]=-Math.sign(d);
    hit={t:fraction,normal};
  }
  let floor=hit.t;
  const offsets=r?[[0,0],[-r,0],[r,0],[0,-r],[0,r]]:[[0,0]];
  for(const [x,z] of offsets){
    const p=[a[0]+x,a[1],a[2]+z],q=[b[0]+x,b[1],b[2]+z];
    const contact=terrainHit(p,q,r,floor);
    if(contact>=floor)continue;
    floor=contact;
    const cx=mix(p[0],q[0],floor),cz=mix(p[2],q[2],floor);
    const normal=unit([arcticHeight(cx-.25,cz)-arcticHeight(cx+.25,cz),.5,
      arcticHeight(cx,cz-.25)-arcticHeight(cx,cz+.25)]);
    const push=Math.max(0,arcticHeight(cx,cz)+r-mix(p[1],q[1],floor))/normal[1];
    hit={t:floor,normal,push};
  }
  const min=a.map((v,i)=>Math.min(v,b[i])-r),max=a.map((v,i)=>Math.max(v,b[i])+r);
  const seen=new Set();
  for(let x=Math.floor(min[0]/solidStep);x<=Math.floor(max[0]/solidStep);x++){
    for(let z=Math.floor(min[2]/solidStep);z<=Math.floor(max[2]/solidStep);z++){
      for(const solid of solidCells.get(x*97+z)||[]){
        if(seen.has(solid)||min.some((v,i)=>v>solid.max[i]||max[i]<solid.min[i]))continue;
        seen.add(solid);
        const contact=hullHit(solid,a,b,r,hit.t);
        if(contact)hit=contact;
      }
    }
  }
  for(const floe of ICE_FLOES){
    const {x,z,shape}=floe;
    if(min[1]>shape.max[1]+2||min[0]>x+shape.max[0]+22||max[0]<x+shape.min[0]-22
      ||min[2]>z+shape.max[2]+20||max[2]<z+shape.min[2]-20)continue;
    const from=floePosition(floe,time),to=floePosition(floe,endTime);
    const contact=hullHit(shape,sub(a,from),sub(b,to),r,hit.t);
    if(contact){
      const duration=endTime-time;
      hit={...contact,velocity:duration>1e-7?sub(to,from).map(v=>v/duration):null};
    }
  }
  return hit;
}

export function arcticWallHit(a,b,r=0,time=0,endTime=time){
  return traceArctic(a,b,r,time,endTime).t;
}

export function arcticClear(pos,r=0,time=0){
  return Math.abs(pos[0])<=ARCTIC_EXTENT-r&&Math.abs(pos[2])<=ARCTIC_EXTENT-r&&pos[1]<=ARCTIC_CEILING-r
    &&arcticWallHit(pos,pos,r,time)===1;
}

export function moveArctic(pos,vel,dt,r,time=0){
  let p=pos,v=vel,remaining=dt,hit=false;
  for(let i=0;i<5&&remaining>1e-7;i++){
    const end=p.map((x,j)=>x+v[j]*remaining);
    const contact=traceArctic(p,end,r,time+dt-remaining,time+dt);
    if(contact.t===1){p=end;break;}
    hit=true;
    const inward=Math.min(0,dot(contact.velocity?sub(v,contact.velocity):v,contact.normal));
    p=p.map((x,j)=>mix(x,end[j],contact.t)+(.008+(contact.push||0))*contact.normal[j]);
    v=v.map((x,j)=>x-inward*contact.normal[j]);
    remaining*=1-contact.t;
  }
  // A convex obstacle can push the ship towards the water or arena edge.
  p=p.map((x,i)=>i===1?clamp(x,r,ARCTIC_CEILING-r):clamp(x,-ARCTIC_EXTENT+r,ARCTIC_EXTENT-r));
  return {pos:p,vel:v,hit};
}

export function arcticAltitude(pos,r,time){
  const limit=y=>{
    const end=[pos[0],y,pos[2]];
    return mix(pos[1],y,arcticWallHit(pos,end,r,time));
  };
  return [limit(r),limit(ARCTIC_CEILING-r)];
}

const spawns=[
  [-56,113,697,36,-500],[264,75,431,-100,24],[-281,102,375,65,-215],
  [388,135,572,250,-115],[-486,75,-728,-486,-380],[480,86,580,480,215],
  [-266,119,-702,68,240],[310,131,-535,-70,320],[30,130,-809,65,530],
  [99,57,92,-94,-390],[-333,157,-86,50,-272],[332,168,173,-350,24]
];
export const ARCTIC_SPAWN_COUNT=spawns.length;
export function arcticSpawn(slot){
  const [x,y,z,tx,tz]=spawns[slot%spawns.length];
  return {pos:[x,y,z],yaw:Math.atan2(tx-x,z-tz)};
}

const routes=[...[-1,1].flatMap(side=>[-1180,0,1180].map(z=>[side*1180,145,z])),[0,145,-1180],[0,145,1180],[-486,78,-697],[-486,78,-360],[480,80,534],[480,80,234],[-168,48,bridgeZ],[116,48,bridgeZ]];
export function arcticWaypoint(a,b,r,time){
  const candidates=[...routes,[a[0],Math.min(a[1]+103,ARCTIC_CEILING-r-3),a[2]]];
  for(const x of [-124,0,124])for(const z of [-124,0,124]){
    if(x||z)candidates.push([a[0]+x,a[1]+15,a[2]+z]);
  }
  let best=a,cost=Infinity;
  for(const p of candidates){
    const distance=Math.hypot(...sub(b,p))+.23*Math.hypot(...sub(a,p));
    if(distance>=cost||!arcticClear(p,r,time)||arcticWallHit(a,p,r,time)<1)continue;
    const visible=arcticWallHit(p,b,0,time)===1;
    best=p;
    cost=distance+(visible?0:150);
  }
  return best;
}

export function arcticZone([x,y,z]){
  if(ICE_TUNNELS.some(a=>Math.abs(x-a.x)<a.width&&z>a.z0&&z<a.z1&&y<a.floor+a.height))return 'Tunnel glaciale';
  if(Math.abs(z-bridgeZ)<72&&Math.abs(x)<maxX&&y<222)return 'Ponte Boreale';
  if((x-arcticCoast(z,Math.sign(x)||1))*Math.sign(x)>0)return x<0?'Costa occidentale':'Costa orientale';
  return 'Fiordo Boreale';
}
