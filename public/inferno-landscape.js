// Original eroded basalt landscape, inspired by layered terrain materials.
const tau=Math.PI*2;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>v.map(x=>x/(Math.hypot(...v)||1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const INFERNO_RIDGE_BELTS=Object.freeze([
 {radius:3780,width:900,height:410,seed:1.9,segments:240,bands:12},
 {radius:7850,width:1450,height:950,seed:5.7,segments:256,bands:14}
]);
export function ridgeHeight(a,side,seed,height){
 const t=side;
 const profile=Math.pow(Math.max(0,Math.sin(Math.PI*t)),1.28);
 const massif=.46+.23*Math.sin(a*7+seed)+.16*Math.sin(a*13-seed*2)+.10*Math.cos(a*23+seed);
 const peak=Math.pow(Math.max(0,.5+.5*Math.sin(a*19+seed*3)),3)*.52;
 const drainage=Math.pow(.5+.5*Math.cos(a*47+Math.sin(a*9+seed)*2.1+t*3),4)*(.16+.12*Math.sin(Math.PI*t));
 const broken=.06*Math.sin(a*79+t*13+seed)+.035*Math.cos(a*127-t*19);
 return height*profile*Math.max(.09,massif+peak-drainage+broken);
}
export function infernoRidgeFaces(floor){
 const faces=[];
 for(const belt of INFERNO_RIDGE_BELTS){
  const {radius,width,height,seed,segments,bands}=belt;
  const rings=Array.from({length:bands+1},(_,j)=>Array.from({length:segments},(_,i)=>{
   const a=i*tau/segments,t=j/bands;
   const r=radius+(t-.5)*width+(145*Math.sin(a*7+seed)+93*Math.sin(a*17-seed))*Math.sin(Math.PI*t);
   return [Math.cos(a)*r,floor+ridgeHeight(a,t,seed,height),Math.sin(a)*r];
  }));
  function tri(p,q,r){
   let points=[p,q,r],normal=unit(cross(sub(q,p),sub(r,p)));
   if(normal[1]<0){points=[p,r,q];normal=normal.map(v=>-v);}
   const center=p.map((v,k)=>(v+q[k]+r[k])/3);
   const variation=.87+.13*Math.sin(center[0]*.013+center[2]*.019);
   faces.push({points,normal,color:[.26*variation,.21*variation,.18*variation],material:2,center});
  }
  for(let j=0;j<bands;j++)for(let i=0;i<segments;i++){
   const k=(i+1)%segments,a=rings[j][i],b=rings[j][k],c=rings[j+1][i],d=rings[j+1][k];
   tri(a,b,c);tri(b,d,c);
  }
 }
 return faces;
}
// World-anchored plume basis: one vertical plane facing the observer, with
// actual distance and height measured in world units instead of angular blobs.
export const PLUME_GLSL=`
vec4 volcanoPlume(vec3 eye,vec3 ray,vec3 vent,float seed,float time){
 vec2 horizontal=vent.xz-eye.xz;
 float range=length(horizontal);
 if(range<1.)return vec4(0.);
 vec2 direction=horizontal/range;
 float toward=dot(ray.xz,direction);
 if(toward<.12)return vec4(0.);
 float distance=range/toward;
 vec3 p=eye+ray*distance-vent;
 float height=p.y;
 if(height< -45.||height>2900.)return vec4(0.);
 float h=max(height,0.)/2500.;
 float across=dot(p.xz,vec2(-direction.y,direction.x));
 vec2 windAxis=normalize(vec2(.8+.19*sin(seed),.48+.21*cos(seed)));
 float lateral=dot(windAxis,vec2(-direction.y,direction.x));
 float wind=height*(.16+.065*sin(seed*2.7))*lateral+
   smoothstep(0.,260.,height)*((24.+height*.085)*sin(height*.004-time*.19+seed)+
   (11.+height*.032)*sin(height*.011-time*.32+seed*3.));
 float width=58.+height*.19+height*h*.11;
 float x=(across-wind)/width;
 if(abs(x)>2.35)return vec4(0.);
 // Advect both eddy scales upwards. The wind curves the column but never
 // moves its source away from the vent.
 vec2 q=vec2((across-wind)*.009,height*.006-time*.38+seed*11.);
 vec2 warp=vec2(fb(q*.63+vec2(4.,2.)),fb(q*.71+vec2(-7.,9.)))-.5;
 float billow=fb(q+warp*1.6);
 float eddy=fb(q*2.5+warp*2.+vec2(time*.08,-time*.12));
 float turbulent=clamp(billow*.74+eddy*.26,0.,1.);
 float ragged=abs(x)+(turbulent-.50)*.78;
 float body=1.-smoothstep(.42,1.35,ragged);
 float rising=smoothstep(-45.,45.,height);
 float core=(1.-smoothstep(80.,660.,height))*exp(-x*x*2.6);
 float middle=smoothstep(60.,360.,height)*(1.-smoothstep(1450.,2350.,height));
 float dispersion=smoothstep(920.,1550.,height)*(1.-smoothstep(1850.,2900.,height));
 float pulse=.91+.09*sin(time*1.7+seed*4.);
 float density=rising*pulse*(
  core*(.67+.27*billow)+middle*body*smoothstep(.22,.74,turbulent)*.80+
  dispersion*body*smoothstep(.37,.79,turbulent)*.48);
 float lit=clamp(.24+.60*turbulent+.20*h,0.,1.);
 vec3 smoke=mix(vec3(.085,.069,.064),vec3(.39,.335,.30),lit);
 smoke+=vec3(.18,.059,.012)*core*(.65+.35*pulse);
 return vec4(smoke,clamp(density,0.,.94));
}
`;
// Lightweight Canvas fallback with overlapping, expanding advected puffs.
export function plumePuffs(vent,time,seed){
 const puffs=[];
 for(let i=0;i<18;i++){
  const t=((i/18+time*.023+seed*.17)%1+1)%1;
  const height=t*2680,width=55+height*.19+height*t*.11;
  const drift=height*(.13+.075*Math.sin(seed*2.7))+(24+height*.085)*Math.sin(height*.004-time*.19+seed);
  const pos=[vent[0]+drift,vent[1]+height,vent[2]+Math.sin(t*7+seed)*height*.045];
  puffs.push({pos,width,opacity:(.61-.43*t)*(1-smooth(.70,1,t)),warm:1-smooth(.04,.31,t)});
 }
 return puffs;
}

// Original tileable mineral relief. R is albedo, G/B encode surface slopes,
// A is mineral variation; generated once without downloaded textures.
export const ROCK_TILE_SIZE=256;
const fract=x=>x-Math.floor(x);
const hash=(x,y)=>{let n=Math.imul(x+41,374761393)+Math.imul(y+71,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
function noise(u,v,period){
 const x=u*period,y=v*period,ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y),a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy),wrap=n=>((n%period)+period)%period;
 const at=(i,j)=>hash(wrap(i),wrap(j)),mix=(x,y,t)=>x+(y-x)*t;
 return mix(mix(at(ix,iy),at(ix+1,iy),a),mix(at(ix,iy+1),at(ix+1,iy+1),a),b);
}
function mineralHeight(u,v){
 const broad=noise(u,v,5),warp=noise(u,v,11);
 const layers=noise(u+.08*warp,v+.11*broad,18);
 const grain=noise(u,v,58);
 const fissures=1-smooth(.015,.07,Math.abs(layers-.48));
 return .42*broad+.29*layers+.18*grain-.15*fissures+.08*noise(u,v,103);
}
let tile;
export function rockTile(){
 if(tile)return tile;
 const s=ROCK_TILE_SIZE,bytes=new Uint8Array(s*s*4),d=1/s,byte=v=>Math.round(clamp(v,0,1)*255);
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
  const u=(x+.5)/s,v=(y+.5)/s,h=mineralHeight(u,v),i=(y*s+x)*4;
  bytes[i]=byte(.30+h*.85);
  bytes[i+1]=byte(.5+(mineralHeight(u+d,v)-mineralHeight(u-d,v))*1.6);
  bytes[i+2]=byte(.5+(mineralHeight(u,v+d)-mineralHeight(u,v-d))*1.6);
  bytes[i+3]=byte(noise(u,v,13));
 }
 return tile=bytes;
}
export function createRockTexture(gl){
 const prior=gl.getParameter(gl.TEXTURE_BINDING_2D),texture=gl.createTexture();
 try{
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,ROCK_TILE_SIZE,ROCK_TILE_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,rockTile());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
 }finally{gl.bindTexture(gl.TEXTURE_2D,prior);}
 return texture;
}
export const ROCK_GLSL=`
uniform sampler2D uRockDetail;
vec4 basaltMaterial(vec3 p,vec3 normal,float detail){
 // Triplanar blend follows real rock planes and avoids stretched XZ textures.
 vec3 w=pow(abs(normal),vec3(3.));w/=max(.001,w.x+w.y+w.z);
 vec4 a=texture2D(uRockDetail,p.zy*vec2(.014,.019));
 vec4 b=texture2D(uRockDetail,p.xz*.014);
 vec4 c=texture2D(uRockDetail,p.xy*vec2(.014,.019));
 vec4 medium=a*w.x+b*w.y+c*w.z;
 vec3 perturb=vec3(b.g*w.y+c.g*w.z,a.b*w.x+c.b*w.z,a.g*w.x+b.b*w.y)*2.-vec3(1.-w.x,1.-w.y,1.-w.z);
 float grain=texture2D(uRockDetail,(p.xz+vec2(p.y*.38,-p.y*.41))*.058).r;
 float stone=medium.r*(.82+.36*grain);
 return vec4(stone,perturb*detail);
}
`;
