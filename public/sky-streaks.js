// Distant, decorative light trails. Stateless scheduling keeps motion fixed
// in world space and independent of camera, frame rate or simulation hazards.
const TAU=Math.PI*2;
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const SKY_STREAK_PERIOD=11;
function rng(seed){let state=seed>>>0;return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);}
function frame(n){const r=unit(cross(Math.abs(n[1])>.9?[1,0,0]:[0,1,0],n));return [r,unit(cross(n,r))];}
export function sampleSkyStreak(time,sun,seed=9182){
 if(!Number.isFinite(time)||time<0)return null;
 const cycle=Math.floor(time/SKY_STREAK_PERIOD),local=time-cycle*SKY_STREAK_PERIOD;
 const random=rng(seed^Math.imul(cycle+1,0x9e3779b9));
 const start=1.2+random()*6.8,duration=.65+random()*.65;
 const elapsed=local-start;
 if(elapsed<=0||elapsed>=duration)return null;
 const nearSun=random()<.76;
 const sunDir=unit(sun);
 const [r,u]=frame(sunDir),angle=random()*TAU,offset=.17+random()*.27;
 const radial=add(mul(r,Math.cos(angle)),mul(u,Math.sin(angle)));
 const y=random()*2-1,phi=random()*TAU,k=Math.sqrt(1-y*y);
 const dir=nearSun?unit(add(sunDir,mul(radial,offset))):[Math.cos(phi)*k,y,Math.sin(phi)*k];
 const [a,b]=frame(dir),heading=random()*TAU;
 const motion=unit(add(mul(a,Math.cos(heading)),mul(b,Math.sin(heading))));
 const distance=6100+random()*350,speed=210+random()*170,maxTail=85+random()*100;
 const width=5+random()*5,opacity=.36+random()*.20;
 const color=nearSun?[1,.86,.63]:[.72,.87,1];
 const age=elapsed/duration,fade=Math.sin(Math.PI*age);
 const head=add(mul(dir,distance),mul(motion,speed*(elapsed-duration*.5)));
 const tailLength=maxTail*clamp(elapsed/.26,.03,1);
 const tail=add(head,mul(motion,-tailLength));
 return {head,tail,center:mul(add(head,tail),.5),direction:motion,length:tailLength,width,alpha:opacity*fade,color,nearSun};
}
export const SKY_TRAIL_LANES=8, SKY_TRAIL_INTERVAL=7.6;
// Fixed world-space lanes, staggered in time. No camera-following spawn.
// A rotating azimuth offset per cycle prevents repetitive screen locations.
export function sampleSkyStreaks(time,sun,seed=9182){
 if(!Number.isFinite(time)||time<0)return [];
 const result=[];
 for(let lane=0;lane<SKY_TRAIL_LANES;lane++){
  const phase=lane*SKY_TRAIL_INTERVAL/SKY_TRAIL_LANES;
  const shifted=time+phase,cycle=Math.floor(shifted/SKY_TRAIL_INTERVAL),local=shifted-cycle*SKY_TRAIL_INTERVAL;
  const random=rng(seed^Math.imul(cycle+1,0x9e3779b9)^Math.imul(lane+1,0x85ebca6b));
  const start=.35+random()*.48,duration=.85+random()*.65,elapsed=local-start;
  if(elapsed<=0||elapsed>=duration)continue;
  const nearSun=random()<.20,sunDir=unit(sun);
  const phi=(lane/SKY_TRAIL_LANES*TAU+cycle*2.399963+(random()-.5)*.49);
  const y=(random()*2-1)*.84,k=Math.sqrt(1-y*y);
  let dir=[Math.cos(phi)*k,y,Math.sin(phi)*k];
  if(nearSun){
   const [r,u]=frame(sunDir),angle=random()*TAU,offset=.20+random()*.42;
   dir=unit(add(sunDir,mul(add(mul(r,Math.cos(angle)),mul(u,Math.sin(angle))),offset)));
  }
  const [a,b]=frame(dir),heading=random()*TAU;
  const motion=unit(add(mul(a,Math.cos(heading)),mul(b,Math.sin(heading))));
  const distance=5950+random()*260,speed=610+random()*440,maxTail=180+random()*165;
  const width=12+random()*7,opacity=.70+random()*.20;
  const cool=random()<.62,color=nearSun?[1,.90,.73]:cool?[.76,.90,1]:[.97,.98,1];
  const age=elapsed/duration,fade=Math.sin(Math.PI*age);
  const head=add(mul(dir,distance),mul(motion,speed*(elapsed-duration*.5)));
  const tailLength=maxTail*clamp(elapsed/.18,.03,1),tail=add(head,mul(motion,-tailLength));
  result.push({head,tail,center:mul(add(head,tail),.5),direction:motion,length:tailLength,width,alpha:opacity*fade,color,nearSun,lane,cycle});
 }
 return result;
}
export function drawSkyStreakCanvas(ctx,streak,project,height,focal){
 if(!streak)return;
 const a=project(streak.tail),b=project(streak.head);
 if(!a||!b||Math.hypot(b.x-a.x,b.y-a.y)<.5)return;
 const radius=clamp(streak.width*focal*height/(2*b.z),.85,2.4);
 const rgb=streak.color.map(v=>Math.round(v*255)).join(',');
 const gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
 gradient.addColorStop(0,'rgba('+rgb+',0)');
 gradient.addColorStop(.55,'rgba('+rgb+',.30)');
 gradient.addColorStop(.90,'rgba('+rgb+',.85)');
 gradient.addColorStop(1,'rgba(255,249,230,1)');
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.strokeStyle=gradient;
 for(const [w,alpha] of [[radius*2.7,.22],[Math.max(.9,radius*.85),.95]]){
  ctx.lineWidth=w;ctx.globalAlpha=streak.alpha*alpha;
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 }
 ctx.restore();
}
