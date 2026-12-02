import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCTIC_EXTENT,ARCTIC_GRID_CELLS,arcticGridPoint,arcticHeight,arcticClear,arcticWallHit} from '../public/arctic-map.js';
import {mapFlightClear} from '../public/maps.js';
import {SHIPS} from '../public/sim.js';
import {ARCTIC_PORTAL_X,ARCTIC_ROAD_END} from '../public/arctic-scene.js';
test('expanded arctic bounds and grid retain a complete outer flight loop for every class',()=>{
 assert.equal(ARCTIC_EXTENT,1232);
 assert.equal(ARCTIC_GRID_CELLS,88);
 assert.equal(arcticGridPoint(88,88)[0],1232);
 const loop=[[-1180,145,-1180],[1180,145,-1180],[1180,145,1180],[-1180,145,1180]];
 for(const s of Object.values(SHIPS))for(let i=0;i<loop.length;i++){
  const a=loop[i],b=loop[(i+1)%loop.length];
  assert.ok(arcticClear(a,s.radius+3));
  assert.ok(mapFlightClear('arctic',a,b,s.radius+3),s.name+' edge '+i);
 }
 assert.equal(arcticWallHit([1180,145,0],[1300,145,0],4.5)<1,true);
 assert.ok(ARCTIC_PORTAL_X>ARCTIC_EXTENT+200&&ARCTIC_ROAD_END>ARCTIC_PORTAL_X);
});
test('outer north and south routes connect to the central fjord without crossing mountains',()=>{
 for(const z of [-1180,1180]){
  const a=[0,145,z*.65],b=[0,145,z];
  assert.ok(mapFlightClear('arctic',a,b,SHIPS.turtle.radius+3));
  for(const x of [-1180,1180])assert.ok(mapFlightClear('arctic',b,[x,145,z],SHIPS.turtle.radius+3));
 }
});
