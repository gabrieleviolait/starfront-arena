import {ASSET_VARIANTS} from './asset-variants.js?v=overdrive1';
// The manifest contains only smaller, verified alternatives; originals remain
// available for older browsers or a failed decode. No double download on success.
export function optimizedAssetURL(original,variants=ASSET_VARIANTS){
 const url=new URL(original,import.meta.url),marker='/assets/',index=url.pathname.lastIndexOf(marker);
 if(index<0)return url.href;
 const path='assets/'+url.pathname.slice(index+marker.length);
 const entry=variants[path];
 if(!entry)return url.href;
 return new URL(entry.split('/').at(-1),url).href;
}
export function loadPreferredImage(image,original,variants=ASSET_VARIANTS){
 const fallback=new URL(original,import.meta.url).href,preferred=optimizedAssetURL(fallback,variants);
 if(preferred!==fallback){
  const onerror=image.onerror;
  image.onerror=function(){
   image.onerror=onerror;image.src=fallback;
  };
 }
 image.src=preferred;
}
export function preferredAudioURL(original,media,variants=ASSET_VARIANTS){
 const fallback=new URL(original,import.meta.url).href;
 return media?.canPlayType?.('audio/ogg; codecs="opus"')?optimizedAssetURL(fallback,variants):fallback;
}
export async function decodePreferredAudio(ac,original,request=fetch,media=typeof document==='undefined'?null:document.createElement?.('audio'),variants=ASSET_VARIANTS){
 const fallback=new URL(original,import.meta.url).href,preferred=preferredAudioURL(fallback,media,variants);
 for(const url of new Set([preferred,fallback])){
  try{
   const r=await request(new URL(url));if(!r.ok)throw Error('Audio unavailable');
   return await ac.decodeAudioData(await r.arrayBuffer());
  }catch(error){if(url===fallback)throw error;}
 }
}
