import test from 'node:test';
import assert from 'node:assert/strict';
import {INFERNO_EXTENT,INFERNO_CEILING,getInfernoRocks,infernoGeometryReady,INFERNO_PASSAGES,INFERNO_SPAWN_COUNT,infernoSpawn,infernoClear,infernoWallHit,moveInferno,infernoWaypoint,INFERNO_FLOOR} from '../public/inferno-map.js';
import {infernoLavaDistance,INFERNO_BASINS,INFERNO_CHANNELS,lavaCells} from '../public/inferno-lava.js';
import {infernoRidgeFaces,INFERNO_RIDGE_BELTS,rockTile,ROCK_TILE_SIZE,plumePuffs} from '../public/inferno-landscape.js';
import {buildInfernoFaces,infernoVertexNormals,INFERNO_VOLCANOES,INFERNO_SURFACE_FRAG,INFERNO_SKY_FRAG} from '../public/inferno-scene.js';
import {MAPS,mapFlightClear,mapSpawn,mapCombatPassages} from '../public/maps.js';
import {arenaCapacity,hasAtmosphericFlight} from '../public/sim.js';
test('volcanic geometry stays cold during module import and other-map operations',()=>{
 assert.equal(infernoGeometryReady(),false);
 assert.equal(Object.keys(MAPS).length,7);
 assert.equal(arenaCapacity('space'),16);
 assert.ok(mapSpawn('space',0).pos.every(Number.isFinite));
 assert.equal(infernoGeometryReady(),false);
 const a=getInfernoRocks();assert.ok(infernoGeometryReady());assert.equal(a,getInfernoRocks());
});
test('Primal Inferno is a full seventh arena with clear deployment and passages',()=>{
 assert.equal(Object.keys(MAPS).length,7);assert.equal(MAPS.inferno.name,'Primal Inferno');
 assert.equal(arenaCapacity('inferno'),16);assert.ok(hasAtmosphericFlight('inferno'));
 for(let i=0;i<INFERNO_SPAWN_COUNT;i++){const p=infernoSpawn(i);assert.ok(infernoClear(p.pos,10));assert.deepEqual(mapSpawn('inferno',i),p);}
 for(const [a,b] of INFERNO_PASSAGES)assert.ok(mapFlightClear('inferno',a,b,9),JSON.stringify([a,b]));
 assert.deepEqual(mapCombatPassages('inferno'),INFERNO_PASSAGES);
});
test('basalt obstacles share their physical planes with rendered geometry',()=>{
 for(const r of getInfernoRocks()){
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
 assert.ok(INFERNO_VOLCANOES.every(v=>Math.max(Math.abs(v.x),Math.abs(v.z))-v.w>INFERNO_EXTENT));
 assert.match(INFERNO_SURFACE_FRAG,/horizonWaterSlope/);assert.match(INFERNO_SKY_FRAG,/horizonLayeredClouds/);
});

test('expanded lava network covers substantial ground and is shared by the radar',()=>{
 assert.equal(INFERNO_EXTENT,1800);assert.equal(INFERNO_CEILING,730);
 assert.equal(INFERNO_BASINS.length,8);assert.equal(INFERNO_CHANNELS.length,4);
 for(const [x,z] of INFERNO_BASINS)assert.ok(infernoLavaDistance(x,z)<.2);
 const cells=lavaCells(INFERNO_EXTENT,60),coverage=cells.length/(INFERNO_EXTENT*2/60)**2;
 assert.ok(coverage>.32&&coverage<.70, String(coverage));
 assert.deepEqual(cells,lavaCells(INFERNO_EXTENT,60));
 assert.match(INFERNO_SURFACE_FRAG,/float lavaDistance/);
 assert.ok(getInfernoRocks().length>40);
});

test('eroded mountain belts are continuous, remote and deterministic',()=>{
 const faces=infernoRidgeFaces(INFERNO_FLOOR);
 assert.equal(faces.length,INFERNO_RIDGE_BELTS.reduce((n,b)=>n+b.segments*b.bands*2,0));
 assert.ok(faces.every(f=>f.points.every(p=>Math.max(Math.abs(p[0]),Math.abs(p[2]))>INFERNO_EXTENT)));
 assert.ok(faces.every(f=>Math.abs(Math.hypot(...f.normal)-1)<1e-6));
 assert.deepEqual(faces,infernoRidgeFaces(INFERNO_FLOOR));
 assert.ok(Math.max(...faces.map(f=>f.center[1]))>600);
});
test('original mineral texture is cached and contains relief in both channels',()=>{
 const tile=rockTile();assert.equal(tile.length,ROCK_TILE_SIZE**2*4);assert.equal(tile,rockTile());
 for(let c=0;c<3;c++){let lo=255,hi=0;for(let i=c;i<tile.length;i+=4){lo=Math.min(lo,tile[i]);hi=Math.max(hi,tile[i]);}assert.ok(hi-lo>20);}
 assert.match(INFERNO_SURFACE_FRAG,/basaltMaterial/);
});
test('volcanic smoke expands and disperses while remaining anchored in world coordinates',()=>{
 const vent=[-3100,1380,-5100],a=plumePuffs(vent,0,1),b=plumePuffs(vent,1,1);
 assert.equal(a.length,18);assert.notDeepEqual(a,b);assert.ok(a.every(p=>p.pos.every(Number.isFinite)&&p.opacity>=0));
 const sorted=a.slice().sort((x,y)=>x.pos[1]-y.pos[1]);assert.ok(sorted[0].width<sorted.at(-1).width);assert.ok(sorted[0].opacity>sorted.at(-1).opacity);
 assert.match(INFERNO_SKY_FRAG,/volcanoPlume/);
});

test('incremental hulls are convex and have varied crest silhouettes and no redundant planes',()=>{
 for(const r of getInfernoRocks()){
  const vertices=r.faces.flatMap(f=>f.points);
  assert.ok(r.faces.length>=8&&r.planes.length>=6);
  assert.ok(r.planes.every(q=>vertices.every(p=>q.n.reduce((n,x,i)=>n+x*p[i],0)<=q.d+1e-5)));
  if(!r.bridge){
   const top=r.max[1],range=top-r.min[1],near=vertices.filter(p=>p[1]>top-range*.15);
   assert.ok(near.length>0&&new Set(near.map(p=>Math.round(p[1]*1000))).size>1);
  }
 }
 const faces=buildInfernoFaces(),normals=infernoVertexNormals(faces);
 assert.ok(normals.every((ns,i)=>ns.length===faces[i].points.length&&ns.every(n=>Math.abs(Math.hypot(...n)-1)<1e-6)));
});
