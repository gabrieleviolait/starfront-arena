import test from 'node:test';
import assert from 'node:assert/strict';
import {TREE_ASSETS,treeURL} from '../public/arctic-assets.js';
import {treeLOD,forestShadow,forestMeshWeight,forestViewBlend,forestLayers,TREE_VIEWS} from '../public/arctic-forest.js';
import {arcticScene,arcticVertices,arcticForestLayout,arcticForestGround} from '../public/arctic-scene.js';
test('snowy conifer LOD thresholds and pinned asset hashes',()=>{
 assert.deepEqual([15,80,200,600].map(d=>treeLOD(d,20)),[1,1,3,3]);
 assert.ok(treeLOD(105,20,.6)>treeLOD(105,20,1));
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

test('canonical snow geometry and impostors crossfade continuously with complementary coverage',()=>{
 assert.equal(TREE_VIEWS,8);
 assert.equal(forestMeshWeight(100,20,1),1);
 assert.equal(forestMeshWeight(200,20,1),0);
 assert.equal(forestMeshWeight(160,20,1),.5);
 let last=1;
 for(let d=0;d<450;d++){
  const w=forestMeshWeight(d,20,1);assert.ok(w<=last+1e-9);last=w;
  for(const a of [-7,-.02,0,.4,Math.PI,Math.PI*2+.01]){
   const layers=forestLayers(d,20,1,a);
   assert.ok(layers.length<=3);assert.ok(Math.abs(layers[0].lo)<1e-7);
   assert.ok(Math.abs(layers.at(-1).hi-1)<1e-7);
   for(let i=1;i<layers.length;i++)assert.ok(Math.abs(layers[i].lo-layers[i-1].hi)<1e-7);
   assert.ok(layers.every(l=>l.view===-1||l.view>=0&&l.view<TREE_VIEWS));
  }
 }
 assert.equal(forestViewBlend(0)[0].view,0);
 assert.equal(forestViewBlend(-Math.PI/4)[0].view,7);
});

import {stableForestView} from '../public/arctic-forest.js';
test('single forest representation stays stable across LOD and view boundaries',()=>{
 assert.equal(stableForestView(100,20,1,0),-1);
 assert.equal(stableForestView(270,20,1,0,-1),-1);
 assert.equal(stableForestView(300,20,1,0,-1),0);
 assert.equal(stableForestView(260,20,1,0,0),0);
 assert.equal(stableForestView(200,20,1,0,0),-1);
 assert.equal(stableForestView(500,20,1,Math.PI/8+.02,0),0);
 assert.equal(stableForestView(500,20,1,Math.PI/4,0),1);
});

import {readFileSync} from 'node:fs';
test('active forest renderer retains fixed 3D geometry with no distance or view switching',()=>{
 const src=readFileSync(new URL('../public/arctic-forest.js',import.meta.url),'utf8');
 const renderer=src.slice(src.indexOf('export function createArcticForest'));
 assert.doesNotMatch(renderer,/stableForestView\(|forestLayers\(|cameraAngle|bakes|viewHistory|quality\s*[<>]/);
 assert.match(renderer,/const key=i\.species\+'1'/);
 assert.match(renderer,/groups\.get\(key\)\.push\(i\)/);
 assert.match(renderer,/bindParts\(models\.get\(key\),group,false\)/);
});

test('fjord woodland crosses the old scenic boundary, with permanent roots and no straight coastal cutoff',()=>{
 const a=arcticForestLayout();assert.deepEqual(a,arcticForestLayout());assert.ok(a.length>350&&a.length<=1090);
 assert.ok(a.filter(t=>Math.abs(t.pos[0])>1232||Math.abs(t.pos[2])>1232).length>80);
 for(const {pos:[x,y,z],h} of a){assert.ok(Math.abs(y+.3-arcticForestGround(x,z))<1e-8);assert.ok(Math.abs(z-24)>=65&&h>0);}
 for(const side of [-1,1])assert.ok(a.filter(t=>t.pos[0]*side>700&&Math.abs(t.pos[2])<1232).length>30);
});

test('playable banks contain dense permanent snowy woodland on both shores',()=>{
 const trees=arcticForestLayout();
 for(const side of [-1,1]){
  const bank=trees.filter(t=>{const [x,y,z]=t.pos;return side*x>0&&Math.abs(x)<1197&&Math.abs(z)<1197&&y<102&&Math.abs(z-24)>=75;});
  assert.ok(bank.length>100,'playable bank '+side);
  assert.ok(bank.filter(t=>t.species==='spruce').length>40,'full snowy conifers '+side);
 }
 assert.deepEqual(trees,arcticScene().treeInstances);
});
