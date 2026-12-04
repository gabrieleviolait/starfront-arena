// Open Space and Carrier: immutable, world-anchored 2.5D scenery behind gameplay meshes.
// Procedural base plus optional local artistic overlays; no collision or network state.
import {galaxyColor} from './galactic-sky.js?v=1';
import {getSkyArt,preloadSkyArt,addSkyArt,SKY_ART_STRENGTH} from './sky-art.js?v=3';
const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const OPEN_SPACE_RADII=Object.freeze({nebula:24000});
const lerp=(a,b,t)=>a+(b-a)*t;
const hash=(x,y)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function noise(u,v,n){
 const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;
 const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy),wrap=k=>((k%n)+n)%n;
 return lerp(lerp(hash(wrap(i),j),hash(wrap(i+1),j),a),lerp(hash(wrap(i),j+1),hash(wrap(i+1),j+1),a),b);
}
const fb=(u,v)=>noise(u,v,8)*.5+noise(u,v,19)*.28+noise(u,v,43)*.15+noise(u,v,97)*.07;
const layer=(width,height)=>({width,height,data:new Uint8Array(width*height*4)});
function direction(u,v){const lon=(u-.5)*TAU,lat=(.5-v)*PI,k=Math.cos(lat);return [k*Math.cos(lon),Math.sin(lat),k*Math.sin(lon)];}
// Intersect a world-fixed sphere using a dimensionless eye, avoiding large GPU mediump values.
// The playable arena is wholly inside the shell; a ray always has one forward exit.
export function panoramaDirection(eye,ray,radius){
 const e=eye.map(v=>v/radius),b=e[0]*ray[0]+e[1]*ray[1]+e[2]*ray[2];
 const t=Math.sqrt(Math.max(0,1-e[0]*e[0]-e[1]*e[1]-e[2]*e[2]+b*b))-b;
 return e.map((v,i)=>v+ray[i]*t);
}
let cached;
// Diffuse distant galaxies, with soft cores and dust; no hard-edged object silhouettes.
const galaxies=[{lon:1.04,lat:.51,tilt:.44,size:.062,ratio:.30,tint:[58,66,79]},{lon:-2.45,lat:-.39,tilt:-.72,size:.047,ratio:.43,tint:[61,49,43]}].map(g=>{const c=direction(g.lon/TAU+.5,.5-g.lat/PI),e=[-Math.sin(g.lon),0,Math.cos(g.lon)],n=[-Math.sin(g.lat)*Math.cos(g.lon),Math.cos(g.lat),-Math.sin(g.lat)*Math.sin(g.lon)];return {...g,c,e,n};});
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function skyColor(d){
 const col=galaxyColor(...d);
 for(const g of galaxies){
  if(dot(d,g.c)<.98)continue;
  const x=dot(d,g.e),y=dot(d,g.n),a=(x*Math.cos(g.tilt)+y*Math.sin(g.tilt))/g.size,b=(y*Math.cos(g.tilt)-x*Math.sin(g.tilt))/(g.size*g.ratio),r=Math.hypot(a,b);
  const disk=Math.exp(-r*r*2.6),core=Math.exp(-r*r*27),dust=Math.exp(-((b-.18*a)**2)*85)*Math.exp(-a*a*3.1);
  const spiral=.73+.27*Math.cos(2*Math.atan2(b,a)+r*7.5);
  for(let k=0;k<3;k++)col[k]=Math.round(clamp(col[k]+g.tint[k]*(disk*.42*spiral+core*.48)*(1-.36*dust),0,255));
 }
 return col;
}
export function openSpaceTextures(){
 if(cached)return cached;
 const sky=layer(1024,512),cloud=layer(512,256);
 for(let y=0;y<sky.height;y++)for(let x=0;x<sky.width;x++){
  const d=direction((x+.5)/sky.width,(y+.5)/sky.height),i=(y*sky.width+x)*4;
  sky.data.set(skyColor(d),i);sky.data[i+3]=255;
 }
 // Separate broad, subtle blue/violet and amber emission clouds; no time-varying noise.
 for(let y=0;y<cloud.height;y++)for(let x=0;x<cloud.width;x++){
  const u=(x+.5)/cloud.width,v=(y+.5)/cloud.height,d=direction(u,v),n=fb(u,v),fine=noise(u,v,113);
  const a=Math.exp(-(((d[1]-.31*d[0]+.13*d[2])/.22)**2));
  const b=Math.exp(-(((d[1]+.27*d[2]-.16)/.18)**2));
  const cluster=Math.pow(Math.max(0,.5+.5*d[2]),2)*a;
  const second=Math.pow(Math.max(0,.5-.5*d[0]),2)*b;
  const amount=clamp((cluster*.53+second*.40)*Math.max(0,(n-.30)*1.5)*(.50+.50*fine),0,.42);
  const i=(y*cloud.width+x)*4,warm=clamp(second/(cluster+second+.001),0,1);
  cloud.data.set([Math.round(lerp(49,118,warm)),Math.round(lerp(75,63,warm)),Math.round(lerp(139,91,warm)),Math.round(amount*255)],i);
 }
 return cached={sky,cloud};
}
const uv=d=>[Math.atan2(d[2],d[0])/TAU+.5,.5-Math.asin(clamp(d[1],-1,1))/PI];
function sample(tex,d,out){
 const [u,v]=uv(d),x=u*tex.width-.5,y=clamp(v*tex.height-.5,0,tex.height-1),ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const x0=((ix%tex.width)+tex.width)%tex.width,x1=(x0+1)%tex.width,y1=Math.min(iy+1,tex.height-1);
 const a=(iy*tex.width+x0)*4,b=(iy*tex.width+x1)*4,c=(y1*tex.width+x0)*4,e=(y1*tex.width+x1)*4;
 for(let k=0;k<4;k++)out[k]=lerp(lerp(tex.data[a+k],tex.data[b+k],fx),lerp(tex.data[c+k],tex.data[e+k],fx),fy);
}
export function createOpenSpaceGL(gl,program){
 const vs='attribute vec2 p;varying mediump vec2 v;void main(){v=p;gl_Position=vec4(p,1.,1.);}';
 const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision?'highp':'mediump';
 const fs=`precision ${precision} float;varying mediump vec2 v;uniform vec3 right,up,forward,cloudEye;uniform float aspect,focal;uniform sampler2D sky,cloud,deepArt,nebulaArt;uniform float artReady,deepStrength,nebulaStrength;
 vec2 uv(vec3 d){return vec2(atan(d.z,d.x)/6.283185307+.5,.5-asin(clamp(d.y,-1.,1.))/3.141592654);}
 vec3 shell(vec3 e,vec3 d){float b=dot(e,d);return e+d*(sqrt(max(0.,1.-dot(e,e)+b*b))-b);}
 void main(){vec3 d=normalize(forward+right*v.x*aspect/focal+up*v.y/focal);vec3 c=texture2D(sky,uv(d)).rgb;vec2 deepUV=uv(d),shellUV=uv(shell(cloudEye,d));vec4 n=texture2D(cloud,shellUV);c=mix(c,n.rgb,n.a);if(artReady>.5){c=min(vec3(1.),c+texture2D(deepArt,deepUV).rgb*deepStrength+texture2D(nebulaArt,shellUV).rgb*nebulaStrength);}gl_FragColor=vec4(c,1.);}`;
 const p=program(vs,fs),attr=gl.getAttribLocation(p,'p'),names=['right','up','forward','cloudEye','aspect','focal','sky','cloud','deepArt','nebulaArt','artReady','deepStrength','nebulaStrength'],u=Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]));
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const upload=({width,height,data},i)=>{
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  // Longitude from atan jumps from 1 to 0 at the meridian. Implicit mip LOD
  // derivatives across that wrap select a very coarse level in a narrow strip,
  // producing a dark, sometimes dashed line in the sky. REPEAT + base-level
  // bilinear sampling is continuous at the seam on all WebGL 1 implementations.
  // This only affects the panorama; planetary and object textures are unchanged.
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return tex;
 };
 const textures=Object.values(openSpaceTextures()).map(upload);
 let artTextures=null,artAttempted=false;
 getSkyArt();
 gl.activeTexture(gl.TEXTURE0);
 function prepareArt(){
  const art=getSkyArt();
  if(art&&!artAttempted){
   artAttempted=true;
   if(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=art.deep.width){
    const pending=[];
    try{pending.push(upload(art.deep,2));pending.push(upload(art.nebula,3));artTextures=pending;}
    catch(error){pending.forEach(tex=>gl.deleteTexture(tex));console.warn('Optional sky art upload failed:',error);}
   }
  }
  gl.activeTexture(gl.TEXTURE0);
 }
 const render=({eye,right,up,forward,aspect,focal})=>{
  prepareArt();
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);gl.useProgram(p);
  textures.forEach((tex,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u[['sky','cloud'][i]],i);});
  if(artTextures){artTextures.forEach((tex,i)=>{gl.activeTexture(gl.TEXTURE0+2+i);gl.bindTexture(gl.TEXTURE_2D,tex);});}
  // Valid base samplers until both overlays are uploaded; no incomplete textures.
  gl.uniform1i(u.deepArt,artTextures?2:0);gl.uniform1i(u.nebulaArt,artTextures?3:1);
  gl.uniform1f(u.artReady,artTextures?1:0);gl.uniform1f(u.deepStrength,SKY_ART_STRENGTH.deep);gl.uniform1f(u.nebulaStrength,SKY_ART_STRENGTH.nebula);
  for(const [key,val] of Object.entries({right,up,forward,cloudEye:eye.map(v=>v/OPEN_SPACE_RADII.nebula)}))gl.uniform3fv(u[key],val);
  gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.focal,focal);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(attr);
  gl.activeTexture(gl.TEXTURE0);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 };
 render.prepare=async()=>{await preloadSkyArt();prepareArt();return !!artTextures||typeof location!=='undefined'&&new URLSearchParams(location.search).get('skyart')==='off';};
 return render;
}
export function createOpenSpaceCanvas(){
 let tile,last,lastArt;
 const color=[0,0,0,0],n=[0,0,0,0],deep=[0,0,0,0],nebula=[0,0,0,0];
 getSkyArt();
 const render=(ctx,{eye,right,up,forward,width,height,focal})=>{
  tile??=document.createElement('canvas');
  const w=192,h=Math.max(48,Math.min(256,Math.round(w*height/width))),aspect=width/height,sig=[...eye,...right,...up,...forward,aspect,focal];
  const art=getSkyArt();
  if(!last||lastArt!==art||tile.height!==h||sig.some((v,i)=>v!==last[i])){
   tile.width=w;tile.height=h;const c=tile.getContext('2d'),im=c.createImageData(w,h),{sky,cloud}=openSpaceTextures();
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(2*(i+.5)/w-1)*aspect/focal,y=(1-2*(j+.5)/h)/focal;
    let d=forward.map((v,k)=>v+right[k]*x+up[k]*y);const len=Math.hypot(...d);d=d.map(v=>v/len);
    const shell=panoramaDirection(eye,d,OPEN_SPACE_RADII.nebula);
    sample(sky,d,color);sample(cloud,shell,n);
    for(let k=0;k<3;k++)color[k]=lerp(color[k],n[k],n[3]/255);
    if(art){sample(art.deep,d,deep);sample(art.nebula,shell,nebula);addSkyArt(color,deep,nebula);}
    const p=(j*w+i)*4;for(let k=0;k<3;k++)im.data[p+k]=color[k];im.data[p+3]=255;
   }
   c.putImageData(im,0,0);last=sig;lastArt=art;
  }
  ctx.drawImage(tile,0,0,width,height);
 };
 render.prepare=async()=>{openSpaceTextures();const art=await preloadSkyArt();return !!art||typeof location!=='undefined'&&new URLSearchParams(location.search).get('skyart')==='off';};
 return render;
}
