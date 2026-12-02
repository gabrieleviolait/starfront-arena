import test from 'node:test';
import assert from 'node:assert/strict';
import {asteroidGeometry,asteroidLOD} from '../public/asteroid-geometry.js';
import {PLANET_TEXTURES,textureDimensions} from '../public/planet-textures.js';
import {PLANET_VISUALS,planetAngle,planetLOD,PLANET_KIND} from '../public/planet-materials.js';
import {CELESTIAL} from '../public/space-scene.js';
import {readFileSync} from 'node:fs';
test('all twelve rock families are deterministic, bounded, and have valid normals',()=>{
 for(let i=0;i<12;i++){
  const opts={seed:2003+i*173,family:i%6,lod:2},a=asteroidGeometry(opts);
  assert.equal(a.length,1280*27);assert.deepEqual(a,asteroidGeometry(opts));
  assert.ok(a.every(Number.isFinite));
  for(let k=0;k<a.length;k+=9){assert.ok(Math.hypot(...a.slice(k,k+3))<=1.00001);assert.ok(Math.abs(Math.hypot(...a.slice(k+3,k+6))-1)<1e-6);}
 }
 assert.equal(asteroidLOD(100),3);assert.equal(asteroidLOD(100,.6),1);
});
test('local planet texture assets are actual image files, with documented attribution',()=>{
 for(const name of Object.values(PLANET_TEXTURES)){
  const b=readFileSync(new URL('../public/assets/planets/'+name,import.meta.url));assert.ok(b.length>1000);
  assert.ok(name.endsWith('.png')?b[0]===137&&b[1]===80:b[0]===255&&b[1]===216);
 }
 assert.deepEqual(textureDimensions(4096,2048,1024),[1024,512]);
 assert.deepEqual(textureDimensions(2048,1024),[2048,1024]);
 assert.match(readFileSync(new URL('../public/assets/planets/CREDITS.md',import.meta.url),'utf8'),/CC BY 4.0/);
 for(const p of CELESTIAL){assert.ok(PLANET_VISUALS[p.name]);assert.ok(planetAngle(p.name,10000)>=0&&planetAngle(p.name,10000)<1);}
 assert.equal(planetLOD(150),2);assert.equal(planetLOD(150,.5),0);
 assert.equal(new Set(Object.values(PLANET_KIND)).size,4);
});

import {spaceStarField,STAR_COUNT} from '../public/space-atmosphere.js';
test('starfield is deterministic and LOD hysteresis avoids threshold oscillation',()=>{const v=spaceStarField();assert.equal(v.length,STAR_COUNT*5);assert.deepEqual(v,spaceStarField());assert.ok(v.every(Number.isFinite));for(let i=0;i<v.length;i+=5)assert.ok(Math.abs(Math.hypot(...v.slice(i,i+3))-3000)<1e-6);assert.equal(asteroidLOD(33,1,1),1);assert.equal(asteroidLOD(37,1,1),2);assert.equal(asteroidLOD(30,1,2),2);assert.equal(asteroidLOD(25,1,2),1);});

import {createCanvasAsteroidCache} from '../public/asteroid-geometry.js';
test('all LODs preserve exact shared positions and conservative extents',()=>{
 for(let family=0;family<6;family++){
  const seed=2003+family*173,high=asteroidGeometry({seed,family,lod:3});
  const positions=new Set();
  for(let i=0;i<high.length;i+=9)positions.add(high.slice(i,i+3).join(','));
  for(let lod=0;lod<3;lod++){
   const coarse=asteroidGeometry({seed,family,lod});
   assert.equal(coarse.length,80*4**lod*27);
   for(let i=0;i<coarse.length;i+=9)assert.ok(positions.has(coarse.slice(i,i+3).join(',')));
  }
 }
});
test('Canvas caches the same rock geometry and limits the fallback triangle budget',()=>{
 const cache=createCanvasAsteroidCache(),faces=cache(4,1);
 assert.equal(faces.length,320);
 assert.strictEqual(cache(4,1),faces);
 assert.notDeepEqual(cache(4,0),faces);
 for(const f of faces)assert.ok(f.points.flat().every(Number.isFinite)&&Math.abs(Math.hypot(...f.normal)-1)<1e-6);
});
