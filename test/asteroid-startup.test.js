import test from 'node:test';
import assert from 'node:assert/strict';
import {SPACE_OBSTACLES,spaceLocalPoint,spaceObstacleTrace} from '../public/space-obstacles.js';
import {buildAsteroid,asteroidCandidates} from '../public/asteroid-volume.js';
test('space import leaves all volumetric cells unmaterialized',()=>{
 const rocks=SPACE_OBSTACLES.filter(s=>s.type==='rock');
 assert.equal(rocks.length,3);
 for(const rock of rocks){assert.equal(rock.rockGrid.computedCells,0);assert.ok(Object.getOwnPropertyDescriptor(rock,'parts').get);}
});
test('a local sweep computes a small cached subset; full mesh is deterministic',()=>{
 const a=buildAsteroid(7803,124,1.11);
 assert.equal(a.grid.computedCells,0);
 const p=[42,4,-35],q=[45,6,-29];
 const first=[...asteroidCandidates(a.grid,p,q,8)];
 const count=a.grid.computedCells;
 assert.ok(count>0&&count<300);
 assert.deepEqual([...asteroidCandidates(a.grid,p,q,8)],first);
 assert.equal(a.grid.computedCells,count);
 const all=a.parts;assert.equal(a.parts,all);
 assert.ok(all.length>300);
 assert.equal(a.grid.computedCells,a.grid.dims.reduce((x,y)=>x*y,1));
});
test('baked collision and navigation bounds match exact exposed mesh',()=>{
 for(const shape of SPACE_OBSTACLES.filter(s=>s.type==='rock')){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let radius=0;
  for(const part of shape.parts)for(const face of part.faces)if(face.visible)for(const p of face.points){
   const w=spaceLocalPoint(shape,p);radius=Math.max(radius,Math.hypot(...p));
   for(let i=0;i<3;i++){min[i]=Math.min(min[i],w[i]);max[i]=Math.max(max[i],w[i]);}
  }
  for(let i=0;i<3;i++){assert.ok(Math.abs(min[i]-shape.min[i])<1e-7);assert.ok(Math.abs(max[i]-shape.max[i])<1e-7);}
  assert.ok(Math.abs(radius-shape.radius)<1e-7);
 }
});
