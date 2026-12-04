import test from 'node:test';
import assert from 'node:assert/strict';
import {arcticSkyFragment} from '../public/arctic-scene.js';

// JS reference for the GLSL periodic interpolation. Validate continuity for
// all three noise frequencies, multiple elevations and animation phases.
const mod=(x,n)=>((x%n)+n)%n,fract=x=>x-Math.floor(x);
const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y){
 let q=[fract(x*.1031),fract(y*.11369),fract(x*.13787)];
 const d=q[0]*(q[1]+19.19)+q[1]*(q[2]+19.19)+q[2]*(q[0]+19.19);
 q=q.map(v=>v+d);return fract((q[0]+q[1])*q[2]);
}
function noise(x,y,period){
 const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y);
 const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),x0=mod(ix,period),x1=mod(ix+1,period);
 return mix(mix(hash(x0,iy),hash(x1,iy),u),mix(hash(x0,iy+1),hash(x1,iy+1),u),v);
}
test('arctic cloud and aurora angular layers have continuous value and slope across the sky meridian',()=>{
 for(const [period,drift,vertical] of [[50,.009,27],[135,.0243,72.9],[421,.036,3]]){
  for(const time of [0,1.7,30,119,239.9])for(const height of [.05,.2,.37,.55,.72]){
   for(const offset of [0,.16]){
    const f=lon=>noise(lon*period+time*drift+offset,height*vertical+.09,period);
    const eps=1e-8;
    assert.ok(Math.abs(f(-.5)-f(.5))<1e-9);
    assert.ok(Math.abs(f(-.5+eps)-f(.5+eps))<1e-8);
    assert.ok(Math.abs(f(-.5-eps)-f(.5-eps))<1e-8);
    assert.ok(Math.abs((f(-.5+eps)-f(-.5-eps))/(2*eps)-(f(.5+eps)-f(.5-eps))/(2*eps))<1e-4);
   }
  }
 }
});
test('actual arctic shader uses the periodic lattice for every cloud/aurora noise sample',()=>{
 for(const precision of ['highp','mediump']){
  const s=arcticSkyFragment(precision);
  assert.match(s,/mod\(i\.x,period\)/);
  assert.match(s,/mod\(i\.x\+1\.,period\)/);
  assert.match(s,/longitude\*50\./);
  assert.match(s,/longitude\*135\./);
  assert.match(s,/noiseSky\(cloud,50\.\)/);
  assert.match(s,/noiseSky\(cloudFine,135\.\)/);
  assert.match(s,/noiseSky\(cloud\+vec2\(\.16,\.09\),50\.\)/);
  assert.match(s,/longitude\*421\..*421\.\)/);
  assert.doesNotMatch(s,/sin\(angle\*4\.4|sin\(angle\*9\.8|noiseSky\(cloud\*2\.7\)/);
 }
});
