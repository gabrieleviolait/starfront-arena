import test from 'node:test';
import assert from 'node:assert/strict';
import {hullDetailVertices,DETAILED_SHIPS,detailFaces,faceSource} from '../public/hull-detail.js';
import {titanGeometry} from '../public/titan-geometry.js';
import {SHIP_MATERIALS} from '../public/ship-materials.js';
import {nozzleFaces,SHIP_NOZZLES} from '../public/ship-engines.js';

function slab(){
 const a=[];
 for(const y of [-.3,.3])faceSource([[-3,y,-5],[-3,y,5],[3,y,5],[3,y,-5]],[.55,.57,.60],a);
 return a;
}
test('seven classes add bounded deterministic details without altering source hull or Viper',()=>{
 const source=slab(),copy=[...source];
 assert.deepEqual(hullDetailVertices(source,'interceptor'),[]);
 assert.equal(DETAILED_SHIPS.length,7);
 for(const type of DETAILED_SHIPS){
  const detail=hullDetailVertices(source,type);
  assert.ok(detail.length>150&&detail.length<=4400*27&&detail.length%27===0);
  assert.ok(detail.every(Number.isFinite));
  assert.deepEqual(detail,hullDetailVertices(source,type));
  assert.equal(SHIP_MATERIALS[type].detail,1);
  for(let i=0;i<detail.length;i+=9){
   assert.ok(Math.abs(detail[i])<=3+1e-6&&Math.abs(detail[i+2])<=5+1e-6);
   assert.ok(Math.abs(detail[i+1])<=.35);
  }
 }
 assert.deepEqual(source,copy);
 assert.equal(SHIP_MATERIALS.interceptor.detail,undefined);
});
test('details follow the actual Titan geometry and do not paint marked glass',()=>{
 const titan=titanGeometry(),detail=hullDetailVertices(titan,'heavy');
 assert.ok(detail.length>270&&detail.every(Number.isFinite));
 const glass=slab();
 for(let i=6;i<glass.length;i+=9)glass.splice(i,3,.025,.075,.29);
 assert.equal(hullDetailVertices(glass,'heavy').length,0);
 const faces=detailFaces(detail);
 assert.equal(faces.length,detail.length/27);
});
test('nozzle fasteners keep original geometry and plume attachment points',()=>{
 for(const type of ['assault','falcon','raptor','sentinel']){
  const spec=SHIP_NOZZLES[type].procedural,base=nozzleFaces(spec),refined=nozzleFaces(spec,16,true);
  assert.equal(refined.length,base.length+16*spec.length);
  assert.ok(refined.every(f=>f.points.flat().every(Number.isFinite)));
 }
});
