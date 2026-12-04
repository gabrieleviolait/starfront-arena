// Cosmetic prediction only. The authoritative simulation still determines
// damage, cadence, hit confirmations, scores and collision outcomes.
import {SHIPS,ATTACK_RANGES,basis,shipRoll,laserMuzzleOrigins,laserSpeed,add,mul,sub,dot,clamp,angleDelta} from './sim.js?v=60';
export function createLocalLasers(){
 let shots=[],next=0,previous=null,serial=0;
 function reset(){shots=[];next=0;previous=null;serial=0;}
 function advance(s,dt,wall,time,players,pilot){
  const elapsed=Math.min(Math.max(0,dt),s.life);
  const end=add(s.pos,mul(s.vel,elapsed)),segment=sub(end,s.pos);
  let fraction=clamp(wall(s.pos,end,time-elapsed,time),0,1);
  // Approximate visible impacts only; never modify a player or the match.
  for(const q of players){
   if(q.id===pilot.id||q.dead||q.protect>0||(pilot.team&&q.team===pilot.team))continue;
   const offset=sub(s.pos,q.pos),a=dot(segment,segment),c=dot(offset,offset)-(SHIPS[q.ship]?.radius||0)**2;
   if(c<=0){fraction=0;break;}
   if(a<=1e-12)continue;
   const closing=-dot(offset,segment),disc=closing*closing-a*c;
   if(closing<=0||disc<0)continue;
   const f=c/(closing+Math.sqrt(disc));
   if(f>=0&&f<fraction)fraction=f;
  }
  return {...s,pos:add(s.pos,mul(segment,fraction)),travel:s.travel+Math.hypot(...segment)*fraction,life:fraction<1?0:s.life-elapsed};
 }
 function frame(pilot,fire,dt,time,wall=()=>1,players=[]){
  if(!pilot?.chaoz||pilot.dead||pilot.id==='preview'){reset();return [];}
  dt=clamp(dt,0,.15);
  shots=shots.map(s=>advance(s,dt,wall,time,players,pilot)).filter(s=>s.life>1e-8);
  const active=fire&&!pilot.stopped&&!pilot.anchored;
  const before=previous?.id===pilot.id&&previous.deaths===pilot.deaths?previous:pilot;
  if(before!==previous&&previous){shots=[];next=0;}
  // Exact fractional cooldown: no 20 Hz shot-age alternation or packet bursts.
  // On the first pressed frame, launch at the current visible muzzle.
  if(active){
   let at=previous?.firing?next:Math.max(next,dt);
   while(at<=dt+1e-8){
    const f=dt>0?clamp(at/dt,0,1):1;
    const pose={...pilot,pos:add(before.pos,mul(sub(pilot.pos,before.pos),f)),vel:add(before.vel,mul(sub(pilot.vel,before.vel),f))};
    for(const k of ['yaw','pitch','roll'])pose[k]=(before[k]||0)+angleDelta(pilot[k]||0,before[k]||0)*f;
    for(const k of ['bank','rollCd'])pose[k]=(before[k]||0)+((pilot[k]||0)-(before[k]||0))*f;
    const gun=basis(pose.yaw,pose.pitch,shipRoll(pose)),speed=laserSpeed(pose,gun.f);
    for(const origin of laserMuzzleOrigins(pose,gun)){
     if(wall(pose.pos,origin,time-dt+at,time-dt+at)<1)continue;
     const s={id:-(++serial),owner:pilot.id,chaoz:true,missile:false,pos:origin,vel:mul(gun.f,speed),travel:0,life:ATTACK_RANGES[pilot.ship].laser/speed};
     const shown=advance(s,Math.max(0,dt-at),wall,time,players,pilot);
     if(shown.life>1e-8)shots.push(shown);
    }
    at+=SHIPS[pilot.ship].rate;
   }
   next=Math.max(0,at-dt);
  }else next=Math.max(0,next-dt);
  previous={...pilot,pos:[...pilot.pos],vel:[...pilot.vel],firing:active};
  // At most a few salvos can be alive; cap for unexpected frame stalls.
  shots=shots.slice(-96);
  return shots;
 }
 return {reset,frame};
}
