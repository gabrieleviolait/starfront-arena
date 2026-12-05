import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTACK_RANGES,ATTACK_RANGE_MULTIPLIERS,BARRAGE_RULES,LASER_SPEED,SHIPS} from '../public/sim.js';
import {MISSILE_RULES} from '../public/missile-guidance.js';
import {guideFleet} from '../public/guide/guide.js';
const baseline={"interceptor":[600,628],"assault":[568,620],"heavy":[549,623],"raptor":[584,657],"sentinel":[530,605],"falcon":[564,615],"renegade":[570,635],"turtle":[590,630]};
const expected=Object.fromEntries(Object.entries(baseline).map(([id,[laser,missile]])=>[id,{laser:Math.round(laser*.9*(['heavy','turtle'].includes(id)?1.05:1)),missile}]));
test('only Titan and Turtle gain 5 percent laser range; all missile ranges stay unchanged',()=>{
 assert.deepEqual(ATTACK_RANGE_MULTIPLIERS,{laser:.9,missile:1});
 assert.deepEqual(ATTACK_RANGES,expected);
 assert.equal(Object.keys(SHIPS).length,Object.keys(expected).length);
 for(const [id,[laser,missile]] of Object.entries(baseline)){
  assert.equal(ATTACK_RANGES[id].laser,Math.round(laser*.9*(['heavy','turtle'].includes(id)?1.05:1)));
  assert.equal(ATTACK_RANGES[id].missile,Math.round(missile));
 }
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
