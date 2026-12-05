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
export const SPECIAL_LIVERIES = Object.freeze({white:1,hunger:2,beast:3});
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

export function specialColorAt(points,livery){
  const center=points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  if(livery==='white')return SPECIAL_PAINT.white;
  if(livery==='hunger')return SPECIAL_PAINT.hunger.map((v,i)=>mix(.045,v,hungerMask(center)));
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
