import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMOUFLAGE_PALETTES,cleanLivery,camouflageColorAt} from '../public/ship-liveries.js';
import {SHIP_SURFACE_GLSL} from '../public/ship-materials.js';
import {SHIPS,makeWorld,spawn,snapshot,makeFreeFlight,makeMatch,joinMatch,matchSnapshot} from '../public/sim.js';

test('naval and desert palettes are valid and available on all ships and modes',()=>{
 for(const id of ['naval','desert']){
  const palette=CAMOUFLAGE_PALETTES.get(id);
  assert.equal(cleanLivery(id),id);
  assert.equal(palette.length,4);
  assert.ok(palette.every(rgb=>rgb.length===3&&rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=1)));
  assert.equal(new Set(palette.map(rgb=>rgb.join(','))).size,4);
  const points=[[1,2,3],[2,3,4],[3,4,5]];
  assert.ok(palette.includes(camouflageColorAt(points,palette)));
  assert.deepEqual(camouflageColorAt(points,palette),camouflageColorAt(points,palette));
  for(const ship of Object.keys(SHIPS)){
   const world=makeWorld();
   assert.equal(spawn(world,'pilot','Pilot',ship,false,id).livery,id);
   assert.equal(snapshot(world).players.find(p=>p.id==='pilot').livery,id);
   assert.equal(makeFreeFlight('space','pilot','Pilot',ship,id).players.get('pilot').livery,id);
   const match=makeMatch('space',7);
   assert.equal(joinMatch(match,'pilot','Pilot',ship,id,100).livery,id);
   assert.equal(matchSnapshot(match,100).players.find(p=>p.id==='pilot').livery,id);
  }
 }
 assert.notDeepEqual(CAMOUFLAGE_PALETTES.get('naval'),CAMOUFLAGE_PALETTES.get('desert'));
 for(const id of ['base','woodland','urban','total-black'])assert.equal(cleanLivery(id),id);
 for(const id of ['constructor','__proto__',null,undefined,'unknown'])assert.equal(cleanLivery(id),'base');
 assert.match(SHIP_SURFACE_GLSL,/uWoodland\|\|uUrban\|\|uNaval\|\|uDesert/);
});
