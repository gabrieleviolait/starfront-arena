import test from 'node:test';
import assert from 'node:assert/strict';
import {INFERNO_ROCKS,INFERNO_PASSAGES,INFERNO_SPAWN_COUNT,infernoSpawn,infernoClear,infernoWallHit,moveInferno,infernoWaypoint,INFERNO_FLOOR} from '../public/inferno-map.js';
import {buildInfernoFaces,INFERNO_VOLCANOES,INFERNO_SURFACE_FRAG,INFERNO_SKY_FRAG} from '../public/inferno-scene.js';
import {MAPS,mapFlightClear,mapSpawn,mapCombatPassages} from '../public/maps.js';
import {arenaCapacity,hasAtmosphericFlight} from '../public/sim.js';
test('Primal Inferno is a full seventh arena with clear deployment and passages',()=>{
 assert.equal(Object.keys(MAPS).length,7);assert.equal(MAPS.inferno.name,'Primal Inferno');
 assert.equal(arenaCapacity('inferno'),16);assert.ok(hasAtmosphericFlight('inferno'));
 for(let i=0;i<INFERNO_SPAWN_COUNT;i++){const p=infernoSpawn(i);assert.ok(infernoClear(p.pos,10));assert.deepEqual(mapSpawn('inferno',i),p);}
 for(const [a,b] of INFERNO_PASSAGES)assert.ok(mapFlightClear('inferno',a,b,9),JSON.stringify([a,b]));
 assert.deepEqual(mapCombatPassages('inferno'),INFERNO_PASSAGES);
});
test('basalt obstacles share their physical planes with rendered geometry',()=>{
 for(const r of INFERNO_ROCKS){
  assert.ok(!infernoClear(r.center,0));
  for(const f of r.faces)for(const p of f.points)assert.ok(r.planes.every(q=>q.n.reduce((n,x,i)=>n+x*p[i],0)<=q.d+1e-6));
 }
 const a=[-1300,20,-840],b=[-800,20,-840];
 assert.ok(infernoWallHit(a,b,5)<1);
 const result=moveInferno(a,[500,0,0],1,5);
 assert.ok(result.hit&&infernoClear(result.pos,5));
 assert.ok(infernoWallHit([0,0,0],[0,INFERNO_FLOOR-10,0])<1);
 const waypoint=infernoWaypoint(a,b,5);assert.ok(infernoClear(waypoint,5));assert.ok(infernoWallHit(a,waypoint,5)>=1);
});
test('render-only volcanic horizon is outside the combat volume',()=>{
 const faces=buildInfernoFaces();assert.ok(faces.length>1000);
 assert.ok(faces.every(f=>f.points.every(p=>p.every(Number.isFinite))));
 assert.ok(INFERNO_VOLCANOES.every(v=>Math.max(Math.abs(v.x),Math.abs(v.z))-v.w>1500));
 assert.match(INFERNO_SURFACE_FRAG,/horizonWaterSlope/);assert.match(INFERNO_SKY_FRAG,/horizonLayeredClouds/);
});
