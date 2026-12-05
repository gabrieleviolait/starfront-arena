export const CAMOUFLAGE_PALETTES = new Map([
  ['woodland', [
    [.261, .315, .153], // Olive
    [.117, .212, .095], // Forest green
    [.329, .243, .135], // Earth
    [.066, .096, .041] // Dark olive
  ]],
  ['urban', [
    [.351, .351, .351], // Concrete gray
    [.171, .171, .171], // Charcoal
    [.468, .468, .468], // Light gray
    [.059, .059, .059] // Black
  ]],
  ['naval', [
    [.19, .30, .40], // Slate blue
    [.09, .18, .29], // Navy blue
    [.43, .52, .59], // Sea gray
    [.035, .075, .13] // Deep ocean
  ]],
  ['desert', [
    [.60, .46, .28], // Sand
    [.42, .29, .16], // Ochre
    [.76, .66, .47], // Pale beige
    [.24, .16, .085] // Rock brown
  ]]
]);

// Stable wire/storage IDs. New finishes are cosmetic only.
export const SPECIAL_LIVERIES = Object.freeze({white:1,hunger:2,beast:3,frenzy:4,chaoz:5});
export const specialLiveryCode = value => typeof value === 'string' && Object.hasOwn(SPECIAL_LIVERIES,value) ? SPECIAL_LIVERIES[value] : 0;

export function cleanLivery(value) {
  return CAMOUFLAGE_PALETTES.has(value) || value === 'total-black' || specialLiveryCode(value) !== 0 ? value : 'base';
}

function mix(a, b, weight) {
  return a + (b - a) * weight;
}

function noise(x, y, z) {
  const corner = (x, y, z) => {
    const fract = v => v - Math.floor(v);
    const a = fract(x * .3183099 + .11) * 17;
    const b = fract(y * .3183099 + .37) * 17;
    const c = fract(z * .3183099 + .69) * 17;
    return fract(a * b * c * (a + b + c));
  };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const smooth = v => v * v * (3 - 2 * v);
  const u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
  const slice = z => mix(
    mix(corner(i, j, z), corner(i + 1, j, z), u),
    mix(corner(i, j + 1, z), corner(i + 1, j + 1, z), u),
    v
  );
  return mix(slice(k), slice(k + 1), w);
}

// Approximate the same object-space pattern on the Canvas fallback's flat faces.
export function camouflageColorAt(points, palette) {
  const [x, y, z] = [.69, .94, .58].map((scale, axis) =>
    points.reduce((sum, point) => sum + point[axis], 0) * scale / points.length
  );
  const px = x + 11.9, py = y + 5.6, pz = z + 17.2;
  const patch = noise(px, py, pz) * .78 + noise(px * 2.15, py * 2.15, pz * 2.15) * .22;
  const mottling = noise(px * .82 + 4, py * .82 + 2, pz * .82 + 8);
  return palette[mottling > .715 ? 3 : patch > .665 ? 2 : patch > .485 ? 1 : 0];
}

// Analytic, hull-local decals. No textures, UV seams, animation or world-space
// swimming. The Canvas fallback samples the same masks on tessellated faces.
const fract = v => v - Math.floor(v);
const tri = v => 1 - Math.abs(2 * fract(v) - 1);
const smoothstep = (lo, hi, v) => {
  const t = Math.max(0, Math.min(1, (v-lo)/(hi-lo)));
  return t*t*(3-2*t);
};
const stripe = (d, w, aa=.018) => 1-smoothstep(w,w+aa,Math.abs(d));
export const SPECIAL_PAINT = Object.freeze({
  white: Object.freeze([1,1,1]),
  hunger: Object.freeze([.88,.018,.045]),
  beast: Object.freeze([.065,.205,.105]),
  claw: Object.freeze([.98,.98,.98])
});

export function hungerMask([x,y,z]){
  const u=x+.38*y, v=z+.60*y;
  const spine=fract((u+.80*tri(v*.31))*.34+.5)-.5;
  const primary=stripe(spine,.038+.034*tri(v*.61),.012);
  const a=spine-(tri(v*.62+.17)-.5)*.51;
  const b=spine+(tri(v*1.24+.38)-.5)*.31;
  const branch=stripe(a,.022,.010)*(1-smoothstep(.22,.31,Math.abs(spine)));
  const twig=stripe(b,.010,.008)*(1-smoothstep(.16,.23,Math.abs(spine)))*smoothstep(.25,.55,tri(v*.62));
  // Larger angular red shards, with nested linework at their edges.
  const shard=(1-smoothstep(.085,.12,Math.abs(a)))*smoothstep(.73,.88,tri(v*.31+.21));
  return Math.max(primary,branch*.93,twig*.75,shard);
}

export function beastMask([x,y,z]){
  const u=x+.42*y, v=z+.70*y;
  const lane=fract((u-.34*v)/4.6+.5)*4.6-2.3;
  let mask=0;
  for(let i=0;i<3;i++){
    const t=fract((v+.16*u)/5.7+.13*i+.07);
    const taper=Math.max(0,Math.min(1,t/.12,(1-t)/.55));
    const jag=(tri(t*11+i*.37)-.5)*.12+(tri(t*29+i*.11)-.5)*.045;
    const d=lane-(i-1)*.66-.13*tri(t*1.5)-jag;
    const width=(.14+.09*tri(t*7+i*.23))*taper;
    const claw=stripe(d,width,.025)*smoothstep(.015,.065,t)*(1-smoothstep(.88,.96,t));
    const drag=stripe(d-.12-.18*t,.025*(1-t),.012)*smoothstep(.28,.47,t)*(1-smoothstep(.92,.995,t));
    const split=stripe(d+.18+.10*t,.014,.010)*smoothstep(.33,.48,t)*(1-smoothstep(.72,.93,t));
    mask=Math.max(mask,claw,drag*.80,split*.65);
  }
  return mask;
}

// Irregular, fine branching traces run from wing tips toward the fuselage.
// Signed lateral cells give port and starboard independent patterns.
const frenzyHash=(a,b)=>fract(fract(a*.3183099+b*.173+.41)*fract(a*.127+b*.371+.73)*19.17);
function frenzySegment(p,a,b,w){
 const dx=b[0]-a[0],dy=b[1]-a[1],x=p[0]-a[0],y=p[1]-a[1];
 const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy)));
 return 1-smoothstep(w,w+.024,Math.hypot(x-dx*t,y-dy*t));
}
export function frenzyMask([x,y,z]){
 const u=x+.27*y,v=z+.63*y+.38*x;
 const side=u<0?-1:1;
 const cx=Math.floor(Math.abs(u)/2.8),cz=Math.floor(v/3.6);
 const r=frenzyHash(cx*side+side*7,cz),q=frenzyHash(cz+11,cx*side+3);
 const a=[fract(Math.abs(u)/2.8)*2.8,fract(v/3.6)*3.6];
 const p0=[2.63,.40+.68*r],p1=[1.78,1.05+.72*q],p2=[1.08,.88+1.35*r],p3=[.18,1.75+1.18*q];
 const b1=[1.48,.24+.26*r],b2=[.72,.27+.47*q],b3=[.35,.72+.57*r];
 const c1=[2.06,2.50+.55*r],c2=[1.42,3.15+.24*q],c3=[.64,3.04+.36*r];
 const line=(start,end,w)=>frenzySegment(a,start,end,w);
 const main=Math.max(line(p0,p1,.042),line(p1,p2,.039),line(p2,p3,.032));
 const forks=Math.max(line(p1,b1,.025),line(b1,b2,.019),line(p2,b3,.020),
                      line(p1,c1,.026),line(c1,c2,.019),line(p2,c3,.020));
 const twigs=Math.max(line(b1,[2.10,.19+.25*q],.013),line(c1,[2.61,2.10+.35*q],.014),line(c2,[.90,2.55+.19*r],.012));
 const lateral=.28+.72*smoothstep(.35,1.45,Math.abs(x)+.20*Math.abs(y));
 const density=.62+.38*smoothstep(.12,.48,q);
 return Math.max(main,forks*.91,twigs*.76)*lateral*density;
}

// Chaoz: overlapping, seeded electrical channels, fixed in hull coordinates.
// The slow pulse changes brightness only; no random flashes or geometry changes.
export const CHAOZ_PALETTE=Object.freeze([
 Object.freeze([.64,.15,1]),Object.freeze([1,.055,.10]),
 Object.freeze([1,.72,.10]),Object.freeze([.12,.66,1]),
 Object.freeze([.006,.005,.012])
]);
const CHAOZ_BASE=Object.freeze([.14,.135,.18]);
const chaozJag=(cell,seed)=>frenzyHash(cell+seed*3.1,seed+7.3);
export function chaozPaint([x,y,z],time=0){
 let color=[...CHAOZ_BASE],energy=0,kind=-1;
 const clock=fract(time/12)*12;
 for(let i=0;i<3;i++){
  const sign=i===1?-1:1;
  const u=x*sign+.46*y+(i-1)*.31*z;
  const v=z+.55*y+sign*.44*x+i*2.7;
  const lane=Math.floor((u+.7*v)/3.2);
  const a=u+.7*v-lane*3.2-1.6;
  const seed=lane*1.7+i*13.4;
  const cell=Math.floor(v/.76),t=fract(v/.76);
  const start=(chaozJag(cell,seed)-.5)*1.10;
  const end=(chaozJag(cell+1,seed)-.5)*1.10;
  const mid=(chaozJag(cell+.43,seed)-.5)*1.00;
  const spine=t<.43?mix(start,mid,t/.43):mix(mid,end,(t-.43)/.57);
  const d=a-spine;
  const branchSide=chaozJag(cell+4.4,seed)>.5?1:-1;
  const fork=mid+branchSide*(t-.43)*1.7+(end-mid)*(t-.43)*.35;
  const forkGate=smoothstep(.43,.48,t)*(1-smoothstep(.88,.99,t))*smoothstep(.20,.35,chaozJag(cell+8.1,seed));
  const main=stripe(d,.036,.035);
  const branch=stripe(a-fork,.020,.030)*forkGate;
  const core=Math.max(main,branch*.85);
  const halo=Math.max(stripe(d,.090,.09),stripe(a-fork,.045,.055)*forkGate);
  const index=((lane+i*2)%5+5)%5;
  const tint=CHAOZ_PALETTE[index];
  const pulse=.79+.21*tri(clock/3+i*.37+lane*.19+v*.12);
  const edge=index===4?[.53,.39,.66]:tint;
  const glow=index===4?.65:.27*pulse;
  color=color.map((c,k)=>mix(c,edge[k],halo*glow));
  color=color.map((c,k)=>mix(c,tint[k]*(index===4?1:pulse),core*.97));
  const power=core*(index===4?0:pulse);
  energy=Math.max(energy,power);
  if(core>.65)kind=index;
 }
 return {color,energy,kind};
}

export function specialColorAt(points,livery,time=0){
  const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  if(livery==='chaoz')return chaozPaint(center,time).color;
  if(livery==='white')return SPECIAL_PAINT.white;
  if(livery==='hunger')return SPECIAL_PAINT.hunger.map((v,i)=>mix(.045,v,hungerMask(center)));
  if(livery==='frenzy')return SPECIAL_PAINT.hunger.map(v=>mix(.045,v,frenzyMask(center)));
  if(livery==='beast')return SPECIAL_PAINT.beast.map((v,i)=>mix(v,SPECIAL_PAINT.claw[i],beastMask(center)));
  return null;
}

export const SPECIAL_LIVERY_GLSL = `
float decalTri(float v){return 1.-abs(2.*fract(v)-1.);}
float decalStripe(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
float hungerMask(vec3 p){
 float u=p.x+.38*p.y,v=p.z+.60*p.y;
 float spine=fract((u+.80*decalTri(v*.31))*.34+.5)-.5;
 float primary=decalStripe(spine,.038+.034*decalTri(v*.61),.012);
 float a=spine-(decalTri(v*.62+.17)-.5)*.51;
 float b=spine+(decalTri(v*1.24+.38)-.5)*.31;
 float branch=decalStripe(a,.022,.010)*(1.-smoothstep(.22,.31,abs(spine)));
 float twig=decalStripe(b,.010,.008)*(1.-smoothstep(.16,.23,abs(spine)))*smoothstep(.25,.55,decalTri(v*.62));
 float shard=(1.-smoothstep(.085,.12,abs(a)))*smoothstep(.73,.88,decalTri(v*.31+.21));
 return max(max(primary,branch*.93),max(twig*.75,shard));
}
float frenzyHash(float a,float b){return fract(fract(a*.3183099+b*.173+.41)*fract(a*.127+b*.371+.73)*19.17);}
float frenzySegment(vec2 p,vec2 a,vec2 b,float w){
 vec2 d=b-a,x=p-a;
 float t=clamp(dot(x,d)/dot(d,d),0.,1.);
 return 1.-smoothstep(w,w+.024,length(x-d*t));
}
float frenzyMask(vec3 p){
 float u=p.x+.27*p.y,v=p.z+.63*p.y+.38*p.x;
 float side=u<0.?-1.:1.;
 float cx=floor(abs(u)/2.8),cz=floor(v/3.6);
 float r=frenzyHash(cx*side+side*7.,cz),q=frenzyHash(cz+11.,cx*side+3.);
 vec2 a=vec2(fract(abs(u)/2.8)*2.8,fract(v/3.6)*3.6);
 vec2 p0=vec2(2.63,.40+.68*r),p1=vec2(1.78,1.05+.72*q),p2=vec2(1.08,.88+1.35*r),p3=vec2(.18,1.75+1.18*q);
 vec2 b1=vec2(1.48,.24+.26*r),b2=vec2(.72,.27+.47*q),b3=vec2(.35,.72+.57*r);
 vec2 c1=vec2(2.06,2.50+.55*r),c2=vec2(1.42,3.15+.24*q),c3=vec2(.64,3.04+.36*r);
 float main=max(max(frenzySegment(a,p0,p1,.042),frenzySegment(a,p1,p2,.039)),frenzySegment(a,p2,p3,.032));
 float forks=max(max(max(frenzySegment(a,p1,b1,.025),frenzySegment(a,b1,b2,.019)),frenzySegment(a,p2,b3,.020)),max(max(frenzySegment(a,p1,c1,.026),frenzySegment(a,c1,c2,.019)),frenzySegment(a,p2,c3,.020)));
 float twigs=max(max(frenzySegment(a,b1,vec2(2.10,.19+.25*q),.013),frenzySegment(a,c1,vec2(2.61,2.10+.35*q),.014)),frenzySegment(a,c2,vec2(.90,2.55+.19*r),.012));
 float lateral=.28+.72*smoothstep(.35,1.45,abs(p.x)+.20*abs(p.y));
 float density=.62+.38*smoothstep(.12,.48,q);
 return max(main,max(forks*.91,twigs*.76))*lateral*density;
}
vec3 chaozTint(float k){
 if(k<.5)return vec3(.64,.15,1.);
 if(k<1.5)return vec3(1.,.055,.10);
 if(k<2.5)return vec3(1.,.72,.10);
 if(k<3.5)return vec3(.12,.66,1.);
 return vec3(.006,.005,.012);
}
float chaozJag(float cell,float seed){return frenzyHash(cell+seed*3.1,seed+7.3);}
vec4 chaozPaint(vec3 p,float time){
 vec3 color=vec3(.14,.135,.18);
 float energy=0.;
 float clock=mod(time,12.);
 for(int j=0;j<3;j++){
  float i=float(j),sgn=j==1?-1.:1.;
  float u=p.x*sgn+.46*p.y+(i-1.)*.31*p.z;
  float v=p.z+.55*p.y+sgn*.44*p.x+i*2.7;
  float lane=floor((u+.7*v)/3.2);
  float a=u+.7*v-lane*3.2-1.6,seed=lane*1.7+i*13.4;
  float cell=floor(v/.76),t=fract(v/.76);
  float start=(chaozJag(cell,seed)-.5)*1.10;
  float end=(chaozJag(cell+1.,seed)-.5)*1.10;
  float mid=(chaozJag(cell+.43,seed)-.5)*1.00;
  float spine=t<.43?mix(start,mid,t/.43):mix(mid,end,(t-.43)/.57);
  float d=a-spine;
  float branchSide=chaozJag(cell+4.4,seed)>.5?1.:-1.;
  float fork=mid+branchSide*(t-.43)*1.7+(end-mid)*(t-.43)*.35;
  float gate=smoothstep(.43,.48,t)*(1.-smoothstep(.88,.99,t))*smoothstep(.20,.35,chaozJag(cell+8.1,seed));
  float core=max(decalStripe(d,.036,.035),decalStripe(a-fork,.020,.030)*gate*.85);
  float halo=max(decalStripe(d,.090,.09),decalStripe(a-fork,.045,.055)*gate);
  float k=mod(lane+i*2.,5.);
  vec3 tint=chaozTint(k);
  float pulse=.79+.21*decalTri(clock/3.+i*.37+lane*.19+v*.12);
  bool dark=k>3.5;
  color=mix(color,dark?vec3(.53,.39,.66):tint,halo*(dark?.65:.27*pulse));
  color=mix(color,tint*(dark?1.:pulse),core*.97);
  energy=max(energy,core*(dark?0.:pulse));
 }
 return vec4(color,energy);
}
float beastMask(vec3 p){
 float u=p.x+.42*p.y,v=p.z+.70*p.y;
 float lane=fract((u-.34*v)/4.6+.5)*4.6-2.3;
 float mask=0.;
 for(int j=0;j<3;j++){
  float i=float(j);
  float t=fract((v+.16*u)/5.7+.13*i+.07);
  float taper=max(0.,min(1.,min(t/.12,(1.-t)/.55)));
  float jag=(decalTri(t*11.+i*.37)-.5)*.12+(decalTri(t*29.+i*.11)-.5)*.045;
  float d=lane-(i-1.)*.66-.13*decalTri(t*1.5)-jag;
  float w=(.14+.09*decalTri(t*7.+i*.23))*taper;
  float claw=decalStripe(d,w,.025)*smoothstep(.015,.065,t)*(1.-smoothstep(.88,.96,t));
  float drag=decalStripe(d-.12-.18*t,.025*(1.-t),.012)*smoothstep(.28,.47,t)*(1.-smoothstep(.92,.995,t));
  float split=decalStripe(d+.18+.10*t,.014,.010)*smoothstep(.33,.48,t)*(1.-smoothstep(.72,.93,t));
  mask=max(mask,max(claw,max(drag*.80,split*.65)));
 }
 return mask;
}
`;
