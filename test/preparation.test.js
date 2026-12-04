import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPreparation} from '../public/preparation.js';
import {launchVisual} from '../public/launch-transition.js';
test('preparation deduplicates tasks, reports actual completed work and serializes jobs',async()=>{
 const order=[],progress=[],p=createPreparation(async()=>{}),a={id:'a',label:'A',run:async()=>{order.push('a');}},b={id:'b',label:'B',run:async()=>{order.push('b');}};
 assert.equal(p.ready([a]),false);
 await Promise.all([p.run([a,a,b],x=>progress.push(x.done)),p.run([b,a])]);
 assert.deepEqual(order,['a','b']);assert.deepEqual(progress,[0,1,2]);assert.equal(p.ready([a,b]),true);
});
test('failed optional assets use their existing fallback; required failures can retry',async()=>{
 const p=createPreparation(async()=>{}),a={id:'optional',optional:true,label:'A',run:()=>false};
 assert.equal((await p.run([a])).degraded,1);assert.equal(p.ready([a]),true);
 const b={id:'required',label:'B',run:()=>false};
 await assert.rejects(p.run([b]));assert.equal(p.ready([b]),false);
 await p.run([{...b,run:()=>true}]);assert.equal(p.ready([b]),true);
});
test('boot and launch cover actual preparation, both maps keep their original cache and model detail',()=>{
 const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8'),h=read('index.html'),r=read('render.js'),g=read('game.js');
 assert.match(h,/id="boot-screen"/);assert.match(h,/type="importmap"/);
 assert.match(read('bootstrap.js'),/await import\('\.\/game\.js\?v=[a-zA-Z0-9_-]+'\)/);
 assert.match(g,/await preparation.run\(\[\.\.\.mapTasks\('space'\),\.\.\.mapTasks\('carrier'\)\]/);
 assert.match(r,/rockLOD\(i,SCENIC_GEOMETRY.rockMesh\)/);
 assert.match(r,/drawSpaceStructures\?\?=createSpaceStructuresGL\(mesh\)/);
 assert.match(g,/prepareAssignedMap\(\)/);
 assert.equal(launchVisual('prepare',10000).cover,1);
});
