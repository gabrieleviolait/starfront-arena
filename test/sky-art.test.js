import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SKY_ART_FILES,SKY_ART_SIZE,SKY_ART_STRENGTH,premultiplySkyArt,addSkyArt,getSkyArt} from '../public/sky-art.js';
test('sky overlays are the exact full-resolution RGBA PNGs from the ready pack',()=>{
 const hashes={deep:'584bb2c9be9d18680196a5312d4e4991f5691e41',nebula:'94528280b59a46a98a352f3d31a4a79953aaf520'};
 for(const [key,path] of Object.entries(SKY_ART_FILES)){
  const b=readFileSync(new URL('../public/'+path,import.meta.url));
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],SKY_ART_SIZE);
  assert.equal(b[24],8);assert.equal(b[25],6);
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),hashes[key]);
 }
});
test('transparent art emits no light and alpha is applied exactly once',()=>{
 const p=premultiplySkyArt(Uint8Array.from([255,150,20,0,200,100,50,128]));
 assert.deepEqual([...p],[0,0,0,0,100,50,25,128]);
 assert.deepEqual(addSkyArt([12,20,30],[0,0,0],[0,0,0]),[12,20,30]);
 assert.deepEqual(addSkyArt([0,0,0],[100,0,0],[0,100,0]).map(Math.round),[55,60,0]);
 assert.deepEqual(addSkyArt([240,240,240],[255,255,255],[255,255,255]),[255,255,255]);
 assert.ok(Object.values(SKY_ART_STRENGTH).every(v=>v>0&&v<1));assert.equal(getSkyArt(),null);
});
test('both maps share the art-enabled panorama and both rendering backends sample the same anchored layers',()=>{
 const s=readFileSync(new URL('../public/open-space-panorama.js',import.meta.url),'utf8'),r=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(s,/texture2D\(deepArt,deepUV\)/);assert.match(s,/texture2D\(nebulaArt,shellUV\)/);
 assert.match(s,/sample\(art.deep,d,deep\);sample\(art.nebula,shell,nebula\)/);
 assert.match(s,/gl.uniform1f\(u.artReady,artTextures\?1:0\)/);
 assert.match(r,/function drawCarrierSky[\s\S]*?openSpaceGL\(/);
 assert.match(r,/if\(map==='space'\)\{openSpaceGL/);
 assert.match(r,/openSpaceCanvas\(sky,/);
});
