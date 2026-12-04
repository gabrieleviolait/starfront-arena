import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_FIRE_SOURCES,cityFireParticles} from '../public/city-fire.js';
import {createCityScene} from '../public/city-scene.js';
test('city fires remain fixed in world space with bounded animated smoke, flame and sparks',()=>{
 assert.equal(CITY_FIRE_SOURCES.length,9);
 const a=cityFireParticles(2),b=cityFireParticles(2.5);
 assert.equal(a.length,9*38);assert.deepEqual(a,cityFireParticles(2));assert.notDeepEqual(a,b);
 for(const p of a){assert.ok(p.pos.every(Number.isFinite)&&p.size>0&&p.alpha>=0&&p.alpha<=1);}
 for(const k of [0,1,2])assert.ok(a.some(p=>p.kind===k&&p.alpha>0));
 assert.ok(createCityScene().length<18000);
});
