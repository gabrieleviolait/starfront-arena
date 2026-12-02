// Original, deterministic galactic panorama. No network assets; sample world
// directions rather than screen positions so the Milky Way stays fixed in flight.
import {CELESTIAL} from './space-scene.js?v=2';
// Place the same textured bodies above the observation deck's horizon.
export const CARRIER_SUN=[2600,1850,-3400];
const directions={Earth:[-1900,720,-2500],Moon:[-2500,1250,-1900],Mars:[-3300,2100,1700],Jupiter:[3100,1750,1050],Saturn:[1750,2850,-2550],Neptune:[-600,3300,3900]};
export const CARRIER_CELESTIAL=CELESTIAL.map(p=>({...p,pos:directions[p.name]}));
const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function noise(x,y,z){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
 const smooth=t=>t*t*(3-2*t),u=smooth(x-a),v=smooth(y-b),w=smooth(z-c);
 const mix=(a,b,t)=>a+(b-a)*t;
 return mix(mix(mix(hash(a,b,c),hash(a+1,b,c),u),mix(hash(a,b+1,c),hash(a+1,b+1,c),u),v),mix(mix(hash(a,b,c+1),hash(a+1,b,c+1),u),mix(hash(a,b+1,c+1),hash(a+1,b+1,c+1),u),v),w);
}
const fb=(x,y,z)=>noise(x,y,z)*.52+noise(x*2.03+13,y*2.03,z*2.03)*.27+noise(x*4.11,y*4.11+7,z*4.11)*.14+noise(x*8.23,y*8.23,z*8.23+19)*.07;
export function galaxyColor(x,y,z){
 // Tilted galactic disk, brighter central bulge, obscuring dust and cold nebulae.
 const plane=.86*y-.51*z, longitude=x*.58+(.51*y+.86*z)*.815;
 const cloud=fb(x*7+9,y*7+3,z*7),fine=fb(x*27,y*27+18,z*27);
 const width=.12+.09*cloud,band=Math.exp(-(((plane+.045*(cloud-.5))/width)**2));
 const bulge=Math.exp(-((plane/.23)**2))*Math.pow(Math.max(0,longitude),5);
 const lane=Math.exp(-(((plane-.043*Math.sin(x*11+z*8))/.045)**2))*(.30+.70*fine);
 const glow=(band*(.32+.94*cloud)+bulge*.72)*(1-.68*lane);
 const knots=band*Math.pow(Math.max(0,(fine-.43)*2.1),2.3);
 const halo=Math.exp(-Math.abs(plane)*3.2)*cloud;
 const blue=fb(x*3.4+16,y*3.4,z*3.4);
 return [4+glow*65+knots*58+halo*10+bulge*14,7+glow*69+knots*61+halo*13,15+glow*83+knots*75+halo*24+blue*8].map(v=>Math.round(clamp(v,0,255)));
}
let cached=null;
export function galaxyTexture(){
 if(cached)return cached;
 const width=512,height=256,data=new Uint8Array(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const lat=PI*(.5-(j+.5)/height),lon=TAU*((i+.5)/width-.5),k=Math.cos(lat);
  const c=galaxyColor(k*Math.cos(lon),Math.sin(lat),k*Math.sin(lon)),p=(j*width+i)*4;
  data.set(c,p);data[p+3]=255;
 }
 return cached={width,height,data};
}
export function createGalaxyGL(gl,program){
 const vs='attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,1.,1.);}';
 const fs='precision mediump float;varying vec2 v;uniform vec3 right,up,forward;uniform float aspect,focal;uniform sampler2D sky;void main(){vec3 d=normalize(forward+right*v.x*aspect/focal+up*v.y/focal);vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,.5-asin(clamp(d.y,-1.,1.))/3.14159265);gl_FragColor=texture2D(sky,uv);}';
 const p=program(vs,fs),a=gl.getAttribLocation(p,'p'),u=Object.fromEntries(['right','up','forward','aspect','focal','sky'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const tex=gl.createTexture(),{width,height,data}=galaxyTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 return ({right,up,forward,aspect,focal})=>{
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);gl.useProgram(p);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.sky,0);
  for(const [key,val] of Object.entries({right,up,forward}))gl.uniform3fv(u[key],val);
  gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.focal,focal);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(a);
  gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 };
}
export function createGalaxyCanvas(){
 let tile=null,last=null;
 return (ctx,{right,up,forward,width,height,focal})=>{
  tile??=document.createElement('canvas');const w=192,h=Math.max(48,Math.round(w*height/width)),aspect=width/height;
  const sig=[...right,...up,...forward,aspect,focal];
  if(!last||tile.height!==h||sig.some((v,i)=>Math.abs(v-last[i])>.008)){
   tile.width=w;tile.height=h;const c=tile.getContext('2d'),im=c.createImageData(w,h),src=galaxyTexture();
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(2*(i+.5)/w-1)*aspect/focal,b=(1-2*(j+.5)/h)/focal;
    const d=forward.map((v,k)=>v+right[k]*a+up[k]*b),l=Math.hypot(...d);
    const x=Math.floor((Math.atan2(d[2],d[0])/TAU+.5)*src.width)%src.width,y=clamp(Math.floor((.5-Math.asin(d[1]/l)/PI)*src.height),0,src.height-1);
    const p=(j*w+i)*4,q=(y*src.width+x)*4;im.data.set(src.data.subarray(q,q+4),p);
   }
   c.putImageData(im,0,0);last=sig;
  }
  ctx.drawImage(tile,0,0,width,height);
 };
}
