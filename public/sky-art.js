import {loadPreferredImage} from './asset-formats.js?v=1';
// Experimental user-supplied sky overlays. Both maps share these immutable
// angular textures; no camera-facing quads, object spawning or simulation state.
export const SKY_ART_STRENGTH=Object.freeze({deep:.55,nebula:.60});
export const SKY_ART_SIZE=Object.freeze([2048,1024]);
export const SKY_ART_FILES=Object.freeze({
 deep:'assets/scenic/space/deep-sky-overlay.png',
 nebula:'assets/scenic/space/nebula-shell-overlay.png'
});
// Convert straight-alpha art once, so bilinear interpolation mixes emitted
// light rather than interpolating transparent RGB and multiplying alpha twice.
export function premultiplySkyArt(data){
 const out=new Uint8Array(data.length);
 for(let i=0;i<data.length;i+=4){
  const alpha=data[i+3]/255;
  for(let k=0;k<3;k++)out[i+k]=Math.round(data[i+k]*alpha);
  out[i+3]=data[i+3];
 }
 return out;
}
export function addSkyArt(base,deep,nebula){
 for(let k=0;k<3;k++)base[k]=Math.min(255,base[k]+deep[k]*SKY_ART_STRENGTH.deep+nebula[k]*SKY_ART_STRENGTH.nebula);
 return base;
}
let started=false,art=null,pending=null;
function decode(name){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>{
   try{
    if(image.naturalWidth!==SKY_ART_SIZE[0]||image.naturalHeight!==SKY_ART_SIZE[1])throw Error('Unexpected sky art size');
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('No image decoder');
    ctx.drawImage(image,0,0);
    resolve({width:canvas.width,height:canvas.height,data:premultiplySkyArt(ctx.getImageData(0,0,canvas.width,canvas.height).data)});
   }catch(error){reject(error);}
  };
  image.onerror=()=>reject(Error('Could not load '+name));
  loadPreferredImage(image,new URL(SKY_ART_FILES[name],import.meta.url));
 });
}
// Start once in the browser, then publish both layers atomically. Missing or
// invalid assets leave the original procedural panorama intact. The query
// flag is for immediate A/B visual comparison, not a graphics-quality LOD.
export function getSkyArt(){
 if(!started&&typeof Image!=='undefined'&&typeof document!=='undefined'){
  started=true;
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('skyart')==='off')return null;
  pending=Promise.all([decode('deep'),decode('nebula')]).then(([deep,nebula])=>{art={deep,nebula};return art;}).catch(error=>{console.warn('Optional sky art unavailable:',error);return null;});
 }
 return art;
}

export function preloadSkyArt(){getSkyArt();return pending??Promise.resolve(art);}
