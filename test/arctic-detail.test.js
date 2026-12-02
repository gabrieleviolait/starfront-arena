import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCTIC_STRUCTURES,ICE_FLOES,arcticCoast} from '../public/arctic-map.js';
import {arcticSolidFaces,arcticScene,arcticVertices,ARCTIC_SURFACE_GLSL} from '../public/arctic-scene.js';
import {mountainProfile,coastFoam} from '../public/arctic-detail.js';
test('recessed ice details stay within physical planes and retain all exposed edges',()=>{
 for(const s of [...ARCTIC_STRUCTURES.filter(s=>s.material==='glacier'),...ICE_FLOES.map(f=>f.shape)]){
  const high=arcticSolidFaces(s),low=arcticSolidFaces(s,false);
  assert.ok(high.length>=low.length);
  const pts=high.flatMap(f=>f.points);
  for(const p of pts)for(const {n,d} of s.planes)assert.ok(n.reduce((a,v,i)=>a+v*p[i],0)<=d+1e-6);
  for(const p of low.flatMap(f=>f.points))assert.ok(pts.some(q=>q.every((v,i)=>v===p[i])));
  assert.ok(arcticVertices(high).every(Number.isFinite));
 }
});
test('arctic visual meshes are cached and detail budgets are bounded',()=>{
 const s=arcticScene();assert.strictEqual(s,arcticScene());
 assert.ok(s.ice.length>s.iceCoarse.length);
 for(const f of s.floes)assert.ok(f.faces.length>f.coarse.length);
 for(const name of ['ice','iceCoarse','forest','horizon'])assert.ok(arcticVertices(s[name]).length/27<150000,name);
 for(let i=0;i<90;i++)assert.ok(mountainProfile(i*.1,.6)>.5&&mountainProfile(i*.1,.6)<1.1);
});
test('shore foam stays near the water side and shaders contain independent ice and water materials',()=>{
 for(const side of [-1,1]){
  const z=100,x=arcticCoast(z,side);
  assert.equal(coastFoam(x+side*5,z,1,arcticCoast),0);
  assert.equal(coastFoam(x-side*35,z,1,arcticCoast),0);
  assert.ok(coastFoam(x-side*8,z,1,arcticCoast)>=0);
 }
 assert.match(ARCTIC_SURFACE_GLSL,/reflect\(-view,wave\)/);
 assert.match(ARCTIC_SURFACE_GLSL,/crossCrack/);
});
