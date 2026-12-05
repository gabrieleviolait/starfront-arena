import test from 'node:test';
import assert from 'node:assert/strict';
import {ATTACK_RANGES,ATTACK_RANGE_MULTIPLIERS,BARRAGE_RULES,LASER_SPEED,SHIPS,makeWorld,setInput,spawn,step,TICK} from '../public/sim.js';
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
 turtle:{laser:627,missile:630}
};
test('Turtle gains laser range with the established missile lock ranges',()=>{
 assert.deepEqual(ATTACK_RANGE_MULTIPLIERS,{laser:.9,missile:1});
 assert.deepEqual(ATTACK_RANGES,expected);
 assert.equal(Object.keys(SHIPS).length,Object.keys(expected).length);
 for(const s of guideFleet()){
  assert.equal(s.laserRange,expected[s.id].laser);
  assert.equal(s.missileRange,expected[s.id].missile);
 }
});
test('Titan and Turtle have higher laser salvo damage with the existing flight stats and missile damage',()=>{
 assert.deepEqual([SHIPS.heavy.turn,SHIPS.turtle.turn],[1.24,.76]);
 assert.deepEqual([SHIPS.heavy.speed,SHIPS.heavy.boost,SHIPS.heavy.damage,SHIPS.heavy.missileDamage],[62,117,51,60]);
 assert.deepEqual([SHIPS.turtle.speed,SHIPS.turtle.boost,SHIPS.turtle.damage,SHIPS.turtle.missileDamage],[48,89,68,76]);
 assert.ok(SHIPS.turtle.turn<SHIPS.heavy.turn&&SHIPS.heavy.turn<SHIPS.sentinel.turn);
});
test('guided missile reloads are class-specific and respected by simulation and guide',()=>{
 const reloads={heavy:1.6,turtle:1.6,raptor:2.7,renegade:2.9,assault:3.0,falcon:3.0};
 for(const ship of Object.keys(SHIPS)){
  const expected=reloads[ship]??3.2;
  const w=makeWorld();w.disableHazards=true;
  const attacker=spawn(w,'a','A',ship),target=spawn(w,'b','B','turtle');
  Object.assign(attacker,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0,lockId:target.id,lockTime:1});
  Object.assign(target,{pos:[0,0,-250],anchored:true,protect:0});
  const fire=()=>{setInput(w,attacker,{missile:true});step(w,TICK);};
  const launches=()=>w.events.filter(event=>event.type==='fire'&&event.missile&&event.id===attacker.id).length;
  fire();
  assert.equal(attacker.missileCd,expected,ship);
  assert.equal(launches(),1,ship);
  for(let tick=1;tick<Math.round(expected/TICK);tick++)fire();
  assert.equal(launches(),1,ship);
  fire();
  if(launches()===1)fire();
  assert.equal(launches(),2,ship);
  assert.equal(guideFleet().find(entry=>entry.id===ship).missileReload,expected,ship);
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
