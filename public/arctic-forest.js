import {readTree,uploadRGBA} from './arctic-assets.js?v=1';
export function treeLOD(distance,height,quality=1){
 const ratio=distance/Math.max(1,height);
 return ratio<(quality>=.8?4:0)?0:ratio<(quality>=.8?10:4)?1:ratio<(quality>=.8?23:14)?2:3;
}
export function forestShadow(instances,size=256,extent=1024){
 const data=new Uint8Array(size*size),s=size/(extent*2);
 for(const {pos,h} of instances){
  // soft local contact shadows + broad projected crown shadow
  for(const [x,z,r,strength] of [[pos[0],pos[2],h*.23,.49],[pos[0]+h*.60,pos[2]+h*.68,h*.38,.24]]){
   const px=(x+extent)*s,pz=(z+extent)*s,rad=Math.max(1,r*s);
   for(let j=Math.max(0,Math.floor(pz-rad));j<Math.min(size,Math.ceil(pz+rad));j++)for(let i=Math.max(0,Math.floor(px-rad));i<Math.min(size,Math.ceil(px+rad));i++){
    const d=Math.hypot(i+.5-px,j+.5-pz)/rad;if(d>=1)continue;
    const k=j*size+i;data[k]=Math.max(data[k],Math.round(255*strength*(1-d*d)));
   }
  }
 }
 return data;
}
const VERT=`
attribute vec3 aPos,aNormal,aColor;
attribute vec2 aUV,aWind;
attribute vec4 aInstance;
attribute vec2 aYaw;
uniform vec3 uEye,uRight,uUp,uForward;
uniform float uAspect,uFocal,uTime,uBake;
uniform vec2 uDepth;
varying mediump vec2 vUV;
varying mediump vec3 vNormal,vColor;
varying highp vec3 vWorld;
void main(){
 vec3 p=aPos;
 float sway=sin(uTime*1.35+aWind.y*6.283+aInstance.x*.13)*aWind.x*.012;
 p.x+=sway;p.z+=sway*.56;
 float c=aYaw.x,s=aYaw.y;
 vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 vWorld=aInstance.xyz+q*aInstance.w;
 vNormal=vec3(c*aNormal.x+s*aNormal.z,aNormal.y,-s*aNormal.x+c*aNormal.z);
 vUV=aUV;vColor=aColor;
 vec3 d=vWorld-uEye;
 float z=dot(d,uForward);
 if(uBake>.5)gl_Position=vec4(q.x*1.5,(q.y-.5)*1.80,q.z*.8,1.);
 else gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,z*uDepth.x+uDepth.y,z);
}`;
const FRAG=`
uniform sampler2D uMap;
uniform vec3 uTint,uEye;
uniform float uAlpha,uBake,uBillboard;
varying mediump vec2 vUV;
varying mediump vec3 vNormal,vColor;
varying highp vec3 vWorld;
void main(){
 vec4 tex=texture2D(uMap,vUV);
 if(tex.a<max(.015,uAlpha))discard;
 vec3 n=normalize(vNormal),sun=normalize(vec3(-.66,.20,-.73));
 float diffuse=max(0.,dot(n,sun));
 vec3 base=tex.rgb*pow(max(uTint*vColor,vec3(.001)),vec3(.4545));
 vec3 color=base*(vec3(.63,.73,.85)+diffuse*vec3(.46,.40,.30));
 if(uBillboard>.5)color=tex.rgb;
 if(uBake<.5){
  float fog=1.-exp(-length(vWorld-uEye)*.00039);
  color=mix(color,vec3(.58,.69,.76),fog*.91);
 }
 gl_FragColor=vec4(color,1.);
}`;
export function createArcticForest(gl,program,precision,instances){
 const ext=gl.getExtension('ANGLE_instanced_arrays'),models=new Map(),pending=[],loading=new Set();
 const textureCache=new WeakMap();
 let compiled=null,instanceBuffer=null,highRequested=false,enabled=false;
 const schedule=(species,lod)=>{
  const key=species+lod;if(loading.has(key))return;loading.add(key);
  readTree(species,lod).then(data=>pending.push({key,data})).catch(e=>console.warn('Arctic forest asset',key,e));
 };
 for(const species of ['pine','spruce'])for(const lod of [2,1])schedule(species,lod);
 function init(){
  const shader=program('precision '+precision+' float;\n'+VERT.replaceAll('highp',precision),'precision '+precision+' float;\n'+FRAG.replaceAll('highp',precision));
  const names=['aPos','aNormal','aUV','aColor','aWind','aInstance','aYaw'];
  const a=Object.fromEntries(names.map(k=>[k,gl.getAttribLocation(shader,k)]));
  const u=Object.fromEntries(['uEye','uRight','uUp','uForward','uAspect','uFocal','uDepth','uTime','uBake','uMap','uTint','uAlpha','uBillboard'].map(k=>[k,gl.getUniformLocation(shader,k)]));
  instanceBuffer=gl.createBuffer();return {shader,a,u};
 }
 function upload(data,key){
  const max=key.endsWith('0')?1024:512,parts=data.parts.map(part=>{
   let texture=textureCache.get(part.map);
   if(!texture){texture=uploadRGBA(gl,part.map,max);textureCache.set(part.map,texture);}
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,part.vertices,gl.STATIC_DRAW);
   return {buffer,count:part.vertices.length/13,texture,color:part.color,alpha:part.alpha};
  });
  return {parts,width:data.width};
 }
 function bindParts(model,group,billboard=false){
  const {a,u}=compiled,values=new Float32Array(group.flatMap(i=>[...i.pos,i.h,Math.cos(i.angle),Math.sin(i.angle)]));
  if(ext){
   gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW);
   for(const [key,size,offset] of [['aInstance',4,0],['aYaw',2,16]]){
    gl.enableVertexAttribArray(a[key]);gl.vertexAttribPointer(a[key],size,gl.FLOAT,false,24,offset);ext.vertexAttribDivisorANGLE(a[key],1);
   }
  }else{gl.disableVertexAttribArray(a.aInstance);gl.disableVertexAttribArray(a.aYaw);}
  gl.uniform1f(u.uBillboard,+billboard);
  for(const part of model.parts){
   gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
   for(const [key,size,offset] of [['aPos',3,0],['aNormal',3,12],['aUV',2,24],['aColor',3,32],['aWind',2,44]]){
    gl.enableVertexAttribArray(a[key]);gl.vertexAttribPointer(a[key],size,gl.FLOAT,false,52,offset);
   }
   gl.bindTexture(gl.TEXTURE_2D,part.texture);gl.uniform3fv(u.uTint,part.color);gl.uniform1f(u.uAlpha,part.alpha);
   if(ext)ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,part.count,group.length);
   else for(const i of group){gl.vertexAttrib4f(a.aInstance,...i.pos,i.h);gl.vertexAttrib2f(a.aYaw,Math.cos(i.angle),Math.sin(i.angle));gl.drawArrays(gl.TRIANGLES,0,part.count);}
  }
  for(const k of Object.keys(a)){if(ext&&(k==='aInstance'||k==='aYaw'))ext.vertexAttribDivisorANGLE(a[k],0);gl.disableVertexAttribArray(a[k]);}
 }
 function bake(model){
  const {shader,u}=compiled,fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),tex=gl.createTexture();
  const old=gl.getParameter(gl.FRAMEBUFFER_BINDING),vp=gl.getParameter(gl.VIEWPORT),rb=gl.getParameter(gl.RENDERBUFFER_BINDING),clear=gl.getParameter(gl.COLOR_CLEAR_VALUE);
  try{
   gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,256,256);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.deleteTexture(tex);return null;}
   gl.viewport(0,0,256,256);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.useProgram(shader);gl.uniform1f(u.uBake,1);gl.uniform1f(u.uTime,0);
   bindParts(model,[{pos:[0,0,0],h:1,angle:0}]);
   // Bake projection has 5% vertical padding and 4/3 normalized width.
   const vertices=[];
   const point=(x,y,U,V)=>vertices.push(x,y,0,0,0,1,U,V,1,1,1,0,0);
   for(const v of [[-2/3,-1/18,0,0],[2/3,-1/18,1,0],[2/3,19/18,1,1],[-2/3,-1/18,0,0],[2/3,19/18,1,1],[-2/3,19/18,0,1]])point(...v);
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
   return {parts:[{buffer,count:6,texture:tex,color:[1,1,1],alpha:.43}]};
  }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,old);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.viewport(...vp);gl.clearColor(...clear);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);}
 }
 return ({t,quality,eye,setCamera,visible})=>{
  if(quality>=.8&&!highRequested&&models.has('pine2')&&models.has('spruce2')){highRequested=true;for(const species of ['pine','spruce'])schedule(species,0);}
  if(!pending.length&&!enabled)return false;
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
  try{
   compiled??=init();
   gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LESS);
   gl.useProgram(compiled.shader);gl.uniform1i(compiled.u.uMap,0);
   // One uploaded model per frame; no GPU operations from async callbacks.
   if(pending.length){
    const {key,data}=pending.shift();
    try{const model=upload(data,key);models.set(key,model);if(key.endsWith('2')){const b=bake(model);if(b)models.set(key.slice(0,-1)+'3',b);}}
    catch(e){console.warn('Arctic forest upload',key,e);}
   }
   enabled=models.has('pine2')&&models.has('spruce2');
   if(!enabled)return false;
   gl.useProgram(compiled.shader);setCamera(compiled.u);gl.uniform1f(compiled.u.uTime,t%240);gl.uniform1f(compiled.u.uBake,0);gl.uniform1i(compiled.u.uMap,0);
   const visibleTrees=instances.map(i=>({...i,distance:Math.hypot(i.pos[0]-eye[0],i.pos[1]-eye[1],i.pos[2]-eye[2])})).filter(i=>visible([i.pos[0],i.pos[1]+i.h*.5,i.pos[2]],i.h)).sort((a,b)=>a.distance-b.distance);
   const groups=new Map();let near=0,medium=0,low=0;
   for(const i of visibleTrees){
    let lod=treeLOD(i.distance,i.h,quality);
    if(lod===0&&(!models.has(i.species+'0')||near>=4))lod=1;
    if(lod===1&&(!models.has(i.species+'1')||medium>=20))lod=2;
    if(lod===2&&low>=110&&models.has(i.species+'3'))lod=3;
    if(lod===3&&!models.has(i.species+'3'))lod=2;
    if(lod===0)near++;else if(lod===1)medium++;else if(lod===2)low++;
    if(lod===3){const dx=eye[0]-i.pos[0],dz=eye[2]-i.pos[2];i.angle=Math.atan2(dx,dz);}
    const key=i.species+lod;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);
   }
   for(const [key,group] of groups)bindParts(models.get(key),ext?group:group.slice(0,key.endsWith('3')?300:80),key.endsWith('3'));
   return true;
  }catch(e){console.warn('Arctic forest rendering failed',e);enabled=false;pending.length=0;return false;}
  finally{gl.bindTexture(gl.TEXTURE_2D,previous);gl.activeTexture(active);}
 };
}
