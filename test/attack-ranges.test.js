import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTACK_RANGES,ATTACK_RANGE_MULTIPLIERS,BARRAGE_RULES,LASER_SPEED,SHIPS} from '../public/sim.js';
import {MISSILE_RULES} from '../public/missile-guidance.js';
import {guideFleet} from '../public/guide/guide.js';
const baseline={"interceptor":[579,620],"assault":[568,620],"heavy":[549,623],"raptor":[584,657],"sentinel":[530,605],"falcon":[564,615],"renegade":[570,635],"turtle":[590,630]};
const expected={"interceptor":{"laser":521,"missile":589},"assault":{"laser":511,"missile":589},"heavy":{"laser":494,"missile":592},"raptor":{"laser":526,"missile":624},"sentinel":{"laser":477,"missile":575},"falcon":{"laser":508,"missile":584},"renegade":{"laser":513,"missile":603},"turtle":{"laser":531,"missile":599}};
test('all eight classes preserve previous relative weapon ranges at 90/95 percent',()=>{
 assert.deepEqual(ATTACK_RANGE_MULTIPLIERS,{laser:.9,missile:.95});
 assert.deepEqual(ATTACK_RANGES,expected);
 assert.equal(Object.keys(SHIPS).length,Object.keys(expected).length);
 for(const [id,[laser,missile]] of Object.entries(baseline)){
  assert.equal(ATTACK_RANGES[id].laser,Math.round(laser*.9));
  assert.equal(ATTACK_RANGES[id].missile,Math.round(missile*.95));
 }
 for(const s of guideFleet()){
  assert.equal(s.laserRange,expected[s.id].laser);
  assert.equal(s.missileRange,expected[s.id].missile);
 }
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
