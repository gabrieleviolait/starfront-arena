import test from 'node:test';
import assert from 'node:assert/strict';
import {conceptFighter,conceptModules,raptorWeaponMounts,rearDorsalModules,sentinelDorsalCrests} from '../public/concept-hulls.js';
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

test('Titan dorsal service spine, aft cooling banks and pod fairings have real bounded geometry',()=>{
 const base=titanGeometry(false,false),copy=Array.from(base),m=rearDorsalModules(base,'heavy');
 assert.ok(m.length>10000&&m.length%27===0&&m.length/27<2500);
 assert.deepEqual(Array.from(base),copy);
 const points=[];for(let i=0;i<m.length;i+=9){points.push(m.slice(i,i+3));assert.ok(m.slice(i,i+9).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...m.slice(i+3,i+6))-1)<1e-5);}
 assert.ok(points.some(([x,y,z])=>Math.abs(x)<.45&&y>1&&z<-3.3));
 for(const side of [-1,1]){
  assert.ok(points.some(([x,y,z])=>Math.abs(x-side*3.05)<.5&&y>.9&&z<-3.9));
  assert.ok(points.some(([x,y,z])=>Math.abs(x-side*.94)<.3&&y>.7&&z<-3.7));
 }
 assert.ok(points.every(([x,y,z])=>Math.abs(x)<3.7&&y>0&&z>-5&&z<-2.2));
 assert.deepEqual(rearDorsalModules(base,'interceptor'),[]);
});
test('Raven and Falcon aft fairings retain their separate silhouettes',()=>{
 for(const type of ['assault','falcon']){
  const v=conceptFighter(type);
  const xLimit=type==='assault'?.25:.17;
  const minHeight=type==='assault'?.8:.6;
  let spine=false;for(let i=0;i<v.length;i+=9)if(Math.abs(v[i])<xLimit&&v[i+1]>minHeight&&v[i+2]<-2.8&&v[i+2]>-3.8)spine=true;
  assert.ok(spine,type);
 }
});

test('Renegade receives integrated reinforcement; Sentinel retains base mounted equipment',()=>{
 for(const [type,name,size] of [['renegade','raven',9.4],['sentinel','titan',10.2]]){
  const raw=readFileSync(new URL('../public/assets/cc0/'+name+'.glb',import.meta.url));
  const source=markImportedCockpit(decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),size,true).vertices,type==='renegade'?'raptor':type).vertices;
  const before=Array.from(source);
  assert.deepEqual(rearDorsalModules(source,type),[]);
  const modules=conceptModules(source,type);
  if(type==='renegade'){
   assert.ok(modules.length>0&&modules.length%27===0&&modules.every(Number.isFinite));
   assert.ok(raptorWeaponMounts(source).length>0,'weapon mounts remain');
  }else assert.ok(modules.length>0&&modules.length%27===0&&modules.every(Number.isFinite));
  assert.deepEqual(Array.from(source),before);
  assert.deepEqual(rearDorsalModules(titanGeometry(false,false),type),[]);
 }
});

test('Sentinel has two taller clipped crests confined to the low aft deck',()=>{
 const raw=readFileSync(new URL('../public/assets/cc0/titan.glb',import.meta.url));
 const imported=markImportedCockpit(decodeGLB(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),10.2,true).vertices,'sentinel').vertices;
 const fallback=Array.from(titanGeometry(true,false,false,false));
 for(let i=0;i<fallback.length;i+=9){fallback[i]*=.89;fallback[i+2]*=.92;}
 for(const [name,base] of [['imported',imported],['procedural',fallback]]){
  const copy=Array.from(base),standalone=sentinelDorsalCrests(base);
  assert.ok(standalone.length>0,name+' standalone');
  const combined=conceptModules(base,'sentinel'),modules=combined.slice(0,-standalone.length),m=sentinelDorsalCrests(base,modules);
  assert.ok(m.length>0,name+' clearance fit');
  assert.deepEqual(combined.slice(-m.length),m,name+' integrated crests');
  assert.ok(m.length>0&&m.length%27===0&&m.length/27<=80,name+' crest mesh');
  assert.deepEqual(Array.from(base),copy);
  let minZ=Infinity;
  for(let i=0;i<base.length;i+=9)minZ=Math.min(minZ,base[i+2]);
  const count=[0,0],bounds=[{lo:Infinity,hi:-Infinity},{lo:Infinity,hi:-Infinity}];
  for(let i=0;i<m.length;i+=9){
   const [x,y,z]=m.slice(i,i+3),side=x<0?0:1;
   assert.ok(m.slice(i,i+9).every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(...m.slice(i+3,i+6))-1)<1e-5);
   assert.ok(Math.abs(x)>.30&&Math.abs(x)<1.1);
   assert.ok(z>=minZ+.19&&z<=minZ+1.201);
   assert.ok(m.slice(i+6,i+9).every(v=>v>=0&&v<=1),'no LEDs');
   count[side]++;bounds[side].lo=Math.min(bounds[side].lo,y);bounds[side].hi=Math.max(bounds[side].hi,y);
  }
  assert.equal(count[0],count[1]);
  assert.ok(count[0]>0);
  for(const b of bounds)assert.ok(b.hi-b.lo>.50&&b.hi-b.lo<1.05);
  const zs=[];for(let i=2;i<m.length;i+=9)zs.push(m[i]);
  assert.ok(Math.max(...zs)-Math.min(...zs)<=.781,name+' shortened footprint');
 }
});
