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

test('hangar missile render dependencies resolve to one fresh revision and revalidate',async()=>{
 const {readFileSync}=await import('node:fs');
 const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
 const html=read('index.html'),bootstrap=read('bootstrap.js'),game=read('game.js'),headers=read('_headers').replace(/\r/g,'');
 const imports=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
 const revision=html.match(/src="bootstrap\.js\?v=([^"]+)"/)[1];
 assert.ok(bootstrap.includes('./game.js?v='+revision));
 const files=['render.js','missile-racks.js','missile-visual.js','missile-mounts.js','ship-liveries.js','shield-electric.js'];
 const sources=['game.js','render.js','missile-racks.js','missile-visual.js','sim.js','shield-electric.js','ship-materials.js'];
 for(const file of files){
  const key='./'+file,target=imports[key];
  assert.ok(target?.startsWith(key+'?v='),file);
  for(const source of sources)for(const match of read(source).matchAll(/from ['"](\.\/[^'"]+)['"]/g)){
   const spec=match[1];if(spec.split('?')[0]===key)assert.equal(imports[spec]??spec,target,source+' -> '+file);
  }
  assert.ok(headers.includes('/'+file+'\n  Cache-Control: no-cache'),file);
  assert.equal(isPublicAsset(r('/'+file),origin),false,file);
  assert.equal(isPublicAsset(r('/'+file+'?v='+revision),origin),false,file);
 }
 assert.equal(imports['./render.js'],'./render.js?v='+revision);
 assert.ok(game.includes(imports['./render.js']));
});
