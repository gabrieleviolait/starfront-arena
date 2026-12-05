import test from 'node:test';
import assert from 'node:assert/strict';
import {assertCityBudget} from './city-budget.js';
import {CITY_LED_RATE,cityLedIntensity,createCityScene,CITY_SURFACE_GLSL} from '../public/city-scene.js';
import {CITY_FACADES,createFacadePattern} from '../public/city-facades.js';

test('architectural white LEDs have a slow, smooth cycle with complete on/off and independent phases',()=>{
 const period=2*Math.PI/CITY_LED_RATE;
 assert.ok(period>18&&period<22);
 assert.equal(cityLedIntensity(0),1);
 assert.equal(cityLedIntensity(period/2),0);
 assert.equal(cityLedIntensity(period),1);
 assert.equal(cityLedIntensity(0,4),0);
 for(let i=0;i<1000;i++){
  const t=i*.025;
  assert.ok(Math.abs(cityLedIntensity(t+.025)-cityLedIntensity(t))<.02);
 }
 assert.match(CITY_SURFACE_GLSL,/ledPower/);
});
test('all facade styles have dark cladding, fixed white windows and phased windows',()=>{
 for(let i=0;i<CITY_FACADES.length;i++){
  const p=createFacadePattern(i);
  assert.ok(p.windows.some(w=>w.color==='#ffffff'&&!w.animated));
  assert.ok(p.windows.some(w=>w.animated));
  assert.deepEqual(p,createFacadePattern(i));
 }
});
test('city has finite static and phased white architectural details',()=>{
 const faces=createCityScene();
 for(const mode of [6,7]){
  const lights=faces.filter(f=>f.mode===mode);
  assert.ok(lights.length>20);
  assert.ok(lights.every(f=>f.color.every(v=>v===1)&&f.points.flat().every(Number.isFinite)));
 }
 assertCityBudget(faces);
});
