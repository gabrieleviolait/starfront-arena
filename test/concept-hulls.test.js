import test from 'node:test';
import assert from 'node:assert/strict';
import {conceptFighter,conceptModules} from '../public/concept-hulls.js';
import {titanGeometry} from '../public/titan-geometry.js';
import {isGlassColor} from '../public/cockpit.js';
import {hullDetailVertices} from '../public/hull-detail.js';
import {decodeGLB} from '../public/asset-loader.js';
import {markImportedCockpit} from '../public/cockpit.js';
import {readFileSync} from 'node:fs';
test('Raven and Falcon have distinct bounded actual meshes and integrated glazing',()=>{
 for(const type of ['assault','falcon']){
  const v=conceptFighter(type);assert.ok(v.length>10000&&v.length%27===0&&v.length/27<5000);
  assert.ok(v.every(Number.isFinite));
  let lo=Infinity,hi=-Infinity,glass=0;
  for(let i=0;i<v.length;i+=9){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i]);glass+=Number(isGlassColor(...v.slice(i+6,i+9)));assert.ok(Math.abs(Math.hypot(...v.slice(i+3,i+6))-1)<1e-5);}
  assert.ok(Math.abs(lo+hi)<1e-6&&hi<3.8&&glass>0);
  assert.ok(hullDetailVertices(v,type).length>100);
 }
 assert.equal(conceptFighter('interceptor'),null);
 assert.notDeepEqual(conceptFighter('assault'),conceptFighter('falcon'));
});
test('heavy and imported hulls receive finite mounted geometry without changing source',()=>{
 const sources=[['heavy',titanGeometry()]];
 for(const [type,name,size] of [['raptor','raven',9.4],['sentinel','titan',10.2]]){
  const raw=readFileSync(new URL('../public/assets/cc0/'+name+'.glb',import.meta.url));
  sources.push([type,markImportedCockpit(decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),size,true).vertices,type).vertices]);
 }
 for(const [type,v] of sources){
  const copy=Array.from(v),m=conceptModules(v,type);
  assert.ok(m.length>0&&m.length%27===0&&m.every(Number.isFinite),type);
  assert.deepEqual(Array.from(v),copy);assert.ok(m.length/27<3000);
 }
 assert.deepEqual(conceptModules(sources[0][1],'interceptor'),[]);
});
