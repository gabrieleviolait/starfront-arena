import test from 'node:test';
import assert from 'node:assert/strict';
import {JUNGLE_FLOOR,jungleRiver} from '../public/jungle-map.js';
import {jungleRidges,jungleHorizon} from '../public/scenic-terrain.js';
import {JUNGLE_WATERFALL,waterfallRidgeProfile,jungleWaterfallFaces,waterfallMist,waterfallCoverage,waterfallCenter,waterfallWidth} from '../public/jungle-waterfall.js';
test('upstream waterfall changes only a local ridge sector',()=>{
 for(let i=0;i<144;i++)for(let j=0;j<=14;j++){
  const a=i/144*Math.PI*2,t=j/14,r=2700+2050*t,h=100,p=waterfallRidgeProfile(a,t,JUNGLE_FLOOR,r,h);
  if(Math.abs(i-JUNGLE_WATERFALL.sector)>=2||j<=2||j>=6)assert.deepEqual(p,[r,h]);
 }
 assert.notDeepEqual(waterfallRidgeProfile(110/144*Math.PI*2,4/14,JUNGLE_FLOOR,3285,100),[3285,100]);
});
test('waterfall follows the ridge, reaches the river and stays outside gameplay',()=>{
 const faces=jungleWaterfallFaces(jungleRidges(JUNGLE_FLOOR),JUNGLE_FLOOR);
 assert.ok(faces.length>=8&&faces.length<150);
 assert.deepEqual(faces,jungleWaterfallFaces(jungleRidges(JUNGLE_FLOOR),JUNGLE_FLOOR));
 const points=faces.flatMap(f=>f.points);
 assert.ok(points.every(p=>p.every(Number.isFinite)&&p[2]<-2600));
 assert.ok(Math.max(...points.map(p=>p[1]))>250);
 const lowest=points.reduce((a,b)=>b[1]<a[1]?b:a);
 assert.ok(lowest[1]<JUNGLE_FLOOR+8);
 assert.ok(Math.abs(lowest[0]-jungleRiver(lowest[2]))<80);
 assert.ok(jungleHorizon(JUNGLE_FLOOR).some(f=>f.material===JUNGLE_WATERFALL.material));
});
test('animated spray is bounded, deterministic and rises above the river',()=>{
 const a=waterfallMist(1,JUNGLE_FLOOR),b=waterfallMist(2,JUNGLE_FLOOR);
 assert.equal(a.length,72);assert.deepEqual(a,waterfallMist(1,JUNGLE_FLOOR));assert.notDeepEqual(a,b);
 assert.ok(a.every(p=>p.position.every(Number.isFinite)&&p.position[2]<-2500&&p.radius>0&&p.alpha>=0&&p.alpha<=.42));
});

test('water channel is continuous with soft banks and connects to the river center',()=>{
 for(let z=-3480;z<=-2720;z+=10){
  const x=waterfallCenter(z);
  assert.ok(waterfallCoverage(x,z)>.8);
  assert.equal(waterfallCoverage(x+waterfallWidth(z)+15,z),0);
 }
 assert.equal(waterfallCenter(-2680),jungleRiver(-2680));
 assert.equal(waterfallCoverage(315,-3700),0);
});
