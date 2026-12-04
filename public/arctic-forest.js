import {readTree,uploadRGBA} from './arctic-assets.js?v=2';
// One fixed snowy 3D model per species. Legacy LOD helpers are retained for compatibility; the active renderer never switches representations.
export const TREE_VIEWS=8;
export function forestMeshWeight(distance,height,quality=1){
 const ratio=distance/Math.max(1,height),start=quality>=.8?6:3.5,end=quality>=.8?10:6;
 const x=Math.max(0,Math.min(1,(ratio-start)/(end-start)));
 return 1-x*x*(3-2*x);
}
export function treeLOD(distance,height,quality=1){return forestMeshWeight(distance,height,quality)>.5?1:3;}
export function forestViewBlend(relativeAngle){
 const turn=((relativeAngle/(Math.PI*2))%1+1)%1*TREE_VIEWS;
 const i=Math.floor(turn)%TREE_VIEWS,f=turn-Math.floor(turn);
 return [{view:i,weight:1-f},{view:(i+1)%TREE_VIEWS,weight:f}];
}
// Complementary dither intervals cover each pixel once, including view transitions.
export function forestLayers(distance,height,quality,relativeAngle){
 const mesh=forestMeshWeight(distance,height,quality),out=[];
 if(mesh>0)out.push({view:-1,lo:0,hi:mesh});
 let lo=mesh;
 for(const {view,weight} of forestViewBlend(relativeAngle)){
  const hi=lo+(1-mesh)*weight;
  if(hi-lo>1e-8)out.push({view,lo,hi:Math.min(1,hi)});
  lo=hi;
 }
 return out;
}
// A single opaque representation avoids screen-space checkerboard shimmer.
// Hysteresis prevents repeated switches near distance and angle boundaries.
export function stableForestView(distance,height,quality,angle,previous){
 const ratio=distance/Math.max(1,height),threshold=quality>=.8?13:7;
 if(ratio<threshold-(previous===-1?0:1.5)||previous===-1&&ratio<threshold+1.5)return -1;
 const turn=((angle/(2*Math.PI)%1)+1)%1*TREE_VIEWS;
 const nearest=Math.round(turn)%TREE_VIEWS;
 if(previous>=0&&Math.abs(((turn-previous+TREE_VIEWS*1.5)%TREE_VIEWS)-TREE_VIEWS*.5)<.65)return previous;
 return nearest;
}
export function forestShadow(instances,size=256,extent=1024){
 const data=new Uint8Array(size*size),s=size/(extent*2);
 for(const {pos,h} of instances){
  // soft local contact shadows + broad projected crown shadow
  for(const [x,z,r,strength] of [[pos[0],pos[2],h*.23,.49],[pos[0]+h*.60,pos[2]+h*.68,h*.38,.24]]){
   const px=(x+extent)*s,pz=(z+extent)*s,rad=Math.max(1,r*s);
   for(let j=Math.max(0,Math.floor(pz-rad));j<Math.min(size,Math.ceil(pz+rad));j++)for(let i=Math.max(0,Math.floor(px-rad));i<Math.min(size,Math.ceil(px+rad));i++){
    const dx=(i+.5-px)/rad,dz=(j+.5-pz)/rad;
    const d=Math.hypot(dx,dz);if(d>=1)continue;
    const k=j*size+i;data[k]=Math.max(data[k],Math.round(255*strength*(1-d*d)*(.85+.15*Math.cos(dx*8+dz*5+pos[0]*.05))));
   }
  }
 }
 return data;
}
const VERT=`
attribute vec3 aPos,aNormal,aColor;
attribute vec2 aUV,aWind;
attribute vec4 aInstance;
attribute vec4 aYaw;
uniform vec3 uEye,uRight,uUp,uForward;
uniform float uAspect,uFocal,uTime,uBake;
uniform vec2 uDepth;
varying mediump vec2 vUV;
varying mediump vec3 vNormal,vColor;
varying highp vec3 vWorld;
varying mediump vec2 vCoverage;
void main(){
 vec3 p=aPos;
 float sway=(1.-uBake)*sin(uTime*1.35+aWind.y*6.283+aInstance.x*.13)*aWind.x*.012;
 p.x+=sway;p.z+=sway*.56;
 float c=aYaw.x,s=aYaw.y;
 vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 vWorld=aInstance.xyz+q*aInstance.w;
 vNormal=vec3(c*aNormal.x+s*aNormal.z,aNormal.y,-s*aNormal.x+c*aNormal.z);
 vUV=aUV;vColor=aColor;vCoverage=aYaw.zw;
 vec3 d=vWorld-uEye;
 float z=dot(d,uForward);
 if(uBake>.5)gl_Position=vec4(q.x*1.5,(q.y-.5)*1.80,-q.z*.8,1.);
 else gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,z*uDepth.x+uDepth.y,z);
}`;
const FRAG=`
uniform sampler2D uMap;
uniform vec3 uTint,uEye;
uniform float uAlpha,uBake,uBillboard;
varying mediump vec2 vUV;
varying mediump vec3 vNormal,vColor;
varying highp vec3 vWorld;
varying mediump vec2 vCoverage;
void main(){
 vec4 tex=texture2D(uMap,vUV);
 if(tex.a<max(.015,uAlpha))discard;
 // Stable 4x4 ordered coverage, shared by mesh and adjacent impostor views.
 if(uBake<.5&&(vCoverage.x>0.||vCoverage.y<1.)){
  vec2 pixel=mod(floor(gl_FragCoord.xy),4.);
  vec2 low=mod(pixel,2.),high=floor(pixel*.5);
  float a=mod(low.x+low.y,2.)*2.+low.y;
  float b=mod(high.x+high.y,2.)*2.+high.y;
  float threshold=(4.*a+b+.5)/16.;
  if(threshold<vCoverage.x||threshold>=vCoverage.y)discard;
 }
 vec3 n=normalize(vNormal),sun=normalize(vec3(-.66,.20,-.73));
 float diffuse=max(0.,dot(n,sun));
 vec3 base=tex.rgb*pow(max(uTint*vColor,vec3(.001)),vec3(.4545));
 float snowMask=smoothstep(.42,.78,min(base.r,base.g));
 vec3 color=base*(mix(vec3(.53,.65,.68),vec3(.72,.80,.91),snowMask)+diffuse*vec3(.46,.40,.30));
 color*=.91+.09*max(n.y,0.);
 // The baked color already contains the exact same snow/foliage lighting.
 // Undo premultiplied filtering against the transparent framebuffer background.
 if(uBillboard>.5)color=clamp(tex.rgb/max(tex.a,.015),0.,1.);
 if(uBake<.5){
  float fog=1.-exp(-length((vWorld-uEye)*.001)*.39);
  color=mix(color,vec3(.58,.69,.76),fog*.91);
 }
 gl_FragColor=vec4(color,1.);
}`;
export function createArcticForest(gl,program,precision,instances){
 const ext=gl.getExtension('ANGLE_instanced_arrays'),models=new Map(),pending=[],loading=new Set();
 const textureCache=new WeakMap();
 let compiled=null,instanceBuffer=null,enabled=false;
 const schedule=(species,lod)=>{
  const key=species+lod;if(loading.has(key))return;loading.add(key);
  readTree(species,lod).then(data=>pending.push({key,data})).catch(e=>console.warn('Arctic forest asset',key,e));
 };
 for(const species of ['pine','spruce'])schedule(species,1);
 function init(){
  const shader=program('precision '+precision+' float;\n'+VERT.replaceAll('highp',precision),'precision '+precision+' float;\n'+FRAG.replaceAll('highp',precision));
  const names=['aPos','aNormal','aUV','aColor','aWind','aInstance','aYaw'];
  const a=Object.fromEntries(names.map(k=>[k,gl.getAttribLocation(shader,k)]));
  const u=Object.fromEntries(['uEye','uRight','uUp','uForward','uAspect','uFocal','uDepth','uTime','uBake','uMap','uTint','uAlpha','uBillboard'].map(k=>[k,gl.getUniformLocation(shader,k)]));
  instanceBuffer=gl.createBuffer();return {shader,a,u};
 }
 function upload(data,key){
  const max=1024,parts=data.parts.map(part=>{
   let texture=textureCache.get(part.map);
   if(!texture){texture=uploadRGBA(gl,part.map,max);textureCache.set(part.map,texture);}
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,part.vertices,gl.STATIC_DRAW);
   return {buffer,count:part.vertices.length/13,texture,color:part.color,alpha:part.alpha};
  });
  return {parts,width:data.width};
 }
 function bindParts(model,group,billboard=false){
  const {a,u}=compiled,values=new Float32Array(group.flatMap(i=>[...i.pos,i.h,Math.cos(i.angle),Math.sin(i.angle),i.lo??0,i.hi??1]));
  if(ext){
   gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.DYNAMIC_DRAW);
   for(const [key,size,offset] of [['aInstance',4,0],['aYaw',4,16]]){
    gl.enableVertexAttribArray(a[key]);gl.vertexAttribPointer(a[key],size,gl.FLOAT,false,32,offset);ext.vertexAttribDivisorANGLE(a[key],1);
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
   else for(const i of group){gl.vertexAttrib4f(a.aInstance,...i.pos,i.h);gl.vertexAttrib4f(a.aYaw,Math.cos(i.angle),Math.sin(i.angle),i.lo??0,i.hi??1);gl.drawArrays(gl.TRIANGLES,0,part.count);}
  }
  for(const k of Object.keys(a)){if(ext&&(k==='aInstance'||k==='aYaw'))ext.vertexAttribDivisorANGLE(a[k],0);gl.disableVertexAttribArray(a[k]);}
 }
 return ({t,quality,eye,setCamera,visible})=>{
  if(!pending.length&&!enabled)return false;
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
  try{
   compiled??=init();
   gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);gl.depthFunc(gl.LESS);
   gl.useProgram(compiled.shader);gl.uniform1i(compiled.u.uMap,0);
   // One uploaded model per frame; no GPU operations from async callbacks.
   if(pending.length){
    const {key,data}=pending.shift();
    try{models.set(key,upload(data,key));}
    catch(e){console.warn('Arctic forest upload',key,e);}
   }
   // Do not switch individual trees to another material while loading.
   enabled=['pine','spruce'].every(s=>models.has(s+'1'));
   if(!enabled)return false;
   gl.useProgram(compiled.shader);setCamera(compiled.u);gl.uniform1f(compiled.u.uTime,t%240);gl.uniform1f(compiled.u.uBake,0);gl.uniform1i(compiled.u.uMap,0);
   const groups=new Map();
   for(const i of instances){
    if(!visible([i.pos[0],i.pos[1]+i.h*.5,i.pos[2]],i.h*1.25))continue;
    const key=i.species+'1';
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i);
   }
   for(const [key,group] of groups)bindParts(models.get(key),group,false);
   return true;
  }catch(e){console.warn('Arctic forest rendering failed',e);enabled=false;pending.length=0;return false;}
  finally{gl.bindTexture(gl.TEXTURE_2D,previous);gl.activeTexture(active);}
 };
}
