// Pinned Tevy CC0 source assets. Local copies are preferred; downloaded
// versions supplied by the project owner are validated against SHA-256.
export const TREE_ASSETS={
 pine:[
  ['snowy-pine-v1-lod0.glb','2203f09ee2979f907f12f6f9d7bd4679b3cd56ec5f2506732f532bf55b2319c3',31706],
  ['snowy-pine-v1-lod1.glb','7405b5cd96708219d19e1f847e47a11d865ebf3ffb6407258fbc45ed9aac1cab',8280],
  ['snowy-pine-v1-lod2.glb','26056200e9bf4fde01dcf15926293cf90729b950a71208f1c167875e988fc660',1402]],
 spruce:[
  ['snowy-spruce-v1-lod0.glb','924cb402e0efa5b0bb4cde841ee86b650e31a68a68c71464a153f2b15d7e4be7',36902],
  ['snowy-spruce-v1-lod1.glb','b02867de30578bd8968fe9ecb25ed46f3d08e51592615d6273cce4b04c518931',7957],
  ['snowy-spruce-v1-lod2.glb',null,1223]]
};
export const treeURL=(species,lod)=>'https://tevy.dev/models/snowy-'+species+'/v1/lod'+lod+'.glb';
export const ROCK_ASSETS=['color','normal'].map(name=>({name,file:'granite-'+name+'-1k.ktx2',url:'https://tevy.dev/materials/granite-rock/v1/'+name+'-1k.ktx2'}));
export async function fetchAsset(file,url,sha=null){
 for(const source of [new URL('./assets/arctic/'+file,import.meta.url).href,url]){
  try{
   const response=await fetch(source,{cache:'force-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.arrayBuffer(),magic=new Uint8Array(data,0,Math.min(4,data.byteLength));
   if(file.endsWith('.glb')&&String.fromCharCode(...magic)!=='glTF')throw Error('Not GLB');
   if(file.endsWith('.ktx2')&&(magic[0]!==171||magic[1]!==75||magic[2]!==84))throw Error('Not KTX2');
   if(sha&&globalThis.crypto?.subtle){
    const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');
    if(actual!==sha)throw Error('SHA-256 mismatch: '+file);
   }
   return data;
  }catch(e){if(source===url)throw e;}
 }
}
let decoders;
export function getArcticDecoders(){
 return decoders??=Promise.all([
  import('https://esm.sh/three@0.180.0'),
  import('https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js'),
  import('https://esm.sh/three@0.180.0/examples/jsm/loaders/KTX2Loader.js'),
  import('https://esm.sh/three@0.180.0/examples/jsm/libs/meshopt_decoder.module.js')
 ]).then(([THREE,{GLTFLoader},{KTX2Loader},{MeshoptDecoder}])=>{
  // Deliberately request RGBA8 from Basis: our custom renderer is WebGL1.
  const ktx=new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/basis/').setWorkerLimit(2).detectSupport({extensions:{has:()=>false}});
  const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  return {THREE,ktx,loader};
 });
}
export async function readTree(species,lod){
 const [file,sha]=TREE_ASSETS[species][lod];
 const [{THREE,loader},data]=await Promise.all([getArcticDecoders(),fetchAsset(file,treeURL(species,lod),sha)]);
 const {scene}=await loader.parseAsync(data,'');
 scene.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(scene),center=bounds.getCenter(new THREE.Vector3()),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<.01)throw Error('Invalid tree bounds');
 const parts=[],v=new THREE.Vector3(),n=new THREE.Vector3();
 scene.traverse(obj=>{
  if(!obj.isMesh)return;
  const g=obj.geometry,mat=obj.material,a=g.attributes,idx=g.index;
  if(!a.position||!a.normal||!a.uv||Array.isArray(mat))return;
  const normalMatrix=new THREE.Matrix3().getNormalMatrix(obj.matrixWorld),count=idx?idx.count:a.position.count;
  const vertices=new Float32Array(count*13);
  for(let i=0;i<count;i++){
   const k=idx?idx.getX(i):i;
   v.fromBufferAttribute(a.position,k).applyMatrix4(obj.matrixWorld);
   n.fromBufferAttribute(a.normal,k).applyMatrix3(normalMatrix).normalize();
   const c=a.color,w=a._wind;
   vertices.set([(v.x-center.x)/height,(v.y-bounds.min.y)/height,(v.z-center.z)/height,n.x,n.y,n.z,a.uv.getX(k),a.uv.getY(k),c?c.getX(k):1,c?c.getY(k):1,c?c.getZ(k):1,w?w.getX(k):Math.max(0,(v.y-bounds.min.y)/height),w?w.getY(k):0],i*13);
  }
  parts.push({vertices,map:mat.map,alpha:mat.alphaTest||0,color:[mat.color.r,mat.color.g,mat.color.b]});
 });
 if(!parts.length)throw Error('Empty tree model');
 return {parts,width:Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z)/height};
}
export function uploadRGBA(gl,texture,maxSize=1024,repeat=false){
 const mipmaps=texture?.mipmaps||[];
 const levels=mipmaps.length?mipmaps:[texture?.image];
 const mip=levels.find(m=>m?.data&&Math.max(m.width,m.height)<=maxSize)||levels[levels.length-1];
 if(!mip?.data||mip.data.length!==mip.width*mip.height*4)throw Error('Expected RGBA8 KTX2 mip');
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,mip.width,mip.height,0,gl.RGBA,gl.UNSIGNED_BYTE,mip.data);
 const pot=v=>(v&(v-1))===0,canMip=pot(mip.width)&&pot(mip.height);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat&&canMip?gl.REPEAT:gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat&&canMip?gl.REPEAT:gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,canMip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 if(canMip)gl.generateMipmap(gl.TEXTURE_2D);
 const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
 if(canMip&&anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 return tex;
}
export async function readRock(){
 const {ktx}=await getArcticDecoders();
 return Promise.all(ROCK_ASSETS.map(async a=>{
  const data=await fetchAsset(a.file,a.url);
  // KTX2Loader.parse accepts the binary container with callbacks.
  return new Promise((resolve,reject)=>ktx.parse(data,resolve,reject));
 }));
}
