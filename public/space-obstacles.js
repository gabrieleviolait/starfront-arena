import {indexedParts} from './collision-index.js?v=1';
import {traceRockSurface} from './asteroid-contact.js?v=2';
import {buildAsteroid,asteroidCandidates} from './asteroid-volume.js?v=3';
// Fixed geometry in Open Space, shared by the client and the authoritative server.
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(v,s)=>[v[0]*s,v[1]*s,v[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>mul(v,1/Math.hypot(...v));
const along=(a,d,t)=>a.map((v,i)=>v+d[i]*t);
const bounds=points=>({
 min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),
 max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))
});

export function spaceLocalPoint({origin,axes},p){
 return origin.map((x,i)=>x+axes.r[i]*p[0]+axes.u[i]*p[1]+axes.f[i]*p[2]);
}
const rotate=({r,u,f},p)=>[dot(r,p),dot(u,p),dot(f,p)];

function solid(a,b,material,visible=()=>true){
 const points=[...a,...b],center=mul(points.reduce(add),1/points.length);
 const rings=a.map((p,i)=>{const j=(i+1)%a.length;return [p,a[j],b[j],b[i]];});
 const faces=[...rings,a,b].map((face,i)=>{
  let normal=unit(cross(sub(face[1],face[0]),sub(face[2],face[0])));
  if(dot(normal,sub(face[0],center))<0){normal=mul(normal,-1);face=[face[1],face[0],...face.slice(2).reverse()];}
  return {points:face,normal,d:dot(normal,face[0]),visible:visible(i,a.length)};
 });
 return {...bounds(points),faces,material};
}

const bevel=[[-.78,-1],[.78,-1],[1,-.60],[1,.60],[.78,1],[-.78,1],[-1,.60],[-1,-.60]];
const rectangle=[[-1,-1],[1,-1],[1,1],[-1,1]];
function loft(parts,sections,width,height,material,offset=[0,0,0],profile=bevel){
 const rings=sections.map(([z,s])=>profile.map(([x,y])=>add([x*width*s,y*height*s,z],offset)));
 for(let i=1;i<rings.length;i++){
  parts.push(solid(rings[i-1],rings[i],material,(j,n)=>j<n||j===n&&i===1||j===n+1&&i===rings.length-1));
 }
}
function box(parts,pos,size,material){
 const [x,y,z]=size;
 loft(parts,[[-z,1],[z,1]],x,y,material,pos,rectangle);
}
function tube(parts,a,b,w,h,material,sides=12,tip=1){
 const axis=unit(sub(b,a));
 const u=unit(cross(Math.abs(axis[1])>.9?[0,0,1]:[0,1,0],axis)),v=cross(axis,u);
 const ring=(p,s)=>Array.from({length:sides},(_,i)=>{
  const t=(i+.5)*Math.PI*2/sides;
  return add(p,add(mul(u,Math.cos(t)*w*s),mul(v,Math.sin(t)*h*s)));
 });
 parts.push(solid(ring(a,1),ring(b,tip),material));
}

function ship(freighter){
 const parts=[];
 if(freighter){
  loft(parts,[[-179,.62],[-141,1],[99,1],[166,.56]],50,26,'freighter');
  loft(parts,[[-106,.73],[-82,1],[100,1],[126,.72]],37,9,'dark',[0,-25,0]);
  for(const side of [-1,1]){
   const x=side*49;
   for(const z of [-85,-22,41,104])loft(parts,[[-25,.83],[-20,1],[20,1],[25,.83]],18,21,'cargo',[x,1,z]);
   loft(parts,[[-173,.82],[-165,1],[-108,1],[-88,.58]],17,17,'dark',[x,-9,0]);
   tube(parts,[x,-9,-163],[x,-9,-192],15,15,'engine',14,1.12);
  }
  loft(parts,[[-135,.60],[-115,1],[-69,1],[-45,.52]],25,14,'ivory',[0,31,0]);
  loft(parts,[[-111,1],[-75,.95]],19,7,'glass',[0,44,0]);
  tube(parts,[0,45,-112],[0,71,-112],3,3,'dark',6,.44);
 }else{
  loft(parts,[[-193,.77],[-142,1],[-30,.91],[104,.55],[210,.12]],69,28,'armor');
  loft(parts,[[-155,.65],[-119,1],[85,.55],[169,.24]],31,13,'dark',[0,-24,0]);
  loft(parts,[[-119,.87],[-81,1],[22,.54],[96,.18]],34,19,'ivory',[0,26,0]);
  loft(parts,[[-75,1],[-50,.75]],24,5,'glass',[0,44,0]);
  for(const side of [-1,1]){
   const x=side*49;
   loft(parts,[[-183,.76],[-155,1],[-58,.84],[-9,.33]],23,12,'armor',[x,-11,0]);
   tube(parts,[x,-11,-178],[x,-11,-205],14,11,'engine',14,1.14);
   loft(parts,[[-148,.42],[-92,1],[-45,.70],[18,.19]],19,6,'stripe',[side*52,11,0]);
  }
  tube(parts,[0,-6,-185],[0,-6,-213],23,13,'engine',16,1.07);
  tube(parts,[0,43,-88],[0,65,-99],2.7,2.7,'dark',6,.44);
 }
 return parts;
}

function station(relay){
 const parts=[],span=relay?118:160;
 tube(parts,[0,0,-77],[0,0,69],12,12,'module',16);
 for(const z of [-54,-22,12,43]){
  tube(parts,[0,0,z-11],[0,0,z+11],15,15,'ivory',16);
  tube(parts,[0,0,z-12],[0,0,z-9],15.7,15.7,'dark',16);
  tube(parts,[0,0,z+9],[0,0,z+12],15.7,15.7,'dark',16);
 }
 tube(parts,[0,0,66],[0,0,83],11,11,'module',12,.69);
 tube(parts,[0,0,83],[0,0,90],7.6,7.6,'dock',12);
 tube(parts,[0,-11,12],[0,-34,12],10,10,'ivory',12,.92);
 tube(parts,[0,-34,12],[0,-42,12],9.2,9.2,'glass',12,.54);
 tube(parts,[0,11,-22],[0,33,-22],11,11,'module',12,.67);
 tube(parts,[0,32,-22],[0,58,-32],2,2,'truss',6,.52);
 if(relay){
  tube(parts,[0,54,-32],[0,66,-41],8,8,'ivory',16,2.5);
  tube(parts,[0,66,-41],[0,76,-47],1.2,1.2,'truss',6,.42);
 }
 for(const side of [-1,1]){
  for(const y of [-4,4])for(const z of [-5,5])
   box(parts,[side*span/2,y,z],[span/2,.83,.83],'truss');
  for(let i=0;i<5;i++){
   const a=side*i*span/5,b=side*(i+1)*span/5,flip=i%2?1:-1;
   for(const z of [-5,5])tube(parts,[a,flip*4,z],[b,-flip*4,z],.85,.85,'truss',4);
   box(parts,[b,0,0],[1.3,5.1,6.1],'truss');
  }
  for(const x of [side*span*.47,side*span*.84]){
   const length=relay?40:56;
   box(parts,[x,0,0],[2.5,2.7,length+7],'truss');
   for(const wing of [-1,1]){
    const z=wing*(length/2+8),width=relay?11:15;
    box(parts,[x,0,z],[width,1.12,length/2],'solar');
    for(const edge of [-1,1]){
     box(parts,[x+edge*width,0,z],[.62,1.51,length/2+.63],'frame');
     box(parts,[x,0,z+edge*length/2],[width,1.51,.64],'frame');
    }
   }
  }
  box(parts,[side*(span+1),0,0],[2.2,3.8,4.6],side>0?'beacon-green':'beacon-red');
 }
 return parts;
}

// Exact exposed-mesh bounds baked from the existing deterministic v55 rocks.
// Preserve collision and bot-waypoint bounds without constructing the render mesh.
const ROCK_BOUNDS={
 7803:{min:[-531.1945897640229,-198.63319359871824,-591.2242264966552],max:[-245.4265969411618,20.0694843507668,-387.97910721514637],radius:157.9372901810356},
 3482:{min:[544.5479186908083,-27.892783320383145,126.0224546427037],max:[793.4975174283511,245.09725014163462,423.5945072942606],radius:192.23118207367517},
 42890:{min:[-728.711328620695,107.41992986287346,288.2068339783213],max:[-535.9358242869413,308.172141860452,577.9546700431606],radius:157.8975913557126}
};
function landmark(type,origin,[yaw,pitch,roll],geometry){
 const volume=Array.isArray(geometry)?null:geometry;
 const f=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
 const base=[Math.cos(yaw),0,-Math.sin(yaw)],up=cross(f,base);
 const r=add(mul(base,Math.cos(roll)),mul(up,Math.sin(roll)));
 const shape={type,origin,axes:{r,u:cross(f,r),f}};
 if(volume&&ROCK_BOUNDS[volume.seed]){
  return {...shape,...ROCK_BOUNDS[volume.seed],get parts(){return volume.parts;},rockGrid:volume.grid,passages:volume.passages,rockSeed:volume.seed};
 }
 const parts=volume?volume.parts:geometry;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let radius=0;
 for(const part of parts)for(const face of part.faces){if(volume&&!face.visible)continue;for(const p of face.points){const w=spaceLocalPoint(shape,p);radius=Math.max(radius,Math.hypot(...p));for(let i=0;i<3;i++){min[i]=Math.min(min[i],w[i]);max[i]=Math.max(max[i],w[i]);}}}
 return {...shape,parts,min,max,radius,...(volume?{rockGrid:volume.grid,passages:volume.passages,rockSeed:volume.seed}: {})};
}

export const SPACE_OBSTACLES=[
 landmark('ship',[302,62,-604],[.65,.15,-.24],ship(false)),
 landmark('ship',[-868,-173,-311],[-.94,-.11,.25],ship(true)),
 landmark('station',[193,-152,668],[.18,.32,.37],station(false)),
 landmark('station',[727,228,-409],[-.48,-.42,-.45],station(true)),
 landmark('rock',[-393,-89,-490],[.35,.27,.12],buildAsteroid(7803,124,1.11)),
 landmark('rock',[672,103,276],[-.64,-.33,.68],buildAsteroid(3482,143,1.14)),
 landmark('rock',[-627,207,432],[1.14,-.38,-.29],buildAsteroid(42890,114,1.27)),
];

function clipsBox({min,max},a,b,r){
 for(let i=0;i<3;i++)if(Math.min(a[i],b[i])-r>max[i]||Math.max(a[i],b[i])+r<min[i])return false;
 return true;
}

// Clip against convex material cells; tunnels and impact cavities are empty volume.
export function spaceObstacleTrace(a,b,r=0,indexed=false){
 let t=1,normal=null,obstacle=null;
 for(const shape of SPACE_OBSTACLES){
  if(!clipsBox(shape,a,b,r*2))continue;
  const start=rotate(shape.axes,sub(a,shape.origin)),end=rotate(shape.axes,sub(b,shape.origin));
  const d=sub(end,start);
  const candidates=shape.rockGrid?asteroidCandidates(shape.rockGrid,start,end,r):indexed?indexedParts(shape.parts,start,end,r*2):shape.parts;
  if(shape.rockGrid&&r>0){
   const rock=traceRockSurface(candidates,start,end,r,t);
   if(rock.hit){
    t=rock.t;obstacle=shape;
    const {r:right,u:up,f}=shape.axes,n=rock.normal;
    normal=n?right.map((x,i)=>x*n[0]+up[i]*n[1]+f[i]*n[2]):null;
    if(!t)return {t,normal,obstacle};
   }
   continue;
  }
  for(const part of candidates){
   if(!clipsBox(part,start,end,r*2))continue;
   let enter=0,exit=t,face=null;
   for(const plane of part.faces){
    const gap=dot(plane.normal,start)-plane.d-r,speed=dot(plane.normal,d);
    if(Math.abs(speed)<1e-9){
     if(gap>0){enter=exit;break;}
    }else if(speed<0){
     const at=-gap/speed;
     if(at>=enter){enter=at;face=plane.normal;}
    }else exit=Math.min(exit,-gap/speed);
    if(enter>=exit)break;
   }
   if(enter>=exit)continue;
   t=enter;
   obstacle=shape;
   const {r:right,u:up,f}=shape.axes;
   normal=face?right.map((x,i)=>x*face[0]+up[i]*face[1]+f[i]*face[2]):null;
   if(!t)return {t,normal,obstacle};
  }
 }
 return {t,normal,obstacle};
}

export function spaceObstacleHit(a,b,r=0){return spaceObstacleTrace(a,b,r).t;}

export function slideSpaceObstacles(pos,vel,dt,r){
 let hit=false;
 for(let i=0;i<4&&dt>1e-8;i++){
  const end=along(pos,vel,dt),{t,normal}=spaceObstacleTrace(pos,end,r);
  if(t===1)return {pos:end,vel,hit};
  hit=true;
  if(!normal)return {pos,vel:[0,0,0],hit};
  pos=add(along(pos,sub(end,pos),t),mul(normal,.015));
  vel=along(vel,normal,-Math.min(0,dot(vel,normal)));
  dt*=1-t;
 }
 return {pos,vel,hit};
}
