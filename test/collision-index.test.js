import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPartIndex,queryPartIndex,overlapsSweep} from '../public/collision-index.js';
import {SPACE_OBSTACLES,spaceObstacleTrace} from '../public/space-obstacles.js';
import {createTickVisibility} from '../public/tick-visibility.js';
const rng=()=>{let seed=3871;return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);};
test('hierarchy yields the same candidate parts in original order',()=>{
 const rand=rng();
 for(const shape of SPACE_OBSTACLES.filter(s=>!s.rockGrid)){
  const parts=shape.parts,index=buildPartIndex(parts);
  for(let i=0;i<100;i++){const a=[0,0,0].map(()=>rand()*600-300),b=[0,0,0].map(()=>rand()*600-300),r=rand()*24;
   assert.deepEqual(queryPartIndex(index,parts,a,b,r),parts.filter(p=>overlapsSweep(p,a,b,r)));
  }
 }
});
test('indexed collision trace matches exact brute force at deterministic swept segments',()=>{
 const rand=rng();
 for(const shape of SPACE_OBSTACLES.filter(s=>!s.rockGrid))for(let i=0;i<80;i++){
  const a=shape.origin.map(x=>x+rand()*600-300),b=shape.origin.map(x=>x+rand()*600-300);
  for(const r of [0,6,12])assert.deepEqual(spaceObstacleTrace(a,b,r,true),spaceObstacleTrace(a,b,r,false));
 }
});
test('bot visibility caches directed repeated checks only within its decision phase',()=>{
 let calls=0;const trace=(map,a,b,time)=>{calls++;assert.equal(map,'space');assert.equal(time,2);return a[0]<b[0];},a=[1,0,0],b=[2,0,0],clear=createTickVisibility(trace,'space',2);
 assert.equal(clear(a,b),true);assert.equal(clear(a,b),true);assert.equal(clear(b,a),false);assert.equal(calls,2);
 assert.equal(createTickVisibility(trace,'space',2)(a,b),true);assert.equal(calls,3);
});
