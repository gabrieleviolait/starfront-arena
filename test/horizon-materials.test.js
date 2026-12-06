import test from 'node:test';
import assert from 'node:assert/strict';
import {WATER_TILE_SIZE,CLOUD_TILE_SIZE,waterTileSample,cloudTileSample,waterTile,cloudTile,createHorizonTexture,HORIZON_WATER_GLSL,HORIZON_CLOUD_GLSL} from '../public/horizon-materials.js';
import {ARCTIC_SURFACE_GLSL,arcticSkyFragment} from '../public/arctic-scene.js';
import {sceneFrag,skyFrag} from '../public/jungle-light.js';
test('original water and cloud tiles are deterministic, periodic and power-of-two',()=>{
 for(const [sample,make,size] of [[waterTileSample,waterTile,WATER_TILE_SIZE],[cloudTileSample,cloudTile,CLOUD_TILE_SIZE]]){
  assert.equal(size&(size-1),0);
  const bytes=make();assert.ok(bytes instanceof Uint8Array);assert.equal(bytes.length,size*size*4);assert.equal(make(),bytes);
  for(const [u,v] of [[.23,.69],[-.17,.91],[1.24,-.56],[0,0],[.99999,.123]]){
   const a=sample(u,v),b=sample(u+1,v-1);
   assert.ok(a.every(Number.isFinite));
   assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-8));
  }
  for(let i=0;i<3;i++){const channel=bytes.filter((_,k)=>k%4===i);assert.ok(Math.max(...channel)-Math.min(...channel)>30);}
 }
});
test('both map shaders retain their previous water and use the same new detail functions',()=>{
 assert.ok(ARCTIC_SURFACE_GLSL.includes(HORIZON_WATER_GLSL));assert.ok(sceneFrag.includes(HORIZON_WATER_GLSL));
 assert.ok(arcticSkyFragment('highp').includes(HORIZON_CLOUD_GLSL));assert.ok(skyFrag.includes(HORIZON_CLOUD_GLSL));
 assert.match(sceneFrag,/fallingWater/);assert.match(ARCTIC_SURFACE_GLSL,/coastal/);
 assert.match(HORIZON_WATER_GLSL,/a\.ba/);assert.match(HORIZON_CLOUD_GLSL,/ray\.y<0\./);
});
test('texture upload restores the active unit binding and builds mipmaps',()=>{
 const calls=[],prior={name:'previous'},texture={name:'new'};
 const gl={ACTIVE_TEXTURE:1,TEXTURE_BINDING_2D:2,TEXTURE_2D:3,RGBA:4,UNSIGNED_BYTE:5,TEXTURE_WRAP_S:6,TEXTURE_WRAP_T:7,REPEAT:8,TEXTURE_MIN_FILTER:9,LINEAR_MIPMAP_LINEAR:10,TEXTURE_MAG_FILTER:11,LINEAR:12,
 getParameter(p){return p===1?42:prior},createTexture(){return texture},bindTexture(...args){calls.push(['bind',...args])},
 texImage2D(...args){calls.push(['upload',...args])},texParameteri(...args){calls.push(['param',...args])},
 generateMipmap(...args){calls.push(['mip',...args])},activeTexture(...args){calls.push(['active',...args])}};
 assert.equal(createHorizonTexture(gl,'water'),texture);assert.equal(calls.find(x=>x[0]==='upload').at(-1),waterTile());
 assert.ok(calls.some(x=>x[0]==='mip'));assert.deepEqual(calls.slice(-2),[['bind',3,prior],['active',42]]);
});
