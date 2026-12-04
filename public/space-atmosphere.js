// Stable star field, with dim galactic dust points and warm/cool spectral
// variation. Positions represent directions, never translated by the camera.
export const STAR_COUNT=4200,STAR_LOW_COUNT=1700;
export function spaceStarField(seed=341){
 let s=seed>>>0;
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),out=[];
 for(let i=0;i<STAR_COUNT;i++){
  const a=rand()*Math.PI*2,band=i%3===0;
  let y=band?(rand()+rand()+rand()-1.5)*.25:rand()*2-1;
  const k=Math.sqrt(1-y*y),x=Math.cos(a)*k,z=Math.sin(a)*k;
  // Incline the galactic plane instead of a horizontal stripe.
  const c=Math.cos(.535),d=Math.sin(.535),yy=c*y-d*z,zz=d*y+c*z;
  const brightness=(band?.045:.09)+Math.pow(rand(),3.4)*(band?.60:.86);
  out.push(x*3000,yy*3000,zz*3000,brightness,rand());
 }
 return out;
}

// A sparse, deterministic subset of brighter stars has subtle variability.
// Four static values per star: amplitude, cycles/second, phase, brief glint.
// Independent RNG: positions, colors and the existing star count never change.
export function starTwinkleProfiles(stars=spaceStarField(),seed=982451653){
 let s=seed>>>0;
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 const out=new Float32Array(stars.length/5*4);
 for(let i=0;i<stars.length/5;i++){
  const brightness=stars[i*5+3],pick=rand(),amplitude=.10+rand()*.12,rate=.065+rand()*.13,phase=rand(),glint=.22+rand()*.30;
  if(brightness>.19&&pick<.38)out.set([amplitude,rate,phase,glint],i*4);
 }
 return out;
}
export function starTwinkle(time,profile){
 const [amp,rate,phase,glint]=profile;
 if(amp===0)return 1;
 const a=6.283185307*(time*rate+phase);
 const wave=.65*Math.sin(a)+.35*Math.sin(2*a+1.3);
 const sparkle=Math.pow(Math.max(0,Math.sin(a+.55)),18);
 return 1+amp*wave+glint*sparkle;
}
export const STAR_TWINKLE_GLSL=`
float starTwinkle(float time,vec4 profile){
 if(profile.x==0.)return 1.;
 float a=6.283185307*(time*profile.y+profile.z);
 float wave=.65*sin(a)+.35*sin(2.*a+1.3);
 float sparkle=pow(max(0.,sin(a+.55)),18.);
 return 1.+profile.x*wave+profile.w*sparkle;
}`;
