import {missileMounts} from './missile-mounts.js?v=3';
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

// Weapon-system overload. Routes run fore/aft over the fuselage and terminate
// on the actual class-specific missile hardpoints, not a shield envelope.
export const STORM_ARC_PALETTE=Object.freeze([[3.2,[.48,.012,.008]],[1.5,[1,.075,.025]],[.72,[1,.57,.34]]]);
export function stormChargeStrength(age,life=1.15){
 const t=clamp(age/Math.max(.001,life),0,1);
 return t<.16?1:Math.pow((1-t)/.84,1.35);
}
export function stormCharges(particles){
 const out=new Map();
 for(const p of particles)if(p.kind==='storm'&&p.owner!=null&&p.age<p.life){
  const strength=stormChargeStrength(p.age,p.life);
  if(strength>(out.get(p.owner)?.strength||0))out.set(p.owner,{strength,age:p.age});
 }
 return out;
}
export function stormChargeArcs(type,age,id,strength=1,quality=1,scale=1){
 strength=clamp(strength,0,1);if(!strength)return [];
 const [,sy,sz]=shieldEnvelope(type),frame=Math.floor(age*22),phase=age*22-frame;
 const seed=idSeed(id)+frame*151,arcs=[],steps=quality<.8?8:12;
 const mounts=missileMounts(type),routes=quality<.8?2:3;
 for(const {side,local} of mounts){
  // Mounts already include visual scale; return unscaled mesh coordinates.
  const mount=local.map(v=>v/scale),mx=Math.abs(mount[0]);
  for(let i=0;i<routes;i++){
   const rand=j=>hash(seed+side*9871+i*1087+j*83);
   const from=i===2?[side*mx*.32,sy*.46,sz*.65]:[side*mx*(i===0?.37:.86),sy*(i===0?.64:.42),-sz*(i===0?.76:.59)];
   const mid=[side*mx*(i===0?.52:.94),sy*(i===0?.65:.43),mount[2]-(i===2?-.14:.23)*sz];
   const points=[];
   for(let j=0;j<=steps;j++){
    const t=j/steps,q=t<.68?mix(from,mid,t/.68):mix(mid,mount,(t-.68)/.32);
    const taper=Math.sin(Math.PI*t);
    q[0]+=(rand(j+6)-.5)*mx*.17*taper;
    q[1]+=(rand(j+24)-.5)*sy*.20*taper;
    q[2]+=(rand(j+42)-.5)*sz*.10*taper;
    points.push(q);
   }
   const intensity=strength*(.78+.22*Math.sin(Math.PI*phase))*(.84+.16*rand(4));
   arcs.push({points,intensity,width:.039,branch:false});
   // Short concentrated sparks on the missile rail and adjacent panels.
   const j=Math.floor(steps*.78),p=points[j],fork=[p];
   for(let k=1;k<=4;k++){
    const t=k/4;
    fork.push([p[0]+side*mx*.13*t+(rand(80+k)-.5)*.11,p[1]-sy*.25*t+(rand(90+k)-.5)*.12,p[2]+sz*.13*t]);
   }
   arcs.push({points:fork,intensity:intensity*.85,width:.024,branch:true});
  }
  // Two short, vertical arcs hug each launch hardpoint, one on either
  // side of the rail. No closed ring or spherical shield surface.
  for(let i=0;i<2;i++){
   const rand=j=>hash(seed+side*3217+i*547+j*61),points=[];
   for(let j=0;j<=6;j++){
    const t=j/6,offset=Math.sin(Math.PI*t);
    points.push([mount[0]+side*(i?-.10:.12)*mx*offset+(rand(j)-.5)*.16*offset,
      mount[1]+sy*.57*(1-t)+(rand(j+11)-.5)*.14*offset,
      mount[2]+(i?-.17:.15)*sz*(1-t)+(rand(j+22)-.5)*.18*offset]);
   }
   arcs.push({points,intensity:strength*(.9+.1*Math.sin(Math.PI*phase)),width:.033,branch:false});
  }
 }
 return arcs;
}

// Dedicated material identifier: 34 is reserved for SOLAR_HALO_KIND.
// This is an emissive shield, not a lit solid object or a solar billboard.
export const BARRIER_KIND=35;
export const BARRIER_GLSL=`
if(uKind==${BARRIER_KIND}.){
 vec3 q=normalize(vLocal);
 float facing=dot(normal,view);
 // Skip the rear surface; a single translucent shell preserves hull detail.
 if(facing<=0.)discard;
 float rim=pow(1.-clamp(facing,0.,1.),1.8);
 float phase=mod(uTime,64.);
 float wave=.5+.5*sin(q.z*25.+q.y*5.-phase*4.);
 float meshNoise=fb(q*12.+vec3(phase*.15));
 float filament=pow(max(0.,1.-abs(meshNoise-.51)*20.),2.);
 float energy=clamp(rim*.83+filament*.19+wave*.09,0.,1.);
 vec3 blue=mix(vec3(.045,.30,1.),vec3(.30,.82,1.),energy);
 // Short double wave travels over the shield at activation only.
 float age=max(0.,uFx.y);
 float polar=acos(clamp(q.z,-1.,1.))/3.14159265;
 float head=age/.42;
 float first=1.-smoothstep(.018,.075,abs(polar-head));
 float second=1.-smoothstep(.018,.075,abs(polar-(age-.16)/.42));
 float activation=(first+second*.55)*(1.-smoothstep(.40,.58,age));
 blue=mix(blue,vec3(.65,.94,1.),clamp(activation*.70,0.,1.));
 gl_FragColor=vec4(blue,clamp(.36+.48*rim+.055*filament,.36,.88));
 return;
}
`;

// Short electrical faults on the actual aft nozzle assembly. Deterministic
// per pilot and pulse, not a second shield or an always-on global aura.
export const DAMAGE_ARC_PALETTE=Object.freeze([[3.2,[.24,.10,.045]],[1,[.95,.72,.44]]]);
export function damageFaultArcs(mounts,time,id,severity){
 if(!mounts.length||severity<.18||!Number.isFinite(time))return [];
 const seed=idSeed(id),cycle=time*3.1+hash(seed)*3;
 const frame=Math.floor(cycle),phase=cycle-frame;
 const h=seed+frame*139,rand=j=>hash(h+j*73);
 const duty=.14+.26*severity;
 if(phase>duty||rand(0)>.55+.38*severity)return [];
 const mount=mounts[Math.floor(rand(1)*mounts.length)], [x,y,z,nozzle=.30]=mount;
 const radius=clamp(nozzle,.12,1.2),a=rand(2)*Math.PI*2;
 const intensity=Math.sin(Math.PI*phase/duty)*(.45+.55*severity);
 const points=Array.from({length:7},(_,i)=>{
  const t=i/6,angle=a+t*2.7+(rand(i+8)-.5)*.65*Math.sin(Math.PI*t);
  return [x+Math.cos(angle)*radius*1.35,y+Math.sin(angle)*radius*1.35,z-.13-t*.65];
 });
 const tip=points[3];
 return [{points,intensity,width:.018+severity*.014,branch:false},{points:[tip,[tip[0]+radius*.75,tip[1]+radius*.3,tip[2]-.15],[tip[0]+radius*.95,tip[1]+radius*.4,tip[2]-.42]],intensity:intensity*.65,width:.013,branch:true}];
}
