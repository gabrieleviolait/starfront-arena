import test from 'node:test';
import assert from 'node:assert/strict';
import {raptorGeometry,RAPTOR_NOZZLES} from '../public/raptor-geometry.js';
import {SHIP_NOZZLES,nozzlePlumes} from '../public/ship-engines.js';
import {isGlassColor} from '../public/cockpit.js';
import {hullDetailVertices} from '../public/hull-detail.js';
import {SHIP_SURFACE_GLSL} from '../public/ship-materials.js';
import {readFileSync} from 'node:fs';
test('Crimson Strike Raptor is a finite bounded symmetric real mesh with glazing and red emissions',()=>{
 const v=raptorGeometry(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 assert.ok(v.length%27===0&&v.length/27>500&&v.length/27<5000&&v.every(Number.isFinite));
 let glass=0,led=0,red=0;
 for(let i=0;i<v.length;i+=9){
  for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[i+k]);hi[k]=Math.max(hi[k],v[i+k]);}
  assert.ok(Math.abs(Math.hypot(...v.slice(i+3,i+6))-1)<1e-5);
  glass+=Number(isGlassColor(...v.slice(i+6,i+9)));led+=Number(v[i+6]===-6);red+=Number(v[i+6]>.7&&v[i+7]<.1);
 }
 assert.ok(glass>100&&led>50&&red>50);
 assert.ok(Math.abs(lo[0]+hi[0])<.001&&hi[0]<3.8&&hi[1]>1.2&&hi[2]>4.5);
 assert.ok(hullDetailVertices(v,'raptor').length>0);
 assert.match(SHIP_SURFACE_GLSL,/paint.r<-5.5/);
});
test('all three engine mouths overlap nacelles and share blue plume anchors in both renderers',()=>{
 const v=raptorGeometry();
 assert.equal(RAPTOR_NOZZLES.length,3);
 assert.deepEqual(SHIP_NOZZLES.raptor.procedural,SHIP_NOZZLES.raptor.canvas);
 for(const [x,y,z,r,d] of RAPTOR_NOZZLES){
  let count=0;for(let i=0;i<v.length;i+=9)if(Math.hypot(v[i]-x,v[i+1]-y)<r+.06&&v[i+2]>z&&v[i+2]<z+d)count++;
  assert.ok(count>24);
 }
 assert.equal(nozzlePlumes(RAPTOR_NOZZLES).length,3);
});
test('cannon receivers overlap the actual wing and reach both barrel roots',()=>{
 const v=raptorGeometry();
 for(const s of [-1,1]){
  const has=(a,b)=>{for(let i=0;i<v.length;i+=9)if(Math.abs(v[i]-s*1.72)<.33&&Math.abs(v[i+1]+.13)<.30&&v[i+2]>=a&&v[i+2]<=b)return true;return false;};
  assert.ok(has(-1.9,-1.1));assert.ok(has(.95,1.45));assert.ok(has(2.4,2.74));
 }
 const src=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(src,/if\(type==='raptor'\)return raptorGeometry\(\)/);
 assert.match(src,/p.ship==='raptor'\?raptorGeometry\(\)/);
 assert.doesNotMatch(src,/\['raptor','raven',9.4\]/);
});
