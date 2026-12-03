import {SHIP_NOZZLES,nozzlePlumes} from '../public/ship-engines.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {PLASMA_PROFILES,plasmaGeometry,plasmaState,plasmaDimensions,prunePlasma,PLASMA_GLSL} from '../public/plasma.js';
test('all six classes have a compact idle plume and a longer boost plume',()=>{
 for(const ship of Object.keys(PLASMA_PROFILES)){
 const idle=plasmaDimensions(ship,{speed:0,boost:0});
 const cruise=plasmaDimensions(ship,{speed:.5,boost:0});
 const boost=plasmaDimensions(ship,{speed:1,boost:1});
 assert.ok(idle.length>0&&idle.length<1.4&&idle.length<cruise.length&&cruise.length<boost.length&&boost.length<14);
 assert.ok(boost.radius>idle.radius);assert.ok(boost.color.every(x=>x>=0&&x<=1));
 }
 assert.ok(plasmaDimensions('heavy',{speed:1,boost:1},.64).length>plasmaDimensions('falcon',{speed:1,boost:1},.30).length);
});
test('boost transitions are monotonic, smooth and settle when released',()=>{
 const cache=new Map(),p={id:'p',ship:'assault',vel:[0,0,0],boostBlend:0};
 assert.equal(plasmaState(cache,p,.016).boost,0);
 p.boostBlend=1;let prev=0;
 for(let i=0;i<60;i++){const s=plasmaState(cache,p,.016).boost;assert.ok(s>=prev&&s<1&&s-prev<.16);prev=s;}
 p.boostBlend=0;for(let i=0;i<150;i++){const s=plasmaState(cache,p,.016).boost;assert.ok(s<prev&&s>=0);prev=s;}assert.ok(prev<.001);
 prunePlasma(cache,[]);assert.equal(cache.size,0);
});
test('mesh is finite, tapered and contains an inner core and outer envelope',()=>{
 const a=plasmaGeometry();assert.ok(a.length%27===0&&a.length/27<1200);const markers=new Set();let base=0,tip=0;
 for(let i=0;i<a.length;i+=9){assert.ok(a.slice(i,i+9).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...a.slice(i+3,i+6))-1)<1e-5);assert.ok(a[i+2]>=-1&&a[i+2]<=0);markers.add(a[i+6]);if(a[i+2]===0)base=Math.max(base,Math.hypot(a[i],a[i+1]));if(a[i+2]===-1)tip=Math.max(tip,Math.hypot(a[i],a[i+1]));}
 assert.equal(markers.size,2);assert.ok(tip<base*.02);assert.match(PLASMA_GLSL,/return vec4/);
});

test('ship exhaust diameter is wider without changing its length or boost response',()=>{
 for(const [ship,profile] of Object.entries(PLASMA_PROFILES)){
  for(const state of [{speed:0,boost:0},{speed:.5,boost:0},{speed:1,boost:1}]){
   const d=plasmaDimensions(ship,state,.30),boost=state.boost*state.boost*(3-2*state.boost);
   const previous=.30*profile.width*(.98+.16*state.speed+.48*boost);
   assert.ok(Math.abs(d.radius/previous-1.35)<1e-10);
   assert.ok(Math.abs(d.length-(.88+2.30*state.speed+6.80*boost)*profile.length)<1e-10);
  }
 }
});
test('rear glow adds a filled aft-facing cross-section while leaving missile geometry unchanged',()=>{
 for(const [segments,sides] of [[12,20],[6,8]]){
  const base=plasmaGeometry(segments,sides),ship=plasmaGeometry(segments,sides,true);
  assert.deepEqual(ship.slice(0,base.length),base);
  const cap=ship.slice(base.length);
  assert.equal(cap.length,Math.max(16,sides)*27);
  let radius=0,centers=0;
  for(let i=0;i<cap.length;i+=9){
   assert.ok(cap.slice(i,i+9).every(Number.isFinite));
   assert.deepEqual(Array.from(cap.slice(i+3,i+9)),[0,0,-1,2,2,2]);
   assert.ok(cap[i+2]<0&&cap[i+2]>-.05);
   const r=Math.hypot(cap[i],cap[i+1]);
   if(r===0)centers++;
   radius=Math.max(radius,r);
  }
  assert.equal(centers,Math.max(16,sides));
  assert.ok(Math.abs(radius-.90)<1e-6);
 }
 assert.match(PLASMA_GLSL,/smoothstep\(\.12,\.72,dot\(N,V\)\)/);
});

test('Raven has a wider flame on all nozzles without altering other class profiles',()=>{
 assert.equal(PLASMA_PROFILES.assault.width,1.10);
 assert.deepEqual(Object.fromEntries(Object.entries(PLASMA_PROFILES).filter(([ship])=>ship!=='assault').map(([ship,profile])=>[ship,profile.width])),{interceptor:.80,turtle:1.13,heavy:1.10,raptor:.93,sentinel:1.03,renegade:.93,falcon:.77});
 for(const nozzle of [.71*.68,.37*.68,.65*.68,.34*.68]){
  for(const state of [{speed:0,boost:0},{speed:.5,boost:0},{speed:1,boost:1}]){
   const b=state.boost,previous=nozzle*.92*1.35*(.98+.16*state.speed+.48*b);
   assert.ok(Math.abs(plasmaDimensions('assault',state,nozzle).radius/previous-1.10/.92)<1e-10);
  }
 }
});

test('Renegade and Sentinel exhaust coordinates and radii are unchanged across renderers',()=>{
 const expected={
  renegade:{asset:[[0,-.25,-4.23,.54],[-2.65,-.34,-3.86,.26],[2.65,-.34,-3.86,.26]],procedural:[[0,.01,-4.30,.56],[-1.35,-.03,-3.70,.30],[1.35,-.03,-3.70,.30]],canvas:[[0,-.03,-3.84,.49],[-1.35,.025,-3.52,.25],[1.35,.025,-3.52,.25]]},
  sentinel:{asset:[[-.59,-.24,-3.65,.46],[.59,-.24,-3.65,.46]],procedural:[[-2.7145,.05,-4.90,.71],[2.7145,.05,-4.90,.71]],canvas:[[-1.35,.025,-3.53,.39],[1.35,.025,-3.53,.39]]}
 };
 for(const [ship,models] of Object.entries(expected))for(const [model,mounts] of Object.entries(models))assert.deepEqual(nozzlePlumes(SHIP_NOZZLES[ship][model],ship),mounts.map(([x,y,z,r])=>[x,y,z,r*.68]));
});
