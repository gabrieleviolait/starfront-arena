import {geometryJob} from './geometry-client.js?v=1';
// Deterministic icosphere geology, independent of collision solids.
const unit=p=>{const l=Math.hypot(...p)||1;return p.map(v=>v/l);};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const ROCK_FAMILIES=Object.freeze([[.45,.42,.40],[.57,.48,.38],[.35,.39,.43],[.38,.46,.49],[.52,.47,.42],[.43,.37,.32]]);
export function asteroidLOD(pixels,quality=1,previous){
 const cap=quality<.8?1:3,limits=[10,32,95];
 let lod=Math.min(cap,pixels>95?3:pixels>32?2:pixels>10?1:0);
 if(Number.isInteger(previous)&&previous>=0&&previous<=cap){
  lod=previous;while(lod<cap&&pixels>limits[lod]*1.12)lod++;while(lod>0&&pixels<limits[lod-1]*.88)lod--;
 }
 return lod;
}
export function asteroidGeometry({seed=1,family=0,lod=2,craterCount=9,roughness=.65}={}){
 let state=seed>>>0;
 const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const phi=(1+Math.sqrt(5))/2;
 const v=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(unit);
 let faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 let chosenFaces;
 const level=Math.max(0,Math.min(3,lod|0));
 for(let i=0;i<4;i++){
  const cache=new Map(),mid=(a,b)=>{const key=Math.min(a,b)+':'+Math.max(a,b);if(!cache.has(key)){cache.set(key,v.length);v.push(unit(v[a].map((x,j)=>x+v[b][j])));}return cache.get(key);};
  faces=faces.flatMap(([a,b,c])=>{const d=mid(a,b),e=mid(b,c),g=mid(c,a);return [[a,d,g],[b,e,d],[c,g,e],[d,e,g]];});
  if(i===level)chosenFaces=faces;
 }
 faces=chosenFaces;
 const craters=Array.from({length:craterCount},()=>{const y=rng()*2-1,a=rng()*Math.PI*2,k=Math.sqrt(1-y*y);return {p:[k*Math.cos(a),y,k*Math.sin(a)],r:.14+rng()*.32,depth:.04+rng()*.15};});
 const geology=[[[1.04,.92,1.02],1.16,1.10],[[1.12,.77,.96],.85,1.0],[[1.04,.83,.94],.64,.72],[[1.12,.76,.98],.95,.90],[[1.02,.91,1.02],.78,1.30],[[1.30,.64,.78],1.02,.85]][((family%6)+6)%6];
 const elong=geology[0].map(x=>x*(.93+rng()*.14));
 const ph=rng()*6.28;
 const hash=(x,y,z)=>{let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^(seed|0);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296;};
 const noise=(q,k)=>{
  const p=q.map((v,i)=>v*k+ph*(i+1)),i=p.map(Math.floor),a=p.map((v,j)=>v-i[j]).map(v=>v*v*(3-2*v));
  let n=0;for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++)n+=hash(i[0]+x,i[1]+y,i[2]+z)*(x?a[0]:1-a[0])*(y?a[1]:1-a[1])*(z?a[2]:1-a[2]);
  return n*2-1;
 };
 const pos=v.map(q=>{
  let r=1+roughness*geology[1]*(.29*noise(q,3.7)+.13*noise(q,10.1)+.047*noise(q,27.7));
  for(const c of craters){const d=Math.hypot(...sub(q,c.p))/c.r;r-=c.depth*geology[2]*Math.exp(-d*d*3);r+=c.depth*.30*Math.exp(-((d-1)**2)*20);}
  return q.map((x,i)=>x*Math.max(.65,r)*elong[i]);
 });
 // Normalize extent, so no decorative rock exceeds its conservative bound.
 const extent=Math.max(...pos.map(p=>Math.hypot(...p)));for(const p of pos)for(let k=0;k<3;k++)p[k]/=extent;
 const normals=pos.map(()=>[0,0,0]),tris=[];
 for(const raw of faces){
  let [a,b,c]=raw,n=cross(sub(pos[b],pos[a]),sub(pos[c],pos[a]));
  if(dot(n,pos[a])<0){[b,c]=[c,b];n=n.map(v=>-v);}
  for(const i of [a,b,c])for(let k=0;k<3;k++)normals[i][k]+=n[k];
  tris.push({ids:[a,b,c],normal:unit(n)});
 }
 const out=[],base=ROCK_FAMILIES[family%ROCK_FAMILIES.length]||ROCK_FAMILIES[0];
 for(const {ids,normal} of tris)for(const i of ids){
  const n=unit(normals[i].map((x,k)=>unit(normals[i])[k]*.72+normal[k]*.28));
  const tone=.72+.40*(.5+.5*noise(v[i],14.5));
  out.push(...pos[i],...n,...base.map(x=>Math.min(1,x*tone*1.65)));
 }
 return out;
}
export function createAsteroidLODCache(mesh){
 const cache=new Map();
 const get=(variant,lod)=>{
  const id=(variant%12+12)%12,key=id+':'+lod;
  if(!cache.has(key))cache.set(key,mesh(asteroidGeometry({seed:2003+id*173,family:id%6,lod})));
  return cache.get(key);
 };
 get.prepare=async(variant,lod)=>{
  const id=(variant%12+12)%12,key=id+':'+lod;
  if(cache.has(key))return cache.get(key);
  try{
   const {vertices}=await geometryJob('rock',{seed:2003+id*173,family:id%6,lod});
   if(!cache.has(key))cache.set(key,mesh(vertices));
   return cache.get(key);
  }catch{return get(variant,lod);}
 };
 return get;
}

export function createCanvasAsteroidCache(){
 return createAsteroidLODCache(data=>{
  const faces=[];
  for(let i=0;i<data.length;i+=27){
   const points=[data.slice(i,i+3),data.slice(i+9,i+12),data.slice(i+18,i+21)];
   const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
   const color=[0,1,2].map(k=>(data[i+6+k]+data[i+15+k]+data[i+24+k])/3);
   faces.push({points,normal,color});
  }
  return faces;
 });
}
