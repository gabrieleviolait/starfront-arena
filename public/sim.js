import {STEALTH_RULES,isStealthed,isCloaked,stealthAmount} from './stealth.js?v=3';
export {STEALTH_RULES,isStealthed,isCloaked,stealthAmount} from './stealth.js?v=3';
import {selectArenaSpawn} from './arena-spawn.js?v=3';
import {LASER_MUZZLES} from './laser-mounts.js?v=heavy85';
import {missileMounts} from './missile-mounts.js?v=3';
import {TURTLE_RADIUS} from './turtle-spec.js?v=3';
import {cleanLivery} from './ship-liveries.js?v=7';
import {createHazards,stepHazards,hazardSnapshot,sweptImpact} from './hazards.js?v=2';
import {guideMissile,turnTowards,MISSILE_RULES,missileRules} from './missile-guidance.js?v=6';
import {cleanMap,clearPosition,altitudeLimits,moveInside,hasCover,mapSpawn,mapSpawnCandidates,moveOnMap,mapFlightClear,mapLineClear,mapWallHit,mapWaypoint,mapCombatPassages,SPACE_RADIUS,SPACE_ALTITUDE} from './maps.js?v=khemet96';
// Shared deterministic-enough server simulation. World units are arbitrary.
export const TICK=1/20, LIMIT=16, ARENA=SPACE_RADIUS, FLIGHT_VERSION=96;
// Wing, middle dorsal, and rear dorsal damage follow the muzzle order.
const LASER_DAMAGE_BY_MUZZLE={
  heavy:[8.75,8.75,8.75,8.75,8,8],
  turtle:[9,9,9,9,8,8,8,8]
};
const laserSalvoDamage=ship=>LASER_DAMAGE_BY_MUZZLE[ship].reduce((total,damage)=>total+damage,0);
export const SHIPS={
  interceptor:{name:'Viper',role:'Interceptor',hp:70,shield:50,minSpeed:30,speed:106,boost:197,turn:2.45,damage:15,rate:.13,missileDamage:40,response:4.7,boostResponse:5.9,radius:2.9,color:[.28,.8,1]},
  assault:{name:'Raven',role:'Assault',hp:115,shield:105,minSpeed:24,speed:86,boost:160,turn:1.82,damage:22,rate:.21,missileDamage:48,response:3.6,boostResponse:4.9,radius:3.3,color:[.95,.49,.20]},
  heavy:{name:'Titan',role:'Heavy',hp:200,shield:185,minSpeed:18,speed:62,boost:117,turn:1.24,damage:laserSalvoDamage('heavy'),rate:.32,missileDamage:60,response:2.4,boostResponse:3.4,radius:4.5,color:[.65,.78,.45]},
  raptor:{name:'Raptor',role:'Strike',hp:92,shield:85,minSpeed:21,speed:84,boost:159,turn:1.68,damage:39,rate:.27,missileDamage:84,response:3.2,boostResponse:4.4,radius:3.5,color:[.96,.21,.32]},
  sentinel:{name:'Sentinel',role:'Guardian',hp:135,shield:185,minSpeed:20,speed:78,boost:144,turn:1.50,damage:24,rate:.28,missileDamage:50,response:3.3,boostResponse:4.4,radius:4.2,color:[.34,.72,.95]},
  falcon:{name:'Falcon',role:'Scout',hp:98,shield:85,minSpeed:27,speed:102,boost:191,turn:2.08,damage:17,rate:17/90,missileDamage:44,response:4.1,boostResponse:5.3,radius:2.9,color:[.76,.63,.24]},
  renegade:{name:'Renegade',role:'Raider',hp:105,shield:90,minSpeed:25,speed:82,boost:157,turn:1.62,damage:32,rate:.25,missileDamage:56,response:3.85,boostResponse:5.0,radius:3.5,color:[.90,.22,.29]},
  turtle:{name:'Turtle',role:'Dreadnought',hp:320,shield:260,minSpeed:12,speed:48,boost:89,turn:.76,damage:laserSalvoDamage('turtle'),rate:.29,missileDamage:76,response:1.75,boostResponse:2.55,radius:TURTLE_RADIUS,color:[.35,.76,.70]}
};
export const CHAOZ_SPEED_MULTIPLIER=2;
const CHAOZ_SHIPS=Object.fromEntries(Object.entries(SHIPS).map(([id,s])=>[id,Object.freeze({...s,minSpeed:s.minSpeed*CHAOZ_SPEED_MULTIPLIER,speed:s.speed*CHAOZ_SPEED_MULTIPLIER,boost:s.boost*CHAOZ_SPEED_MULTIPLIER})]));
export const flightStats=p=>(p.chaoz===true?CHAOZ_SHIPS:SHIPS)[p.ship];
export const BOOST_OVERHEAT=3, BOOST_DRAIN=10, BOOST_RECHARGE=20;
export const REPAIR_HP=.25, REPAIR_SHIELD=.35, HP_COOLDOWN=27, SHIELD_COOLDOWN=18;
export const ROLL_COOLDOWN=5, ROLL_DURATION=.6;
export const LOCK_DOT=.96, LOCK_TIME=.35, LASER_SPEED=500;
export const LOCK_TRACK_SECONDS=5, LOCK_TRACK_RANGE=1.15, LOCK_VIEW_DOT=.70;
export const missileReload=ship=>ship==='heavy'||ship==='turtle'?1.6:ship==='raptor'?2.7:ship==='renegade'?2.9:ship==='falcon'||ship==='assault'?3.0:3.2;
// OVERDRIVE bolts have constant forward separation speed from their firing ship.
export function laserSpeed(p,forward=basis(p.yaw||0,p.pitch||0).f){
 if(p.chaoz!==true)return LASER_SPEED;
 return LASER_SPEED*CHAOZ_SPEED_MULTIPLIER+Math.max(0,dot(p.vel||[0,0,0],forward));
}
// Preserve the established relative attack ranges, then apply common balance multipliers.
const legacyRangeStats=(id,s)=>id==='heavy'?{...s,damage:35,turn:1.12}:id==='raptor'?{...s,damage:38,rate:.30,missileDamage:66}:id==='sentinel'?{...s,damage:20,turn:1.60}:id==='renegade'?{...s,damage:27,turn:1.78}:s;
const roster=Object.entries(SHIPS).filter(([id])=>id!=='turtle').map(([id,s])=>legacyRangeStats(id,s));
const maxDps=Math.max(...roster.map(s=>s.damage/s.rate));
const maxAttack=Math.max(...roster.map(s=>s.missileDamage));
const maxAgility=Math.max(...roster.map(s=>s.turn));

const BASE_ATTACK_RANGES=Object.fromEntries(Object.entries(SHIPS).map(([id,s])=>{
  const baseline=legacyRangeStats(id,s);
  const dps=(baseline.damage/baseline.rate)/maxDps, attack=baseline.missileDamage/maxAttack, agility=baseline.turn/maxAgility;
  if(id==='turtle')return [id,{laser:590,missile:630}];
  return [id,{
    laser:Math.round(410+200*(.58*dps+.42*agility)),
    missile:Math.round(440+240*(.50*attack+.20*dps+.30*agility))
  }];
}));
export const ATTACK_RANGE_MULTIPLIERS=Object.freeze({laser:.90,missile:1});
const CLASS_LASER_RANGE_MULTIPLIERS={heavy:1.10,turtle:1.18};
export const ATTACK_RANGES=Object.fromEntries(Object.entries(BASE_ATTACK_RANGES).map(([id,r])=>[id,{
  laser:Math.round(r.laser*ATTACK_RANGE_MULTIPLIERS.laser*(CLASS_LASER_RANGE_MULTIPLIERS[id]??1)),
  missile:Math.round(r.missile*ATTACK_RANGE_MULTIPLIERS.missile)
}]));
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const add=(a,b)=>a.length===3?[a[0]+b[0],a[1]+b[1],a[2]+b[2]]:a.map((v,i)=>v+b[i]),sub=(a,b)=>a.length===3?[a[0]-b[0],a[1]-b[1],a[2]-b[2]]:a.map((v,i)=>v-b[i]),mul=(a,n)=>a.length===3?[a[0]*n,a[1]*n,a[2]*n]:a.map(v=>v*n),dot=(a,b)=>a.length===3?((0+a[0]*b[0])+a[1]*b[1])+a[2]*b[2]:a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>a.length===3?Math.hypot(a[0],a[1],a[2]):Math.hypot(...a),unit=a=>mul(a,1/(length(a)||1));
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const angleDelta=(target,current)=>wrapAngle(target-current);
export function basis(y,p,r=0){const f=[Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)],rr=[Math.cos(y),0,Math.sin(y)],u=cross(rr,f);return {f,r:add(mul(rr,Math.cos(r)),mul(u,Math.sin(r))),u:add(mul(u,Math.cos(r)),mul(rr,-Math.sin(r)))}}
export const isRolling=p=>!p.dead&&p.rollCd>ROLL_COOLDOWN-ROLL_DURATION+1e-8;
export function shipRoll(p){
  const progress=isRolling(p)?(ROLL_COOLDOWN-p.rollCd)/ROLL_DURATION:0;
  return p.roll+Math.PI*2*progress;
}
export const BARRAGE_RULES=Object.freeze({id:'barrage',cooldown:30,count:18,range:240,speed:330,fuse:4.5,blastRadius:13,splash:10});
// Each Storm missile deals half the damage of one ordinary guided missile (rounded to the nearest integer).
// The original maximum area damage of 10 is shared by all Storm classes.
export function barrageDamage(ship){
 if(SHIP_SKILLS[ship]!==BARRAGE_RULES)return null;
 const damage=Math.round(SHIPS[ship].missileDamage/4);
 return {damage,splash:BARRAGE_RULES.splash,total:damage*BARRAGE_RULES.count};
}
export const BARRIER_RULES=Object.freeze({id:'barrier',duration:3,cooldown:45});
export const hasBarrierSkill=ship=>['sentinel','heavy','turtle'].includes(ship);
export const barrierActive=(p,time)=>!!p&&!p.dead&&hasBarrierSkill(p.ship)&&(p.barrierUntil||0)>time+1e-8;
export const SKILL_UNLOCK_KILLS=5;
export const skillUnlocked=(p,competitive=true)=>!!p&&(!competitive||(p.kills??0)>=SKILL_UNLOCK_KILLS);
export const SHIP_SKILLS=Object.freeze(Object.fromEntries(Object.keys(SHIPS).map(id=>[id,id==='interceptor'?STEALTH_RULES:hasBarrierSkill(id)?BARRIER_RULES:BARRAGE_RULES])));
export const neutral=()=>({yaw:0,pitch:0,roll:0,bank:0,throttle:0,strafe:0,lift:0,boost:false,fire:false,missile:false,skill:false,changeLock:false,repairHp:false,repairShield:false,evasiveRoll:false,stopFlight:false,resumeFlight:false});
export function cleanInput(d){const axis=k=>typeof d?.[k]==='number'&&Number.isFinite(d[k])?clamp(d[k],-1,1):0;return {yaw:axis('yaw'),pitch:axis('pitch'),roll:axis('roll'),bank:axis('bank'),throttle:axis('throttle'),strafe:axis('strafe'),lift:axis('lift'),boost:d?.boost===true,fire:d?.fire===true,missile:d?.missile===true,skill:d?.skill===true,changeLock:d?.changeLock===true,repairHp:d?.repairHp===true,repairShield:d?.repairShield===true,evasiveRoll:d?.evasiveRoll===true,stopFlight:d?.stopFlight===true,resumeFlight:d?.resumeFlight===true}}
export const cleanName=(n)=>String(n??'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,20)||'Pilot';
export const ASSIST_WINDOW=5;
// Per-life damage history stays on the server, never in player snapshots.
const recentDamage=new WeakMap();
function rememberDamage(w,victim,attacker,amount){
  if(amount<=0||attacker===victim.id||!w.players.has(attacker)||sameTeam(w.players.get(attacker),victim))return;
  let hits=recentDamage.get(victim);if(!hits){hits=new Map();recentDamage.set(victim,hits);}
  for(const [id,time] of hits)if(w.time-time>ASSIST_WINDOW+1e-8||!w.players.has(id))hits.delete(id);
  hits.set(attacker,w.time);
}
function awardAssists(w,victim,killer){
  const hits=recentDamage.get(victim);recentDamage.delete(victim);
  if(!hits)return;
  for(const [id,time] of hits){
    const pilot=w.players.get(id);
    if(!pilot||pilot===victim||sameTeam(pilot,victim)||id===killer?.id||w.time-time>ASSIST_WINDOW+1e-8)continue;
    pilot.assists=(pilot.assists||0)+1;
    event(w,'assist',{id:pilot.id,owner:pilot.id,victim:victim.name,victimId:victim.id,pos:[...victim.pos]});
  }
}
export const cleanMode=mode=>mode==='tdm'?'tdm':'ffa';
export const sameTeam=(a,b)=>!!a?.team&&a.team===b?.team;
export const teamForSlot=slot=>slot%2===0?'blue':'red';
export function makeWorld(map='space',chaoz=false){return {map:cleanMap(map),chaoz:chaoz===true,time:0,players:new Map(),shots:[],events:[],nextShot:1,hazards:createHazards(),disableHazards:false}}
// Local exploration deliberately has no match state, bots or lethal damage.
export function makeFreeFlight(map,id,name,ship,livery,missileLivery='base'){
 const world=makeWorld(map);
 world.freeFlight=true;
 spawn(world,id,name,ship,false,livery,world.players.size,missileLivery);
 return world;
}
function placePilot(w,p,slot,respawn=false){
  const ship=flightStats(p);
  if(w.match){
    const others=[...w.players.values()].filter(other=>other.id!==p.id&&!other.dead&&other.hp>0).map(other=>({...other,radius:SHIPS[other.ship].radius}));
    const choice=selectArenaSpawn(w.map,ship,p.team,slot,others,w.time,w.hazards.objects);
    if(choice){
      const {pos,yaw,pitch=0}=choice;
      Object.assign(p,{pos,yaw,pitch,vel:mul(basis(yaw,pitch).f,ship.minSpeed)});
      return;
    }
  }
  const enemies=[...w.players.values()].filter(other=>other.id!==p.id&&!other.dead);
  let best, bestDistance=-Infinity;
  for(const candidate of mapSpawnCandidates(w.map,slot,respawn)){
    const {pos,yaw,pitch=0}=candidate;
    let distance=Infinity;
    for(const enemy of enemies){
      const offset=sub(pos,enemy.pos);
      distance=Math.min(distance,dot(offset,offset));
    }
    if(distance<=bestDistance)continue;
    const departure=add(pos,mul(basis(yaw,pitch).f,ship.minSpeed));
    const clearance=ship.radius+2;
    if(!mapFlightClear(w.map,pos,pos,clearance,w.time)||
      !mapFlightClear(w.map,pos,departure,clearance,w.time))continue;
    best=candidate;
    bestDistance=distance;
    if(!enemies.length)break;
  }
  const {pos,yaw,pitch=0}=best??mapSpawn(w.map,slot);
  Object.assign(p,{pos,yaw,pitch,vel:mul(basis(yaw,pitch).f,ship.minSpeed)});
}

export function spawn(w,id,name,ship='assault',bot=false,livery='base',slot=w.players.size,missileLivery='base'){
  if(!Object.hasOwn(SHIPS,ship))ship='assault';
  const s=SHIPS[ship];
  const p={id,name:cleanName(name),ship,livery:cleanLivery(livery),missileLivery:cleanLivery(missileLivery),bot,map:w.map,chaoz:w.chaoz===true,team:w.match?.mode==='tdm'?teamForSlot(slot):null,roll:0,bank:0,bankRate:0,
    hp:s.hp,shield:s.shield,energy:100,kills:0,assists:0,deaths:0,dead:0,protect:2,cd:0,missileCd:0,skillCd:0,skillRequested:false,barrierUntil:0,stealthActive:false,stealthHidden:false,stealthSince:0,stealthUntil:0,stealthRevealAt:null,stealthRevealFrom:0,rollCd:0,
    rollRequested:false,lockRequested:false,manualLockId:null,lockRetained:false,lockLostTime:0,stopped:false,damageAgo:99,input:neutral(),lastInput:w.time,seq:0,lockId:null,lockTime:0,
    wallReleaseTime:0,wallReleaseNormal:null,hpCd:0,shieldCd:0,hpPressed:false,shieldPressed:false,boosting:false,boostLocked:false,boostOverheat:0,boostBlend:0,gravityFactor:1};
  placePilot(w,p,slot);
  w.players.set(id,p);
  return p;
}
// A manual bank is independent of the evasive 360-degree roll. Positive
// input lowers the right wing; the nose remains stable with a centered stick.
export const MAX_BANK=86*Math.PI/180;
// Exact critically damped response: zero initial angular acceleration spikes,
// continuous velocity during a reversal, and no frame-rate dependent overshoot.
export function bankResponse(value,rate,command,dt){
 const goal=clamp(Number(command)||0,-1,1);
 const omega=6.2,t=Math.max(0,dt),e=Math.exp(-omega*t);
 const error=value-goal,c=rate+omega*error;
 let bank=goal+(error+c*t)*e;
 let bankRate=(rate-omega*c*t)*e;
 if(bank>1||bank<-1){bank=clamp(bank,-1,1);bankRate=0;}
 if(Math.abs(bank-goal)<.00025&&Math.abs(bankRate)<.002){bank=goal;bankRate=0;}
 return {bank,bankRate};
}
export function bankHull(p){
 const radius=SHIPS[p.ship].radius;
 const t=clamp(Math.abs(p.bank||0)/.24,0,1),blend=t*t*(3-2*t);
 if(blend<1e-8)return {radius,offsets:[[0,0,0]]};
 const right=basis(p.yaw,p.pitch,p.roll).r,span=radius*.36*blend;
 // Morph continuously between sphere and flattened capsule instead of
 // switching collision shapes as soon as the keyboard command changes.
 return {radius:radius-span,offsets:[mul(right,-span),[0,0,0],mul(right,span)]};
}
export function moveShipOnMap(p,pos,vel,dt,time=0){
 const hull=bankHull(p);
 if(hull.offsets.length===1)return moveOnMap(p.map,pos,vel,dt,hull.radius,time);
 const results=hull.offsets.map(offset=>{
  const result=moveOnMap(p.map,add(pos,offset),vel,dt,hull.radius,time);
  return {...result,pos:sub(result.pos,offset)};
 });
 if(results.every(m=>!m.hit&&!m.obstacle))return results[1];
 // Accept a slide only if every wing/body probe can follow it.
 const travel=mul(vel,dt);
 const valid=dest=>hull.offsets.every(o=>mapFlightClear(p.map,add(pos,o),add(dest,o),hull.radius,time));
 results.sort((a,b)=>dot(sub(b.pos,pos),travel)-dot(sub(a.pos,pos),travel));
 for(const m of results)if(valid(m.pos))return {...m,hit:true,obstacle:results.some(r=>r.obstacle)||undefined};
 // Conservative fallback when probes disagree about a corner: use the
 // longest clear straight prefix instead of allowing a wing through a wall.
 let lo=0,hi=1;
 for(let j=0;j<12;j++){const t=(lo+hi)*.5;if(valid(add(pos,mul(travel,t))))lo=t;else hi=t;}
 return {pos:add(pos,mul(travel,lo)),vel:mul(vel,lo),hit:true,obstacle:true};
}
// Short physical wall separation; not a teleport or a change to collision volumes.
export const WALL_RELEASE_TIME=.22;
function hullPathClear(p,from,to,time){
 const hull=bankHull(p);
 return hull.offsets.every(o=>mapFlightClear(p.map,add(from,o),add(to,o),hull.radius,time));
}
function releaseWall(p,moved,incoming,dt,time){
 // Arena limits in Open Space are not physical obstacles.
 if(!(moved.obstacle??moved.hit)||dt<=0)return moved;
 const lost=sub(moved.vel,incoming),lostSpeed=length(lost);
 if(lostSpeed<.6)return moved;
 const preferred=unit(lost),directions=[preferred];
 for(let k=0;k<3;k++)if(Math.abs(preferred[k])>.08){
  const n=[0,0,0];n[k]=Math.sign(preferred[k]);directions.push(n);
 }
 const gap=Math.min(.65,12*dt);
 for(const n of directions){
  const dest=add(moved.pos,mul(n,gap));
  if(!hullPathClear(p,moved.pos,dest,time+dt))continue;
  const outward=Math.max(0,dot(moved.vel,n));
  p.wallReleaseNormal=n;p.wallReleaseTime=WALL_RELEASE_TIME;
  return {...moved,pos:dest,vel:add(moved.vel,mul(n,Math.max(0,12-outward)))};
 }
 return moved;
}
export function updateBank(p,i,dt,time=0){
 const s=SHIPS[p.ship],old={yaw:p.yaw,pitch:p.pitch,roll:p.roll,bank:p.bank||0,bankRate:p.bankRate||0};
 const {bank,bankRate}=bankResponse(old.bank,old.bankRate,i.bank,dt);
 const yaw=i.yaw||0,pitch=i.pitch||0;
 // Pitch input can assist a banked turn, but manual banking alone never
 // drags the pilot sideways away from a narrow opening.
 const coordinated=pitch*bank*.65;
 // Pitch is a full circle, not an elevation clamped at the poles.
 // The local right direction reverses relative to world yaw when inverted.
 const inverted=Math.cos(p.pitch)<0?-1:1;
 p.yaw=(p.yaw+(yaw+coordinated)*inverted*s.turn*dt+Math.PI*2)%(Math.PI*2);
 p.pitch=wrapAngle(p.pitch+pitch*(1-.65*Math.abs(bank))*s.turn*dt);
 p.bank=bank;p.bankRate=bankRate;
 // Manual roll follows the damped attitude exactly. Automatic yaw lean is
 // a separate smooth component so it cannot fight a sustained A/D command.
 const auto=old.roll+old.bank*MAX_BANK;
 const autoTarget=-yaw*.68*(1-Math.abs(bank));
 p.roll=-bank*MAX_BANK+auto+(autoTarget-auto)*(1-Math.exp(-dt*5));
 if(!bank&&!old.bank)return;
 // Refuse to rotate a wing through nearby cover. While inside a narrow
 // gap, hold the last clear attitude until there is room to level out.
 const before=bankHull({...p,...old}),after=bankHull(p);
 const safe=after.offsets.every((o,j)=>{
  const prior=before.offsets.length===after.offsets.length?before.offsets[j]:[0,0,0];
  const a=add(p.pos,prior),b=add(p.pos,o);
  return mapFlightClear(p.map,a,b,Math.min(before.radius,after.radius),time)&&mapFlightClear(p.map,b,b,after.radius,time);
 });
 if(!safe){
  // Move as far toward the requested attitude as clearance permits.
  // Stop angular velocity on contact, not the entire flight input instantly.
  const next={yaw:p.yaw,pitch:p.pitch,roll:p.roll,bank:p.bank,bankRate:p.bankRate};
  const fit=a=>{
   p.yaw=old.yaw+angleDelta(next.yaw,old.yaw)*a;
   p.pitch=wrapAngle(old.pitch+angleDelta(next.pitch,old.pitch)*a);
   p.roll=old.roll+(next.roll-old.roll)*a;
   p.bank=old.bank+(next.bank-old.bank)*a;
   const h=bankHull(p);
   return h.offsets.every((o,j)=>{
    const prior=before.offsets.length===h.offsets.length?before.offsets[j]:[0,0,0];
    const a=add(p.pos,prior),b=add(p.pos,o);
    return mapFlightClear(p.map,a,b,Math.min(before.radius,h.radius),time)&&mapFlightClear(p.map,b,b,h.radius,time);
   });
  };
  let lo=0,hi=1;
  for(let j=0;j<7;j++){const mid=(lo+hi)*.5;if(fit(mid))lo=mid;else hi=mid;}
  fit(lo);p.bankRate=0;
 }
}
// Arcade atmospheric flight: thrust balances gravity/drag along the flight axis.
export const CLIMB_LOSS=.25, DIVE_GAIN=.30, GRAVITY_RESPONSE=4.2;
export const hasAtmosphericFlight=map=>map==='city'||map==='arctic'||map==='jungle'||map==='egypt'||map==='inferno';
export function gravitySpeedFactor(map,forwardY){
 if(!hasAtmosphericFlight(map))return 1;
 const y=clamp(forwardY,-1,1);
 return 1-y*(y>=0?CLIMB_LOSS:DIVE_GAIN);
}
// Time-based low-pass filter: identical response for server ticks and render frames.
export function smoothGravityFactor(map,current,forwardY,dt){
 if(!hasAtmosphericFlight(map))return 1;
 const start=Number.isFinite(current)?clamp(current,1-CLIMB_LOSS,1+DIVE_GAIN):1;
 const target=gravitySpeedFactor(map,forwardY);
 return start+(target-start)*(-Math.expm1(-Math.max(0,dt)*GRAVITY_RESPONSE));
}
export function drive(p,i,dt,time=0){const s=flightStats(p);if(p.stopped&&(i.resumeFlight||i.throttle>.35||i.boost))p.stopped=false;if(!p.stopped)updateBank(p,i,dt,time);let b=basis(p.yaw,p.pitch,p.roll);if(p.anchored){p.vel=[0,0,0];p.boosting=false;p.gravityFactor=1;return b}const unlimited=p.chaoz===true;const cooling=!unlimited&&(p.boostOverheat||0)>1e-8;p.boostOverheat=unlimited?0:Math.max(0,(p.boostOverheat||0)-dt);if(p.boostOverheat<1e-8)p.boostOverheat=0;let boost=!p.stopped&&i.boost&&!cooling&&(unlimited||p.energy>0)&&i.throttle>-.45;p.energy=unlimited?100:clamp(p.energy+(boost?-BOOST_DRAIN:BOOST_RECHARGE)*dt,0,100);if(!unlimited&&boost&&p.energy<=1e-8){p.energy=0;p.boostOverheat=BOOST_OVERHEAT;boost=false}p.boostLocked=p.boostOverheat>0;p.boosting=boost;const throttle=clamp(.32+i.throttle*.68,0,1),blendTarget=boost?1:0;let blend=clamp(p.boostBlend||0,0,1);blend+=(blendTarget-blend)*(1-Math.exp(-dt*(boost?5.5:2.7)));if(blend<.001)blend=0;p.boostBlend=blend;
if(p.stopped){
 p.gravityFactor=smoothGravityFactor(p.map,p.gravityFactor,0,dt);
 p.wallReleaseTime=0;p.wallReleaseNormal=null;
 p.vel=mul(p.vel,Math.exp(-dt*5.5));
 if(length(p.vel)<.5)p.vel=[0,0,0];
 const moved=moveShipOnMap(p,p.pos,p.vel,dt,time);
 p.wallContact=moved.obstacle??moved.hit;p.impactSpeed=hasCover(p.map)&&p.wallContact?length(sub(p.vel,moved.vel)):0;
 p.pos=moved.pos;p.vel=moved.vel;return b;
}
// Booster commands full forward thrust without requiring W. A deliberate
 // brake still cancels it; the existing blend and engine response handle release.
 const normalSpeed=s.speed*(boost?1:throttle),boostSpeed=s.boost,targetSpeed=normalSpeed+(boostSpeed-normalSpeed)*blend;
const gravityFactor=p.gravityFactor=smoothGravityFactor(p.map,p.gravityFactor,b.f[1],dt);
// Keep level-flight stats exact. Dive acceleration builds through the existing
// exponential engine response instead of injecting an instantaneous speed jump.
const minimum=s.minSpeed*Math.min(1,gravityFactor);
let wanted=mul(b.f,Math.max(s.minSpeed,targetSpeed)*gravityFactor);
p.wallReleaseTime=Math.max(0,(p.wallReleaseTime||0)-dt);
const normal=p.wallReleaseNormal;
if(!p.wallReleaseTime||!normal||dot(b.f,normal)>.15){p.wallReleaseTime=0;p.wallReleaseNormal=null;}
const releasing=p.wallReleaseTime>0;
if(releasing){
 // Preserve tangential thrust and permit brief recoil even below minimum speed.
 wanted=add(wanted,mul(normal,Math.max(0,10-dot(wanted,normal))));
}
const response=throttle===0?8:s.response+(s.boostResponse-s.response)*blend;
p.vel=add(p.vel,mul(sub(wanted,p.vel),1-Math.exp(-dt*response)));
const forwardSpeed=dot(p.vel,b.f);
if(!releasing&&forwardSpeed<minimum)p.vel=add(p.vel,mul(b.f,minimum-forwardSpeed));
const moved=moveShipOnMap(p,p.pos,p.vel,dt,time);
p.wallContact=moved.obstacle??moved.hit;
p.impactSpeed=hasCover(p.map)&&p.wallContact?length(sub(p.vel,moved.vel)):0;
const released=releaseWall(p,moved,p.vel,dt,time);
p.pos=released.pos;p.vel=released.vel;return b}
function event(w,type,data){w.events.push({type,...data});if(w.events.length>80)w.events.shift()}
const RESPAWN_DELAY=3, DECK_PAUSE=.65, FALL_ACCELERATION=15, FALL_SPEED=31;

export function wreckClearance(ship){
  return ship==='turtle'?2.15:ship==='heavy'?1.45:1.04;
}

function timeToDeck(p){
  const floor=altitudeLimits('carrier',p.pos,wreckClearance(p.ship))[0];
  const distance=Math.max(0,p.pos[1]-floor), speed=-p.vel[1];
  const ramp=(FALL_SPEED-speed)/FALL_ACCELERATION;
  const rampDistance=(speed+FALL_SPEED)*ramp/2;
  return distance<=rampDistance
    ? (Math.sqrt(speed*speed+2*FALL_ACCELERATION*distance)-speed)/FALL_ACCELERATION
    : ramp+(distance-rampDistance)/FALL_SPEED;
}

function moveWreck(p,dt,time){
  if(p.wreckGrounded!==false||dt<=0)return;
  const side=p.deaths%2?1:-1;
  if(p.map!=='carrier'){
    const moved=moveOnMap(p.map,p.pos,p.vel,dt,SHIPS[p.ship].radius,time);
    p.pos=moved.pos;
    p.vel=mul(moved.vel,Math.exp(-dt*.14));
    p.yaw+=side*.24*dt;
    p.pitch+=(.17-p.pitch)*(1-Math.exp(-dt*1.1));
    p.roll+=side*.62*dt;
    return;
  }

  const clearance=wreckClearance(p.ship);
  const hullRadius=SHIPS[p.ship].radius;
  const slideRadius=clearPosition(p.pos,hullRadius)?hullRadius:clearance;
  const slide=moveInside(p.pos,[p.vel[0],0,p.vel[2]],dt,slideRadius);
  const floor=altitudeLimits('carrier',slide.pos,clearance)[0];
  const descent=Math.min(FALL_SPEED,-p.vel[1]+FALL_ACCELERATION*dt);
  const y=Math.min(slide.pos[1],Math.max(floor,slide.pos[1]-descent*dt));
  const tilt=clamp((y-floor)/13,0,1);
  const lean=1-Math.exp(-dt*4);
  const drag=Math.exp(-dt*1.65);
  p.pos=[slide.pos[0],y,slide.pos[2]];
  p.vel=[slide.vel[0]*drag,-descent,slide.vel[2]*drag];
  p.yaw+=side*tilt*.23*dt;
  p.pitch+=(-.025-.44*tilt-p.pitch)*lean;
  p.roll+=(side*(.06+.62*tilt)-p.roll)*lean;
  if(y-floor<.005){
    p.vel=[0,0,0];
    p.pitch=-.025;
    p.roll=side*.06;
    p.wreckGrounded=true;
  }
}

// Render between authoritative ticks without advancing the respawn timer.
export function predictWreck(p,dt,time=0){
  const wreck={...p};
  moveWreck(wreck,dt,time);
  return wreck;
}

function kill(w,p,owner){
  if(p.dead>0)return;
  endStealth(w,p);
  p.barrierUntil=0;
  const velocity=p.vel;
  const roll=shipRoll(p);
  p.roll=Math.atan2(Math.sin(roll),Math.cos(roll));
  p.dead=RESPAWN_DELAY;
  p.stopped=false;
  p.wreckGrounded=false;
  p.boosting=false;
  p.wallContact=false;
  p.wallReleaseTime=0;p.wallReleaseNormal=null;
  clearTargetLock(p);p.lockRequested=false;p.skillRequested=false;
  for(const other of w.players.values())if(other.lockId===p.id||other.manualLockId===p.id)clearTargetLock(other);
  p.deaths++;
  p.hp=0;
  if(w.map==='carrier'){
    const coast=Math.min(.55,34/(Math.hypot(velocity[0],velocity[2])||1));
    p.vel=[velocity[0]*coast,-clamp(-velocity[1]*.35,7,17),velocity[2]*coast];
    p.dead=Math.max(p.dead,timeToDeck(p)+DECK_PAUSE);
  }else{
    p.vel=mul(velocity,.48);
  }
  if(owner&&owner!==p&&owner.id&&!sameTeam(owner,p)){
    owner.kills++;
    if(w.match?.mode==='tdm'&&owner.team)w.match.teamKills[owner.team]++;
  }
  awardAssists(w,p,owner);
  const frame=basis(p.yaw,p.pitch,p.roll);
  const blast=add(add(p.pos,mul(frame.f,-2.1)),mul(frame.u,1.1));
  event(w,'kill',{victim:p.name,killer:owner?.name||'Unknown',owner:owner?.id||null,pos:[...p.pos],blast,vel:[...velocity],ship:p.ship,id:p.id});
}

function stepDestroyedShip(w,p,dt){
  const wasGrounded=p.wreckGrounded;
  moveWreck(p,dt,w.time-dt);
  p.dead=Math.max(0,p.dead-dt);
  if(w.map==='carrier'&&wasGrounded===false){
    if(p.wreckGrounded){
      p.dead=Math.max(p.dead,DECK_PAUSE);
      const pos=add(p.pos,[0,-wreckClearance(p.ship)+.12,0]);
      event(w,'wreckImpact',{id:p.id,ship:p.ship,pos});
    }else{
      p.dead=Math.max(p.dead,timeToDeck(p)+DECK_PAUSE);
    }
  }
  if(p.dead>1e-8)return;
  botFlights.delete(p);
  const s=SHIPS[p.ship],slot=p.slot??[...w.players.keys()].indexOf(p.id);
  placePilot(w,p,slot+p.deaths,true);
  Object.assign(p,{roll:0,bank:0,bankRate:0,rollCd:0,rollRequested:false,stopped:false,hp:s.hp,shield:s.shield,energy:100,
    protect:2,dead:0,cd:.4,missileCd:1.5,skillRequested:false,barrierUntil:0,hpCd:0,shieldCd:0,hpFx:0,shieldFx:0,
    hpPressed:false,shieldPressed:false,boosting:false,boostLocked:false,boostOverheat:0,boostBlend:0,gravityFactor:1,
    impactCd:0,impactSpeed:0,lockId:null,lockTime:0,manualLockId:null,lockRetained:false,lockLostTime:0,lockRequested:false,wallContact:false,wallReleaseTime:0,wallReleaseNormal:null});
  delete p.wreckGrounded;
  event(w,'spawn',{id:p.id});
}
function hit(w,p,s){
  if(p.protect>0||p.dead>0||sameTeam(w.players.get(s.owner),p)||(s.team&&s.team===p.team))return;
  if(barrierActive(p,w.time)){event(w,'barrierBlock',{id:p.id,owner:s.owner,pos:[...p.pos],missile:!!s.missile});return;}
  const shield=Math.min(p.shield,s.damage), hull=Math.min(p.hp,s.damage-shield);
  p.damageAgo=0;
  p.shield-=shield;
  p.hp-=hull;
  rememberDamage(w,p,s.owner,shield+hull);
  event(w,'hit',{id:p.id,owner:s.owner,shield,damage:s.damage,amount:shield+hull,missile:s.missile,...(s.skill?{skill:s.skill}:{}),shotId:s.id,side:s.side,pos:[...p.pos]});
  if(!p.hp)kill(w,p,w.players.get(s.owner));
}
export function setInput(w,p,input,seq=0){
  if(w.match&&w.match.phase!=='playing')return;
  const next=cleanInput(input);
  // Stop is a persistent, server-authoritative state, not a pause.
  if(!p.dead&&!p.anchored&&!p.bot){
    if(next.resumeFlight||next.throttle>.35||next.boost)p.stopped=false;
    else if(next.stopFlight){p.stopped=true;clearTargetLock(p);p.lockRequested=false;p.skillRequested=false;p.rollRequested=false;if(isRolling(p))p.rollCd=ROLL_COOLDOWN-ROLL_DURATION;}
  }
  // Keep the press until the simulation ticks, even if a release arrives first.
  if(!p.dead&&!p.stopped&&next.evasiveRoll&&!p.input.evasiveRoll)p.rollRequested=true;
  if(!p.dead&&!p.stopped&&!p.bot&&next.changeLock&&!p.input.changeLock)p.lockRequested=true;
  if(!p.dead&&(!p.stopped||isStealthed(p))&&!p.bot&&next.skill&&!p.input.skill)p.skillRequested=true;
  p.input=next;
  p.lastInput=w.time;
  p.seq=Number.isSafeInteger(seq)?seq:0;
}
const botFlights=new WeakMap();
const courseOffsets=[[0,.65],[0,-.65],[.7,0],[-.7,0],[1.4,0],[-1.4,0],[2.25,0],[-2.25,0],[Math.PI,0]];
const yawOf=d=>Math.atan2(d[0],-d[2]);
const pitchOf=d=>Math.atan2(d[1],Math.hypot(d[0],d[2]));

function flightClear(p,end,margin,time){
  return mapFlightClear(p.map,p.pos,end,margin,time);
}

function clearCourse(p,preferred,forward,lookahead,margin,time){
  const end=add(p.pos,mul(preferred,lookahead));
  if(flightClear(p,end,margin,time))return preferred;

  const yaw=yawOf(preferred),pitch=pitchOf(preferred);
  let best=mul(forward,-1),bestScore=-Infinity;
  for(const [turn,climb] of courseOffsets){
    const direction=basis(yaw+turn,clamp(pitch*.55+climb,-1.15,1.15)).f;
    const score=dot(direction,preferred)+.2*dot(direction,forward);
    if(score>bestScore&&flightClear(p,add(p.pos,mul(direction,lookahead)),margin,time)){
      best=direction;
      bestScore=score;
    }
  }
  if(bestScore>-Infinity)return best;
  // A full lookahead may be impossible in a corner. Find a genuinely clear
  // shorter course instead of repeatedly selecting an unchecked reverse.
  for(const distance of [lookahead*.55,lookahead*.25,Math.max(8,margin*1.5)]){
    for(const [turn,climb] of [[0,0],...courseOffsets,[0,1.35],[0,-1.35]]){
      const direction=basis(yaw+turn,clamp(pitch*.55+climb,-1.48,1.48)).f;
      const score=dot(direction,preferred)+.25*dot(direction,forward);
      if(score>bestScore&&flightClear(p,add(p.pos,mul(direction,distance)),margin,time)){best=direction;bestScore=score;}
    }
    if(bestScore>-Infinity)return best;
  }
  return best;
}

// Select an opening only if the entire traversal and the approach are clear
// for this hull. Keep a committed exit rather than aiming at the wall beyond it.
export function botPassageRoute(p,target,time,escaping=false){
 const margin=SHIPS[p.ship].radius+3,forward=basis(p.yaw,p.pitch).f;
 let best=null,score=Infinity;
 for(const pair of mapCombatPassages(p.map))for(const [entry,exit] of [pair,[pair[1],pair[0]]]){
  const approach=sub(entry,p.pos),distance=length(approach),through=sub(exit,entry);
  if(distance>180||length(through)<28||dot(unit(through),forward)<-.6)continue;
  if(distance>12&&dot(unit(approach),forward)<-.35)continue;
  const before=target?length(sub(target.pos,p.pos)):0,after=target?length(sub(target.pos,exit)):0;
  if(escaping&&target&&after<before+12&&mapLineClear(p.map,exit,target.pos,time))continue;
  if(!escaping&&target&&after>before+70)continue;
  const cost=distance+Math.max(0,after-before)*.2+(1-dot(forward,unit(through)))*35;
  if(cost>=score||!mapFlightClear(p.map,p.pos,entry,margin,time)||!mapFlightClear(p.map,entry,exit,margin,time))continue;
  best={entry:[...entry],exit:[...exit],stage:distance<16?1:0};score=cost;
 }
 return best;
}

// An escape must make room to maneuver, not just point away from the enemy.
function botRecoveryCourse(p,preferred,forward,threat,margin,time){
 const yaw=yawOf(forward),pitch=pitchOf(forward),directions=[preferred,forward,mul(forward,-1)];
 for(const turn of [-Math.PI,-Math.PI/2,-.75,0,.75,Math.PI/2])for(const climb of [-.7,0,.7]){
  directions.push(basis(yaw+turn,clamp(pitch*.4+climb,-1.35,1.35)).f);
 }
 let best=null,score=-Infinity;
 for(const direction of directions){
  const short=Math.max(14,margin*2);
  if(!flightClear(p,add(p.pos,mul(direction,short)),margin,time))continue;
  const long=flightClear(p,add(p.pos,mul(direction,short*2.7)),margin,time);
  const separation=threat?dot(direction,unit(sub(p.pos,threat.pos))):0;
  const value=(long?2:0)+.7*dot(direction,forward)+.55*dot(direction,preferred)+.5*separation;
  if(value>score){best=direction;score=value;}
 }
 return best;
}

function passingSide(p,other,right,offset,deadZone){
  const side=dot(offset,right);
  if(Math.abs(side)>deadZone)return -Math.sign(side);
  // Head-on pilots both keep right. Parallel pilots choose opposite sides by ID.
  return dot(right,basis(other.yaw,0).r)>.5&&p.id>other.id?-1:1;
}

function botTraffic(w,p,forward,preferred,speed){
  const right=basis(yawOf(preferred),0).r;
  const velocity=mul(preferred,speed);
  let steering;
  for(const other of w.players.values()){
    if(other===p||other.dead)continue;
    const offset=sub(other.pos,p.pos);
    const otherSpeed=length(other.vel);
    const sameDirection=other.bot&&dot(preferred,other.vel)>otherSpeed*.5;
    const collisionRadius=SHIPS[p.ship].radius+SHIPS[other.ship].radius+12;
    const radius=collisionRadius+(sameDirection?(p.map==='carrier'?18:36):0);
    const horizon=sameDirection?1.1:.75;
    const distance=length(offset);
    if(distance>radius+(speed+otherSpeed)*horizon)continue;
    const relative=sub(other.vel,velocity);
    const time=clamp(-dot(offset,relative)/Math.max(1,dot(relative,relative)),0,horizon);
    const closest=add(offset,mul(relative,time));
    const separation=length(closest);
    if(separation>=radius)continue;
    if(separation>=collisionRadius&&!mapLineClear(p.map,p.pos,other.pos,w.time))continue;
    const pass=mul(right,passingSide(p,other,right,closest,radius*.2));
    const away=distance>1?mul(offset,-1/distance):mul(forward,-1);
    const urgency=(1-separation/radius)*(1-.5*time/horizon);
    steering=add(steering||preferred,mul(add(pass,mul(away,.65)),urgency*2.4));
  }
  return steering?unit(steering):preferred;
}

// Incoming missiles remain a threat even to cloaked pilots.
function botIncomingMissiles(w){
  const incoming=new Map();
  for(const shot of w.shots){
    if(!shot.missile||!shot.target||shot.life<=0)continue;
    const p=w.players.get(shot.target);
    if(!p?.bot||p.dead||p.protect||sameTeam(p,w.players.get(shot.owner)))continue;
    const distance=length(sub(shot.pos,p.pos));
    if(distance>170)continue;
    const old=incoming.get(p.id);
    if(!old||distance<old.distance)incoming.set(p.id,{distance,pos:shot.pos});
  }
  return incoming;
}
function botEscapeWeave(p,axis,flight,lookahead,margin,time){
  // Lateral reversals follow the escape axis, so steering never compounds into a loop.
  if(Math.abs(axis[1])>.72)return axis;
  const halfPeriod=Math.max(.72,.82/SHIPS[p.ship].turn);
  const phase=(time-flight.escapeStarted)*Math.PI/halfPeriod;
  const lateral=basis(yawOf(axis),0).r;
  const displacement=flight.escapeSide*Math.cos(phase)*(p.map==='carrier'?.30:.52);
  for(const scale of [1,.5]){
    const course=unit(add(axis,mul(lateral,displacement*scale)));
    if(flightClear(p,add(p.pos,mul(course,lookahead)),margin,time))return course;
  }
  return axis;
}

// Permit small dogfight clusters, but progressively redirect additional pursuers.
// The same rule applies to human and AI targets, in FFA and TDM.
export function botPursuitPenalty(pursuers,carrier=false){
 const n=Math.max(0,pursuers);
 const early=Math.min(n,1)*(carrier?25:45)+Math.min(Math.max(0,n-1),1)*(carrier?50:90);
 const excess=Math.max(0,n-2);
 return early+(carrier?180:300)*excess+(carrier?120:200)*excess*(excess-1);
}
function botInput(w,p,targetLoads,incoming){
  const s=flightStats(p),carrier=p.map==='carrier';
  const {f:forward,r:right}=basis(p.yaw,p.pitch);
  let flight=botFlights.get(p);
  if(!flight){
    const climb=[...String(p.id)].reduce((sum,c)=>sum+c.charCodeAt(0),0)%2===0?.34:-.34;
    flight={target:null,breakUntil:0,breakCourse:forward,climb,evadeUntil:0,progressAt:w.time,progressPos:[...p.pos],stalled:0,wallTicks:0,recoveryUntil:0,escapeRetryAt:0,nextPassageAt:w.time+2+Math.abs([...String(p.id)].reduce((sum,c)=>sum+c.charCodeAt(0),0)%17)*.13,passage:null};
    botFlights.set(p,flight);
  }

  const underFire=p.damageAgo<1.4,attackers=underFire?recentDamage.get(p):null;
  let target=null,score=Infinity,visible=false,distance=Infinity,offset,pressure=false,rearThreat=null,rearRange=Infinity,activeThreat=null,activeThreatRange=Infinity;
  for(const other of w.players.values()){
    if(other===p||other.dead||isCloaked(other)||sameTeam(p,other))continue;
    const delta=sub(other.pos,p.pos),range=length(delta);
    const locking=range<430&&other.lockId===p.id&&other.lockTime>.5;
    const hitting=w.time-(attackers?.get(other.id)??-Infinity)<1.4;
    if(!p.protect&&!other.protect&&(locking||hitting)&&mapLineClear(p.map,p.pos,other.pos,w.time)){
      pressure=true;
      if(range<activeThreatRange){activeThreat=other;activeThreatRange=range;}
      if(range<rearRange&&dot(forward,delta)<-.2*range){rearThreat=other;rearRange=range;}
    }
    const sameTarget=other.id===flight.target;
    const pursuers=(targetLoads.get(other.id)??0)-Number(sameTarget);
    const retained=other.id===p.lockId&&(p.lockRetained||p.lockTime>=1)&&validTrackedTarget(p,other)&&(p.lockLostTime||0)<LOCK_TRACK_SECONDS;
    const enemyStats=SHIPS[other.ship];
    const finishable=!other.protect&&other.shield<enemyStats.shield*.25&&other.hp<enemyStats.hp*.40;
    const finishBonus=finishable&&range<ATTACK_RANGES[p.ship].laser*1.35?(sameTarget?85:35):0;
    const cost=range+(other.protect>0?180:0)-(sameTarget?(carrier?65:55):0)-finishBonus+botPursuitPenalty(pursuers,carrier)-(retained?10000:0);
    if(cost>=score)continue;
    const clear=mapLineClear(p.map,p.pos,other.pos,w.time);
    const candidateScore=cost+(clear?0:65);
    if(candidateScore>=score)continue;
    target=other;
    score=candidateScore;
    visible=clear;
    distance=range;
    offset=delta;
  }
  const nextTarget=target?.id??null;
  if(flight.target!==nextTarget){
    if(flight.target!==null)targetLoads.set(flight.target,targetLoads.get(flight.target)-1);
    if(nextTarget!==null)targetLoads.set(nextTarget,(targetLoads.get(nextTarget)??0)+1);
    flight.target=nextTarget;
    flight.waypoint=null;
    if(!flight.passage||flight.passage.stage===0)flight.passage=null;
  }
  const speed=s.speed*(carrier?.64:.91);
  const currentSpeed=length(p.vel);
  const safetySpeed=Math.max(speed*gravitySpeedFactor(p.map,forward[1]),currentSpeed);
  const margin=s.radius+4;
  const lookahead=safetySpeed*(carrier?.75:1)+10;
  const missileThreat=incoming?.distance??Infinity;
  const vulnerable=p.shield<s.shield*.55||p.hp<s.hp*.72;
  const finishing=visible&&!target.protect&&target.shield<SHIPS[target.ship].shield*.25&&target.hp<SHIPS[target.ship].hp*.40;
  const critical=underFire&&!!activeThreat&&p.shield<s.shield*.35&&p.hp<s.hp*.55;
  const ready=skillUnlocked(p,!!w.match)&&!p.protect&&!p.stopped&&p.skillCd<=1e-8;
  const stealth=isStealthed(p),barrier=barrierActive(p,w.time);
  const stealthSkill=ready&&p.ship==='interceptor'&&!stealth&&
    (missileThreat<135||rearThreat||(underFire&&vulnerable)||
     (visible&&!target.protect&&distance>210&&distance<390&&dot(forward,unit(offset))>.75&&dot(basis(target.yaw,target.pitch).f,unit(offset))>.4));
  const barrierSkill=ready&&hasBarrierSkill(p.ship)&&!barrier&&
    (missileThreat<105||(pressure&&vulnerable)||(underFire&&vulnerable));
  // Commit to a short escape course rather than oscillating each tick.
  const confined=p.map!=='space';
  if(w.time-flight.progressAt>=.65){
    const moved=length(sub(p.pos,flight.progressPos));
    flight.stalled=moved<Math.max(3,s.minSpeed*.65*.32)?flight.stalled+1:0;
    flight.progressAt=w.time;flight.progressPos=[...p.pos];
  }
  flight.wallTicks=p.wallContact?Math.min(20,flight.wallTicks+2):Math.max(0,flight.wallTicks-1);
  const trapped=confined&&!p.protect&&(flight.stalled>=2||flight.wallTicks>=8||p.wallContact&&currentSpeed<s.minSpeed*.65);
  if(trapped&&w.time>=flight.recoveryUntil){
    flight.breakUntil=flight.evadeUntil=0;flight.passage=null;flight.waypoint=null;
    flight.recoveryCourse=botRecoveryCourse(p,visible?unit(offset):forward,forward,target,margin,w.time);
    flight.recoveryUntil=w.time+1.25;flight.escapeRetryAt=w.time+2.6;flight.nextPassageAt=w.time+2;
  }
  const recovering=confined&&w.time<flight.recoveryUntil;
  // Brief defensive maneuvers should create a new firing opportunity, not an endless retreat.
  // Reserve the longer, committed escape for a badly damaged pilot under real rear pressure.
  const severeRear=!!rearThreat&&p.shield<s.shield*.25&&p.hp<s.hp*.72;
  const rearEscape=!!rearThreat&&(p.shield<s.shield*.30||p.hp<s.hp*.55&&p.shield<s.shield*.55);
  const criticalDamage=critical;
  const missileEscape=missileThreat<115&&!barrier&&!barrierSkill;
  const evade=!recovering&&(w.time>=flight.escapeRetryAt||criticalDamage&&w.time>=flight.evadeUntil&&w.time>=flight.recoveryUntil+.25)&&!p.protect&&!barrier&&!barrierSkill&&
    (missileEscape||rearEscape||criticalDamage);
  if(evade&&w.time>=flight.evadeUntil){
    const threat=rearThreat??activeThreat??(visible?target:null);
    const threatPos=missileEscape?incoming.pos:threat.pos;
    const away=unit(sub(p.pos,threatPos));
    const side=threat?passingSide(p,threat,right,sub(threat.pos,p.pos),20):Math.sign(flight.climb);
    const lean=dot(away,forward)<-.4?side*.65:0;
    flight.escapeCourse=unit(add(add(away,mul(forward,.55)),mul(right,lean)));
    flight.escapeStarted=w.time;flight.escapeSide=side;
    flight.evadeUntil=w.time+(severeRear||criticalDamage?(carrier?3.4:3.2):(carrier?1.65:1.45));
    // Roll, repair and defensive abilities remain available during this re-engagement window.
    flight.escapeRetryAt=flight.evadeUntil+(carrier?1.35:1.5);
    flight.breakUntil=0;
    if(flight.passage&&dot(sub(flight.passage.exit,p.pos),away)<0)flight.passage=null;
    flight.nextPassageAt=Math.min(flight.nextPassageAt,w.time);
  }
  const escaping=!recovering&&w.time<flight.evadeUntil;
  if(!recovering&&!escaping&&!flight.passage&&visible&&w.time>=flight.breakUntil){
    const closing=dot(sub(p.vel,target.vel),unit(offset));
    const breakRange=(carrier?30:48)+clamp(closing,0,p.chaoz?250:100)*(carrier?.25:.32);
    const tooClose=distance<s.radius+SHIPS[target.ship].radius+4;
    const following=dot(forward,unit(offset))>.75&&dot(unit(target.vel),unit(offset))>.55;
    const keepPressure=following&&(finishing||closing<speed*.65);
    const safeBreakRange=keepPressure?Math.max(s.radius+SHIPS[target.ship].radius+8,closing*.42+14):breakRange;
    if(tooClose||distance<safeBreakRange&&(closing>2||dot(offset,forward)>0)){
      const side=passingSide(p,target,right,offset,distance*.22);
      flight.breakCourse=unit(add(add(forward,mul(right,side)),[0,flight.climb,0]));
      flight.breakUntil=w.time+(finishing&&following?(carrier?.85:1.05):(carrier?1.55:1.65));
      flight.climb=-flight.climb;
    }
  }

  let preferred=forward,aim=forward,aimClear=false;
  if(visible){
    const aimPoint=add(target.pos,mul(target.vel,Math.min(distance/laserSpeed(p),.65)));
    aimClear=mapLineClear(p.map,p.pos,aimPoint,w.time);
    aim=unit(sub(aimClear?aimPoint:target.pos,p.pos));
  }
  if(confined&&!p.protect&&!recovering&&!flight.passage&&w.time>=flight.nextPassageAt){
    flight.nextPassageAt=w.time+(escaping?.55:5+Math.abs(flight.climb)*3);
    // Keep an open escape lane. Search for a passage when a wall blocks it.
    const escapeNeedsPassage=escaping&&!flightClear(p,add(p.pos,mul(flight.escapeCourse,s.boost*.85+margin)),margin,w.time);
    if(escapeNeedsPassage||!escaping&&target&&(!visible||distance>180)){
      flight.passage=botPassageRoute(p,escaping?rearThreat??target:target,w.time,escaping);
      if(flight.passage){flight.passage.until=w.time+Math.min(16,3+(length(sub(flight.passage.entry,p.pos))+length(sub(flight.passage.exit,flight.passage.entry)))/Math.max(18,s.minSpeed));flight.breakUntil=0;}
    }
  }
  if(flight.passage){
    const route=flight.passage;
    if(route.stage===0&&length(sub(route.entry,p.pos))<Math.max(14,s.radius*3))route.stage=1;
    const goal=route.stage===0?route.entry:route.exit;
    if(w.time>=route.until||route.stage===1&&length(sub(goal,p.pos))<Math.max(14,s.radius*3)||!mapFlightClear(p.map,p.pos,goal,s.radius+2,w.time))flight.passage=null;
  }
  const traversing=!!flight.passage;
  const passageGoal=traversing?(flight.passage.stage===0?flight.passage.entry:flight.passage.exit):null;
  const routeDistance=passageGoal?length(sub(passageGoal,p.pos)):lookahead;
  const breaking=w.time<flight.breakUntil&&!recovering&&!traversing;
  if(recovering){
    preferred=flight.recoveryCourse||aim;
  }else if(traversing){
    preferred=unit(sub(passageGoal,p.pos));
  }else if(escaping){
    flight.escapeCourse=clearCourse(p,flight.escapeCourse,forward,lookahead,margin,w.time);
    preferred=flight.escapeCourse;
  }else if(breaking){
    flight.breakCourse=clearCourse(p,flight.breakCourse,forward,lookahead,margin,w.time);
    preferred=flight.breakCourse;
  }else if(visible){
    if(length(aim)>0)preferred=aim;
  }else if(target){
    if(!flight.waypoint||w.time>=flight.routeUntil||length(sub(flight.waypoint,p.pos))<8){
      flight.waypoint=mapWaypoint(p.map,p.pos,target.pos,margin,w.time);
      flight.routeUntil=w.time+.4;
    }
    const route=sub(flight.waypoint,p.pos);
    if(length(route)>0)preferred=unit(route);
  }
  const courseLookahead=traversing?Math.min(lookahead,Math.max(12,routeDistance)):recovering?Math.min(lookahead,28):lookahead;
  if(escaping)preferred=botEscapeWeave(p,preferred,flight,courseLookahead,margin,w.time);
  const passing=botTraffic(w,p,forward,preferred,safetySpeed);
  const course=(breaking||escaping)&&!traversing&&passing===preferred?preferred:clearCourse(p,passing,forward,courseLookahead,margin,w.time);

  // Choose the equivalent Euler branch closest to the bot's current
  // attitude, including inverted flight; never chase a 360° angle error.
  const inverted=Math.cos(p.pitch)<0;
  const targetYaw=yawOf(course)+(inverted?Math.PI:0);
  const targetPitch=inverted?Math.PI-pitchOf(course):pitchOf(course);
  const turn=angleDelta(targetYaw,p.yaw)*(inverted?-1:1);
  const pitch=angleDelta(targetPitch,p.pitch);
  const coastingClear=flightClear(p,add(p.pos,mul(p.vel,carrier?.65:.45)),s.radius+1,w.time);
  const alignment=dot(forward,course);
  // Match a slower target's pace on an aligned pursuit instead of constantly overshooting.
  let desiredSpeed=(escaping?s.speed:speed)*(.45+.55*clamp(alignment,0,1));
  if(!breaking&&!escaping&&visible&&distance<175&&alignment>.9&&dot(unit(offset),unit(target.vel))>.65){
    desiredSpeed=Math.min(desiredSpeed,Math.max(s.minSpeed, length(target.vel)+(distance-75)*.45));
  }
  if(recovering||traversing&&alignment<.9)desiredSpeed=Math.min(desiredSpeed,Math.max(s.minSpeed,s.speed*.48));
  const throttle=coastingClear?(desiredSpeed/s.speed-.32)/.68:-.5;
  // Navigation and weapon decisions are independent: an evasive course must not
  // silence guns that are still lined up on a valid, unobstructed hostile target.
  const weaponWindow=visible&&aimClear&&target.protect<=0;
  const firingAlignment=weaponWindow&&dot(forward,aim)>(distance<75?.994:.998);
  const counterattack=confined&&(recovering||traversing||w.time<flight.escapeRetryAt||escaping)&&firingAlignment;
  const onAttack=weaponWindow&&(!breaking&&!escaping&&dot(course,aim)>.98||counterattack);
  // Use boost for safe pursuit and long unobstructed approaches, including
  // carrier halls. Hysteresis preserves energy in standard matches.
  const boostSpeed=s.boost*gravitySpeedFactor(p.map,course[1]);
  const closing=target?Math.max(0,dot(sub(p.vel,target.vel),unit(offset))):0;
  const ahead=visible?distance:target&&flight.waypoint?length(sub(flight.waypoint,p.pos)):0;
  const pursueRange=Math.max(carrier?95:90,closing*.9+boostSpeed*.38);
  // Threatened pilots can use shorter, continuously revalidated bursts in
  // enclosed halls. Account for residual boost blend during braking.
  const emergency=escaping&&(criticalDamage||rearEscape||severeRear||missileEscape);
  const boostPath=escaping?Math.max(safetySpeed*(carrier?.55:.65),boostSpeed*(carrier?(emergency?.46:.62):.76))+margin
    :boostSpeed*(carrier?.80:.95)+margin;
  const boostAlignment=escaping?(p.boosting?.87:.91):(p.boosting?.94:.965);
  const boostEnergy=escaping?(p.boosting?4:9):(p.boosting?12:22);
  const wantsBoost=escaping?(!traversing||routeDistance>boostPath+margin):!!target&&!breaking&&(!traversing||routeDistance>boostPath+margin)&&ahead>pursueRange;
  const boost=!recovering&&coastingClear&&wantsBoost&&alignment>boostAlignment&&
    (p.chaoz||(!p.boostLocked&&(p.boostOverheat||0)<=0&&p.energy>boostEnergy))&&
    flightClear(p,add(p.pos,mul(course,boostPath)),margin+2,w.time)&&
    (!escaping||flightClear(p,add(p.pos,mul(unit(add(forward,course)),boostPath)),margin+2,w.time))&&
    dot(botTraffic(w,p,forward,course,boostSpeed),course)>(emergency?.985:.995);
  // Missile Storm is unguided: require a clear predicted intercept within range.
  let barrageSkill=false;
  if(ready&&SHIP_SKILLS[p.ship]===BARRAGE_RULES&&onAttack&&!barrierActive(target,w.time)&&distance<BARRAGE_RULES.range-12){
    const lead=add(offset,mul(target.vel,distance/(BARRAGE_RULES.speed*(p.chaoz?2:1))));
    const range=length(lead);
    barrageSkill=range<BARRAGE_RULES.range-8&&dot(forward,unit(lead))>.999&&
      mapLineClear(p.map,p.pos,add(p.pos,lead),w.time);
  }
  // Stay cloaked long enough to reposition; firing through the ordinary weapon
  // path then ends Stealth and starts the same cooldown as for a human pilot.
  const holdFire=stealthSkill||(stealth&&(w.time-p.stealthSince<1.5||escaping||missileThreat<100));
  return {
    ...neutral(),
    yaw:clamp(turn*2,-1,1),
    pitch:clamp(pitch*2,-1,1),
    throttle,
    boost,
    repairHp:!p.protect&&p.hpCd<=0&&p.hp<=s.hp*(1-REPAIR_HP),
    repairShield:!p.protect&&p.shieldCd<=0&&p.shield<=s.shield*(1-REPAIR_SHIELD)&&(p.damageAgo<5||p.shield<s.shield*.35),
    skill:stealthSkill||barrierSkill||barrageSkill,
    evasiveRoll:!p.protect&&!stealthSkill&&!barrier&&!barrierSkill&&missileThreat<65&&p.rollCd<=0&&(!confined||coastingClear&&!recovering&&!traversing),
    fire:!holdFire&&firingAlignment&&distance<ATTACK_RANGES[p.ship].laser*(finishing?.97:.92),
    missile:!holdFire&&weaponWindow&&distance<=ATTACK_RANGES[p.ship].missile&&p.lockId===target.id&&p.lockTime>=1,
  };
}
// Target memory and actual missile readiness are deliberately separate.
export function clearTargetLock(p){
 p.lockId=null;p.lockTime=0;p.manualLockId=null;p.lockRetained=false;p.lockLostTime=0;
}
function validTrackedTarget(p,q){
 if(!q||q.id===p.id||q.dead||q.protect||isCloaked(q)||sameTeam(p,q))return false;
 const distance=length(sub(q.pos,p.pos));
 return distance>1e-8&&distance<=ATTACK_RANGES[p.ship].missile*LOCK_TRACK_RANGE;
}
function lockCandidates(players,p,b,time){
 const origin=weaponOrigin(p,b),range=ATTACK_RANGES[p.ship].missile,candidates=[];
 if(!mapLineClear(p.map,p.pos,origin,time))return candidates;
 for(const q of players){
  if(!validTrackedTarget(p,q))continue;
  const distance=length(sub(q.pos,p.pos));
  if(distance>range)continue;
  const alignment=dot(unit(sub(q.pos,origin)),b.f);
  if(alignment<LOCK_DOT||!mapLineClear(p.map,p.pos,q.pos,time)||!mapLineClear(p.map,origin,q.pos,time))continue;
  candidates.push({q,distance,alignment});
 }
 return candidates.sort((a,b)=>b.alignment-a.alignment||a.distance-b.distance||String(a.q.id).localeCompare(String(b.q.id)));
}
export function findLock(players,p,b=basis(p.yaw,p.pitch,p.roll),time=0,manualSelect=false){
 const candidates=lockCandidates(players,p,b,time),best=candidates[0];
 if(!best)return null;
 if(manualSelect)return best.q;
 const manual=candidates.find(x=>x.q.id===p.manualLockId);
 if(manual)return manual.q;
 const current=candidates.find(x=>x.q.id===p.lockId);
 return current&&best.alignment-current.alignment<=.00035?current.q:best.q;
}
export function updateTargetLock(w,p,b,dt,manualSelect=false){
 if(p.stopped||p.dead){clearTargetLock(p);return null;}
 const candidates=lockCandidates(w.players.values(),p,b,w.time),best=candidates[0]?.q??null;
 if(manualSelect){
  const previous=p.lockId,progress=p.lockTime;
  clearTargetLock(p);
  if(!best)return null; // F on empty space returns to auto acquisition on the next tick.
  p.lockId=best.id;p.manualLockId=best.id;p.lockRetained=true;
  if(previous===best.id)p.lockTime=progress;
 }
 if(p.lockId&&(p.lockRetained||p.manualLockId===p.lockId||p.lockTime>=1)){
  const target=w.players.get(p.lockId);
  if(validTrackedTarget(p,target)){
   p.lockRetained=true;
   // A conservative shared forward visibility cone, independent of screen aspect.
   const visible=dot(b.f,unit(sub(target.pos,p.pos)))>=LOCK_VIEW_DOT&&mapLineClear(p.map,p.pos,target.pos,w.time);
   p.lockLostTime=visible?0:(p.lockLostTime||0)+dt;
   if(p.lockLostTime+1e-8<LOCK_TRACK_SECONDS){
    const aim=candidates.find(x=>x.q.id===target.id);
    // Losing the firing cone/LOS cancels missile readiness, not target memory.
    p.lockTime=aim?Math.min(1,p.lockTime+dt/LOCK_TIME+1e-10):0;
    return aim?target:null;
   }
  }
  clearTargetLock(p);
 }
 // New bot missile locks must follow the tactical assignment; incidental contacts
 // cannot bypass the crowding policy. Existing retained targets are handled above.
 const assigned=p.bot?botFlights.get(p)?.target:null;
 const current=candidates.find(x=>x.q.id===p.lockId);
 const selected=p.bot?candidates.find(x=>x.q.id===assigned)?.q??null:current&&candidates[0].alignment-current.alignment<=.00035?current.q:best;
 if(!selected){clearTargetLock(p);return null;}
 if(p.lockId!==selected.id){clearTargetLock(p);p.lockId=selected.id;}
 p.lockTime=Math.min(1,p.lockTime+dt/LOCK_TIME+1e-10);
 if(p.lockTime>=1)p.lockRetained=true;
 return selected;
}
export const weaponOrigin=(p,b)=>add(add(p.pos,mul(b.f,p.ship==='turtle'?5.832:4.8)),mul(b.u,p.ship==='turtle'?-.759:-.2));
export const laserMuzzleOrigins=(p,b=basis(p.yaw,p.pitch,shipRoll(p)))=>LASER_MUZZLES[p.ship].map(([x,y,z])=>add(p.pos,add(add(mul(b.r,x),mul(b.u,y)),mul(b.f,z))));
export const turtleMuzzleOrigins=(p,b)=>laserMuzzleOrigins(p,b);

function shotTarget(players,owner,origin,segment,limit,shot,previous,tickFraction=1,time=0,team=null){
  let target=null, fraction=Infinity;
  for(const p of players){
    if(p.id===owner||p.dead>0||p.protect>0||(team&&p.team===team))continue;
    if(shot?.missile&&!shot.skill&&(shot.evadedTarget===p.id||isRolling(p)))continue;
    const start=previous?.get(p.id)||p.pos;
    const movement=mul(sub(p.pos,start),tickFraction);
    const offset=sub(origin,start),relative=sub(segment,movement);
    const radius=SHIPS[p.ship].radius+(shot?.skill===BARRAGE_RULES.id?BARRAGE_RULES.fuse:shot?.missile?MISSILE_RULES.fuse:0);
    const c=dot(offset,offset)-radius*radius;
    const closing=-dot(offset,relative);
    const discriminant=closing*closing-dot(relative,relative)*c;
    if(c>0&&(closing<=0||discriminant<0))continue;
    const t=c<=0?0:c/(closing+Math.sqrt(discriminant));
    if(t>limit||(limit<1&&t===limit)||t>=fraction)continue;
    if(shot?.missile&&!mapLineClear(p.map,add(origin,mul(segment,t)),add(start,mul(movement,t)),time))continue;
    target=p;
    fraction=t;
  }
  return {target,fraction:Math.min(fraction,limit)};
}

export function laserAim(p,players,b=basis(p.yaw,p.pitch,shipRoll(p)),time=0){
  const targets=[...players].filter(q=>!isCloaked(q)),segment=mul(b.f,ATTACK_RANGES[p.ship].laser);
  const rays=laserMuzzleOrigins(p,basis(p.yaw,p.pitch,shipRoll(p))).map(origin=>{
   if(!mapLineClear(p.map,p.pos,origin,time)){
    const fraction=mapWallHit(p.map,p.pos,origin,time);
    return {origin,pos:add(p.pos,mul(sub(origin,p.pos),fraction)),wall:true,target:null,fraction:0};
   }
   const wall=mapWallHit(p.map,origin,add(origin,segment),time);
   const {target,fraction}=shotTarget(targets,p.id,origin,segment,wall,null,null,1,time,p.team);
   return {origin,pos:add(origin,mul(segment,fraction)),wall:!target&&wall<1,target,fraction};
  });
  const hit=rays.filter(x=>x.target).sort((a,b)=>a.fraction-b.fraction)[0];
  return {...(hit??rays.find(x=>!x.wall)??rays[0]),rays};
}

export function missileLaunchOrigins(p,b){
 return missileMounts(p.ship).map(({side,local:[x,y,z]})=>({side,pos:add(p.pos,add(add(mul(b.r,x),mul(b.u,y)),mul(b.f,z)))}));
}
function shoot(w,p,b,missile,target=null){
  const ship=SHIPS[p.ship];
  const gunBasis=basis(p.yaw,p.pitch,shipRoll(p));
  const launches=missile?missileLaunchOrigins(p,b):null;
  const origins=missile?launches.map(x=>x.pos):laserMuzzleOrigins(p,gunBasis);
  const clear=origins.map(pos=>!hasCover(w.map)||mapLineClear(w.map,p.pos,pos,w.time));
  // An obstructed hardpoint cannot suppress a clear hardpoint.
  if(!clear.some(Boolean))return false;
  endStealth(w,p);

  const rules=missileRules(p),speed=missile?rules.launchSpeed:laserSpeed(p,gunBasis.f);
  const life=missile?rules.life:ATTACK_RANGES[p.ship].laser/speed;
  const damages=missile?[Math.ceil(ship.missileDamage/2),Math.floor(ship.missileDamage/2)]
    :LASER_DAMAGE_BY_MUZZLE[p.ship]??origins.map(()=>ship.damage/origins.length);
  origins.forEach((pos,i)=>{
    const side=launches?.[i].side;
    if(!clear[i]){
      const fraction=mapWallHit(w.map,p.pos,pos,w.time);
      event(w,'wallhit',{pos:add(p.pos,mul(sub(pos,p.pos),fraction)),missile,side,owner:p.id});
      return;
    }
    const dir=missile?unit(add(b.f,add(mul(b.r,side*.075),mul(b.u,-.025)))):gunBasis.f;
    const launchSpeed=missile&&p.chaoz?Math.min(rules.maxSpeed,Math.max(speed,dot(p.vel,dir)+65)):speed;
    w.shots.push({id:w.nextShot++,owner:p.id,team:p.team??null,pos,vel:mul(dir,launchSpeed),life,damage:damages[i],missile,target:target?.id||null,speed:launchSpeed,...(p.chaoz?{chaoz:true,bornAt:w.time,travel:0}:{}),...(missile?{side,launchRemaining:.05,lost:0,ship:p.ship,missileLivery:p.missileLivery}:{})});
  });
  const excess=w.shots.length-900;
  if(excess>0)w.shots.splice(0,excess);
  event(w,'fire',{id:p.id,missile,target:target?.id||null,pos:[...p.pos],...(missile?{launchCount:clear.filter(Boolean).length}:{})});
  return true;
}
// Five symmetric racks follow the ship's local right/up axes, including roll.
export const BARRAGE_ROWS=Object.freeze([2,4,6,4,2]);
export function barrageOrigins(p,b=basis(p.yaw,p.pitch,p.roll)){
 const r=SHIPS[p.ship].radius,spacing=Math.max(1.7,r*.65);
 const center=add(add(p.pos,mul(b.f,r+1.6)),mul(b.u,-.15));
 return BARRAGE_ROWS.flatMap((count,row)=>Array.from({length:count},(_,i)=>
  add(add(center,mul(b.u,(2-row)*spacing)),mul(b.r,(i-(count-1)/2)*spacing))));
}
function explodeBarrage(w,s,pos,direct=null,previous=null,fraction=1,time=w.time){
 s.life=0;
 event(w,'skillExplosion',{owner:s.owner,shotId:s.id,pos:[...pos],radius:BARRAGE_RULES.blastRadius,missile:true});
 for(const p of w.players.values()){
  if(p.id===s.owner||p.dead||p.protect||sameTeam(w.players.get(s.owner),p)||(s.team&&s.team===p.team))continue;
  const start=previous?.get(p.id)||p.pos,at=add(start,mul(sub(p.pos,start),fraction));
  const edge=Math.max(0,length(sub(at,pos))-SHIPS[p.ship].radius);
  if(p!==direct&&(edge>=BARRAGE_RULES.blastRadius||!mapLineClear(w.map,pos,at,time)))continue;
  const damage=p===direct?s.damage:Math.round((s.splash??BARRAGE_RULES.splash)*(1-edge/BARRAGE_RULES.blastRadius));
  if(damage>0)hit(w,p,{...s,damage});
 }
}
function fireBarrage(w,p,b){
 const rules=SHIP_SKILLS[p.ship],{damage,splash}=barrageDamage(p.ship),speed=rules.speed*(p.chaoz?2:1);
 for(const pos of barrageOrigins(p,b)){
  const s={id:w.nextShot++,owner:p.id,team:p.team??null,pos,vel:mul(b.f,speed),speed,life:rules.range/speed,damage,splash,missile:true,ship:p.ship,missileLivery:p.missileLivery,target:null,side:dot(sub(pos,p.pos),b.r)<0?-1:1,skill:rules.id,bornAt:w.time};
  if(hasCover(w.map)&&!mapLineClear(w.map,p.pos,pos,w.time)){
   const f=mapWallHit(w.map,p.pos,pos,w.time),delta=sub(pos,p.pos);
   explodeBarrage(w,s,add(p.pos,mul(delta,Math.max(0,f-.15/Math.max(.15,length(delta))))));
  }else w.shots.push(s);
 }
 const excess=w.shots.length-900;if(excess>0)w.shots.splice(0,excess);
 event(w,'fire',{id:p.id,missile:true,skill:rules.id,target:null,pos:[...p.pos],stormOrigin:add(p.pos,mul(b.f,SHIPS[p.ship].radius+4)),stormBasis:{r:b.r,u:b.u,f:b.f},stormScale:SHIPS[p.ship].radius/3.3,launchCount:rules.count});
 p.skillCd=rules.cooldown;
}
function stepBarrage(w,s,dt,previous){
 if(s.bornAt===w.time)return;
 const elapsed=Math.min(dt,s.life),old=s.pos,segment=mul(s.vel,elapsed),end=add(old,segment),time=w.time-dt;
 const wall=mapWallHit(w.map,old,end,time,time+elapsed);
 const {target,fraction}=shotTarget(w.players.values(),s.owner,old,segment,wall,s,previous,elapsed/dt,time,s.team);
 const impact=target?fraction:wall;
 s.pos=add(old,mul(segment,impact));s.life=Math.max(0,s.life-elapsed);
 const outside=w.map==='space'&&(Math.hypot(s.pos[0],s.pos[2])>ARENA+60||Math.abs(s.pos[1])>SPACE_ALTITUDE+60);
 if(target||wall<1||s.life<=1e-8||outside){
  const pos=wall<1&&!target?add(old,mul(segment,Math.max(0,wall-.15/Math.max(.15,length(segment))))):s.pos;
  explodeBarrage(w,s,pos,target,previous,impact*elapsed/dt,time+elapsed*impact);
 }
}
function applyRepair(w,p,i){const s=SHIPS[p.ship];for(const [field,cd,pressed,key,ratio,cooldown] of [['hp','hpCd','hpPressed','repairHp',REPAIR_HP,HP_COOLDOWN],['shield','shieldCd','shieldPressed','repairShield',REPAIR_SHIELD,SHIELD_COOLDOWN]]){const active=i[key]===true;if(active&&!p[pressed]&&p[cd]<=0&&p[field]<s[field]){const amount=Math.min(s[field]-p[field],Math.round(s[field]*ratio));p[field]+=amount;p[cd]=cooldown;p[field==='hp'?'hpFx':'shieldFx']=1.35;event(w,'repair',{id:p.id,kind:field,amount});}p[pressed]=active;}}
function endStealth(w,p){
 if(!isStealthed(p))return;
 p.stealthRevealFrom=stealthAmount(p,w.time);p.stealthRevealAt=w.time;
 p.stealthActive=false;p.stealthHidden=false;p.stealthUntil=0;p.skillCd=STEALTH_RULES.cooldown;
}
function startStealth(w,p){
 p.stealthActive=true;p.stealthHidden=false;p.stealthSince=w.time;p.stealthUntil=w.time+STEALTH_RULES.duration;
 p.stealthRevealAt=null;p.stealthRevealFrom=0;
}
function finishCloak(w,p){
 p.stealthHidden=true;
 for(const other of w.players.values()){
  if(other.lockId===p.id||other.manualLockId===p.id)clearTargetLock(other);
 }
 // Existing missile guidance is preserved. Cloaking prevents new locks only.
}
export function step(w,dt=TICK){
  const previous=new Map(),bots=[];
  for(const p of w.players.values()){previous.set(p.id,[...p.pos]);if(p.bot&&!p.dead)bots.push(p);}
  w.time+=dt;
  for(const p of w.players.values()){
    p.skillCd=Math.max(0,(p.skillCd||0)-dt);
    if(!skillUnlocked(p,!!w.match)){p.skillRequested=false;continue;}
    if(hasBarrierSkill(p.ship)&&!p.dead){
      if(p.barrierUntil>0&&!barrierActive(p,w.time)){p.barrierUntil=0;p.skillCd=BARRIER_RULES.cooldown;}
      if(p.skillRequested){if(!p.stopped&&!barrierActive(p,w.time)&&p.skillCd<=1e-8)p.barrierUntil=w.time+BARRIER_RULES.duration;p.skillRequested=false;}
      continue;
    }
    if(p.ship!=='interceptor'||p.dead)continue;
    if(isStealthed(p)&&w.time+1e-8>=p.stealthUntil)endStealth(w,p);
    else if(isStealthed(p)&&!isCloaked(p)&&w.time-p.stealthSince+1e-8>=STEALTH_RULES.transition)finishCloak(w,p);
    if(p.skillRequested){
      if(isStealthed(p))endStealth(w,p);
      else if(!p.stopped&&p.skillCd<=1e-8)startStealth(w,p);
      p.skillRequested=false;
    }
  }
  // Choose targets before moving any ship and account for other bots' assignments.
  const targetLoads=new Map(),botInputs=new Map();
  for(const p of bots){
    const target=botFlights.get(p)?.target;
    if(target!=null)targetLoads.set(target,(targetLoads.get(target)??0)+1);
  }
  const incoming=botIncomingMissiles(w);
  for(const p of bots)botInputs.set(p.id,botInput(w,p,targetLoads,incoming.get(p.id)));
  // Apply defensive skills before any pilot moves or fires, independent of slot order.
  for(const p of bots){
    const i=botInputs.get(p.id);
    if(i.skill&&skillUnlocked(p,!!w.match)&&p.skillCd<=1e-8&&!p.stopped){
      if(p.ship==='interceptor'&&!isStealthed(p))startStealth(w,p);
      else if(hasBarrierSkill(p.ship)&&!barrierActive(p,w.time))p.barrierUntil=w.time+BARRIER_RULES.duration;
    }
    if(i.evasiveRoll)p.rollRequested=true;
  }
  for(const p of w.players.values()){const s=SHIPS[p.ship];if(p.dead>0){stepDestroyedShip(w,p,dt);continue;}p.hpFx=Math.max(0,(p.hpFx||0)-dt);p.shieldFx=Math.max(0,(p.shieldFx||0)-dt);p.protect=Math.max(0,p.protect-dt);p.damageAgo+=dt;p.missileCd-=dt;p.hpCd=Math.max(0,p.hpCd-dt);p.shieldCd=Math.max(0,p.shieldCd-dt);if(p.damageAgo>5)p.shield=Math.min(s.shield,p.shield+8*dt);const i=p.bot?botInputs.get(p.id):w.time-p.lastInput>.55?neutral():p.input;applyRepair(w,p,i);p.impactCd=Math.max(0,(p.impactCd||0)-dt);const b=drive(p,i,dt,w.time-dt);if(!w.freeFlight&&hasCover(w.map)&&p.impactSpeed>=12&&!p.protect&&!barrierActive(p,w.time)&&!p.anchored&&p.impactCd<=0){p.impactCd=.9;const damage=Math.min(45,Math.round((p.impactSpeed-10)*.32));const shield=Math.min(p.shield,damage),hull=Math.min(p.hp,damage-shield);p.shield-=shield;p.hp=Math.max(0,p.hp-hull);p.damageAgo=0;event(w,'impact',{id:p.id,damage,shield,amount:shield+hull,pos:[...p.pos]});if(!p.hp){kill(w,p,{name:w.map==='arctic'?'Impatto sul fiordo':w.map==='city'?'Impatto urbano':w.map==='space'?'Collisione con ostacolo':w.map==='egypt'?'Impatto nel deserto':'Collisione scafo'});continue}}const manualSelect=!p.stopped&&!p.bot&&p.lockRequested; p.lockRequested=false;
    const lock=updateTargetLock(w,p,b,dt,manualSelect);
    p.rollCd=p.rollCd>dt+1e-8?p.rollCd-dt:0;
    if(p.rollRequested&&!p.anchored&&!p.stopped&&p.rollCd===0)p.rollCd=ROLL_COOLDOWN;
    p.rollRequested=false;
    // Preserve elapsed time within the tick during sustained fire.
    const cooldown=p.cd>0?p.cd-dt:0;
    p.cd=Math.max(0,cooldown);
    if(!p.stopped&&i.fire&&p.cd<=1e-8){
      p.cd=s.rate+Math.min(0,cooldown);
      shoot(w,p,b,false);
    }
    if(skillUnlocked(p,!!w.match)&&SHIP_SKILLS[p.ship]===BARRAGE_RULES&&!p.stopped&&(p.bot?i.skill:p.skillRequested)&&p.skillCd<=1e-8)fireBarrage(w,p,b);
    p.skillRequested=false;
    if(!p.stopped&&i.missile&&p.missileCd<=0&&lock&&p.lockTime>=1&&shoot(w,p,b,true,lock)){
      p.missileCd=missileReload(p.ship); // The seeker remains locked while the target remains valid.
    }
  }
  const evaded=new Set();
  for(const s of w.shots){
    if(s.life<=0)continue;
    if(s.skill===BARRAGE_RULES.id){stepBarrage(w,s,dt,previous);continue;}
    // CHAOZ shots are born at the end-of-tick muzzle pose. Advancing them
    // against the previous target pose would put them a full tick ahead.
    if(s.chaoz&&s.bornAt===w.time)continue;
    const elapsed=Math.min(dt,s.life);
    s.life-=elapsed;
    if(s.missile){
      const target=w.players.get(s.target),oldTarget=s.target;
      // Cloaking denies NEW locks, but cannot erase a missile already tracking its target.
      if(target&&isRolling(target)){
        s.evadedTarget=target.id;
        s.target=null;
      }
      const targetStart=previous.get(s.target)??target?.pos;
      guideMissile(s,target,elapsed,!target||mapLineClear(w.map,s.pos,targetStart,w.time-dt),targetStart);
      if(oldTarget&&!s.target&&target&&!target.dead&&!target.protect)evaded.add(target.id);
    }
    const old=s.pos,segment=mul(s.vel,elapsed);
    s.pos=add(old,segment);
    if(s.chaoz)s.travel=(s.travel||0)+length(segment);
    const wall=mapWallHit(w.map,old,s.pos,w.time-dt,w.time-dt+elapsed);
    const {target}=shotTarget(w.players.values(),s.owner,old,segment,wall,s,previous,elapsed/dt,w.time,s.team??w.players.get(s.owner)?.team);
    if(target){hit(w,target,s);s.life=0}
    else if(wall<1){s.life=0;event(w,'wallhit',{pos:add(old,mul(segment,wall)),missile:s.missile,side:s.side,shotId:s.id,owner:s.owner})}
    else if(w.map==='space'&&(Math.hypot(s.pos[0],s.pos[2])>ARENA+60||Math.abs(s.pos[1])>SPACE_ALTITUDE+60))s.life=0;
  }
  for(const id of evaded)event(w,'evade',{id});
  w.shots=w.shots.filter(s=>s.life>0);
  stepHazards(w,dt,previous,p=>SHIPS[p.ship].radius,(p,h)=>{if(w.freeFlight||barrierActive(p,w.time))return;const shield=p.shield,amount=shield+p.hp;p.shield=0;event(w,'hazardHit',{id:p.id,kind:h.kind,amount,shield,pos:[...p.pos]});kill(w,p,{name:h.kind==='comet'?'Cometa':'Meteorite',kills:0});});}
export function snapshot(w){const players=[...w.players.values()].map(({id,name,ship,livery,missileLivery,bot,team,pos,yaw,pitch,roll,bank,bankRate,vel,hp,shield,energy,kills,assists,deaths,dead,wreckGrounded,protect,missileCd,skillCd,barrierUntil,stealthActive,stealthHidden,stealthSince,stealthUntil,stealthRevealAt,stealthRevealFrom,rollCd,seq,lockId,lockTime,manualLockId,lockRetained,lockLostTime,hpCd,shieldCd,boosting,boostLocked,boostOverheat,boostBlend,gravityFactor,map,chaoz,wallContact,wallReleaseTime,wallReleaseNormal,hpFx,shieldFx,stopped})=>({id,name,ship,livery,missileLivery,bot,team,pos,yaw,pitch,roll,bank,bankRate,vel,hp,shield,energy,kills,assists,deaths,dead,wreckGrounded,protect,missileCd,skillCd,barrierUntil,stealthActive,stealthHidden,stealthSince,stealthUntil,stealthRevealAt,stealthRevealFrom,rollCd,seq,lockId,lockTime,manualLockId,lockRetained,lockLostTime,hpCd,shieldCd,boosting,boostLocked,boostOverheat,boostBlend,gravityFactor,map,chaoz,wallContact,wallReleaseTime,wallReleaseNormal,hpFx,shieldFx,stopped}));const shots=w.shots.map(({id,owner,pos,vel,missile,target,side,chaoz,travel,skill,ship,missileLivery})=>({id,owner,pos,vel,missile,target,...(skill?{skill}:{}),...(chaoz?{chaoz:true,travel}:{}),...(missile?{side,ship,missileLivery}:{})}));const events=w.events.splice(0);return {type:'state',map:w.map,time:w.time,players,shots,events,hazards:hazardSnapshot(w)}}

const MATCH_MS=10*60*1000, INTERMISSION_MS=10*1000;
const botNames=['Wraith','Orion','Echo','Nova','Spectre','Astra','Draco','Vega','Nyx','Atlas','Sirius','Lyra','Phoenix','Zenith','Cosmo','Helix'];
const botShips=Object.keys(SHIPS);

// All public game entry points use the same arena capacities. Explicit small
// slot counts remain available to isolated simulation tests and private fixtures.
export const ARENA_CAPACITY=Object.freeze({
 space:Object.freeze({online:16,practice:10}),
 carrier:Object.freeze({online:12,practice:8}),
 city:Object.freeze({online:14,practice:10}),
 arctic:Object.freeze({online:14,practice:10}),
 jungle:Object.freeze({online:14,practice:10}),
 egypt:Object.freeze({online:16,practice:12}),
 inferno:Object.freeze({online:16,practice:12})
});
export function arenaCapacity(map,mode='ffa',practice=false){
 const cap=ARENA_CAPACITY[cleanMap(map)];
 return practice?(cleanMode(mode)==='tdm'?12:cap.practice):cap.online;
}
export function makeMatch(map,slots=arenaCapacity(map),mode='ffa',chaoz=false){
  mode=cleanMode(mode);
  slots=Math.max(2,Math.min(arenaCapacity(map),Number.isFinite(slots)?Math.floor(slots):arenaCapacity(map)));
  if(mode==='tdm')slots=Math.min(arenaCapacity(map),Math.ceil(slots/2)*2);
  return {...makeWorld(map,chaoz),match:{slots,mode,round:0,phase:'waiting',endsAt:0,standings:[],teamKills:{blue:0,red:0},winner:null}};
}
export function teamWinner(kills){return kills.blue===kills.red?'draw':kills.blue>kills.red?'blue':'red';}
export function chooseReplacement(players,mode){
 const bots=[...players].filter(p=>p.bot);
 if(mode!=='tdm')return bots[0]??null;
 const real={blue:0,red:0};
 for(const p of players)if(!p.bot&&p.team)real[p.team]++;
 return bots.sort((a,b)=>real[a.team]-real[b.team]||a.slot-b.slot)[0]??null;
}

export const SCORE_RULES=Object.freeze({kill:100,assist:20,death:-25});
export function pilotScore(p){
 return (p.kills??0)*SCORE_RULES.kill+(p.assists??0)*SCORE_RULES.assist+(p.deaths??0)*SCORE_RULES.death;
}
export function rankPilots(players){
 return [...players].sort((a,b)=>pilotScore(b)-pilotScore(a)||(b.kills??0)-(a.kills??0)||(b.assists??0)-(a.assists??0)||(a.deaths??0)-(b.deaths??0)||String(a.id).localeCompare(String(b.id)));
}

function spawnPilot(w,slot,id,name,ship,livery,bot=false,missileLivery='base'){
  const pilot=spawn(w,id,name,ship,bot,livery,slot,missileLivery);
  pilot.slot=slot;
  pilot.team=w.match.mode==='tdm'?teamForSlot(slot):null;
  return pilot;
}

// Prefer unused classes; tie-break randomly within the least represented
// classes. Count humans too, but never override their choices.
const botRole={interceptor:'fast',falcon:'fast',assault:'strike',raptor:'strike',renegade:'strike',sentinel:'heavy',heavy:'heavy',turtle:'heavy'};
const roleSize={fast:2,strike:3,heavy:3};
export function chooseBotShip(players,team=null,random=Math.random){
 const global=Object.fromEntries(botShips.map(id=>[id,0])),local={...global};
 const roles={fast:0,strike:0,heavy:0};
 for(const p of players){
  if(!Object.hasOwn(global,p.ship))continue;
  global[p.ship]++;
  if(team===null||p.team===team){local[p.ship]++;roles[botRole[p.ship]]++;}
 }
 const score=id=>[local[id],global[id],roles[botRole[id]]/roleSize[botRole[id]]];
 const compare=(a,b)=>{const x=score(a),y=score(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];};
 const ordered=[...botShips].sort(compare),best=ordered.filter(id=>compare(id,ordered[0])===0);
 return best[Math.min(best.length-1,Math.floor(random()*best.length))];
}
function spawnBot(w,slot){
 const index=(slot+w.match.slots-1)%w.match.slots;
 const team=w.match.mode==='tdm'?teamForSlot(slot):null;
 return spawnPilot(w,slot,'bot-'+slot,botNames[index],chooseBotShip(w.players.values(),team),'base',true);
}

function removePilot(w,id){
  w.players.delete(id);
  for(const p of w.players.values())recentDamage.get(p)?.delete(id);
  w.shots=w.shots.filter(shot=>shot.owner!==id&&shot.target!==id);
  for(const p of w.players.values()){
    if(p.lockId===id||p.manualLockId===id)clearTargetLock(p);
  }
}

function advanceMatch(w,now){
  const match=w.match;
  if(match.phase==='waiting'||now<match.endsAt)return false;
  if(match.phase==='playing'){
    match.standings=rankPilots(w.players.values()).map(p=>({id:p.id,name:p.name,bot:p.bot,team:p.team??null,kills:p.kills,assists:p.assists??0,deaths:p.deaths,score:pilotScore(p)}));
    match.winner=match.mode==='tdm'?teamWinner(match.teamKills):null;
    match.phase='intermission';
    match.endsAt=now+INTERMISSION_MS;
  }else{
    const players=[...w.players.values()];
    Object.assign(w,makeWorld(w.map,w.chaoz));
    match.round++;
    match.phase='playing';
    match.endsAt=now+MATCH_MS;
    match.standings=[];match.teamKills={blue:0,red:0};match.winner=null;
    // Place real selections first, then rebalance and randomize the bot fleet.
    for(const {slot,id,name,ship,livery,missileLivery,seq} of players.filter(p=>!p.bot)){
      spawnPilot(w,slot,id,name,ship,livery,false,missileLivery).seq=seq;
    }
    for(const {slot,seq} of players.filter(p=>p.bot).sort((a,b)=>a.slot-b.slot)){
      spawnBot(w,slot).seq=seq;
    }
  }
  return true;
}

export function joinMatch(w,id,name,ship,livery,now,missileLivery='base'){
  const match=w.match;
  advanceMatch(w,now);
  if(match.phase==='waiting'){
    match.round=1;
    match.phase='playing';
    match.endsAt=now+MATCH_MS;
    const player=spawnPilot(w,0,id,name,ship,livery,false,missileLivery);
    for(let slot=1;slot<match.slots;slot++)spawnBot(w,slot);
    return player;
  }
  const bot=chooseReplacement([...w.players.values()],match.mode);
  if(!bot)return null;
  removePilot(w,bot.id);
  return spawnPilot(w,bot.slot,id,name,ship,livery,false,missileLivery);
}

export function leaveMatch(w,id,now){
  const player=w.players.get(id);
  if(!player)return;
  advanceMatch(w,now);
  removePilot(w,id);
  if([...w.players.values()].some(p=>!p.bot))spawnBot(w,player.slot);
  else Object.assign(w,makeMatch(w.map,w.match.slots,w.match.mode,w.chaoz));
}

export function stepMatch(w,now){
  if(!advanceMatch(w,now)&&w.match.phase==='playing')step(w);
}

export function matchSnapshot(w,now){
  const {round,phase,endsAt,standings,mode,teamKills,winner}=w.match;
  return {...snapshot(w),match:{round,phase,mode,chaoz:w.chaoz===true,remainingMs:Math.max(0,endsAt-now),standings,...(mode==='tdm'?{teamKills:{...teamKills},winner}: {})}};
}
