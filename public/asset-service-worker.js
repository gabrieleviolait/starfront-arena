import {PUBLIC_CACHE,CACHE_PREFIX,MAX_ENTRIES,isPublicAsset,cacheableAsset,revalidationHeaders} from './public-cache-policy.js?v=1';
self.addEventListener('install',()=>{});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(CACHE_PREFIX)&&key!==PUBLIC_CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
// Network validation avoids keeping stale meshes after a Pages deployment.
// Cache Storage retains bytes across visits; validators avoid re-downloading
// unchanged files. Range requests stay on native HTTP streaming.
async function assetResponse(event){
 const req=event.request;
 // A/B flag works even if a Service Worker was installed on an earlier visit.
 if(event.clientId){try{const client=await self.clients.get(event.clientId);if(client&&new URL(client.url).searchParams.get('assetcache')==='off')return fetch(req);}catch{}}
 let cache,cached;
 try{cache=await caches.open(PUBLIC_CACHE);cached=await cache.match(req.url);}catch{}
 let response;
 try{
  response=await fetch(new Request(req,{headers:revalidationHeaders(req,cached),cache:'no-cache'}));
 }catch(error){if(cached)return cached;throw error;}
 if(response.status===304&&cached)return cached;
 // Never substitute stale bytes for an HTTP error or a changed/deleted asset.
 if(cache&&cacheableAsset(response,req.url)){
  const copy=response.clone();
  event.waitUntil((async()=>{
   try{await cache.put(req.url,copy);const keys=await cache.keys();
    for(const key of keys.slice(0,Math.max(0,keys.length-MAX_ENTRIES)))await cache.delete(key);
   }catch{/* Quota, disabled storage or deletion: ordinary HTTP still works. */}
  })());
 }else if(cache&&cached){
  event.waitUntil(cache.delete(req.url).catch(()=>{}));
 }
 return response;
}
self.addEventListener('fetch',event=>{
 if(isPublicAsset(event.request,self.location.origin))event.respondWith(assetResponse(event));
});
