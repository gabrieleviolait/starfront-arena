import test from 'node:test';
import assert from 'node:assert/strict';
import {cityExterior,arcticExterior,arcticRemoteTreeLayout,arcticBankSurface,jungleExterior,jungleHorizon,jungleRidges,scenicMountainRelief,egyptExterior,egyptScenicTemples} from '../public/scenic-terrain.js';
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

test('jungle horizon fills all quadrants with permanent low-poly trees and layered mountains',()=>{
 const faces=jungleHorizon(-76);
 assert.deepEqual(faces,jungleHorizon(-76));
 const trunks=faces.filter(f=>f.material===2),crowns=faces.filter(f=>f.material===3),ridges=faces.filter(f=>f.material===4);
 assert.ok(trunks.length>=4500&&trunks.length<=8100);
 assert.equal(trunks.length%9,0);assert.equal(crowns.length,trunks.length/9*30);
 assert.equal(ridges.length,144*14*2);
 for(const face of ridges){assert.equal(face.points.length,3);for(const n of face.normals){assert.ok(n[1]>0);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-9);}}
 assert.deepEqual(ridges,jungleRidges(-76));
 for(const f of faces)for(const [x,y,z] of f.points){
  assert.ok([x,y,z].every(Number.isFinite));
  assert.ok(Math.max(Math.abs(x),Math.abs(z))>1200);
 }
 for(const sx of [-1,1])for(const sz of [-1,1]){
  assert.ok(trunks.filter(f=>f.points[0][0]*sx>0&&f.points[0][2]*sz>0).length>900);
  assert.ok(ridges.some(f=>f.points[0][0]*sx>0&&f.points[0][2]*sz>0&&f.points.some(p=>p[1]>250)));
 }
 assert.ok(jungleExterior(-76).length<50000);
});

test('Egypt exterior temple columns are opaque solid geometry away from the playable volume and river',()=>{
 const faces=egyptScenicTemples(EGYPT_FLOOR,nile,nileHalf);assert.ok(faces.length>1000&&faces.length<7000);assert.deepEqual(faces,egyptScenicTemples(EGYPT_FLOOR,nile,nileHalf));
 assert.ok(faces.some(f=>f.material===3));
 for(const f of faces)for(const [x,y,z] of f.points){assert.ok([x,y,z].every(Number.isFinite));assert.ok(Math.max(Math.abs(x),Math.abs(z))>1800);assert.ok(Math.abs(x-nile(z))>nileHalf(z));}
});

test('fjord exterior uses continuous triangulated ridges outside the playable banks and road',()=>{const ridges=arcticExterior().filter(f=>f.material===22);assert.equal(ridges.length,2*2*16*80*2);for(const face of ridges){assert.equal(face.points.length,3);for(const [x,y,z] of face.points)assert.ok(Math.abs(x)>=2050&&Number.isFinite(y)&&Number.isFinite(z));}});

import {arcticSnowCapeHeight,arcticSnowCapes} from '../public/arctic-scene.js';
import {ARCTIC_EXTENT,arcticHeight} from '../public/arctic-map.js';
test('fjord snow capes match the physical edge and taper to the sea without closing the channel',()=>{
 for(const sign of [-1,1])for(let x=-ARCTIC_EXTENT;x<=ARCTIC_EXTENT;x+=28){assert.ok(Math.abs(arcticSnowCapeHeight(x,sign*ARCTIC_EXTENT)-arcticHeight(x,sign*ARCTIC_EXTENT))<1e-8);assert.ok(arcticSnowCapeHeight(x,sign*(ARCTIC_EXTENT+1008))<-.55);}
 const faces=arcticSnowCapes();assert.ok(faces.length>100);for(const f of faces)for(const p of f.points){assert.ok(p.every(Number.isFinite)&&Math.abs(p[2])>=ARCTIC_EXTENT&&p[1]>=.17999999);}
 assert.ok(arcticSnowCapeHeight(0,ARCTIC_EXTENT+420)<.18);
 assert.ok(faces.every(f=>f.points.every(p=>Math.abs(p[0])>100)));
 const trees=arcticExterior().filter(f=>f.material===24);assert.ok(trees.length>5000&&trees.length<23000);
});

test('remote fjord conifers occupy both ridge belts and are terrain rooted',()=>{
 const trees=arcticRemoteTreeLayout();assert.deepEqual(trees,arcticRemoteTreeLayout());assert.ok(trees.length>=400&&trees.length<=1050);
 for(const t of trees){assert.equal(t.y,arcticBankSurface(t.x,t.z));assert.ok(t.y>=12&&t.h>=13&&t.h<=31);}
 for(const sx of [-1,1])for(const sz of [-1,1])assert.ok(trees.filter(t=>t.x*sx>3590&&t.z*sz>0).length>20);
});

import {cityConnectionTowers} from '../public/scenic-terrain.js';
test('Neon Ruins connection towers fill two staggered permanent outer rings',()=>{
 const a=cityConnectionTowers(-64);assert.equal(a.length,152);assert.deepEqual(a,cityConnectionTowers(-64));
 assert.equal(a.filter(t=>t.burning).length,8);assert.equal(new Set(a.map(t=>t.seed)).size,152);
 for(const b of a){const r=Math.hypot(b.x,b.z);assert.ok(r>=4880-1e-8&&r<=5770+1e-8&&b.y===-64&&b.h>=130&&b.h<=460);assert.ok(r-Math.hypot(b.w,b.d)>4600);}
 for(let i=0;i<8;i++){const tau=2*Math.PI;const sector=a.filter(t=>Math.floor((Math.atan2(t.z,t.x)+tau)%tau/(tau/8))===i);assert.ok(sector.length>=16);}
});

 test('reusable mountain relief is finite, periodic and leaves annular edges untouched',()=>{
  const options={height:390,phase:.21};
  for(let i=0;i<144;i++){
   const a=i*Math.PI*2/144;
   assert.ok(Math.abs(scenicMountainRelief(a,0,options))<1e-8);
   assert.ok(Math.abs(scenicMountainRelief(a,1,options))<1e-8);
   for(let j=0;j<=14;j++){
    const t=j/14,v=scenicMountainRelief(a,t,options);
    assert.ok(Number.isFinite(v)&&Math.abs(v)<600);
    assert.ok(Math.abs(v-scenicMountainRelief(a+Math.PI*2,t,options))<1e-8);
   }
  }
 });
