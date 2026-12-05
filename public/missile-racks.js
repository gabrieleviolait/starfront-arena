import {MISSILE_MOUNTS} from './missile-mounts.js?v=3';
import {MISSILE_FACES,missileVisualScale} from './missile-visual.js?v=4';

const CORNERS=[[-1,1],[1,1],[1,-1],[-1,-1]];
const BODY_SCALE=.32;
const LENGTH_SCALE=.24;
const SIDES=[-1,1];
// Titan and Turtle carry their visible racks under the outer wing panels.
const OUTBOARD_RACKS={
 heavy:[5.30,-1.35],
 turtle:[7.32,-1.64]
};
const SPAN_STEPS=[0,-.22,.22,-.48,.48,-.78,-1.12,-1.46];
const DEPTH_STEPS=[0,-.30,.30,-.60,.60,-.94,.94,-1.30,1.30,-1.72,-2.16,-2.6];

function wingTriangles(vertices,minX,maxX,minZ,maxZ){
 const triangles=[];
 for(let i=0;i+26<vertices.length;i+=27){
  const ax=vertices[i],az=vertices[i+2];
  const bx=vertices[i+9]-ax,bz=vertices[i+11]-az;
  const cx=vertices[i+18]-ax,cz=vertices[i+20]-az;
  const det=bx*cz-bz*cx;
  if(Math.abs(det)<1e-8)continue;
  const xs=[ax,ax+bx,ax+cx],zs=[az,az+bz,az+cz];
  const left=Math.min(...xs),right=Math.max(...xs),back=Math.min(...zs),front=Math.max(...zs);
  if(left>maxX||right<minX||back>maxZ||front<minZ)continue;
  const y=vertices[i+1];
  triangles.push({ax,az,bx,bz,cx,cz,det,left,right,back,front,y,by:vertices[i+10]-y,cy:vertices[i+19]-y});
 }
 return triangles;
}

function undersideAt(triangles,x,z){
 let underside=Infinity;
 for(const t of triangles){
  if(x<t.left-1e-7||x>t.right+1e-7||z<t.back-1e-7||z>t.front+1e-7)continue;
  const dx=x-t.ax,dz=z-t.az;
  const u=(dx*t.cz-dz*t.cx)/t.det,v=(t.bx*dz-t.bz*dx)/t.det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)underside=Math.min(underside,t.y+u*t.by+v*t.cy);
 }
 return underside;
}

function rackFootprint(wings,x,z){
 return SIDES.map((side,i)=>CORNERS.map(([dx,dz])=>{
  const px=side*x+dx*.115,pz=z+dz*.37;
  return [px,undersideAt(wings[i],px,pz),pz];
 }));
}

export const hasMountedMissiles=player=>!player.dead&&!(player.missileCd>0);

// Fit the pylon to the underside of each mesh variant near the gameplay hardpoints.
export function mountedMissileRack(vertices,ship,visualScale){
 const pylons=[],missiles=[];
 const [mountX,,mountZ]=MISSILE_MOUNTS[ship];
 const [x0,z0]=OUTBOARD_RACKS[ship]??[mountX/visualScale,mountZ/visualScale];
 const minX=Math.max(x0-1.6,x0*.52)-.12,maxX=x0+.61;
 const minZ=z0-3.0,maxZ=z0+1.68;
 const wings=[wingTriangles(vertices,-maxX,-minX,minZ,maxZ),wingTriangles(vertices,minX,maxX,minZ,maxZ)];
 let mount;
 for(const dx of SPAN_STEPS){
  for(const dz of DEPTH_STEPS){
   const x=x0+dx,z=z0+dz;
   if(x<x0*.52)continue;
   const supports=rackFootprint(wings,x,z);
   if(supports.every(top=>{
    const heights=top.map(p=>p[1]);
    return heights.every(Number.isFinite)&&Math.max(...heights)-Math.min(...heights)<.45;
   })){
    mount={x,z,supports};
    break;
   }
  }
  if(mount)break;
 }
 if(!mount)return {pylons,missiles};
 for(const [index,top] of mount.supports.entries()){
  const x=SIDES[index]*mount.x,z=mount.z;
  const surface=Math.min(...top.map(p=>p[1]));
  const size=missileVisualScale(ship);
  const y=surface-.47*size;
  const bottom=CORNERS.map(([dx,dz])=>[x+dx*.083,y+.123*size,z+dz*.29]);
  const upper=top.map(([px,py,pz])=>[px,py+.035,pz]);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   pylons.push({points:[bottom[i],bottom[j],upper[j],upper[i]],color:[.27,.31,.36]});
  }
  pylons.push({points:[...bottom].reverse(),color:[.43,.47,.51]});
  for(const {points,color,part} of MISSILE_FACES){
   missiles.push({points:points.map(([px,py,pz])=>[x+px*BODY_SCALE*size,y+py*BODY_SCALE*size,z+pz*LENGTH_SCALE*size]),color,part,paintPoints:points});
  }
 }
 return {pylons,missiles};
}
