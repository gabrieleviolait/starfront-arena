import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spaceStarField,STAR_COUNT,starTwinkleProfiles,starTwinkle,STAR_TWINKLE_GLSL} from '../public/space-atmosphere.js';
test('star variability is sparse, stable, asynchronous and never extinguishes stars',()=>{
 const stars=spaceStarField(),profiles=starTwinkleProfiles(stars);
 assert.equal(stars.length,STAR_COUNT*5);assert.equal(profiles.length,STAR_COUNT*4);
 assert.deepEqual(profiles,starTwinkleProfiles(stars));assert.deepEqual(stars,spaceStarField());
 let variable=0;const phases=new Set(),rates=new Set();
 for(let i=0;i<STAR_COUNT;i++){
  const p=profiles.subarray(i*4,i*4+4);
  if(p[0]===0){assert.equal(starTwinkle(0,p),1);assert.equal(starTwinkle(100,p),1);continue;}
  variable++;phases.add(p[2]);rates.add(p[1]);assert.ok(stars[i*5+3]>.19);
  let min=Infinity,max=0;
  for(let t=0;t<40;t+=.05){
   const f=starTwinkle(t,p);min=Math.min(min,f);max=Math.max(max,f);
   assert.ok(f>=.77&&f<=1.75);
   assert.ok(Math.abs(f-starTwinkle(t+.001,p))<.006);
  }
  assert.ok(min<1&&max>1.1);
 }
 assert.ok(variable>150&&variable<800);assert.equal(phases.size,variable);assert.ok(rates.size>150);
});
test('both render paths share the fixed star profiles and GLSL formula',()=>{
 const r=readFileSync(new URL('../public/render.js',import.meta.url),'utf8');
 assert.match(r,/starTwinkleProfiles\(starData\)/);
 assert.match(r,/starTwinkle\(t,twinkle\)/);
 assert.match(r,/starTwinkle\(t,s\.twinkle\)/);
 assert.match(r,/gl\.drawArrays\(gl\.POINTS,0,STAR_COUNT\)/);
 assert.match(STAR_TWINKLE_GLSL,/pow\(max\(0\.,sin\(a\+\.55\)\),18\.\)/);
});
