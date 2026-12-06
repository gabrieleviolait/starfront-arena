import test from 'node:test';
import assert from 'node:assert/strict';
import {EGYPT_FLOOR,EGYPT_EXTENT,EGYPT_SOLIDS,EGYPT_PALMS} from '../public/egypt-map.js';
import {egyptFeatureRelief,egyptFeaturePanels} from '../public/horizon-art.js';
import {egyptDryFootprint} from '../public/egypt-dry-banks.js';
import {egyptOasisClear} from '../public/egypt-oases.js';
import {egyptSceneFrag} from '../public/egypt-light.js';
import {buildEgyptScene} from '../public/egypt-scene.js';
import {mapFlightClear} from '../public/maps.js';
test('each photographic feature edge has permanent opaque 3D foreground relief',()=>{
 const relief=egyptFeatureRelief(EGYPT_FLOOR);
 assert.deepEqual(relief,egyptFeatureRelief(EGYPT_FLOOR));
 assert.equal(new Set(relief.placements.map(p=>p.kind+':'+p.index+':'+p.side)).size,16);
 assert.ok(relief.faces.length>3000&&relief.faces.length<6000);
 for(const p of relief.placements){
  const panel=egyptFeaturePanels(p.kind,p.kind==='cliff'?354:185,50)[p.index];
  assert.ok(p.rad<panel.radius&&p.rad>EGYPT_EXTENT);
 }
 for(const f of relief.faces){assert.ok(egyptDryFootprint(f.points,15));assert.ok(f.points.every(p=>p.every(Number.isFinite)&&Math.max(Math.abs(p[0]),Math.abs(p[2]))>EGYPT_EXTENT));}
 const scene=buildEgyptScene(false);
 assert.ok(scene.some(f=>f.material===15)&&scene.some(f=>f.material===16)&&scene.some(f=>f.material===17));
});
test('alien guardian has real convex geometry and a clear original underpass',()=>{
 const guardian=EGYPT_SOLIDS.filter(s=>s.style.startsWith('guardian'));
 assert.equal(guardian.length,18);
 for(const s of guardian)for(const f of s.faces)for(const p of f.points){
  assert.ok(p.every(Number.isFinite));assert.ok(s.planes.every(q=>q[0]*p[0]+q[1]*p[1]+q[2]*p[2]<=q[3]+1e-7));
 }
 assert.ok(mapFlightClear('egypt',[-160,EGYPT_FLOOR+15,830],[-160,EGYPT_FLOOR+15,1250],4.5));
 assert.equal(EGYPT_PALMS.length,71);
 assert.match(egyptSceneFrag,/material>14\.5/);
});
