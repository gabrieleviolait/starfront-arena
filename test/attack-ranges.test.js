import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTACK_RANGES,ATTACK_RANGE_MULTIPLIERS,BARRAGE_RULES,LASER_SPEED,SHIPS} from '../public/sim.js';
import {MISSILE_RULES} from '../public/missile-guidance.js';
import {guideFleet} from '../public/guide/guide.js';
const expected={
 interceptor:{laser:540,missile:628},
 assault:{laser:511,missile:620},
 heavy:{laser:544,missile:623},
 raptor:{laser:526,missile:657},
 sentinel:{laser:477,missile:605},
 falcon:{laser:508,missile:615},
 renegade:{laser:513,missile:635},
 turtle:{laser:584,missile:630}
};
test('Titan and Turtle gain laser range while the rest of the fleet and missile locks stay unchanged',()=>{
 assert.deepEqual(ATTACK_RANGE_MULTIPLIERS,{laser:.9,missile:1});
 assert.deepEqual(ATTACK_RANGES,expected);
 assert.equal(Object.keys(SHIPS).length,Object.keys(expected).length);
 for(const s of guideFleet()){
  assert.equal(s.laserRange,expected[s.id].laser);
  assert.equal(s.missileRange,expected[s.id].missile);
 }
});
test('heavy ships turn faster without changing their speed, boost or weapon damage',()=>{
 assert.deepEqual([SHIPS.heavy.turn,SHIPS.turtle.turn],[1.24,.76]);
 assert.deepEqual([SHIPS.heavy.speed,SHIPS.heavy.boost,SHIPS.heavy.damage,SHIPS.heavy.missileDamage],[62,117,35,60]);
 assert.deepEqual([SHIPS.turtle.speed,SHIPS.turtle.boost,SHIPS.turtle.damage,SHIPS.turtle.missileDamage],[48,89,52,76]);
 assert.ok(SHIPS.turtle.turn<SHIPS.heavy.turn&&SHIPS.heavy.turn<SHIPS.sentinel.turn);
});
test('range tuning leaves missile storm and projectile motion unchanged',()=>{
 assert.equal(BARRAGE_RULES.range,240);
 assert.equal(BARRAGE_RULES.count,18);
 assert.equal(BARRAGE_RULES.speed,330);
 assert.equal(LASER_SPEED,500);
 assert.equal(MISSILE_RULES.life,7.5);
 assert.equal(MISSILE_RULES.launchSpeed,132);
 assert.equal(MISSILE_RULES.maxSpeed,300);
 assert.equal(MISSILE_RULES.acceleration,235);
});
