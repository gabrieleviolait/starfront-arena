// Open Space only: immutable, world-anchored 2.5D scenery, behind all gameplay meshes.
// All original artwork is procedural; no third-party downloads, collision or network state.
import {galaxyColor} from './galactic-sky.js?v=1';
const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const OPEN_SPACE_RADII=Object.freeze({nebula:24000,belt:12000});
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
// The playable arena is wholly inside both spheres; a ray always has one forward exit.
export function panoramaDirection(eye,ray,radius){
 const e=eye.map(v=>v/radius),b=e[0]*ray[0]+e[1]*ray[1]+e[2]*ray[2];
 const t=Math.sqrt(Math.max(0,1-e[0]*e[0]-e[1]*e[1]-e[2]*e[2]+b*b))-b;
 return e.map((v,i)=>v+ray[i]*t);
}
let cached;
export function openSpaceTextures(){
 if(cached)return cached;
 const sky=layer(1024,512),cloud=layer(512,256),belt=layer(1024,512);
 for(let y=0;y<sky.height;y++)for(let x=0;x<sky.width;x++){
  const d=direction((x+.5)/sky.width,(y+.5)/sky.height),i=(y*sky.width+x)*4;
  sky.data.set(galaxyColor(...d),i);sky.data[i+3]=255;
 }
 // Separate broad, subtle blue/violet and amber emission clouds; no time-varying noise.
 for(let y=0;y<cloud.height;y++)for(let x=0;x<cloud.width;x++){
  const u=(x+.5)/cloud.width,v=(y+.5)/cloud.height,d=direction(u,v),n=fb(u,v),fine=noise(u,v,113);
  const a=Math.exp(-(((d[1]-.31*d[0]+.13*d[2])/.22)**2));
  const b=Math.exp(-(((d[1]+.27*d[2]-.16)/.18)**2));
  const cluster=Math.pow(Math.max(0,.5+.5*d[2]),2)*a;
  const second=Math.pow(Math.max(0,.5-.5*d[0]),2)*b;
  const amount=clamp((cluster*.72+second*.55)*Math.max(0,(n-.27)*1.6)*(.62+.38*fine),0,.64);
  const i=(y*cloud.width+x)*4,warm=clamp(second/(cluster+second+.001),0,1);
  cloud.data.set([Math.round(lerp(49,118,warm)),Math.round(lerp(75,63,warm)),Math.round(lerp(139,91,warm)),Math.round(amount*255)],i);
 }
 // Distant irregular rock silhouettes baked into a transparent spherical impostor layer.
 // Stable seeds, two broken arcs, lit edges facing the cinematic sun; no runtime spawning.
 let seed=81271;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let j=0;j<310;j++){
  const arc=j%2,lon=(arc?2.45:-.92)+(rng()-.5)*(arc?1.9:1.55);
  const lat=.19*Math.sin(lon+.65)+(arc?.16:-.12)+(rng()+rng()-1)*.16;
  const cx=Math.floor((lon/TAU+.5)*belt.width),cy=Math.floor((.5-lat/PI)*belt.height);
  const r=.8+Math.pow(rng(),2.8)*3.1,ry=r*(.55+rng()*.42),phase=rng()*TAU;
  const sunX=Math.sin(-.918-lon),sunY=.16,lightLen=Math.hypot(sunX,sunY);
  for(let dy=-Math.ceil(r);dy<=Math.ceil(r);dy++)for(let dx=-Math.ceil(r);dx<=Math.ceil(r);dx++){
   const a=dx/r,b=dy/ry,angle=Math.atan2(b,a),edge=1+.13*Math.cos(angle*5+phase)+.1*Math.sin(angle*3-phase),dist=Math.hypot(a,b);
   const coverage=clamp((edge-dist)*r+.45,0,1);if(!coverage)continue;
   const yy=cy+dy;if(yy<0||yy>=belt.height)continue;
   const xx=((cx+dx)%belt.width+belt.width)%belt.width,i=(yy*belt.width+xx)*4;
   const z=Math.sqrt(Math.max(0,1-Math.min(1,dist*dist))),lit=clamp((a*sunX-b*sunY)/lightLen*.65+z*.55,0,1);
   const grey=24+lit*65+hash(j+dx,j+dy)*12,alpha=Math.round(coverage*(r>2?231:155));
   if(alpha>belt.data[i+3])belt.data.set([Math.round(grey*.92),Math.round(grey*.98),Math.round(grey*1.12),alpha],i);
  }
 }
 return cached={sky,cloud,belt};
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
 const fs=`precision ${precision} float;varying mediump vec2 v;uniform vec3 right,up,forward,cloudEye,beltEye;uniform float aspect,focal;uniform sampler2D sky,cloud,belt;
 vec2 uv(vec3 d){return vec2(atan(d.z,d.x)/6.283185307+.5,.5-asin(clamp(d.y,-1.,1.))/3.141592654);}
 vec3 shell(vec3 e,vec3 d){float b=dot(e,d);return e+d*(sqrt(max(0.,1.-dot(e,e)+b*b))-b);}
 void main(){vec3 d=normalize(forward+right*v.x*aspect/focal+up*v.y/focal);vec3 c=texture2D(sky,uv(d)).rgb;vec4 n=texture2D(cloud,uv(shell(cloudEye,d)));vec4 a=texture2D(belt,uv(shell(beltEye,d)));c=mix(c,n.rgb,n.a);c=mix(c,a.rgb,a.a);gl_FragColor=vec4(c,1.);}`;
 const p=program(vs,fs),attr=gl.getAttribLocation(p,'p'),names=['right','up','forward','cloudEye','beltEye','aspect','focal','sky','cloud','belt'],u=Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(p,k)]));
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const textures=Object.values(openSpaceTextures()).map(({width,height,data},i)=>{
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);return tex;
 });
 gl.activeTexture(gl.TEXTURE0);
 return ({eye,right,up,forward,aspect,focal})=>{
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);gl.useProgram(p);
  textures.forEach((tex,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u[['sky','cloud','belt'][i]],i);});
  for(const [key,val] of Object.entries({right,up,forward,cloudEye:eye.map(v=>v/OPEN_SPACE_RADII.nebula),beltEye:eye.map(v=>v/OPEN_SPACE_RADII.belt)}))gl.uniform3fv(u[key],val);
  gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.focal,focal);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(attr);
  gl.activeTexture(gl.TEXTURE0);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 };
}
export function createOpenSpaceCanvas(){
 let tile,last;
 const color=[0,0,0,0],n=[0,0,0,0],a=[0,0,0,0];
 return (ctx,{eye,right,up,forward,width,height,focal})=>{
  tile??=document.createElement('canvas');
  const w=192,h=Math.max(48,Math.min(256,Math.round(w*height/width))),aspect=width/height,sig=[...eye,...right,...up,...forward,aspect,focal];
  if(!last||tile.height!==h||sig.some((v,i)=>v!==last[i])){
   tile.width=w;tile.height=h;const c=tile.getContext('2d'),im=c.createImageData(w,h),{sky,cloud,belt}=openSpaceTextures();
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(2*(i+.5)/w-1)*aspect/focal,y=(1-2*(j+.5)/h)/focal;
    let d=forward.map((v,k)=>v+right[k]*x+up[k]*y);const len=Math.hypot(...d);d=d.map(v=>v/len);
    sample(sky,d,color);sample(cloud,panoramaDirection(eye,d,OPEN_SPACE_RADII.nebula),n);sample(belt,panoramaDirection(eye,d,OPEN_SPACE_RADII.belt),a);
    const p=(j*w+i)*4;for(let k=0;k<3;k++)im.data[p+k]=lerp(lerp(color[k],n[k],n[3]/255),a[k],a[3]/255);im.data[p+3]=255;
   }
   c.putImageData(im,0,0);last=sig;
  }
  ctx.drawImage(tile,0,0,width,height);
 };
}
