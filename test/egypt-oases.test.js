import test from 'node:test';
import assert from 'node:assert/strict';
import {EGYPT_EXTENT,EGYPT_FLOOR,EGYPT_PALMS,EGYPT_SOLIDS,nile,nileHalf} from '../public/egypt-map.js';
import {EGYPT_OASES,egyptRemotePlants,egyptRemoteVegetation,egyptOasisGround,oasisRadius,egyptOasisClear} from '../public/egypt-oases.js';
import {egyptSceneFrag} from '../public/egypt-light.js';
test('four distant oases use the same irregular shore coordinates in both renderers',()=>{
 assert.equal(EGYPT_OASES.length,4);
 for(const o of EGYPT_OASES){assert.equal(oasisRadius(o,o.x,o.z),0);assert.ok(Math.max(Math.abs(o.x)-o.rx*1.9,Math.abs(o.z)-o.rz*1.9)>EGYPT_EXTENT);assert.equal(egyptOasisClear(o.x,o.z,10,10),false);}
 const ground=egyptOasisGround(EGYPT_FLOOR);assert.equal(ground.filter(f=>f.material===13).length,192);
 assert.ok(ground.every(f=>f.points.every(([x,y,z])=>Math.max(Math.abs(x),Math.abs(z))>EGYPT_EXTENT&&y===EGYPT_FLOOR)));
 assert.match(egyptSceneFrag,/float oasisRadius/);assert.match(egyptSceneFrag,/float oasisWater/);
});
test('remote palms populate both Nile banks and all oases without invisible obstacles',()=>{
 const a=egyptRemotePlants(EGYPT_FLOOR,nile,nileHalf);
 assert.deepEqual(a,egyptRemotePlants(EGYPT_FLOOR,nile,nileHalf));
 assert.equal(a.palms.filter(p=>p.kind==='nile').length,136);
 assert.equal(a.palms.filter(p=>p.kind==='oasis').length,64);
 assert.ok(a.shrubs.length>=200);
 for(const p of a.palms.filter(p=>p.kind==='nile')){assert.ok(Math.abs(p.z)>2300);assert.ok(Math.abs(p.x-nile(p.z))>=nileHalf(p.z)+42-1e-8);}
 assert.ok(a.palms.filter(p=>p.kind==='oasis').every(p=>EGYPT_OASES.some(o=>oasisRadius(o,p.x,p.z)>1.1&&oasisRadius(o,p.x,p.z)<1.6)));
 const faces=egyptRemoteVegetation(EGYPT_FLOOR,nile,nileHalf);assert.ok(faces.length<16000);
 assert.ok(faces.every(f=>f.points.every(p=>p.every(Number.isFinite)&&Math.max(Math.abs(p[0]),Math.abs(p[2]))>EGYPT_EXTENT)));
 assert.equal(EGYPT_SOLIDS.filter(s=>s.style==='palm').length,EGYPT_PALMS.length);
 assert.ok(EGYPT_PALMS.length>=10&&EGYPT_PALMS.length<=13);
});
