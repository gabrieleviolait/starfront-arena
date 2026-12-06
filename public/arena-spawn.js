// Safe arena deployment. Team zones remain fixed across deaths and rounds.
import {mapSpawnCandidates,mapFlightClear,mapLineClear} from './maps.js?v=4';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),length=a=>Math.hypot(...a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const forward=(yaw,pitch=0)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
// Carrier uses port/starboard; outdoor arenas use north/south.
export const SPAWN_SECTORS=Object.freeze({
 space:{axis:2,edge:650,x:440,z:1000,alt:[-160,0,160]},
 carrier:{axis:0,edge:140},
 city:{axis:2,edge:430,x:480,z:730,alt:[190,285,365]},
 arctic:{axis:2,edge:400,x:470,z:720,alt:[150,240,330]},
 jungle:{axis:2,edge:400,x:470,z:720,alt:[185,285,370]},
 egypt:{axis:2,edge:760,x:720,z:1300,alt:[160,260,430]},
 inferno:{axis:2,edge:650,x:720,z:1200,alt:[380,460,540]}
});
export function spawnZone(map,pos,team){
 const {axis,edge}=SPAWN_SECTORS[map];
 const side=team==='blue'?-1:1;
 return pos[axis]*side>=edge?2:pos[axis]*side>0?1:0;
}
const pools=new Map();
export function arenaSpawnCandidates(map){
 if(pools.has(map))return pools.get(map);
 const config=SPAWN_SECTORS[map],candidates=[...mapSpawnCandidates(map,0,true)];
 if(map==='carrier'){
  // Expand existing mapped hangar positions only; geometry validates all offsets.
  for(const c of [...candidates])for(const dx of [-20,20])for(const dz of [-20,20]){
   candidates.push({...c,pos:add(c.pos,[dx,0,dz])});
  }
 }else{
  for(const side of [-1,1])for(const x of [-config.x,-config.x*.5,0,config.x*.5,config.x])
   for(const z of [config.z,config.z*.79])for(const y of config.alt){
    const pos=[x,y,side*z],yaw=Math.atan2(-x,-(0-pos[2]));
    candidates.push({pos,yaw,pitch:0});
   }
 }
 const unique=[...new Map(candidates.map(c=>[c.pos.join(','),c])).values()];
 pools.set(map,unique);return unique;
}
function pointSegment(p,a,b){
 const d=sub(b,a),t=clamp(dot(sub(p,a),d)/(dot(d,d)||1),0,1);
 return length(sub(p,add(a,mul(d,t))));
}
function projectedClearance(other,pos,end,radius){
 const pad=radius+other.radius;
 const future=add(other.pos,mul(other.vel??[0,0,0],.65));
 return Math.min(pointSegment(other.pos,pos,end),pointSegment(future,pos,end))-pad;
}
export function selectArenaSpawn(map,ship,team,slot,players,time=0,hazards=[]){
 const all=arenaSpawnCandidates(map),n=all.length,ranked=[];
 const clearance=ship.radius+3;
 const enemies=players.filter(p=>!team||p.team!==team);
 const cap=map==='carrier'?420:1100;
 const departureLength=Math.max(ship.minSpeed*1.5,Math.min(map==='carrier'?48:95,ship.speed*.85));
 for(let i=0;i<n;i++){
  const c=all[(i+slot*7)%n],pos=c.pos,dir=forward(c.yaw,c.pitch),end=add(pos,mul(dir,departureLength));
  const nearest=players.reduce((d,p)=>Math.min(d,length(sub(pos,p.pos))-p.radius-ship.radius),Infinity);
  const traffic=players.reduce((d,p)=>Math.min(d,projectedClearance(p,pos,end,ship.radius)),Infinity);
  const threat=enemies.reduce((d,p)=>Math.min(d,length(sub(pos,p.pos))-p.radius-ship.radius),Infinity);
  const zone=team?spawnZone(map,pos,team):2;
  const hazard=hazards.reduce((d,h)=>Math.min(d,pointSegment(pos,h.pos,add(h.pos,mul(h.vel??[0,0,0],1.5)))-h.radius-ship.radius),Infinity);
  // Never trade an immediate collision for more distant opponents.
  const safe=nearest>=18&&traffic>=10&&hazard>=18;
  const score=Math.min(threat,cap)+.45*Math.min(nearest,cap)+.2*Math.min(traffic,cap)+.12*Math.min(hazard,cap);
  ranked.push({c,zone,safe,score,end});
 }
 ranked.sort((a,b)=>Number(b.safe)-Number(a.safe)||b.zone-a.zone||b.score-a.score);
 let fallback=null;
 for(const {c,end,safe} of ranked){
  const pos=c.pos;
  if(!mapFlightClear(map,pos,pos,clearance,time))continue;
  // Try the designed departure first; alternate headings escape close obstacles.
  for(const angle of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
   const yaw=c.yaw+angle,pitch=angle===0?(c.pitch??0):0;
   const dest=add(pos,mul(forward(yaw,pitch),departureLength));
   if(!mapFlightClear(map,pos,dest,clearance,time))continue;
   if(players.some(p=>projectedClearance(p,pos,dest,ship.radius)<0))continue;
   if(hazards.some(h=>pointSegment(pos,h.pos,add(h.pos,mul(h.vel??[0,0,0],1.5)))<h.radius+ship.radius))continue;
   const chosen={pos:[...pos],yaw,pitch};
   if(safe)return chosen;
   fallback??=chosen;
  }
 }
 if(fallback)return fallback;
 // Rare fully congested arena: choose a geometry-safe position and short departure
 // instead of returning an unchecked coordinate inside an obstacle.
 for(const {c} of ranked){
  const pos=c.pos,short=add(pos,mul(forward(c.yaw,c.pitch),ship.minSpeed));
  if(mapFlightClear(map,pos,short,ship.radius+1,time)&&mapFlightClear(map,pos,pos,ship.radius+1,time))return {...c,pos:[...pos]};
 }
 return null;
}
