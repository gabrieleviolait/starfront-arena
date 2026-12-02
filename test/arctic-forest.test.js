import test from 'node:test';
import assert from 'node:assert/strict';
import {TREE_ASSETS,treeURL} from '../public/arctic-assets.js';
import {treeLOD,forestShadow} from '../public/arctic-forest.js';
import {arcticScene,arcticVertices} from '../public/arctic-scene.js';
test('snowy conifer LOD thresholds and pinned asset hashes',()=>{
 assert.deepEqual([15,80,200,600].map(d=>treeLOD(d,20)),[0,1,2,3]);
 assert.ok(treeLOD(70,20,.6)>treeLOD(70,20,1));
 assert.equal(TREE_ASSETS.pine[2][2],1402);
 assert.equal(TREE_ASSETS.spruce[2][2],1223);
 assert.equal(treeURL('pine',2),'https://tevy.dev/models/snowy-pine/v1/lod2.glb');
 assert.equal(Object.values(TREE_ASSETS).flat().filter(a=>a[1]?.length===64).length,5);
});
test('forest instances and cached terrain shadows are finite and deterministic',()=>{
 const {treeInstances,land}=arcticScene();assert.ok(treeInstances.length>100&&treeInstances.length<1200);
 assert.ok(new Set(treeInstances.map(t=>t.species)).size===2);
 assert.ok(treeInstances.every(t=>t.pos.every(Number.isFinite)&&t.h>0));
 const shadow=forestShadow(treeInstances);assert.equal(shadow.length,65536);assert.ok(shadow.some(x=>x>0));assert.deepEqual(shadow,forestShadow(treeInstances));
 const mesh=arcticVertices(land,true),base=arcticVertices(land);
 assert.equal(mesh.length,base.length);assert.ok(mesh.every(Number.isFinite));
 for(let i=0;i<mesh.length;i+=9)assert.deepEqual(mesh.slice(i,i+3),base.slice(i,i+3));
});
