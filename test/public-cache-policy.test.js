import test from 'node:test';
import assert from 'node:assert/strict';
import {isPublicAsset,cacheableAsset,revalidationHeaders} from '../public/public-cache-policy.js';
const origin='https://starfront.example',r=(path,init)=>new Request(new URL(path,origin),init);
test('persistent cache accepts only public media and excludes streaming and private traffic',()=>{
 for(const path of ['/assets/planets/earth.webp','/assets/audio/song.opus.ogg','/assets/cc0/ship.glb'])assert.ok(isPublicAsset(r(path),origin));
 for(const path of ['/','/game.js','/socket','/health','/assets/a.png?user=x','https://other.example/assets/a.png'])assert.equal(isPublicAsset(r(path),origin),false);
 for(const init of [{method:'POST'},{headers:{range:'bytes=0-100'}},{headers:{authorization:'Bearer x'}},{cache:'no-store'}])assert.equal(isPublicAsset(r('/assets/a.png',init),origin),false);
});
test('cache validates media response and retains HTTP validators',()=>{
 const response=new Response('bytes',{headers:{'content-type':'image/webp','etag':'"mesh-v1"','last-modified':'Fri, 04 Dec 2026 10:00:00 GMT'}});
 assert.ok(cacheableAsset(response,origin+'/assets/a.webp'));
 const headers=revalidationHeaders(r('/assets/a.webp'),response);
 assert.equal(headers.get('if-none-match'),'"mesh-v1"');assert.ok(headers.has('if-modified-since'));
 for(const headers of [{'content-type':'text/html'},{'content-type':'image/png','cache-control':'private'},{'content-type':'image/png','vary':'Cookie'}])assert.equal(cacheableAsset(new Response('x',{headers}),origin+'/assets/a.webp'),false);
 assert.equal(cacheableAsset(new Response('error',{status:404,headers:{'content-type':'image/png'}}),origin+'/assets/a.webp'),false);
});
