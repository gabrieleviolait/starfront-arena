// Original, client-only combat effects. No textures, network fields or FBOs.
import {basis,shipRoll} from './sim.js?v=khemet96';
import {shieldEnvelope} from './shield-electric.js?v=7';
import {shipVisualScale} from './ship-engines.js?v=realism1';
export const COMBAT_VFX_LIMIT=96;
export const GLOW_KIND=38, RIPPLE_KIND=39, SHIELD_IMPACT_KIND=40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const norm=v=>{const n=Math.hypot(...v);return n>1e-6?v.map(x=>x/n):[0,0,0];};
const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const times=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Use the last visible sample of the actual projectile, not its shooter,
// whenever the snapshot still has that shot. No protocol changes required.
export function shieldImpactDirection(event,target,source,shots=[]){
 const shot=event.shotId==null?null:shots.find(s=>s.id===event.shotId&&s.owner===event.owner);
 if(finitePoint(shot?.vel)&&Math.hypot(...shot.vel)>1e-6)return norm(times(shot.vel,-1));
 if(finitePoint(source?.pos))return norm(delta(source.pos,finitePoint(event.pos)?event.pos:target.pos));
 return [0,0,0];
}
function shieldPose(p){return basis(p.yaw||0,p.pitch||0,shipRoll({...p,roll:p.roll||0}));}
function shieldShape(p){return shieldEnvelope(p.ship).map(v=>v*shipVisualScale(p.ship)*1.025);}
function worldDirection(b,q){return plus(plus(times(b.r,q[0]),times(b.u,q[1])),times(b.f,q[2]));}
export function shieldImpactFrame(p,impact){
 const b=shieldPose(p),shape=shieldShape(p),direction=impact.direction;
 const center=[...p.pos];
 const surface=plus(center,worldDirection(b,direction.map((v,i)=>v*shape[i])));
 return {center,b,shape,direction,surface};
}
// Parametric circles on the same ellipsoid as the regeneration shield.
// The impact point is the pole; as the angular radius grows, the wave
// curves naturally around the hull instead of facing the camera.
export function shieldImpactRings(impact,segments=40){
 const frame=impact.frame;if(!frame)return [];
 const {center,b,shape,direction}=frame;
 const phase=clamp(impact.age/impact.life,0,1);
 const front=.15+phase*.91;
 const axis=norm(cross(direction,Math.abs(direction[1])>.9?[1,0,0]:[0,1,0]));
 const other=norm(cross(direction,axis));
 return [[front,1],[Math.max(.055,front-.22),.46]].map(([angle,alpha])=>{
  const points=Array.from({length:segments+1},(_,i)=>{
   const a=i/segments*Math.PI*2;
   const q=plus(times(direction,Math.cos(angle)),plus(times(axis,Math.sin(angle)*Math.cos(a)),times(other,Math.sin(angle)*Math.sin(a))));
   return {pos:plus(center,worldDirection(b,q.map((v,j)=>v*shape[j]))),normal:norm(worldDirection(b,q.map((v,j)=>v/shape[j])))};
  });
  return {points,alpha};
 });
}
const profiles={
 shield:{life:.36,radius:1.0,growth:2.0,color:[.17,.65,1]},
 barrier:{life:.40,radius:1.0,growth:2.2,color:[.22,.75,1]},
 muzzle:{life:.09,radius:.35,growth:.15,color:[.35,1,.48]},
 hull:{life:.18,radius:.52,growth:1.55,color:[1,.43,.13]},
 blast:{life:.62,radius:2.4,growth:8.0,color:[1,.49,.15]}
};
export function combatVisualEvent(e,players,muzzleOrigins,shipRadius,shots=[]){
 if(!finitePoint(e.pos)&&e.type!=='kill')return [];
 const p=players.find(p=>p.id===e.id);
 const make=(style,pos,scale,extra={})=>({kind:'combatGlow',style,pos:[...pos],age:0,seed:0,scale,life:profiles[style].life,...extra});
 if(e.type==='kill'&&finitePoint(e.blast))return [make('blast',e.blast,Math.max(.5,(shipRadius(e.ship)||3.3)/3.3))];
 if(!p||p.dead||p.id==='preview'||!finitePoint(p.pos))return [];
 if(e.type==='fire'&&!e.missile){
  return muzzleOrigins(p).filter(finitePoint).map((pos,mount)=>make('muzzle',pos,1,{owner:p.id,mount}));
 }
 if(e.type==='hit'&&e.shield<=0&&e.amount>0){
  const source=players.find(q=>q.id===e.owner),direction=shieldImpactDirection(e,p,source,shots);
  if(Math.hypot(...direction)<.5)return [];
  const radius=shipRadius(p.ship)||3.3,offset=times(direction,radius*.92);
  return [make('hull',plus(p.pos,offset),radius/3.3*(e.missile?1.35:1),{owner:p.id,offset})];
 }
 if((e.type==='hit'&&e.shield>0)||e.type==='barrierBlock'){
  const source=players.find(q=>q.id===e.owner),radius=shipRadius(p.ship)||3.3;
  const direction=shieldImpactDirection(e,p,source,shots);
  if(e.type==='barrierBlock'){
   const offset=times(direction,radius*.80);
   return [make('barrier',plus(p.pos,offset),radius/3.3*(e.missile?1.27:1),{owner:p.id,offset})];
  }
  if(Math.hypot(...direction)<.5)return [];
  const b=shieldPose(p),shape=shieldShape(p);
  const local=norm([dot(direction,b.r)/shape[0],dot(direction,b.u)/shape[1],dot(direction,b.f)/shape[2]]);
  const impact=make('shield',p.pos,radius/3.3*(e.missile?1.27:1),{owner:p.id,direction:local,ship:p.ship,deaths:p.deaths});
  impact.frame=shieldImpactFrame(p,impact);impact.pos=impact.frame.surface;
  return [impact];
 }
 return [];
}
export function advanceCombatVisuals(items,dt,players,muzzleOrigins){
 let write=0;
 for(let i=Math.max(0,items.length-COMBAT_VFX_LIMIT);i<items.length;i++){
  const p=items[i];p.age+=Math.max(0,dt);
  if(p.age>=p.life)continue;
  if(p.owner!=null){
   const owner=players.find(q=>q.id===p.owner&&!q.dead);
   if(!owner)continue;
   if(p.style==='shield'){
    if(owner.ship!==p.ship||owner.deaths!==p.deaths)continue;
    p.frame=shieldImpactFrame(owner,p);p.pos=p.frame.surface;
   }
   const pos=p.style==='shield'?p.pos:p.style==='muzzle'?muzzleOrigins(owner)[p.mount]:plus(owner.pos,p.offset);
   if(!finitePoint(pos))continue;
   p.pos=pos;
  }
  items[write++]=p;
 }
 items.length=write;return items;
}
export function combatGlowVisual(p){
 const profile=profiles[p.style],phase=clamp(p.age/p.life,0,1);
 return {radius:p.style==='shield'&&p.frame?Math.max(...p.frame.shape):(profile.radius+profile.growth*phase)*p.scale,opacity:(1-phase)**1.65,color:profile.color,phase};
}
export function engineGlowProfile(boost,speed,facing){
 const b=clamp(boost,0,1),s=clamp(speed,0,1.3),f=clamp((facing-.12)/.65,0,1);
 return {radius:2.15+.95*b+.15*s,opacity:f*(.26+.32*b)};
}
export const BLAST_GLOW_KIND=42,LASER_GLOW_KIND=43;
export const COMBAT_GLOW_GLSL=`
if(uKind==42.){
 float r=length(vLocal.xy),phase=clamp(uFx.y,0.,1.);
 float front=.55+.23*phase;
 float ring=exp(-pow(abs(r-front)/.055,2.));
 float ripple=exp(-pow(abs(r-front*.63)/.11,2.));
 float hot=exp(-r*r*16.)*(1.-smoothstep(.0,.32,phase));
 float residual=exp(-r*r*3.5)*(.17+.16*(1.-phase));
 float fade=1.-smoothstep(.84,1.,r);
 gl_FragColor=vec4(mix(c,vec3(1.,.94,.76),clamp(hot+ring*.45,0.,1.)),(ring*.70+ripple*.32+hot*.85+residual)*fade*uFx.x);return;
}
if(uKind==43.){
 float along=clamp((vLocal.y+1.)*.5,0.,1.);
 float across=abs(vLocal.x)/( .44+.56*along );
 float halo=exp(-across*across*5.)*(1.-smoothstep(.78,1.,abs(vLocal.x)));
 float fade=smoothstep(0.,.24,along)*(1.-smoothstep(.88,1.,along));
 gl_FragColor=vec4(mix(c,vec3(.75,1.,.84),exp(-across*across*20.)*.45),halo*fade*uFx.x);return;
}
if(uKind==38.){
 float r=length(vLocal.xy);
 float halo=exp(-r*r*5.5)*(1.-smoothstep(.72,1.,r));
 float core=exp(-r*r*32.);
 float angle=atan(vLocal.y,vLocal.x+.00001);
 float rays=pow(abs(cos(angle*4.+uFx.y)),12.)*exp(-r*4.5)*(1.-smoothstep(.55,1.,r));
 gl_FragColor=vec4(mix(c,vec3(.93,.98,1.),core*.85),clamp((halo*.62+core*.48+rays*.34)*uFx.x,0.,1.));
 return;
}
if(uKind==40.){
 vec3 q=normalize(vLocal);
 // Correct normal of the ellipsoid; its axes are supplied through uImpactShape.
 vec3 localView=normalize(vec3(dot(view,uImpactRight),dot(view,uImpactUp),dot(view,uImpactForward)));
 if(dot(normalize(q/uImpactShape),localView)<=0.)discard;
 float phase=clamp(uFx.y,0.,1.);
 float angle=acos(clamp(dot(q,uImpactDirection),-1.,1.));
 float front=.15+phase*.91;
 float core=exp(-pow(abs(angle-front)/.041,2.));
 float halo=exp(-pow(abs(angle-front)/.105,2.))*.33;
 float inner=exp(-pow(abs(angle-max(.055,front-.22))/.045,2.))*.46;
 float flash=exp(-angle*angle*28.)*(1.-smoothstep(0.,.24,phase))*.53;
 float alpha=clamp((core*.83+halo+inner+flash)*uFx.x,0.,1.);
 gl_FragColor=vec4(mix(c,vec3(.83,.97,1.),clamp(core*.72+flash,0.,1.)),alpha);
 return;
}
if(uKind==39.){
 float r=length(vLocal.xy);
 float phase=clamp(uFx.y,0.,1.);
 float front=.62+.17*phase;
 float ring=exp(-pow(abs(r-front)/.055,2.));
 float soft=exp(-pow(abs(r-front)/.17,2.))*.28;
 float inner=exp(-pow(abs(r-front*.62)/.055,2.))*.46;
 float edge=1.-smoothstep(.88,1.,r);
 gl_FragColor=vec4(mix(c,vec3(.84,.96,1.),ring*.55),clamp((ring*.72+soft+inner)*edge*uFx.x,0.,1.));
 return;
}
`;
