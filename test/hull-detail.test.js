import test from 'node:test';
import assert from 'node:assert/strict';
import {hullDetailVertices,DETAILED_SHIPS,detailFaces,faceSource} from '../public/hull-detail.js';
import {titanGeometry,TITAN_MOUNTS} from '../public/titan-geometry.js';
import {SHIP_MATERIALS} from '../public/ship-materials.js';
import {nozzleFaces,nozzlePlumes,SHIP_NOZZLES} from '../public/ship-engines.js';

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

test('class-specific engine shells have deep open throats and bounded mechanical detail',()=>{
 for(const [ship,models] of Object.entries(SHIP_NOZZLES)){
  for(const [model,nozzles] of Object.entries(models)){
   for(const spec of nozzles){
    const [x,y,z,r,d]=spec,faces=nozzleFaces([spec],16,true,ship);
    assert.ok(faces.length>100&&faces.length<520,ship+' '+model+' '+faces.length);
    assert.deepEqual(faces,nozzleFaces([spec],16,true,ship));
    for(const {points,color} of faces){
     assert.ok(color.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
     for(const p of points){
      assert.ok(p.every(Number.isFinite));
      assert.ok(Math.hypot(p[0]-x,p[1]-y)<=r*1.23+1e-8);
      assert.ok(p[2]>=z-.019*d-1e-8&&p[2]<=z+d+1e-8);
      if(p[2]<=z+.10*d)assert.ok(Math.hypot(p[0]-x,p[1]-y)>=r*.65-1e-8);
     }
    }
    const cap=faces.find(f=>f.points.length>=8&&f.points.every(p=>Math.abs(p[2]-z-.58*d)<1e-8));
    assert.ok(cap,'recessed chamber '+ship+' '+model);
    const plume=nozzlePlumes([spec],ship)[0];
    assert.deepEqual(plume.slice(0,3),[x,y,z]);
    if(ship!=='heavy')assert.equal(plume[3],r*.68);
   }
  }
 }
 const titan=nozzlePlumes(SHIP_NOZZLES.heavy.procedural,'heavy');
 for(let i=0;i<titan.length;i++)for(let j=0;j<4;j++)assert.ok(Math.abs(titan[i][j]-TITAN_MOUNTS[i][j]*(j===3&&Math.abs(TITAN_MOUNTS[i][0])<1.2?1.20:1))<1e-10);
 const sample=[[0,0,-4,.6,.8]];
 assert.ok(nozzleFaces(sample,16,true,'heavy').length>nozzleFaces(sample,16,true,'interceptor').length);
});

test('Renegade smooth dorsal skin keeps sparse panels but no surface vent slats',()=>{
 const source=slab(),detail=hullDetailVertices(source,'renegade');
 assert.ok(detail.length>150);
 const faces=detailFaces(detail);
 assert.ok(!faces.some(({color})=>color[0]===.055&&color[1]===.065&&color[2]===.075));
 assert.ok(faces.some(({color})=>color[0]===.90&&color[1]===.12&&color[2]===.17));
 assert.ok(detail.length<hullDetailVertices(source,'raptor').length);
});
