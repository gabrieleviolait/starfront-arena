// Conservative hierarchy over static convex-part bounds. Exact old AABB
// predicate at leaves; original part order preserves equal-time contact ties.
export function overlapsSweep(box,a,b,r){
 for(let i=0;i<3;i++)if(Math.min(a[i],b[i])-r>box.max[i]||Math.max(a[i],b[i])+r<box.min[i])return false;
 return true;
}
export function buildPartIndex(parts){
 function build(ids){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const id of ids)for(let k=0;k<3;k++){min[k]=Math.min(min[k],parts[id].min[k]);max[k]=Math.max(max[k],parts[id].max[k]);}
  if(ids.length<=8)return {min,max,ids};
  let axis=0;for(let k=1;k<3;k++)if(max[k]-min[k]>max[axis]-min[axis])axis=k;
  ids.sort((a,b)=>(parts[a].min[axis]+parts[a].max[axis])-(parts[b].min[axis]+parts[b].max[axis])||a-b);
  const mid=ids.length>>1;
  return {min,max,left:build(ids.slice(0,mid)),right:build(ids.slice(mid))};
 }
 return parts.length?build(parts.map((_,i)=>i)):null;
}
export function queryPartIndex(index,parts,a,b,r){
 const ids=[];
 function visit(node){
  if(!node||!overlapsSweep(node,a,b,r))return;
  if(node.ids){for(const id of node.ids)if(overlapsSweep(parts[id],a,b,r))ids.push(id);}
  else{visit(node.left);visit(node.right);}
 }
 visit(index);ids.sort((a,b)=>a-b);return ids.map(id=>parts[id]);
}
const indices=new WeakMap();
export function indexedParts(parts,a,b,r){
 if(parts.length<=16)return parts;
 let index=indices.get(parts);if(!index){index=buildPartIndex(parts);indices.set(parts,index);}
 return queryPartIndex(index,parts,a,b,r);
}
