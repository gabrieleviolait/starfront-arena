// Client-only ion exhaust. One static mesh, one transparent draw per nozzle.
export const PLASMA_PROFILES=Object.freeze({
 interceptor:{width:.80,length:1.04,color:[.18,.68,1]},
 assault:{width:1.10,length:1.00,color:[.24,.72,1]},
 turtle:{width:1.13,length:.93,color:[.26,.76,1]},
 heavy:{width:1.10,length:1.14,color:[.29,.70,1]},
 raptor:{width:.93,length:1.08,color:[.22,.55,1]},
 sentinel:{width:1.03,length:.92,color:[.18,.80,1]},
 renegade:{width:.93,length:1.08,color:[.22,.55,1]},
 falcon:{width:.77,length:1.13,color:[.33,.79,1]}
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
export function plasmaState(cache,p,dt){
 const speed=clamp(Math.hypot(...(p.vel||[0,0,0]))/180,0,1.3);
 const boost=clamp(finite(p.boostBlend,p.boosting===true?1:0),0,1);
 const previous=cache.get(p.id),d=clamp(finite(dt,.016),0,.15);
 const state=previous&&previous.ship===p.ship?previous:{ship:p.ship,speed,boost};
 state.speed+=(speed-state.speed)*(1-Math.exp(-d*7));
 state.boost+=(boost-state.boost)*(1-Math.exp(-d*(boost>state.boost?10:4.2)));
 cache.set(p.id,state);return state;
}
export function prunePlasma(cache,players){const ids=new Set(players.filter(p=>!p.dead).map(p=>p.id));for(const id of cache.keys())if(!ids.has(id))cache.delete(id)}
export function plasmaDimensions(ship,state,nozzle=.30){
 const profile=PLASMA_PROFILES[ship]||PLASMA_PROFILES.assault;
 const b=clamp(finite(state.boost),0,1),s=clamp(finite(state.speed),0,1.3),r=clamp(finite(nozzle,.30),.08,1.2);
 const boost=b*b*(3-2*b);
 return {radius:r*profile.width*1.35*(.98+.16*s+.48*boost),length:(.88+2.30*s+6.80*boost)*profile.length*Math.sqrt(r/.30),boost,speed:s,color:profile.color};
}
// Axis is -Z. Concentric core and diffuse envelope share a single vertex buffer.
export function plasmaGeometry(segments=12,sides=20,rearGlow=false){
 const out=[];
 const radius=t=>Math.max(.006,(1-t)**.70*(.85+.22*Math.sin(Math.PI*t)));
 for(const core of [false,true]){
  const scale=core?.42:1.0,marker=core?1:.22;
  const p=(i,j)=>{const t=i/segments,a=j*2*Math.PI/sides,r=radius(t)*scale;return [r*Math.cos(a),r*Math.sin(a),-t,Math.cos(a),Math.sin(a),-.25,marker,marker,marker]};
  for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);for(const q of [a,b,c,a,c,d]){const n=Math.hypot(q[3],q[4],q[5]);out.push(...q.slice(0,3),q[3]/n,q[4]/n,q[5]/n,...q.slice(6));}}
 }
 // A soft luminous cross-section prevents the open cone from disappearing axially.
 // Its normal points aft; the shader suppresses it from side and front views.
 if(rearGlow){
  const count=Math.max(16,sides),z=-.025,capRadius=.90;
  const point=a=>[capRadius*Math.cos(a),capRadius*Math.sin(a),z,0,0,-1,2,2,2];
  const center=[0,0,z,0,0,-1,2,2,2];
  for(let j=0;j<count;j++)out.push(...center,...point((j+1)*Math.PI*2/count),...point(j*Math.PI*2/count));
 }
 return new Float32Array(out);
}
export const PLASMA_GLSL=`
uniform vec3 uPlasma;
vec4 plasmaSurface(vec3 p,float layer,vec3 tint,vec3 N,vec3 V){
 float t=clamp(-p.z,0.,1.);
 float boost=clamp(uPlasma.x,0.,1.);
 float cruise=clamp(uPlasma.y,0.,1.3);
 float phase=uPlasma.z;
 if(layer>1.5){
  float facing=smoothstep(.12,.72,dot(N,V));
  float r=length(p.xy)/.90;
  float hot=1.-smoothstep(.20,.68,r);
  float halo=1.-smoothstep(.48,1.,r);
  float flicker=.95+.05*sin(6.2831853*phase*1.7);
  vec3 col=mix(tint,vec3(.92,.98,1.),hot);
  float alpha=facing*halo*mix(.60,.96,hot)*flicker;
  return vec4(clamp(col,0.,1.),clamp(alpha,0.,.98));
 }
 float core=step(.5,layer);
 float pulse=.91+.09*sin(6.2831853*(t*2.7-phase*1.25));
 float shear=.91+.09*sin(6.2831853*(t*4.1-phase*1.75)+p.x*4.+p.y*2.);
 float fade=pow(max(0.,1.-t),mix(2.0,1.10,boost));
 float edge=pow(clamp(abs(dot(N,V)),0.,1.),.65);
 vec3 white=vec3(.86,.97,1.);
 vec3 electric=mix(tint,vec3(.10,.29,.96),smoothstep(.15,.95,t));
 vec3 col=mix(electric,white,core*(1.-smoothstep(.02,.58,t)));
 float alpha=fade*pulse*mix(.15+.12*edge,.52+.24*edge,core)*( .88+.14*cruise+.28*boost );
 // Turbulent ion filaments wrap the existing cone without changing its mesh.
 float spiral=sin(atan(p.y,p.x+.00001)*3.+t*22.-phase*11.);
 float filament=pow(.5+.5*spiral,5.)*sin(3.14159265*t);
 col=mix(col,tint*.55+white*.45,filament*.19*(1.-core));
 alpha*=mix(shear*(.93+.18*filament),1.,core);
 return vec4(clamp(col,0.,1.),clamp(alpha,0.,.92));
}
`;
