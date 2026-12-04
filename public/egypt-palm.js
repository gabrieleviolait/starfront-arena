// Loader for the supplied, self-contained Palmeira Palha LP GLB (CC BY 4.0).
// The supplied asset has one triangle primitive, float attributes, embedded
// PNG, no compression, and cancelling root rotations (Y up). No remote CDN.
export const PALM_URL='./assets/egypt/palmeira_palha_lp.glb';
export function decodeEgyptPalm(buffer){
 const d=new DataView(buffer);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid palm GLB');
 const n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 const bin=28+n,primitive=j.meshes[0].primitives[0],mat=j.materials[primitive.material];
 const accessor=(id,components)=>{
  const a=j.accessors[id],v=j.bufferViews[a.bufferView],offset=bin+(v.byteOffset||0)+(a.byteOffset||0);
  const bytes=a.componentType===5123?2:4,stride=v.byteStride||components*bytes;
  const read=a.componentType===5126?'getFloat32':a.componentType===5125?'getUint32':'getUint16';
  if(![5126,5125,5123].includes(a.componentType))throw Error('Unsupported palm accessor');
  return Array.from({length:a.count},(_,i)=>Array.from({length:components},(_,k)=>d[read](offset+i*stride+k*bytes,true)));
 };
 const pos=accessor(primitive.attributes.POSITION,3),norm=accessor(primitive.attributes.NORMAL,3),uv=accessor(primitive.attributes.TEXCOORD_0,2);
 const indices=accessor(primitive.indices,1).flat(),minY=Math.min(...pos.map(p=>p[1])),maxY=Math.max(...pos.map(p=>p[1]));
 const base=pos.filter(p=>p[1]<minY+(maxY-minY)*.045);
 const bx=base.reduce((s,p)=>s+p[0],0)/base.length,bz=base.reduce((s,p)=>s+p[2],0)/base.length,h=maxY-minY;
 const vertices=new Float32Array(pos.flatMap((p,i)=>[(p[0]-bx)/h,(p[1]-minY)/h,(p[2]-bz)/h,...norm[i],...uv[i]]));
 const image=j.images[j.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source],view=j.bufferViews[image.bufferView];
 return {vertices,indices:new Uint16Array(indices),image:new Blob([new Uint8Array(buffer,bin+(view.byteOffset||0),view.byteLength)],{type:image.mimeType}),alpha:mat.alphaCutoff??.7};
}
const VERT=`
attribute vec3 aPos,aNormal;
attribute vec2 aUV;
uniform vec3 uEye,uRight,uUp,uForward,uOrigin;
uniform vec2 uDepth,uRotation;
uniform float uHeight,uAspect,uFocal;
varying mediump vec2 vUV;
varying mediump vec3 vNormal;
varying highp vec3 vWorld;
void main(){
 float c=uRotation.x,s=uRotation.y;
 vec3 q=vec3(c*aPos.x+s*aPos.z,aPos.y,-s*aPos.x+c*aPos.z);
 vWorld=uOrigin+q*uHeight;
 vNormal=vec3(c*aNormal.x+s*aNormal.z,aNormal.y,-s*aNormal.x+c*aNormal.z);
 vUV=aUV;
 vec3 d=vWorld-uEye;
 float z=dot(d,uForward);
 gl_Position=vec4(dot(d,uRight)*uFocal/uAspect,dot(d,uUp)*uFocal,z*uDepth.x+uDepth.y,z);
}`;
const FRAG=`
uniform sampler2D uMap;
uniform vec3 uEye;
uniform float uAlpha;
varying mediump vec2 vUV;
varying mediump vec3 vNormal;
varying highp vec3 vWorld;
void main(){
 vec4 tex=texture2D(uMap,vUV);
 if(tex.a<uAlpha)discard;
 vec3 n=normalize(vNormal),sun=normalize(vec3(-.48,.76,-.438));
 if(!gl_FrontFacing)n=-n;
 float light=.54+.53*max(dot(n,sun),0.);
 vec3 color=tex.rgb*light+vec3(.035,.045,.02)*max(-dot(n,sun),0.);
 float d=length((vWorld-uEye)*.001);
 gl_FragColor=vec4(mix(color,vec3(.87,.81,.68),1.-exp(-d*.26)),1.);
}`;
export function createEgyptPalmRenderer(gl,program,precision,instances){
 let data=null,model=null,failed=false;
 fetch(PALM_URL).then(r=>{if(!r.ok)throw Error('Palm asset not installed');return r.arrayBuffer()}).then(decodeEgyptPalm).then(async decoded=>{
  const bitmap=await createImageBitmap(decoded.image,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  data={...decoded,bitmap};
 }).catch(()=>{failed=true;});
 function init(){
  if(!data||failed)return;
  const p=program(VERT.replaceAll('highp',precision),'precision '+precision+' float;\n'+FRAG.replaceAll('highp',precision));
  const attrs=['aPos','aNormal','aUV'].map(n=>gl.getAttribLocation(p,n));
  const u=Object.fromEntries(['uEye','uRight','uUp','uForward','uOrigin','uDepth','uRotation','uHeight','uAspect','uFocal','uMap','uAlpha'].map(n=>[n,gl.getUniformLocation(p,n)]));
  const vertex=gl.createBuffer(),index=gl.createBuffer(),texture=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data.bitmap);
  const pot=x=>(x&(x-1))===0,mip=pot(data.bitmap.width)&&pot(data.bitmap.height);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  if(mip)gl.generateMipmap(gl.TEXTURE_2D);
  data.bitmap.close();model={p,attrs,u,vertex,index,texture,count:data.indices.length,alpha:data.alpha};data=null;
 }
 // Draw only the close models and return their IDs to suppress procedural
 // trunks AND crowns for precisely those instances.
 return (depth,camera,quality,visible)=>{
  const active=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);
  const old=gl.getParameter(gl.TEXTURE_BINDING_2D),oldIndex=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING),wasCull=gl.isEnabled(gl.CULL_FACE);
  const rendered=new Set();
  try{
   if(!model)init();if(!model)return rendered;
   const {p,attrs,u,vertex,index,texture,count,alpha}=model;
   gl.useProgram(p);gl.disable(gl.CULL_FACE);gl.bindTexture(gl.TEXTURE_2D,texture);gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
   attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===2?2:3,gl.FLOAT,false,32,i*12)});
   for(const [key,value] of [['uEye',camera.eye],['uRight',camera.right],['uUp',camera.up],['uForward',camera.forward]])gl.uniform3fv(u[key],value);
   gl.uniform2fv(u.uDepth,depth);gl.uniform1f(u.uAspect,camera.aspect);gl.uniform1f(u.uFocal,camera.focal);gl.uniform1i(u.uMap,0);gl.uniform1f(u.uAlpha,alpha);
   for(const item of instances){
    const {id,base,height,angle}=item,center=[base[0],base[1]+height*.5,base[2]];
    if(Math.hypot(...center.map((v,i)=>v-camera.eye[i]))>(quality<.8?420:800)||!visible(center,height*.7))continue;
    gl.uniform3fv(u.uOrigin,base);gl.uniform1f(u.uHeight,height);gl.uniform2fv(u.uRotation,[Math.cos(angle),Math.sin(angle)]);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);rendered.add(id);
   }
   attrs.forEach(a=>gl.disableVertexAttribArray(a));
  }catch(e){failed=true;model=null;console.warn('Egypt palm fallback',e);}
  finally{if(wasCull)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,oldIndex);gl.bindTexture(gl.TEXTURE_2D,old);gl.activeTexture(active);}
  return rendered;
 };
}
