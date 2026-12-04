// Game-only missile steering with finite turn speed and seeker lock.
export const MISSILE_RULES={
 launchSpeed:132,acceleration:235,maxSpeed:300,turnRate:3.2,terminalTurnRate:6.4,
 seekerAngle:Math.PI*75/180,lostAfter:.55,life:7.5,fuse:2.6
};
const CHAOZ_MISSILE_RULES=Object.freeze({...MISSILE_RULES,launchSpeed:264,acceleration:470,maxSpeed:600,turnRate:6.4,terminalTurnRate:12.8});
export const missileRules=shot=>shot.chaoz===true?CHAOZ_MISSILE_RULES:MISSILE_RULES;

const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0);
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};

export function turnTowards(from,to,maxAngle){
 const a=norm(from),b=norm(to),d=Math.max(-1,Math.min(1,dot(a,b))),angle=Math.acos(d);
 if(angle<=maxAngle||angle<1e-7)return b;
 let tangent=b.map((x,i)=>x-d*a[i]);
 if(Math.hypot(...tangent)<1e-7){
  const ref=Math.abs(a[0])<.8?[1,0,0]:[0,1,0],proj=dot(ref,a);
  tangent=ref.map((x,i)=>x-proj*a[i]);
 }
 tangent=norm(tangent);
 return a.map((x,i)=>x*Math.cos(maxAngle)+tangent[i]*Math.sin(maxAngle));
}

export function guideMissile(s,target,dt,visible=true,targetStart=target?.pos){
 const rules=missileRules(s),dir=norm(s.vel),scale=s.chaoz===true?2:1;
 s.speed=Math.min(rules.maxSpeed,(s.speed||Math.hypot(...s.vel)||rules.launchSpeed)+rules.acceleration*dt);
 let next=dir;
 // Initial clearance is independent on each wing before homing begins.
 if(s.launchRemaining>0){
  s.launchRemaining=Math.max(0,s.launchRemaining-dt);
  s.vel=dir.map(x=>x*s.speed);
  return;
 }
 if(s.target){
  if(!target||target.dead||target.protect)s.target=null;
  else{
   const delta=targetStart.map((x,i)=>x-s.pos[i]),distance=Math.hypot(...delta);
   if(distance>1e-7){
    const toward=delta.map(x=>x/distance);
    if(!visible||dot(dir,toward)<Math.cos(rules.seekerAngle)){
     s.lost=(s.lost||0)+dt;
     if(s.lost>=rules.lostAfter)s.target=null;
    }else{
     s.lost=0;
     const velocity=target.vel;
     const radialSpeed=dot(velocity,toward);
     const sidewaysSpeedSq=Math.max(0,dot(velocity,velocity)-radialSpeed**2);
     const interceptSpeed=Math.max(s.speed,rules.maxSpeed*.82);
     const closingSpeed=Math.sqrt(Math.max(0,interceptSpeed**2-sidewaysSpeedSq))-radialSpeed;
     const lead=Math.min(.95,distance/Math.max(1,closingSpeed));
     const desired=delta.map((x,i)=>x+velocity[i]*lead);
     const terminal=Math.max(0,1-distance/(120*scale));
     next=turnTowards(dir,desired,(rules.turnRate+(rules.terminalTurnRate-rules.turnRate)*terminal)*dt);
     if(terminal>0&&dot(dir,norm(desired))<.7)s.speed=Math.max(rules.launchSpeed,s.speed-380*scale*terminal*dt);
    }
   }
  }
 }
 s.vel=next.map(x=>x*s.speed);
}
