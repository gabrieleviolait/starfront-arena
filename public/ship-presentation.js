// Render-only smoothing for non-local ships. The 20 Hz simulation remains authoritative.
export function createShipPresentation(){
 const history=[],poses=new Map();
 let clock=null,motionTime=0,motionDt=0;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const deltaAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const speed=p=>p.vel?Math.hypot(p.vel[0],p.vel[1],p.vel[2]):0;
 const compatible=(a,b,span)=>!!a&&!!b&&!a.dead&&!b.dead&&a.ship===b.ship&&a.map===b.map&&a.deaths===b.deaths&&span>0&&span<=.25&&dist(a.pos,b.pos)<=Math.max(12,Math.max(speed(a),speed(b))*span*1.8+5);
 function reset(){history.length=0;poses.clear();clock=null;motionTime=0;motionDt=0;}
 function capture(state){
  const time=state.time,last=history.at(-1);
  if(last&&time<last.time)reset();
  if(history.at(-1)?.time===time)return;
  const players=new Map(state.players.map(p=>[p.id,p]));
  history.push({time,players});
  while(history.length>6)history.shift();
  for(const [id,pose] of poses){
   const p=players.get(id);
   if(!p||p.dead||p.ship!==pose.sample.ship||p.map!==pose.sample.map||p.deaths!==pose.sample.deaths)poses.delete(id);
  }
 }
 function beginFrame(time,age,dt,delay,frozen=false){
  const latest=time+age,desired=latest-delay;
  motionDt=clock===null||frozen?0:clamp(latest-motionTime,0,Math.min(.1,dt*1.5));
  motionTime=latest;
  // Small packet timing errors alter playback rate, never rewind the attitude.
  if(frozen||clock===null||Math.abs(desired-clock)>.25){clock=frozen?time:desired;poses.clear();motionDt=0;}
  else clock+=clamp(dt,0,.1)*clamp(1+(desired-clock-dt)*8,.5,1.5);
 }
 function present(p,projected,dt,canCorrect=()=>true){
  const latest=history.at(-1);
  if(!latest||clock===null||p.dead)return projected;
  let a=p,b=p,ta=latest.time,tb=latest.time;
  // Never interpolate across respawns, teleports or long snapshot gaps.
  for(let i=history.length-2;i>=0;i--){
   const older=history[i],candidate=older.players.get(p.id);
   if(!compatible(candidate,a,ta-older.time))break;
   b=a;tb=ta;a=candidate;ta=older.time;
   if(clock>=ta)break;
  }
  const span=tb-ta;
  // Bounded angular prediction during packet jitter; none at wall contact.
  const f=span>0?clamp((clock-ta)/span,0,p.wallContact?1:1+Math.min(.05,span)/span):1;
  const angle=key=>(a[key]||0)+deltaAngle(b[key]||0,a[key]||0)*f;
  const mix=key=>(a[key]||0)+((b[key]||0)-(a[key]||0))*clamp(f,0,1);
  let pos=projected.pos;
  const prev=poses.get(p.id);
  // Preserve collision-aware position prediction; damp only small corrections.
  // Velocity feed-forward avoids a sustained positional trail.
  if(prev&&span>0&&!p.wallContact&&compatible(prev.sample,p,Math.max(.001,latest.time-prev.time))){
   const x=(prev.pos[0]+(prev.vel[0]||0)*motionDt)-pos[0],y=(prev.pos[1]+(prev.vel[1]||0)*motionDt)-pos[1],z=(prev.pos[2]+(prev.vel[2]||0)*motionDt)-pos[2];
   const length=Math.hypot(x,y,z);
   if(length<8&&length>.0001){
    const scale=Math.min(Math.exp(-Math.max(0,dt)*20),.65/length);
    const candidate=[pos[0]+x*scale,pos[1]+y*scale,pos[2]+z*scale];
    if(canCorrect(p,pos,candidate))pos=candidate;
   }
  }
  poses.set(p.id,{pos,vel:p.vel||[0,0,0],sample:p,time:latest.time});
  return {...projected,pos,yaw:angle('yaw'),pitch:angle('pitch'),roll:angle('roll'),bank:mix('bank'),bankRate:mix('bankRate'),boostBlend:mix('boostBlend')};
 }
 return {reset,capture,beginFrame,present};
}
