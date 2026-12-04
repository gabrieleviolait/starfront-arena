import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS} from '../public/sim.js';
test('Sentinel retains its defensive stats and normal missile damage with reduced standard laser DPS',()=>{
 const s=SHIPS.sentinel;
 assert.equal(s.damage,20);assert.equal(s.rate,.28);
 assert.ok(s.damage/s.rate<SHIPS.falcon.damage/SHIPS.falcon.rate);
 assert.equal(s.hp,135);assert.equal(s.shield,185);assert.equal(s.missileDamage,50);
 assert.equal(s.speed,78);assert.equal(s.boost,150);
});
