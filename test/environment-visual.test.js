import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityScene,CITY_SURFACE_GLSL} from '../public/city-scene.js';
import {arcticScene,arcticVertices,ARCTIC_SURFACE_GLSL} from '../public/arctic-scene.js';
import {buildScene} from '../public/jungle-scene.js';
import {sceneFrag} from '../public/jungle-light.js';

test('city has finite oriented metal, painted asphalt and flush detailing',()=>{
 const faces=createCityScene();
 assert.ok(faces.some(f=>f.mode===2.2)&&faces.some(f=>f.mode===2.4));
 assert.ok(faces.some(f=>f.detail&&f.center[1]<-63.9));
 assert.ok(faces.length<18000);
 for(const f of faces)assert.ok([...f.points.flat(),...f.normal,...f.color].every(Number.isFinite));
 assert.match(CITY_SURFACE_GLSL,/roadNoise/);
});
test('fjord bridge retains finite batched geometry and its own material',()=>{
 const data=arcticVertices(arcticScene().bridge);
 assert.ok(data.length>10000&&data.length%27===0&&data.every(Number.isFinite));
 assert.match(ARCTIC_SURFACE_GLSL,/kind==25/);
});
test('jungle high and low scene meshes are finite and bounded',()=>{
 const batches=buildScene(true),low=buildScene(false);
 assert.ok(batches.some(b=>b.detail));
 let total=0;
 for(const b of batches){
  assert.ok(b.vertices.length%30===0&&b.vertices.every(Number.isFinite));
  total+=b.vertices.length/10;
 }
 assert.ok(total<2500000);
 assert.ok(low.length>0&&low.length<120000);
 assert.ok(low.every(f=>f.points.flat().every(Number.isFinite)));
 assert.match(sceneFrag,/lowHaze/);
});
