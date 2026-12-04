import test from 'node:test';
import assert from 'node:assert/strict';
import {HORIZON_ART,HORIZON_VARIANTS,horizonVariants,horizonPanels,egyptDunePanels,cleanEgyptRidgeRGBA,arcticFeaturePanels,citySkylineCrop} from '../public/horizon-art.js';
test('all terrestrial horizon layers use permanent exterior coordinates and bounded geometry',()=>{
 for(const [map,profile] of Object.entries(HORIZON_ART)){
  const panels=HORIZON_VARIANTS.flatMap(v=>horizonPanels(map,v,750,80));
  assert.equal(panels.length,map==='arctic'?122:map==='city'?8:map==='egypt'?12:16);
  assert.equal(new Set(panels.slice(0,8).map(x=>x.center)).size,8);
  assert.ok(panels.slice(0,8).every(x=>x.radius===profile.far));
  if(map!=='arctic')assert.ok(panels.slice(8).every(x=>x.radius===profile.near));
  for(const panel of panels){assert.equal(panel.cells.length,12);for(const cell of panel.cells)for(const p of cell.points){assert.ok(p.every(Number.isFinite));assert.ok(Math.hypot(p[0],p[2])>profile.clearance);}}
  assert.deepEqual(panels,HORIZON_VARIANTS.flatMap(v=>horizonPanels(map,v,750,80)));
 }
 assert.deepEqual(horizonPanels('space','far-a',750,80),[]);
 assert.deepEqual(horizonPanels('carrier','far-a',750,80),[]);
});

test('Egypt architecture strip is retired in favor of solid temples, remaining landscapes are retained',()=>{assert.deepEqual(horizonVariants('egypt'),['far-a','far-b','near-b']);assert.deepEqual(horizonPanels('egypt','near-a',440,102),[]);assert.equal(horizonVariants('jungle').length,4);});

test('Neon Ruins uses only distant art, keeping midrange architecture three dimensional',()=>{assert.deepEqual(horizonVariants('city'),['far-a','far-b']);assert.deepEqual(horizonPanels('city','near-a',752,64),[]);});

test('eight additional Egypt dune strips are fixed, exterior, varied and finite',()=>{
 const panels=egyptDunePanels(340,50);assert.equal(panels.length,8);assert.deepEqual(panels,egyptDunePanels(340,50));
 assert.equal(new Set(panels.map(p=>p.center)).size,8);
 assert.ok(new Set(panels.map(p=>p.height)).size>4);
 for(const p of panels){assert.ok(p.radius>=3300&&p.radius<=4100&&p.height>0);assert.equal(p.cells.length,12);for(const cell of p.cells)for(const [x,y,z] of cell.points){assert.ok(Math.hypot(x,z)>HORIZON_ART.egypt.clearance&&Number.isFinite(y));}}
});
test('Egypt silhouette cleanup removes white matte, decontaminates edge RGB and preserves opaque interior',()=>{
 const w=3,h=6,data=new Uint8ClampedArray(w*h*4);
 const set=(x,y,v)=>data.set(v,(y*w+x)*4);
 for(let x=0;x<w;x++){set(x,1,[248,248,247,205]);set(x,2,[190,163,130,190]);for(let y=3;y<h;y++)set(x,y,[134,100,71,255]);}
 set(1,5,[238,231,214,255]);
 const out=cleanEgyptRidgeRGBA(data,w,h),at=(x,y)=>Array.from(out.slice((y*w+x)*4,(y*w+x)*4+4));
 assert.equal(at(1,1)[3],0);assert.deepEqual(at(1,2),[134,100,71,190]);assert.deepEqual(at(1,5),[238,231,214,255]);assert.equal(data[(w+1)*4+3],205);
});

import {arcticBankSurface} from '../public/scenic-terrain.js';
test('fjord glacier fronts are offshore and forest strips are true-scale and terrain anchored',()=>{
 const glaciers=arcticFeaturePanels('near-a',350,54),trees=arcticFeaturePanels('near-b',470,66);
 assert.equal(glaciers.length,2);assert.equal(trees.length,112);
 for(const panel of glaciers){assert.ok(panel.radius>9600&&panel.height<=240);for(const cell of panel.cells){for(const [x,y,z] of cell.points){assert.ok(Math.abs(x)<1200&&Math.abs(z)>9200&&y>=-1);}}}
 for(const panel of trees){assert.ok(panel.height<=35&&panel.height>20);for(const cell of panel.cells)for(const p of cell.points.slice(2)){assert.ok(Math.abs(p[0])>2050);assert.ok(Math.abs(p[1]-(arcticBankSurface(p[0],p[2])-1.5))<1e-8);}}
 assert.deepEqual(trees,arcticFeaturePanels('near-b',470,66));
});

test('city skyline crops exclude the painted central smoke and white-matte source',()=>{assert.deepEqual(citySkylineCrop('far-a'),[0,300]);assert.deepEqual(citySkylineCrop('far-b'),[440,740]);});
