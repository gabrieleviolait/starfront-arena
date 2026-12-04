// Only public, same-origin immutable-in-content media paths. No HTML, JS,
// user state, endpoints, cross-origin requests, range fragments or authorization headers.
export const PUBLIC_CACHE='starfront-public-media-v1',CACHE_PREFIX='starfront-public-media-',MAX_ENTRIES=80;
export function isPublicAsset(request,origin){
 const u=new URL(request.url),h=request.headers;
 return request.method==='GET'&&u.origin===origin&&!u.search&&!u.hash&&
  /^\/assets\/[a-zA-Z0-9_./-]+\.(?:webp|png|jpe?g|glb|mp3|ogg|wav|woff2)$/i.test(u.pathname)&&
  !h.has('range')&&!h.has('authorization')&&request.cache!=='no-store';
}
export function cacheableAsset(response,url){
 const h=response.headers,type=h.get('content-type')||'',cc=h.get('cache-control')||'',vary=h.get('vary')||'';
 return response.status===200&&!response.redirected&&response.type!=='opaque'&&
  (!response.url||response.url===url)&&!/(?:private|no-store)/i.test(cc)&&!/(?:cookie|authorization|\*)/i.test(vary)&&
  /^(?:image\/|audio\/|font\/|model\/|application\/(?:octet-stream|ogg|font-woff2))/i.test(type);
}
export function revalidationHeaders(request,cached){
 const headers=new Headers(request.headers);
 if(cached){
  const etag=cached.headers.get('etag'),modified=cached.headers.get('last-modified');
  if(etag)headers.set('If-None-Match',etag);
  if(modified)headers.set('If-Modified-Since',modified);
 }
 return headers;
}
