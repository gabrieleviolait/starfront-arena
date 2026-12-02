import test from 'node:test';
import assert from 'node:assert/strict';
import {galaxyColor,galaxyTexture,CARRIER_CELESTIAL,CARRIER_SUN} from '../public/galactic-sky.js';
import {CARGO_WINGS} from '../public/carrier-cargo.js';
import {containerMesh,CARGO_SCENES} from '../public/carrier-cargo-scene.js';
test('galaxy panorama is deterministic, bounded and has a visible galactic plane',()=>{
 const a=galaxyTexture();assert.equal(a.data.length,512*256*4);assert.equal(galaxyTexture(),a);
 const color=galaxyColor(.58,.51*.815,.86*.815);assert.deepEqual(color,galaxyColor(.58,.51*.815,.86*.815));
 assert.ok(color.every(v=>Number.isFinite(v)&&v>=0&&v<=255));
 assert.ok(Math.max(...color)>Math.max(...galaxyColor(0,.86,-.51))+15);
});
test('all detailed cargo meshes remain inside original container collision bounds',()=>{
 for(const wing of CARGO_WINGS)for(const box of wing.containers){
  const faces=containerMesh(box);assert.ok(faces.length>100);
  for(const face of faces){
   assert.ok(face.normal.every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(...face.normal)-1)<1e-8);
   for(const p of face.points)for(let k=0;k<3;k++)assert.ok(p[k]>=box.min[k]-1e-8&&p[k]<=box.max[k]+1e-8);
  }
 }
 assert.equal(CARGO_SCENES.length,2);
});

test('all six textured planets and sun are outside the carrier and above the dome horizon',()=>{assert.equal(CARRIER_CELESTIAL.length,6);for(const p of CARRIER_CELESTIAL){assert.ok(p.pos[1]>500);assert.ok(Math.hypot(...p.pos)-p.radius*2.2>1100);}assert.ok(CARRIER_SUN[1]>500);});
