import test from 'node:test';
import assert from 'node:assert/strict';
import {HORIZON_ART,HORIZON_VARIANTS,horizonVariants,horizonPanels} from '../public/horizon-art.js';
test('all terrestrial horizon layers use permanent exterior coordinates and bounded geometry',()=>{
 for(const [map,profile] of Object.entries(HORIZON_ART)){
  const panels=HORIZON_VARIANTS.flatMap(v=>horizonPanels(map,v,750,80));
  assert.equal(panels.length,map==='city'?8:map==='egypt'?12:16);
  assert.equal(new Set(panels.slice(0,8).map(x=>x.center)).size,8);
  assert.ok(panels.slice(0,8).every(x=>x.radius===profile.far));
  assert.ok(panels.slice(8).every(x=>x.radius===profile.near));
  for(const panel of panels){assert.equal(panel.cells.length,12);for(const cell of panel.cells)for(const p of cell.points){assert.ok(p.every(Number.isFinite));assert.ok(Math.hypot(p[0],p[2])>profile.clearance);}}
  assert.deepEqual(panels,HORIZON_VARIANTS.flatMap(v=>horizonPanels(map,v,750,80)));
 }
 assert.deepEqual(horizonPanels('space','far-a',750,80),[]);
 assert.deepEqual(horizonPanels('carrier','far-a',750,80),[]);
});

test('Egypt architecture strip is retired in favor of solid temples, remaining landscapes are retained',()=>{assert.deepEqual(horizonVariants('egypt'),['far-a','far-b','near-b']);assert.deepEqual(horizonPanels('egypt','near-a',440,102),[]);assert.equal(horizonVariants('jungle').length,4);});

test('Neon Ruins uses only distant art, keeping midrange architecture three dimensional',()=>{assert.deepEqual(horizonVariants('city'),['far-a','far-b']);assert.deepEqual(horizonPanels('city','near-a',752,64),[]);});
