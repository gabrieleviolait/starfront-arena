// Original, lightweight military spacecraft surface detailing. Front +Z.
// All panel footprints are clipped to the actual existing hull triangles.
// No texture, asset substitution, extra draw call, or physics dimensions.
import {isGlassColor} from './cockpit.js';
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const steel=[.55,.57,.60],rim=[.72,.74,.76],gasket=[.105,.115,.125],vent=[.055,.065,.075],fastener=[-2,.66,0];
// x = fraction of half-span, z = fraction of fore/aft extent.
// Distinct layout for each role; mirrored pairs, not a repeating grid.
const layouts={
 assault:{accent:[.94,.45,.12],panels:[[.40,.64,.34,.52],[.66,.84,.27,.39],[.16,.29,.61,.73],[.32,.48,.15,.29]],vents:[[.30,.42,.18,.28]],stripes:[[.65,.85,.35,.37]]},
 turtle:{accent:[.32,.78,.70],panels:[[.40,.64,.19,.35],[.40,.64,.38,.55],[.67,.88,.29,.45],[.15,.30,.20,.36],[.16,.29,.62,.75]],vents:[[.45,.60,.19,.31],[.73,.85,.32,.43]],stripes:[[.69,.86,.46,.49],[.40,.59,.66,.68]],emit:true},
 heavy:{accent:[.72,.66,.40],panels:[[.39,.63,.17,.35],[.40,.63,.38,.55],[.40,.59,.58,.72],[.72,.90,.30,.48],[.15,.27,.19,.33],[.12,.24,.68,.78]],vents:[[.45,.61,.19,.31],[.73,.85,.32,.43]],stripes:[[.72,.86,.46,.48],[.40,.59,.66,.68]]},
 raptor:{accent:[.90,.12,.17],panels:[[.36,.63,.32,.48],[.65,.82,.22,.35],[.15,.28,.62,.75],[.40,.57,.55,.66]],vents:[[.36,.48,.15,.25]],stripes:[[.56,.82,.30,.32],[.16,.22,.70,.79]]},
 sentinel:{accent:[.19,.67,.95],panels:[[.39,.64,.23,.43],[.64,.86,.30,.51],[.35,.55,.53,.68],[.14,.28,.66,.78],[.16,.31,.14,.29],[.67,.82,.16,.26]],vents:[[.43,.58,.24,.36],[.18,.27,.15,.23]],stripes:[[.64,.86,.49,.515],[.36,.55,.57,.59]],emit:true},
 renegade:{accent:[.90,.12,.17],panels:[[.36,.60,.32,.48],[.65,.82,.22,.35],[.15,.28,.62,.75],[.40,.57,.55,.66],[.22,.34,.17,.28]],vents:[[.36,.48,.15,.25],[.64,.77,.37,.45]],stripes:[[.56,.82,.30,.32],[.16,.22,.70,.79]]},
 falcon:{accent:[.88,.68,.24],panels:[[.40,.62,.29,.43],[.65,.86,.18,.30],[.13,.23,.61,.76],[.29,.43,.15,.27]],vents:[[.31,.42,.17,.25]],stripes:[[.64,.84,.27,.29],[.15,.19,.69,.79]]}
};
export const DETAILED_SHIPS=Object.freeze(Object.keys(layouts));
function triInfo(data,i){
 const points=[0,9,18].map(k=>Array.from(data.slice(i+k,i+k+3)));
 const raw=cross(sub(points[1],points[0]),sub(points[2],points[0])),len=Math.hypot(...raw);
 if(len<1e-8||Math.abs(raw[1])/len<.16)return null;
 const n=raw.map(x=>x/len),color=Array.from(data.slice(i+6,i+9));
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[2]);
 const sat=Math.max(...color)-Math.min(...color),lum=color.reduce((s,v)=>s+v,0)/3;
 const glass=isGlassColor(...color)||(color[2]-color[0]>.18&&color[2]-color[1]>.10&&lum<.40);
 return {points,n,color,eligible:!glass&&color[0]>=0&&lum>.11&&sat<.31,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
}
function heightAt(t,x,z){
 const [a,b,c]=t.points;
 const d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
 const u=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/d;
 const v=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/d;
 if(u<-.00001||v<-.00001||u+v>1.00001)return null;
 return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
}
// Clip a source triangle by a convex chamfered rectangle in the XZ plane.
function clip(poly,a,b){
 const signed=p=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 const result=[];
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],d=signed(p),e=signed(q);
  if(d>=-1e-9)result.push(p);
  if((d>=-1e-9)!==(e>=-1e-9)){const t=d/(d-e);result.push(p.map((v,k)=>v+(q[k]-v)*t));}
 }
 return result;
}
function polygon([x0,x1,z0,z1],chamfer){
 const c=Math.min(chamfer,(x1-x0)*.24,(z1-z0)*.24);
 return [[x0+c,z0],[x1-c,z0],[x1,z0+c],[x1,z1-c],[x1-c,z1],[x0+c,z1],[x0,z1-c],[x0,z0+c]];
}
const inset=([x0,x1,z0,z1],d)=>[x0+d,x1-d,z0+d,z1-d];
export function hullDetailVertices(data,type,{underside=true,maxTriangles=4400}={}){
 const layout=layouts[type];
 if(!layout||data.length<27)return [];
 const tris=[];let width=0,minZ=Infinity,maxZ=-Infinity;
 for(let i=0;i<data.length;i+=9){width=Math.max(width,Math.abs(data[i]));minZ=Math.min(minZ,data[i+2]);maxZ=Math.max(maxZ,data[i+2]);}
 for(let i=0;i+26<data.length;i+=27){const t=triInfo(data,i);if(t)tris.push(t);}
 const depth=maxZ-minZ,out=[];
 if(width<.1||depth<.1)return out;
 // Spatial bins avoid testing every triangle against each small panel.
 const grid=new Map(),cell=Math.max(.35,width/8),key=(x,z)=>x+','+z;
 for(const t of tris)for(let x=Math.floor(t.minX/cell);x<=Math.floor(t.maxX/cell);x++)for(let z=Math.floor(t.minZ/cell);z<=Math.floor(t.maxZ/cell);z++){
  const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t);
 }
 const top=(x,z,side)=>{
  let best=-Infinity;
  for(const t of grid.get(key(Math.floor(x/cell),Math.floor(z/cell)))||[]){const y=heightAt(t,x,z);if(y!==null)best=Math.max(best,y*side);}
  return best;
 };
 const physical=(r,side)=>{const [a,b,c,d]=r;return [side>0?a*width:-b*width,side>0?b*width:-a*width,minZ+c*depth,minZ+d*depth];};
 function patch(rect,color,offset,side=1,chamfer=.065){
  if(out.length>=maxTriangles*27||rect[1]-rect[0]<.006||rect[3]-rect[2]<.006)return;
  const outline=polygon(rect,chamfer);
  const candidates=new Set();
  for(let x=Math.floor(rect[0]/cell);x<=Math.floor(rect[1]/cell);x++)for(let z=Math.floor(rect[2]/cell);z<=Math.floor(rect[3]/cell);z++)for(const t of grid.get(key(x,z))||[])candidates.add(t);
  for(const t of candidates){
   if(!t.eligible||t.maxX<rect[0]||t.minX>rect[1]||t.maxZ<rect[2]||t.minZ>rect[3])continue;
   let poly=t.points;
   for(let j=0;j<outline.length&&poly.length>=3;j++)poly=clip(poly,outline[j],outline[(j+1)%outline.length]);
   if(poly.length<3)continue;
   const center=poly.reduce((s,p)=>s.map((v,k)=>v+p[k]/poly.length),[0,0,0]);
   // Only decorate the visible skin, not internal faces below a canopy.
   if(top(center[0],center[2],side)-center[1]*side>.018)continue;
   const n=t.n[1]*side>0?t.n:t.n.map(v=>-v);
   if(t.n[1]*side<0)poly=[...poly].reverse();
   for(let j=1;j<poly.length-1;j++){
    const points=[poly[0],poly[j],poly[j+1]];
    if(Math.hypot(...cross(sub(points[1],points[0]),sub(points[2],points[0])))<1e-7)continue;
    if(out.length>=maxTriangles*27)return;
    for(const p of points)out.push(p[0],p[1]+side*offset,p[2],...n,...color);
   }
  }
 }
 for(const mirror of [-1,1]){
  for(const [idx,r] of layout.panels.entries()){
   const rect=physical(r,mirror),d=Math.min(.047,(rect[1]-rect[0])*.13,(rect[3]-rect[2])*.13);
   patch(rect,gasket,.009);
   patch(inset(rect,d*.65),rim,.018);
   const inner=inset(rect,d*1.6);
   patch(inner,steel.map(v=>v*(idx%2?.91:1.04)),.027);
   const [x0,x1,z0,z1]=inner,s=.023;
   for(const x of [x0+.055,x1-.055])for(const z of [z0+.075,z1-.075])patch([x-s,x+s,z-s,z+s],fastener,.035,1,.012);
  }
  for(const r of layout.vents){
   const rect=physical(r,mirror),[x0,x1,z0,z1]=rect;
   patch(rect,gasket,.030);
   patch(inset(rect,.022),[.26,.28,.30],.037);
   for(let j=0;j<4;j++){const z=z0+(j+1)*(z1-z0)/5;patch([x0+.05,x1-.05,z-.024,z+.024],vent,.046,1,.009);}
  }
  for(const r of layout.stripes){
   const rect=physical(r,mirror);
   patch(rect,layout.emit?[-4,0,0]:layout.accent,.040,1,.025);
  }
  if(mirror===1){
   // Stencilled class identifiers, actual surface decals, not floating text.
   const number={assault:2,heavy:3,raptor:4,sentinel:5,falcon:6,renegade:7,turtle:8}[type];
   const digits=[[0,1,2,3,4,5],[1,2],[0,1,6,4,3],[0,1,2,3,6],[5,6,1,2],[0,5,6,2,3],[0,5,6,4,2,3],[0,1,2],[0,1,2,3,4,5,6]];
   const cx=width*(type==='heavy'?.76:.68),cz=minZ+depth*.39,size=Math.min(.40,width*.11);
   const segs=[[.12,.88,.86,1],[.84,1,.50,.90],[.84,1,.10,.50],[.12,.88,0,.14],[0,.16,.10,.50],[0,.16,.50,.90],[.12,.88,.43,.57]];
   for(const [j,digit] of [0,number].entries())for(const index of digits[digit]){
    const [a,b,c,d]=segs[index],x=cx+(j-1)*size*.78,z=cz-size*.5;
    patch([x+a*size*.61,x+b*size*.61,z+c*size,z+d*size],[-5,0,0],.049,1,.006);
   }
  }
  if(underside){
   // Sparse underside maintenance doors, visible during looping and banking.
   for(const r of layout.panels.slice(0,2)){const rect=physical(r,mirror);patch(rect,gasket,.009,-1);patch(inset(rect,.05),[.39,.42,.45],.018,-1);}
  }
 }
 return out;
}
export function detailFaces(data){
 const faces=[];for(let i=0;i+26<data.length;i+=27)faces.push({points:[0,9,18].map(k=>data.slice(i+k,i+k+3)),color:data.slice(i+6,i+9)});
 return faces;
}
export function faceSource(points,color,out){
 const rgb=typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255):color;
 if(!Array.isArray(rgb)||rgb.length!==3)return;
 for(let j=1;j<points.length-1;j++){
  const tri=[points[0],points[j],points[j+1]],n=cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])),d=Math.hypot(...n);
  if(d<1e-8)continue;
  for(const p of tri)out.push(...p,...n.map(v=>v/d),...rgb);
 }
}
