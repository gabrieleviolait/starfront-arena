import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS} from '../public/sim.js';
test('Viper standard laser damage is slightly reduced with current interceptor mobility and unchanged ADV damage',()=>{
 const s=SHIPS.interceptor;
 assert.equal(s.damage,12);assert.equal(s.rate,.13);
 assert.ok(s.damage/s.rate>90&&s.damage/s.rate<100);
 assert.equal(s.hp,70);assert.equal(s.shield,50);assert.equal(s.missileDamage,40);
 assert.equal(s.speed,104);assert.equal(s.boost,193);assert.equal(s.turn,2.45);
});
