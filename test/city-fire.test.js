import test from 'node:test';
import assert from 'node:assert/strict';
import {assertCityBudget} from './city-budget.js';
import {CITY_FIRE_SOURCES,cityFireParticles} from '../public/city-fire.js';
import {createCityScene} from '../public/city-scene.js';
test('city fires remain fixed in world space with bounded animated smoke, flame and sparks',()=>{
 assert.equal(CITY_FIRE_SOURCES.length,17);assert.equal(CITY_FIRE_SOURCES.filter(s=>s.distant).length,8);
 const a=cityFireParticles(2),b=cityFireParticles(2.5);
 assert.equal(a.length,9*38+8*23);assert.deepEqual(a,cityFireParticles(2));assert.notDeepEqual(a,b);
 for(const p of a){assert.ok(p.pos.every(Number.isFinite)&&p.size>0&&p.alpha>=0&&p.alpha<=1);}
 for(const k of [0,1,2])assert.ok(a.some(p=>p.kind===k&&p.alpha>0));
 assertCityBudget(createCityScene());
});

import {cityConnectionTowers} from '../public/scenic-terrain.js';
import {CITY_FLOOR} from '../public/city-map.js';
test('new fire emitters sit on permanent outer tower roofs in all eight directions',()=>{
 const towers=cityConnectionTowers(CITY_FLOOR).filter(b=>b.burning);
 const distant=CITY_FIRE_SOURCES.filter(s=>s.distant);
 for(const fire of distant){const b=towers.find(b=>b.seed===fire.seed);assert.ok(b);assert.deepEqual(fire.pos,[b.x,CITY_FLOOR+b.h+2,b.z]);}
 assert.equal(new Set(distant.map(s=>Math.floor((Math.atan2(s.pos[2],s.pos[0])+2*Math.PI)%(2*Math.PI)/(Math.PI/4)))).size,8);
});
