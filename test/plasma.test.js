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
