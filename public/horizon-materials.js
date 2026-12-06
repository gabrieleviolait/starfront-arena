// Infinite Horizons: original repeatable water normals, distortion and cloud cover.
// Packed RG = normal slopes, BA = independent DuDv. No external asset files.
export const WATER_TILE_SIZE=128, CLOUD_TILE_SIZE=128;
const tau=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const byte=v=>Math.round(clamp(v,0,1)*255);
const fract=v=>v-Math.floor(v);
const hash=(x,y)=>{let n=Math.imul(x+41,374761393)+Math.imul(y+71,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
function noise(x,y,period){
 const ix=Math.floor(x),iy=Math.floor(y),wrap=n=>((n%period)+period)%period;
 const a=fract(x),b=fract(y),u=a*a*(3-2*a),v=b*b*(3-2*b);
 const mix=(l,r,t)=>l+(r-l)*t;
 return mix(mix(hash(wrap(ix),wrap(iy)),hash(wrap(ix+1),wrap(iy)),u),mix(hash(wrap(ix),wrap(iy+1)),hash(wrap(ix+1),wrap(iy+1)),u),v);
}
const waves=[[3,5,.37,.31],[7,-2,.25,1.71],[-4,9,.18,2.77],[13,7,.12,.87],[-11,15,.08,4.27]];
export function waterTileSample(u,v){
 let dx=0,dz=0;
 for(const [x,y,a,p] of waves){
  const phase=tau*(x*u+y*v)+p;
  const h=a*Math.cos(phase)/Math.hypot(x,y);
  dx+=h*x;dz+=h*y;
 }
 return [.5+.48*dx,.5+.48*dz,.5+.5*Math.sin(tau*(3*u-2*v)+.8*Math.sin(tau*(v*5+u))),.5+.5*Math.cos(tau*(2*u+4*v)+.7*Math.cos(tau*(3*u-v)))];
}
export function cloudTileSample(u,v){
 const n=noise(u*5,v*5,5)*.49+noise(u*11+3,v*11+7,11)*.27+noise(u*23+4,v*23+11,23)*.16+noise(u*47,v*47,47)*.08;
 const edge=clamp((n-.30)/.37,0,1);
 return [n,edge*edge*(3-2*edge),noise(u*11+.27,v*11-.21,11),1];
}
function build(size,sample){
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const rgba=sample((x+.5)/size,(y+.5)/size),i=(y*size+x)*4;
  for(let k=0;k<4;k++)data[i+k]=byte(rgba[k]);
 }
 return data;
}
let waterData,cloudData;
export const waterTile=()=>waterData??=build(WATER_TILE_SIZE,waterTileSample);
export const cloudTile=()=>cloudData??=build(CLOUD_TILE_SIZE,cloudTileSample);
export function createHorizonTexture(gl,kind){
 const size=kind==='water'?WATER_TILE_SIZE:CLOUD_TILE_SIZE,data=kind==='water'?waterTile():cloudTile();
 const active=gl.getParameter(gl.ACTIVE_TEXTURE),prior=gl.getParameter(gl.TEXTURE_BINDING_2D);
 const texture=gl.createTexture();
 try{
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
 }finally{gl.bindTexture(gl.TEXTURE_2D,prior);gl.activeTexture(active);}
 return texture;
}
export const HORIZON_WATER_GLSL=`
uniform sampler2D uWaterDetail;
vec2 horizonWaterSlope(vec2 p,float t,float fade){
 // Different scale, orientation and velocity; one sample warps the second.
 vec2 uv=p*.014+vec2(t*.012,-t*.008);
 vec4 a=texture2D(uWaterDetail,uv);
 vec2 warped=vec2(p.x*.62-p.y*.78,p.x*.78+p.y*.62)*.033+vec2(-t*.018,t*.013)+(a.ba-.5)*.20;
 vec2 b=texture2D(uWaterDetail,warped).rg*2.-1.;
 return ((a.rg*2.-1.)*.065+b*.042)*fade;
}
`;
export const HORIZON_CLOUD_GLSL=`
uniform sampler2D uCloudDetail;
vec4 horizonCloudPlane(vec3 eye,vec3 ray,float altitude,float scale,vec2 wind,float t,float threshold){
 // Analytic intersection of fixed world-height planes; no extra mesh/pass.
 if(abs(ray.y)<.018)return vec4(0.);
 float distance=(altitude-eye.y)/ray.y;
 if(distance<=0.||distance>24000.)return vec4(0.);
 vec2 uv=(eye.xz+ray.xz*distance)*scale+wind*t;
 vec4 sampleCloud=texture2D(uCloudDetail,uv);
 float coverage=smoothstep(threshold,threshold+.22,sampleCloud.r);
 float alpha=coverage*smoothstep(.018,.115,abs(ray.y))*(1.-smoothstep(10000.,24000.,distance));
 return vec4(sampleCloud.rgb,alpha);
}
vec3 horizonLayeredClouds(vec3 color,vec3 eye,vec3 ray,float t,vec3 dark,vec3 light,float strength){
 vec4 high=horizonCloudPlane(eye,ray,2350.,.00024,vec2(.0009,-.00045),t,.53);
 vec4 mid=horizonCloudPlane(eye,ray,1580.,.00036,vec2(.0016,-.0008),t,.48);
 vec4 low=horizonCloudPlane(eye,ray,1050.,.00043,vec2(.0023,-.0012),t,.54);
 // Composite back to front both above and below cloud strata.
 if(ray.y<0.){
  color=mix(color,mix(dark,light,low.g),low.a*strength*.46);
  color=mix(color,mix(dark,light,mid.g),mid.a*strength*.56);
  return mix(color,mix(dark,light,high.g),high.a*strength*.38);
 }
 color=mix(color,mix(dark,light,high.g),high.a*strength*.38);
 color=mix(color,mix(dark,light,mid.g),mid.a*strength*.56);
 return mix(color,mix(dark,light,low.g),low.a*strength*.46);
}
`;

// Named atmosphere configuration is deliberately presentation-only.
// The current arenas always select their existing default atmosphere.
export const ATMOSPHERE_PRESETS=Object.freeze({
 default:Object.freeze({cloudScale:1,hazeScale:1,lightScale:1,tint:[1,1,1]}),
 sunset:Object.freeze({cloudScale:1.04,hazeScale:1.12,lightScale:.82,tint:[1,.79,.60]}),
 night:Object.freeze({cloudScale:.82,hazeScale:.86,lightScale:.48,tint:[.60,.73,1]}),
 sandstorm:Object.freeze({cloudScale:.38,hazeScale:1.42,lightScale:.71,tint:[1,.76,.46]}),
 storm:Object.freeze({cloudScale:1.35,hazeScale:1.23,lightScale:.67,tint:[.75,.85,1]}),
 fog:Object.freeze({cloudScale:.90,hazeScale:1.5,lightScale:.84,tint:[.86,.94,1]})
});
const CLOUD_STRENGTH=Object.freeze({arctic:.60,jungle:.74,egypt:.31});
export function atmospherePreset(map,variant='default'){
 const p=ATMOSPHERE_PRESETS[variant]??ATMOSPHERE_PRESETS.default;
 return {...p,cloudStrength:Math.min(1,(CLOUD_STRENGTH[map]??0)*p.cloudScale)};
}

// CPU mirror of the existing mipmapped cloud strata, used only for light-ray
// transmission. No GPU readback; bilinear lookup matches the base tile.
const CLOUD_STRATA=[[2350,.00024,.0009,-.00045,.53,.38],[1580,.00036,.0016,-.0008,.48,.56],[1050,.00043,.0023,-.0012,.54,.46]];
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function cloudDensityAt(u,v){
 const size=CLOUD_TILE_SIZE,data=cloudTile(),x=fract(u)*size-.5,y=fract(v)*size-.5;
 const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y);
 const at=(a,b)=>data[(((b+size)%size)*size+(a+size)%size)*4]/255;
 return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy;
}
export function horizonCloudTransmission(map,eye,ray,time){
 const strength=atmospherePreset(map).cloudStrength;
 if(!strength||Math.abs(ray[1])<.018)return 1;
 let transmission=1;
 for(const [alt,scale,wx,wz,threshold,weight] of CLOUD_STRATA){
  const distance=(alt-eye[1])/ray[1];
  if(distance<=0||distance>24000)continue;
  const density=cloudDensityAt((eye[0]+ray[0]*distance)*scale+wx*time,(eye[2]+ray[2]*distance)*scale+wz*time);
  const alpha=smooth(threshold,threshold+.22,density)*smooth(.018,.115,Math.abs(ray[1]))*(1-smooth(10000,24000,distance));
  transmission*=1-alpha*strength*weight;
 }
 return transmission;
}
