// Bounded client-side exhaust history. Each projectile owns its trail; no
// synthetic connecting line between separate missiles, or across map resets.
import {MISSILE_NOZZLE} from './missile-visual.js?v=3';
const sub=(a,b)=>a.map((v,k)=>v-b[k]),add=(a,b)=>a.map((v,k)=>v+b[k]),mul=(a,n)=>a.map(v=>v*n);
const length=a=>Math.hypot(...a),unit=a=>mul(a,1/(length(a)||1));
export const TRAIL_LIMIT=480;
export function createMissileTrails(){
 const active=new Map();let segments=[],clock=0,scene=null,lastTime=-Infinity;
 return {update(shots,dt,map,time,quality=1,preview=false){
  if(scene!==map||preview||time<lastTime-.25||dt>.4){active.clear();segments=[];clock=0;}
  scene=map;lastTime=time;clock+=Math.min(.1,Math.max(0,dt));
  const live=new Set(),space=map==='space',spacing=quality<.8?12:7;
  for(const s of shots){
   if(!s.missile)continue;
   live.add(s.id);
   const nozzle=add(s.pos,mul(unit(s.vel),MISSILE_NOZZLE)),prev=active.get(s.id);
   if(!prev||prev.owner!==s.owner||length(sub(nozzle,prev.pos))>85){
    active.set(s.id,{pos:nozzle,owner:s.owner});continue;
   }
   const delta=sub(nozzle,prev.pos),dist=length(delta);
   if(dist<spacing)continue;
   const n=Math.min(12,Math.floor(dist/spacing));
   const dir=unit(delta);
   for(let i=0;i<n;i++){
    const a=add(prev.pos,mul(dir,i*spacing)),b=add(a,mul(dir,spacing));
    segments.push({a,b,born:clock,life:space?.70:1.55,seed:((s.id*31+i*17)%97)/97});
   }
   prev.pos=add(prev.pos,mul(dir,n*spacing));
  }
  for(const id of active.keys())if(!live.has(id))active.delete(id);
  segments=segments.filter(p=>clock-p.born<p.life).slice(-TRAIL_LIMIT);
  return segments.map(p=>{
   const age=(clock-p.born)/p.life;
   const heat=(1-age)**5;
   const base=space?[.67,.76,.87]:[.76,.75,.70];
   const color=base.map((v,i)=>v+( [1,.75,.45][i]-v)*heat*.34);
   return {...p,pos:mul(add(p.a,p.b),.5),radius:(space?.48:.73)+age*(space?1.1:2.6),
    opacity:(space?.32:.48)*(1-age)**1.65,color,heat};
  });
 }};
}
