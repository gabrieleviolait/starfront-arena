import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {ASSET_VARIANTS} from '../public/asset-variants.js';
import {optimizedAssetURL,loadPreferredImage,preferredAudioURL,decodePreferredAudio} from '../public/asset-formats.js';
const image='https://example.test/assets/planets/earth.jpg',audio='https://example.test/assets/audio/track.mp3',variants={'assets/planets/earth.jpg':'assets/planets/earth.webp','assets/audio/track.mp3':'assets/audio/track.opus.ogg'};
test('only mapped variants are loaded; image failure restores original',()=>{
 assert.equal(optimizedAssetURL(image,variants),'https://example.test/assets/planets/earth.webp');
 assert.equal(optimizedAssetURL(audio,{}),audio);
 let errors=0;const img={onerror:()=>errors++};
 loadPreferredImage(img,image,variants);assert.match(img.src,/earth.webp$/);img.onerror();assert.equal(img.src,image);img.onerror();assert.equal(errors,1);
});
test('Opus requires reported browser support and decode errors retry original',async()=>{
 const media={canPlayType:()=> 'probably'};
 assert.equal(preferredAudioURL(audio,media,variants),'https://example.test/assets/audio/track.opus.ogg');
 assert.equal(preferredAudioURL(audio,{canPlayType:()=>''},variants),audio);
 const calls=[];const decoded={duration:1};const ac={decodeAudioData:async bytes=>{if(bytes===1)throw Error('bad');return decoded;}};
 const request=async url=>{calls.push(url.href);return {ok:true,arrayBuffer:async()=>calls.length}};
 assert.equal(await decodePreferredAudio(ac,audio,request,media,variants),decoded);assert.deepEqual(calls,['https://example.test/assets/audio/track.opus.ogg',audio]);
});
test('all generated alternatives exist, are smaller and have valid container magic',()=>{
 for(const [source,preferred] of Object.entries(ASSET_VARIANTS)){
  const a=new URL('../public/'+source,import.meta.url),b=new URL('../public/'+preferred,import.meta.url),data=readFileSync(b);
  assert.ok(statSync(b).size<statSync(a).size);
  if(preferred.endsWith('.webp')){assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');}
  else {assert.ok(preferred.endsWith('.opus.ogg'));assert.equal(data.toString('ascii',0,4),'OggS');assert.ok(data.includes(Buffer.from('OpusHead')));}
 }
});
