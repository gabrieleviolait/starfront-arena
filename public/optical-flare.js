import {arcticBankSurface} from './scenic-terrain.js?v=egypt-drybanks3';
import {horizonCloudTransmission} from './horizon-materials.js?v=1';
// Optical artifacts only. No postprocessing, scene-color reads or gameplay fields.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),length=v=>Math.hypot(...v),unit=v=>mul(v,1/(length(v)||1));
export const ATMOSPHERE_PROFILES=Object.freeze({
 space:{strength:.46,tint:[1,.79,.51]},carrier:{strength:.34,tint:[1,.79,.51]},
 city:{strength:.11,tint:[.60,.79,1],direction:[.292,.302,-.907],bounds:[1050,-64,462]},
 arctic:{strength:.30,tint:[.87,.93,1],direction:[-.66,.20,-.73],bounds:[1232,-100,420]},
 jungle:{strength:.38,tint:[1,.94,.71],direction:[-.49,.76,-.42],bounds:[1120,-76,475]},
 egypt:{strength:.42,tint:[1,.83,.49],direction:[-.48,.76,-.438],bounds:[1800,-76,680]}
});
// Stable defaults; alternate weather/time presets are opt-in future work.
export function lightSource(map,eye,spaceSun,carrierSun){
 const p=ATMOSPHERE_PROFILES[map];if(!p)return null;
 return p.direction?add(eye,mul(unit(p.direction),6000)):map==='carrier'?carrierSun:spaceSun;
}
export function raySphereBlocks(eye,source,center,radius){
 const ray=sub(source,eye),dist=length(ray),axis=unit(ray),offset=sub(center,eye),along=dot(offset,axis);
 return along>0&&along<dist&&length(sub(offset,mul(axis,along)))<radius;
}
export function lightRayEnd(map,eye,source){
 const bounds=ATMOSPHERE_PROFILES[map]?.bounds;if(!bounds)return source;
 const [extent,floor,ceiling]=bounds,ray=sub(source,eye),mins=[-extent,floor,-extent],maxs=[extent,ceiling,extent];
 let t=1;
 for(let i=0;i<3;i++)if(Math.abs(ray[i])>1e-8)t=Math.min(t,((ray[i]>0?maxs[i]:mins[i])-eye[i])/ray[i]);
 return add(eye,mul(ray,clamp(t-.0001,0,1)));
}
export function flareElements(map,screen,width,height){
 const profile=ATMOSPHERE_PROFILES[map];
 if(!profile||!screen||screen.z<=0)return [];
 const dx=screen.x-width*.5,dy=screen.y-height*.5;
 const edge=clamp(Math.min(screen.x,width-screen.x,screen.y,height-screen.y)/(height*.12),0,1);
 const intensity=profile.strength*edge;
 if(intensity<.003)return [];
 // Avoid a ghost over the targeting reticle: reduce opacity near screen center.
 return [[.84,.085,.30],[.48,.038,.48],[-.37,.060,.26],[-.73,.029,.42]].map(([k,r,a],i)=>{
  const x=width*.5+dx*k,y=height*.5+dy*k,centerFade=clamp((Math.hypot(x-width*.5,y-height*.5)-height*.065)/(height*.13),0,1);
  return {x,y,radius:height*r,opacity:a*intensity*centerFade,color:i%2?profile.tint:[profile.tint[2]*.72,profile.tint[0]*.80,profile.tint[1]],ring:i%2===0};
 }).filter(x=>x.opacity>.002);
}
export const OPTICAL_FLARE_KIND=41;
export const OPTICAL_FLARE_GLSL=`
if(uKind==41.){
 float r=length(vLocal.xy);
 float ring=exp(-pow(abs(r-.73)/.085,2.));
 float soft=exp(-r*r*5.);
 float fade=1.-smoothstep(.82,1.,r);
 float alpha=mix(soft,ring*.66+soft*.16,uFx.y)*fade*uFx.x;
 gl_FragColor=vec4(c,alpha);return;
}
`;
export function paintOpticalFlare(ctx,elements){
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const e of elements){
  const rgb=e.color.map(v=>Math.round(clamp(v,0,1)*255)).join(','),r=e.radius;
  const g=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,r);
  for(const [at,a] of e.ring?[[0,.12],[.57,.05],[.73,.66],[.86,.06],[1,0]]:[[0,1],[.40,.44],[.82,.035],[1,0]])g.addColorStop(at,'rgba('+rgb+','+a+')');
  ctx.globalAlpha=e.opacity;ctx.fillStyle=g;ctx.fillRect(e.x-r,e.y-r,r*2,r*2);
 }
 ctx.restore();
}

// Sample the same moving cloud layers as the sky. A covered light fades,
// instead of popping between frames; hard occlusion remains immediate.
export function createFlareResponse(){
 let scene=null,amount=0;
 return (map,dt,visible,eye,source,time)=>{
  if(scene!==map){scene=map;amount=0;}
  if(!visible){amount=0;return 0;}
  const target=horizonCloudTransmission(map,eye,unit(sub(source,eye)),time);
  const step=1-Math.exp(-clamp(dt,0,.1)*12);
  amount+=(target-amount)*step;
  return amount;
 };
}

// Distant fjord ridges are deliberately outside the collision world.
// Sample their actual triangulated heights on the optical ray only.
export function scenicLightBlocked(map,eye,source){
 if(map!=='arctic')return false;
 const delta=sub(source,eye),dist=length(delta);
 if(dist<1)return false;
 const steps=Math.min(96,Math.ceil(dist/65));
 for(let i=1;i<=steps;i++){
  const t=i/steps,x=eye[0]+delta[0]*t,z=eye[2]+delta[2]*t;
  if(Math.abs(x)<2050||Math.abs(x)>5030||Math.abs(z)>4400)continue;
  const y=eye[1]+delta[1]*t;
  // No ridge reaches this altitude.
  if(y>1100)continue;
  const surface=arcticBankSurface(x,z);
  if(surface!==null&&y<surface)return true;
 }
 return false;
}
