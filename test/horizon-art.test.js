import test from 'node:test';
import assert from 'node:assert/strict';
import {HORIZON_ART,HORIZON_VARIANTS,horizonVariants,horizonPanels,egyptDunePanels,cleanEgyptRidgeRGBA,arcticFeaturePanels,citySkylineCrop,egyptArtworkCrop,cleanSandEdges,egyptFeaturePanels,egyptFeatureAlpha,egyptCliffReturn,featherEgyptCliffCrest} from '../public/horizon-art.js';
test('all terrestrial horizon layers use permanent exterior coordinates and bounded geometry',()=>{
 for(const [map,profile] of Object.entries(HORIZON_ART)){
  const panels=HORIZON_VARIANTS.flatMap(v=>horizonPanels(map,v,750,80));
  assert.equal(panels.length,map==='arctic'?155:map==='city'?8:map==='egypt'?12:16);
  assert.equal(new Set(panels.slice(0,8).map(x=>x.center)).size,8);
  assert.ok(panels.slice(0,8).every(x=>x.radius===profile.far));
  if(map!=='arctic')assert.ok(panels.slice(8).every(x=>x.radius===profile.near));
  for(const panel of panels){assert.equal(panel.cells.length,12);for(const cell of panel.cells)for(const p of cell.points){assert.ok(p.every(Number.isFinite));assert.ok(Math.hypot(p[0],p[2])>profile.clearance);}}
  assert.deepEqual(panels,HORIZON_VARIANTS.flatMap(v=>horizonPanels(map,v,750,80)));
 }
 assert.deepEqual(horizonPanels('space','far-a',750,80),[]);
 assert.deepEqual(horizonPanels('carrier','far-a',750,80),[]);
});

test('Egypt legacy architecture strip stays retired while the near scenery is separated',()=>{assert.deepEqual(horizonVariants('egypt'),['far-a','far-b','near-b']);assert.deepEqual(horizonPanels('egypt','near-a',440,102),[]);assert.equal(horizonVariants('jungle').length,4);});

test('Neon Ruins uses only distant art, keeping midrange architecture three dimensional',()=>{assert.deepEqual(horizonVariants('city'),['far-a','far-b']);assert.deepEqual(horizonPanels('city','near-a',752,64),[]);});

test('eight additional Egypt dune strips are fixed, exterior, varied and finite',()=>{
 const panels=egyptDunePanels(340,50);assert.equal(panels.length,8);assert.deepEqual(panels,egyptDunePanels(340,50));
 assert.equal(new Set(panels.map(p=>p.center)).size,8);
 assert.ok(new Set(panels.map(p=>p.height)).size>4);
 for(const p of panels){assert.ok(p.radius>=4100&&p.radius<=4900&&p.height>0);assert.equal(p.cells.length,12);for(const cell of p.cells)for(const [x,y,z] of cell.points){assert.ok(Math.hypot(x,z)>HORIZON_ART.egypt.clearance&&Number.isFinite(y));}}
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
 assert.equal(glaciers.length,2);assert.equal(trees.length,151);
 for(const panel of glaciers){assert.ok(panel.radius>9600&&panel.height<=240);for(const cell of panel.cells){for(const [x,y,z] of cell.points){assert.ok(Math.abs(x)<1200&&Math.abs(z)>9200&&y>=-1);}}}
 for(const panel of trees){assert.ok(panel.height<=35&&panel.height>20);for(const cell of panel.cells)for(const p of cell.points.slice(2)){assert.ok(Math.abs(p[0])>2050);assert.ok(Math.abs(p[1]-(arcticBankSurface(p[0],p[2])-1.5))<1e-8);}}
 assert.ok(trees.some(p=>p.cells[0].points.some(([x])=>Math.abs(x)>4000)));
 assert.deepEqual(trees,arcticFeaturePanels('near-b',470,66));
});

test('city skyline crops exclude the painted central smoke and white-matte source',()=>{assert.deepEqual(citySkylineCrop('far-a'),[0,300]);assert.deepEqual(citySkylineCrop('far-b'),[440,740]);});

test('dune art is not duplicated in the architecture strip and dune ends taper to ground',()=>{
 assert.deepEqual(egyptArtworkCrop('dunes',754),[0,365]);assert.deepEqual(egyptArtworkCrop('near-b',754),[555,720]);assert.deepEqual(egyptArtworkCrop('settlement',754),[365,550]);
 for(const p of egyptDunePanels(365,50)){const first=p.cells[0].points,last=p.cells.at(-1).points;assert.ok(first[0][1]-first[3][1]<p.height*.05);assert.ok(last[1][1]-last[2][1]<p.height*.05);}
});
test('sand matte correction removes pale edge without altering saturated interior',()=>{
 const w=7,h=7,d=new Uint8ClampedArray(w*h*4);for(let y=1;y<6;y++)for(let x=1;x<6;x++)d.set([167,112,65,255],(y*w+x)*4);d.set([240,239,235,255],(3*w+1)*4);d.set([230,184,110,255],(3*w+3)*4);
 const a=cleanSandEdges(d,w,h);assert.ok(a[(3*w+1)*4+3]<255);assert.deepEqual(Array.from(a.slice((3*w+3)*4,(3*w+3)*4+4)),[230,184,110,255]);
});

test('Egypt settlement and cliffs occupy independent depth bands with visible angular gaps',()=>{
 const cliffs=egyptFeaturePanels('cliff',354,50),towns=egyptFeaturePanels('settlement',185,50);
 assert.equal(cliffs.length,4);assert.equal(towns.length,4);
 for(let i=0;i<4;i++){
  const a=cliffs[i],b=towns[i];
  assert.ok(a.radius>=9000&&a.radius-b.radius>=3000&&a.radius<HORIZON_ART.egypt.far);
  assert.ok(a.height/a.radius<.04);
  assert.ok(a.cells[0].points[0][1]-a.cells[0].points[3][1]<a.height*.12);
  assert.ok(Math.abs(a.center-b.center)-(a.span+b.span)/2>.08);
  assert.ok(a.height>b.height);
  for(const p of [a,b])for(const c of p.cells)for(const v of c.points)assert.ok(v.every(Number.isFinite));
 }
 assert.deepEqual(cliffs,horizonPanels('egypt','near-b',354,50));
});
test('Egypt solid feature alpha preserves lateral coverage and blends only the ground contact',()=>{
 const w=9,h=8,d=new Uint8ClampedArray(w*h*4);
 for(let y=1;y<h;y++)for(let x=0;x<w;x++)d.set([140,90,54,220],(y*w+x)*4);
 const a=egyptFeatureAlpha(d,w,h),at=(x,y)=>a[(y*w+x)*4+3];
 assert.equal(at(0,2),255);assert.equal(at(w-1,2),255);
 assert.equal(at(4,0),0);assert.equal(at(4,h-1),0);
 assert.ok(at(4,h-2)>0&&at(4,h-2)<255);
 assert.equal(d[(2*w)*4+3],220);
});

import {CITY_SKYLINE_VARIANTS,CITY_SKYLINE_SPAN,citySkylinePanels} from '../public/horizon-art.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('four verified new panoramas cover every angle including the wrap seam without transparent edge gaps',()=>{
 const tau=Math.PI*2,panels=CITY_SKYLINE_VARIANTS.flatMap(v=>citySkylinePanels(v,1536,256));
 assert.equal(panels.length,8);assert.ok(panels.every(p=>p.cells.length===24&&p.radius===6400&&p.height<=790));
 assert.equal(new Set(panels.map(p=>p.center)).size,8);
 for(let i=0;i<3600;i++){
  const a=i*tau/3600,distance=p=>Math.abs(Math.atan2(Math.sin(a-p.center),Math.cos(a-p.center)));
  // Horizontal alpha feather occupies 7.5% at either edge.
  assert.ok(panels.some(p=>distance(p)<=CITY_SKYLINE_SPAN*(.5-.075)+1e-8),'uncovered angle '+a);
 }
 assert.deepEqual(panels,CITY_SKYLINE_VARIANTS.flatMap(v=>citySkylinePanels(v,1536,256)));
 const pack=new URL('../public/assets/infinite-horizons/city/',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('skyline-v2.json',pack),'utf8'));
 assert.deepEqual(manifest.assets.map(a=>a.name),CITY_SKYLINE_VARIANTS);
 for(const a of manifest.assets){
  const b=readFileSync(new URL(a.file,pack));assert.equal(b.length,a.bytes);
  assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);
  assert.equal(b.toString('ascii',8,12),'WEBP');assert.deepEqual(a.size,[1536,256]);
 }
 const fallback=horizonVariants('city').flatMap(v=>horizonPanels('city',v,300,74));
 for(let i=0;i<360;i++){const a=i*tau/360;assert.ok(fallback.some(p=>Math.abs(Math.atan2(Math.sin(a-p.center),Math.cos(a-p.center)))<=CITY_SKYLINE_SPAN*(.5-.075)+1e-8));}
});

test('Egypt cliff return joins solid rock without an internal alpha seam',()=>{
 const w=30,h=12,d=new Uint8ClampedArray(w*h*4);
 for(let y=3;y<h-3;y++)for(let x=0;x<w;x++)d.set([155,103,63,x>=w-2?90:255],(y*w+x)*4);
 const joined=egyptCliffReturn(d,w,h),a=(x,y)=>joined.data[(y*joined.width+x)*4+3];
 for(let y=3;y<h-3;y++)for(let x=w-3;x<=w+2;x++)assert.equal(a(x,y),255);
 assert.equal(a(w,0),0);assert.equal(a(w,h-1),0);
 assert.equal(d[(4*w+w-1)*4+3],90);
});

test('distant cliff crest feather removes a hard crop without altering interior or natural sky',()=>{
 const w=12,h=40,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x>3||y>9)data.set([140,90,54,255],(y*w+x)*4);
 const a=featherEgyptCliffCrest(data,w,h),alpha=(x,y)=>a[(y*w+x)*4+3];
 assert.equal(alpha(8,0),0);assert.equal(alpha(8,20),255);assert.equal(alpha(0,0),0);assert.equal(alpha(0,10),255);
 assert.equal(data[8*4+3],255);
});
