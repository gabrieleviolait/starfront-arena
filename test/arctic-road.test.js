import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCTIC_EXTENT,FJORD_BRIDGE,arcticHeight} from '../public/arctic-map.js';
import {ARCTIC_PORTAL_X,ARCTIC_ROAD_END,arcticRoadProfile,arcticApproachRoad,arcticScene,arcticVertices,arcticRoadInfrastructure,arcticScenicHeight} from '../public/arctic-scene.js';

test('both road approaches join the bridge deck and reach the map perimeter',()=>{
 const {minX,maxX,z,y,halfWidth}=FJORD_BRIDGE;
 for(const side of [-1,1]){
  const start=side<0?-minX:maxX;
  assert.deepEqual(arcticRoadProfile(side,0),{x:side*start,z,y:y+5,halfWidth});
  const end=arcticRoadProfile(side,ARCTIC_EXTENT-start);
  assert.equal(end.x,side*ARCTIC_EXTENT);
  for(let d=0;d<=ARCTIC_EXTENT-start;d++){
   const p=arcticRoadProfile(side,d);
   for(const z of [-1,0,1].map(s=>p.z+s*p.halfWidth)){
    assert.ok(p.y>=arcticHeight(p.x,z)-.001);
   }
   if(d>0){
    const prev=arcticRoadProfile(side,d-1);
    assert.ok(Math.abs(p.y-prev.y)<.25);
   }
  }
 }
});
test('road is a bounded two-sided mesh with finite upward deck normals and markings',()=>{
 const faces=arcticApproachRoad(),data=arcticVertices(faces);
 assert.ok(faces.length>1000&&faces.length<8500);
 assert.ok(data.length%27===0&&data.every(Number.isFinite));
 assert.ok(faces.some(f=>f.color[0]>.8&&f.normal[1]>.9));
 assert.ok(faces.some(f=>f.color[0]<.2&&f.normal[1]>.9));
 assert.ok(faces.some(f=>f.points.every(p=>p[0]<0)));
 assert.ok(faces.some(f=>f.points.every(p=>p[0]>0)));
 assert.equal(arcticScene().road.length,faces.length);
});

test('the external road continues into both mountain portals with finite supporting geometry',()=>{
 const {support,mountain,interior}=arcticRoadInfrastructure();
 for(const side of [-1,1]){
  const start=Math.abs(side<0?FJORD_BRIDGE.minX:FJORD_BRIDGE.maxX);
  assert.equal(arcticRoadProfile(side,ARCTIC_ROAD_END-start).x,side*ARCTIC_ROAD_END);
  assert.ok(ARCTIC_PORTAL_X>ARCTIC_EXTENT&&ARCTIC_ROAD_END>ARCTIC_PORTAL_X);
  assert.equal(arcticScenicHeight(side,side*ARCTIC_EXTENT,24),arcticHeight(side*ARCTIC_EXTENT,24));
  assert.ok(interior.some(f=>f.points.every(p=>p[0]*side>ARCTIC_PORTAL_X)));
  assert.ok(support.some(f=>f.points.every(p=>p[0]*side>ARCTIC_EXTENT)));
 }
 for(const faces of [support,mountain,interior,arcticScene().horizon]){
  assert.ok(faces.length>0&&arcticVertices(faces).every(Number.isFinite));
 }
});
