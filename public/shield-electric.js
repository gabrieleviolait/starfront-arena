// Branching electrical arcs on the shield envelope. All coordinates are
// ship-local, so discharges follow roll, pitch and bank without camera jitter.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
const hash=(n)=>{let x=Math.imul(n|0,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;};
function idSeed(id){let h=17;for(const c of String(id))h=Math.imul(h,31)+c.charCodeAt(0)|0;return h;}
const envelopes={
 interceptor:[3.9,1.8,5.2],assault:[4.0,2.0,5.2],heavy:[6.5,2.8,6.3],
 raptor:[4.0,2.0,5.3],sentinel:[4.8,2.5,5.6],falcon:[3.4,1.75,5.3],renegade:[4.8,2.1,5.3],turtle:[8.3*1.08,4.0,7.9*1.08]
};
export const shieldEnvelope=type=>envelopes[type]||envelopes.assault;
// Observe actual server/client shield increases rather than change the
// authoritative simulation. Ignore respawns, death and the preview model.
export function trackShieldCharge(cache,players,time){
 const seen=new Set(),out=new Map();
 for(const p of players){
  seen.add(p.id);
  const old=cache.get(p.id),manual=clamp((p.shieldFx||0)/.32,0,1);
  let until=old?.until??-Infinity;
  if(!old||p.dead||old.dead||p.ship!==old.ship||time<old.time||p.shield<old.shield-.001)until=-Infinity;
  else if(p.shield>old.shield+.001&&p.id!=='preview'&&!manual)until=time+.28;
  if(manual)until=-Infinity;
  cache.set(p.id,{shield:p.shield,ship:p.ship,dead:!!p.dead,time,until});
  if(p.dead||p.id==='preview')continue;
  const passive=.33*clamp((until-time)/.18,0,1);
  if(manual||passive)out.set(p.id,{strength:Math.max(manual,passive),manual:manual>0});
 }
 for(const id of cache.keys())if(!seen.has(id))cache.delete(id);
 return out;
}
export function shieldArcs(type,time,id,strength=1,manual=true,quality=1){
 strength=clamp(strength,0,1);
 if(!strength)return [];
 const size=shieldEnvelope(type),frame=Math.floor(time*15),phase=time*15-frame,seed=idSeed(id),arcs=[];
 const count=manual?(quality<.8?3:5):(quality<.8?1:2);
 const steps=quality<.8?8:12;
 // Each bolt sweeps across the elongated shield instead of drawing a flat ring.
 // Re-strike 15 times/sec; alternate long blue streamers and short white forks.
 const point=(a,b,r=1)=>[size[0]*Math.cos(a)*Math.cos(b)*r,size[1]*Math.sin(b)*r,size[2]*Math.sin(a)*Math.cos(b)*r];
 for(let i=0;i<count;i++){
  const h=seed+frame*139+i*997,rand=j=>hash(h+j*73);
  const a=time*.82+i*6.283/count+(rand(0)-.5)*.8,b=(rand(1)-.5)*1.45;
  const sweep=(manual?1.55:1.04)+rand(2)*.75,tilt=(rand(3)-.5)*1.3;
  const points=[];
  for(let j=0;j<=steps;j++){
   const u=j/steps,taper=Math.sin(Math.PI*u),angle=a+sweep*u+(rand(5+j)-.5)*.17*taper;
   const lat=clamp(b+tilt*u+(rand(30+j)-.5)*.39*taper,-1.34,1.34);
   points.push(point(angle,lat,1+(rand(55+j)-.5)*.035*taper));
  }
  const pulse=(.65+.35*Math.sin(Math.PI*phase))*(.72+.28*rand(4))*strength;
  arcs.push({points,intensity:pulse,width:manual?.037:.024,branch:false});
  const forks=manual&&quality>=.8?2:1;
  for(let k=0;k<forks;k++){
   const j=Math.floor(steps*(k===0?.34:.67)),u=j/steps,branch=[points[j]];
   const dir=rand(80+k)>.5?1:-1;
   for(let q=1;q<=4;q++){
    const v=q/4,aa=a+sweep*u+dir*v*.57+(rand(90+k*8+q)-.5)*.16;
    const bb=clamp(b+tilt*u+dir*v*.49+(rand(110+k*8+q)-.5)*.21,-1.42,1.42);
    branch.push(point(aa,bb,1+.018*v));
   }
   arcs.push({points:branch,intensity:pulse*.72,width:manual?.019:.013,branch:true});
  }
 }
 return arcs;
}
// Crossed ribbons batch all cores and their blue halos in a single draw.
// Emission is baked into the vertex color and uses the existing additive pass.
export function shieldArcVertices(arcs,palette=[[3.5,[.025,.16,.46]],[1,[.56,.86,1]]]){
 const out=[];
 function quad(a,b,r,n,color){
  const q=[sub(a,r),a.map((v,i)=>v+r[i]),b.map((v,i)=>v+r[i]),sub(b,r)];
  for(const i of [0,1,2,0,2,3])out.push(...q[i],...n,...color);
 }
 for(const arc of arcs)for(let i=1;i<arc.points.length;i++){
  const a=arc.points[i-1],b=arc.points[i],d=unit(sub(b,a));
  if(Math.hypot(...d)<.5)continue;
  const r=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),u=unit(cross(d,r));
  const tail=arc.branch?1-.58*(i-1)/arc.points.length:1;
  const intensity=arc.intensity*tail;
  for(const [w,col] of palette){
   const color=col.map(v=>v*intensity);
   quad(a,b,r.map(v=>v*arc.width*w),u,color);
   quad(a,b,u.map(v=>v*arc.width*w),r,color);
  }
 }
 return out;
}

// Missile Storm overload: vertical meridians around the fuselage, plus
// short longitudinal forks across the dorsal plating. No gameplay state.
export const STORM_ARC_PALETTE=Object.freeze([[4.2,[.58,.018,.012]],[1.8,[1,.10,.045]],[.78,[1,.68,.49]]]);
export function stormChargeStrength(age,life=1.15){
 const t=clamp(age/Math.max(.001,life),0,1);
 return t<.24?1:Math.pow((1-t)/.76,.85);
}
export function stormCharges(particles){
 const out=new Map();
 for(const p of particles)if(p.kind==='storm'&&p.owner!=null&&p.age<p.life){
  const strength=stormChargeStrength(p.age,p.life);
  if(strength>(out.get(p.owner)?.strength||0))out.set(p.owner,{strength,age:p.age});
 }
 return out;
}
export function stormChargeArcs(type,age,id,strength=1,quality=1){
 strength=clamp(strength,0,1);if(!strength)return [];
 const [sx,sy,sz]=shieldEnvelope(type),frame=Math.floor(age*18),phase=age*18-frame;
 const seed=idSeed(id)+frame*151,arcs=[],count=quality<.8?5:8,steps=quality<.8?9:13;
 for(let i=0;i<count;i++){
  const rand=j=>hash(seed+i*1087+j*83);
  // Distribute vertical arcs at the nose, wing roots, centre and tail.
  const z0=-.79+1.58*(i+.22+rand(0)*.56)/count;
  const start=(i%2?0:Math.PI)-.68+(rand(1)-.5)*.8;
  const sweep=2.5+rand(2)*.75;
  const points=[];
  for(let j=0;j<=steps;j++){
   const t=j/steps,taper=Math.sin(Math.PI*t);
   const z=clamp(z0+(rand(j+6)-.5)*.14*taper+.075*Math.sin(t*7+i),-.91,.91);
   const a=start+sweep*t+(rand(j+24)-.5)*.31*taper;
   const radial=Math.sqrt(Math.max(.12,1-z*z))*(.96+(rand(j+42)-.5)*.07);
   points.push([sx*Math.cos(a)*radial,sy*Math.sin(a)*radial,sz*z]);
  }
  const intensity=strength*(.78+.22*Math.sin(Math.PI*phase))*(.83+.17*rand(4));
  arcs.push({points,intensity,width:.046,branch:false});
  // Forks extend fore/aft over the hull rather than straight into space.
  const forks=quality<.8?1:2;
  for(let k=0;k<forks;k++){
   const j=Math.floor(steps*(k?.65:.35)),p=points[j],branch=[p],dir=rand(65+k)>.5?1:-1;
   const a=Math.atan2(p[1]/sy,p[0]/sx);
   for(let q=1;q<=4;q++){
    const t=q/4,z=clamp(p[2]/sz+dir*t*.24,-.93,.93),angle=a+(rand(70+k*8+q)-.5)*.27*t;
    const radial=Math.sqrt(Math.max(.12,1-z*z))*.99;
    branch.push([sx*Math.cos(angle)*radial,sy*Math.sin(angle)*radial,sz*z]);
   }
   arcs.push({points:branch,intensity:intensity*.8,width:.026,branch:true});
  }
 }
 return arcs;
}
