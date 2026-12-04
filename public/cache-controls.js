// No stored settings, identifiers or telemetry. Clearing removes only this
// game's Cache Storage entries; ordinary browser HTTP cache is browser-owned.
export async function registerPublicAssets(){
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return false;
 if(new URLSearchParams(location.search).get('assetcache')==='off')return false;
 try{await navigator.serviceWorker.register(new URL('./asset-service-worker.js',import.meta.url),{type:'module',updateViaCache:'none'});return true;}
 catch{return false;}
}
export async function clearPublicAssets(){
 if(!('caches' in window))return;
 for(const key of await caches.keys())if(key.startsWith('starfront-public-media-'))await caches.delete(key);
}
if(typeof document!=='undefined'){
 for(const button of document.querySelectorAll('[data-clear-public-cache]'))button.addEventListener('click',async()=>{
  const status=document.getElementById('public-cache-status');
  const en=document.documentElement.lang==='en';
  try{await clearPublicAssets();status.textContent=en?'Public asset cache cleared. It will refill when needed.':'Cache degli asset cancellata. Verrà ricreata quando necessario.';}
  catch{status.textContent=en?'Unable to clear the cache. Use browser site settings.':'Impossibile cancellare la cache. Usa le impostazioni del browser.';}
 });
}
