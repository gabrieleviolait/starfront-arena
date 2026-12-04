import test from 'node:test';
import assert from 'node:assert/strict';
import {cityExterior,arcticExterior,jungleExterior,egyptExterior} from '../public/scenic-terrain.js';
import {CARRIER_FLEET,fleetPose,fleetGeometry,fleetWorldPoint} from '../public/scenic-fleet.js';
import {nile,nileHalf,EGYPT_FLOOR} from '../public/egypt-map.js';
import {readFileSync} from 'node:fs';
test('terrestrial exterior geometry is finite, deterministic and entirely outside gameplay',()=>{
 const city=cityExterior(-64);assert.equal(city.length,84);assert.deepEqual(city,cityExterior(-64));
 for(const b of city)assert.ok(Math.max(Math.abs(b.x)-b.w,Math.abs(b.z)-b.d)>1050);
 for(const [build,extent] of [[arcticExterior,1232],[()=>jungleExterior(-76),1120],[()=>egyptExterior(EGYPT_FLOOR,nile,nileHalf),1800]]){
  const a=build();assert.ok(a.length>100&&a.length<50000);assert.deepEqual(a,build());
  for(const f of a){assert.ok(f.points.flat().every(Number.isFinite));assert.ok(f.color.every(Number.isFinite));
   assert.ok(f.points.every(([x,,z])=>Math.max(Math.abs(x),Math.abs(z))>extent));
   const [p,q,r]=f.points,ab=q.map((v,i)=>v-p[i]),ac=r.map((v,i)=>v-p[i]);
   assert.ok(Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])>1e-8);
  }
 }
});
test('fleet is persistent, bounded outside the carrier and deterministic at match time',()=>{
 assert.equal(CARRIER_FLEET.length,18);
 for(const ship of CARRIER_FLEET){
  const p=fleetPose(ship,123),geometry=fleetGeometry(ship.type);
  assert.deepEqual(p,fleetPose(ship,123));assert.ok(geometry.faces.length>30&&geometry.glow.length>10);
  for(const f of [...geometry.faces,...geometry.glow])for(const point of f.points){
   assert.ok(Math.hypot(...point)<2.4);const world=fleetWorldPoint(point,ship,p);
   assert.ok(world.every(Number.isFinite)&&Math.hypot(world[0],world[2])>1300);
  }
 }
});
test('all exterior maps integrate fixed scenery through their existing native rendering paths',()=>{
 const source=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
 for(const [file,fn] of [['city-scene.js','cityExterior'],['arctic-scene.js','arcticExterior'],['jungle-scene.js','jungleExterior'],['egypt-scene.js','egyptExterior']])assert.ok(source(file).includes(fn+'('));
 const render=source('render.js');assert.match(render,/drawCarrierFleet\(mapTime\)/);
 assert.match(render,/fleetPose\(ship,carrierScenicTime\)/);assert.match(render,/openSpaceGL\(/);
});
