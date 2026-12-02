import test from 'node:test';
import assert from 'node:assert/strict';
import {conceptFighter,conceptModules,raptorWeaponMounts} from '../public/concept-hulls.js';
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

test('Raven and Falcon receiver geometry bridges swept wing to each barrel root',()=>{
 for(const [type,k] of [['assault',1],['falcon',.83]]){
  const v=conceptFighter(type);
  for(const side of [-1,1]){
   const x=side*2.28*k;
   const has=(z0,z1)=>{for(let i=0;i<v.length;i+=9)if(Math.abs(v[i]-x)<.25&&v[i+1]>-.38&&v[i+1]<.14&&v[i+2]>=z0&&v[i+2]<=z1)return true;return false;};
   assert.ok(has(-.2,.25),type+' barrel receiver');
   assert.ok(has(type==='falcon'?-2.8:-2.2,-1.8),type+' wing hardpoint');
  }
 }
});
test('Raptor has finite structural cannon mounts on both sides of imported hull',()=>{
 const raw=readFileSync(new URL('../public/assets/cc0/raven.glb',import.meta.url));
 const v=markImportedCockpit(decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),9.4,true).vertices,'raptor').vertices;
 const mounts=raptorWeaponMounts(v);
 assert.ok(mounts.length>0&&mounts.length%27===0&&mounts.every(Number.isFinite));
 for(const side of [-1,1]){
  let root=false,front=false;
  for(let i=0;i<mounts.length;i+=9){
   if(mounts[i]*side>0&&mounts[i+2]<.4)root=true;
   if(Math.abs(mounts[i]-side*1.72)<.36&&mounts[i+2]>1.25)front=true;
  }
  assert.ok(root&&front);
 }
});
