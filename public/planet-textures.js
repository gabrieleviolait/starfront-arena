import {loadPreferredImage} from './asset-formats.js?v=1';
import {PLANET_VISUALS,planetAngle} from './planet-materials.js?v=4';
// Local CC BY 4.0 Solar System Scope imagery. No runtime third-party calls.
export const PLANET_TEXTURES=Object.freeze({
 Earth:'earth.jpg',Moon:'moon.jpg',Mars:'mars.jpg',Jupiter:'jupiter.jpg',
 Saturn:'saturn.jpg',Neptune:'neptune.jpg',Sun:'sun.jpg',
 Clouds:'earth-clouds.jpg',Night:'earth-night.jpg',Rings:'saturn-rings.png'
});
export const textureURL=name=>new URL('./assets/planets/'+PLANET_TEXTURES[name],import.meta.url).href;
export function textureDimensions(width,height,max=2048){
 const pot=n=>2**Math.floor(Math.log2(Math.max(1,n)));
 const scale=Math.min(1,max/Math.max(width,height));
 return [pot(width*scale),pot(height*scale)];
}
export function createPlanetTextures(gl){
 const records=new Map(),max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 function request(name){
  if(records.has(name))return records.get(name);
  if(!PLANET_TEXTURES[name])return null;
  let finish;const entry={texture:gl.createTexture(),ready:false,error:false,settled:new Promise(resolve=>{finish=resolve;})};records.set(name,entry);
  gl.bindTexture(gl.TEXTURE_2D,entry.texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const image=new Image();
  image.onload=()=>{
   try{
    const [w,h]=textureDimensions(image.width,image.height,Math.min(max,2048));
    let source=image;
    if(w!==image.width||h!==image.height){source=document.createElement('canvas');source.width=w;source.height=h;source.getContext('2d').drawImage(image,0,0,w,h);}
    const active=gl.getParameter(gl.ACTIVE_TEXTURE),prev=gl.getParameter(gl.TEXTURE_BINDING_2D),flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
    try{
     gl.bindTexture(gl.TEXTURE_2D,entry.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.generateMipmap(gl.TEXTURE_2D);entry.ready=true;
    }finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.bindTexture(gl.TEXTURE_2D,prev);gl.activeTexture(active);}
   }catch{entry.error=true;}
   finish(entry.ready);
  };
  image.onerror=()=>{entry.error=true;finish(false);};loadPreferredImage(image,textureURL(name));
  return entry;
 }
 function bind(name,unit){
  gl.activeTexture(gl.TEXTURE0+unit);
  const entry=request(name);
  gl.bindTexture(gl.TEXTURE_2D,entry?.texture??null);
  gl.activeTexture(gl.TEXTURE0);
  return !!entry?.ready;
 }
 async function preload(){const result=await Promise.all(Object.keys(PLANET_TEXTURES).map(name=>request(name).settled));return result.every(Boolean);}
 return {request,bind,preload};
}
// A cached image-backed globe for Canvas fallback; never blocks simulation.
export function createCanvasPlanets(){
 const maps=new Map(),disks=new Map();
 function request(name){
  if(maps.has(name))return maps.get(name);
  let finish;const entry={data:null,settled:new Promise(resolve=>{finish=resolve;})};maps.set(name,entry);
  const img=new Image();
  img.onload=()=>{try{const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,512,256);entry.data=ctx.getImageData(0,0,512,256).data;}catch{}finish(!!entry.data);};
  img.onerror=()=>finish(false);
  loadPreferredImage(img,textureURL(name));return entry;
 }
 const render=(name,time,solar,axes,screen,ctx)=>{
  const data=request(name).data;if(!data)return false;
 const clouds=name==='Earth'?request('Clouds').data:null,night=name==='Earth'?request('Night').data:null;
  const n=screen.r>130?160:96,key=name+':'+n;
  let cache=disks.get(key);
  const sig=[...axes.r,...axes.u,...axes.f,...solar,planetAngle(name,time),(time*.00009)%1,+!!clouds,+!!night];
  if(!cache||sig.some((v,i)=>Math.abs(v-cache.sig[i])>.035)){
   const canvas=cache?.canvas||document.createElement('canvas');canvas.width=canvas.height=n;
   const c=canvas.getContext('2d'),image=c.createImageData(n,n),out=image.data;
   const turn=planetAngle(name,time),air=PLANET_VISUALS[name].air;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=2*(x+.5)/n-1,b=1-2*(y+.5)/n,rr=a*a+b*b;if(rr>=1)continue;
    const z=Math.sqrt(1-rr),v=axes.r.map((q,i)=>q*a+axes.u[i]*b-axes.f[i]*z);
    const q=name==='Saturn'?[v[0],v[1]*.906+v[2]*.423,-v[1]*.423+v[2]*.906]:v;
    const u=((Math.atan2(q[2],q[0])/(2*Math.PI)+.5+turn)%1+1)%1;
    const vv=.5-Math.asin(Math.max(-1,Math.min(1,q[1])))/Math.PI;
    const k=(Math.min(255,Math.floor(vv*256))*512+Math.floor(u*512))*4,idx=(y*n+x)*4;
    const dot=v.reduce((s,q,i)=>s+q*solar[i],0),day=Math.max(0,dot),light=name==='Sun'?1:.055+1.08*Math.pow(day,.65);
    const rim=Math.pow(1-z,3)*Math.max(.10,day),dark=1-Math.max(0,Math.min(1,(dot+.17)/.24));
    const ck=(Math.min(255,Math.floor(vv*256))*512+Math.floor(((u+(time*.00009)%1+1)%1)*512))*4;
    const cloud=clouds?Math.max(0,Math.min(1,(clouds[ck]/255-.15)/.73))*.88:0;
    for(let i=0;i<3;i++){
     if(name==='Sun'){const luminance=(.299*data[k]+.587*data[k+1]+.114*data[k+2])/255;const lo=[255,181,99],hi=[255,252,232];out[idx+i]=(lo[i]+(hi[i]-lo[i])*luminance)*(.86+.14*z);continue;}
     const lit=data[k+i]*light*(1-cloud*.20)+(night?night[k+i]*dark*.70:0);
     out[idx+i]=Math.min(255,lit*(1-cloud)+[232,242,255][i]*light*cloud+air[i]*165*rim);
    }
    out[idx+3]=255;
   }
   c.putImageData(image,0,0);cache={canvas,sig};disks.set(key,cache);
  }
  if(name==='Saturn')canvasRings(ctx,screen,axes,false);
  ctx.drawImage(cache.canvas,screen.x-screen.r,screen.y-screen.r,screen.r*2,screen.r*2);
  if(name==='Saturn')canvasRings(ctx,screen,axes,true);
  return true;
 };
 render.preload=async()=>{const result=await Promise.all(Object.keys(PLANET_TEXTURES).map(name=>request(name).settled));return result.every(Boolean);};
 return render;
}

function canvasRings(ctx,screen,axes,front){
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const point=(r,a)=>{const v=[r*Math.cos(a),-.423*r*Math.sin(a),.906*r*Math.sin(a)];return [screen.x+screen.r*dot(v,axes.r),screen.y-screen.r*dot(v,axes.u)];};
 ctx.save();ctx.globalAlpha=.72;
 for(const [lo,hi,col] of [[1.28,1.48,'#938571'],[1.53,1.68,'#b7aa91'],[1.68,1.86,'#c7b89c'],[1.93,2.18,'#8e8272']]){
  ctx.fillStyle=col;
  for(let i=0;i<96;i++){
   const a=i*Math.PI/48,b=(i+1)*Math.PI/48,mid=(a+b)*.5;
   if((dot([Math.cos(mid),-.423*Math.sin(mid),.906*Math.sin(mid)],axes.f)<0)!==front)continue;
   const q=[point(lo,a),point(hi,a),point(hi,b),point(lo,b)];ctx.beginPath();ctx.moveTo(...q[0]);for(const p of q.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();
  }
 }
 ctx.restore();
}
