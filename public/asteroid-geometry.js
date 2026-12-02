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
 for(let i=0;i<=Math.max(0,Math.min(3,lod|0));i++){
  const cache=new Map(),mid=(a,b)=>{const key=Math.min(a,b)+':'+Math.max(a,b);if(!cache.has(key)){cache.set(key,v.length);v.push(unit(v[a].map((x,j)=>x+v[b][j])));}return cache.get(key);};
  faces=faces.flatMap(([a,b,c])=>{const d=mid(a,b),e=mid(b,c),g=mid(c,a);return [[a,d,g],[b,e,d],[c,g,e],[d,e,g]];});
 }
 const craters=Array.from({length:craterCount},()=>{const y=rng()*2-1,a=rng()*Math.PI*2,k=Math.sqrt(1-y*y);return {p:[k*Math.cos(a),y,k*Math.sin(a)],r:.14+rng()*.32,depth:.04+rng()*.15};});
 const elong=family%6===5?[1.28,.68,.80]:[.91+rng()*.18,.73+rng()*.22,.90+rng()*.24];
 const ph=rng()*6.28,noise=(q,k)=>Math.sin(q[0]*k+q[1]*k*.67+ph)*Math.cos(q[2]*k*.83-q[0]*k*.39+ph);
 const pos=v.map(q=>{
  let r=1+roughness*(.19*noise(q,4.7)+.09*noise(q,12.1)+.035*noise(q,31.7));
  for(const c of craters){const d=Math.hypot(...sub(q,c.p))/c.r;r-=c.depth*Math.exp(-d*d*3);r+=c.depth*.34*Math.exp(-((d-1)**2)*20);}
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
  const tone=.79+.26*(.5+.5*noise(v[i],14.5));
  out.push(...pos[i],...n,...base.map(x=>Math.min(1,x*tone*1.65)));
 }
 return out;
}
export function createAsteroidLODCache(mesh){
 const cache=new Map();
 return (variant,lod)=>{
  const id=(variant%12+12)%12,key=id+':'+lod;
  if(!cache.has(key))cache.set(key,mesh(asteroidGeometry({seed:2003+id*173,family:id%6,lod})));
  return cache.get(key);
 };
}
