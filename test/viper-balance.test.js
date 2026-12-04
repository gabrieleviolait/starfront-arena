import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS} from '../public/sim.js';
test('Viper standard laser damage is slightly reduced without changing its interceptor mobility or ADV damage',()=>{
 const s=SHIPS.interceptor;
 assert.equal(s.damage,12);assert.equal(s.rate,.13);
 assert.ok(s.damage/s.rate>90&&s.damage/s.rate<100);
 assert.equal(s.hp,70);assert.equal(s.shield,50);assert.equal(s.missileDamage,40);
 assert.equal(s.speed,106);assert.equal(s.boost,197);assert.equal(s.turn,2.45);
});
