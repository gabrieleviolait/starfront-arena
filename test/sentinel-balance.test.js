import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,ATTACK_RANGES,BARRIER_RULES,SHIP_SKILLS,makeWorld,spawn,setInput,step,TICK} from '../public/sim.js';
test('Sentinel trades some boost and turning agility for stronger laser salvos, keeping missiles and defenses unchanged',()=>{
 const s=SHIPS.sentinel;
 assert.equal(s.damage,24);assert.equal(s.rate,.28);
 assert.ok(Math.abs(s.damage/s.rate-85.71428571428571)<1e-8);
 assert.ok(s.damage/s.rate<SHIPS.falcon.damage/SHIPS.falcon.rate);
 assert.equal(s.hp,135);assert.equal(s.shield,185);assert.equal(s.missileDamage,50);
 assert.equal(s.speed,78);assert.equal(s.boost,144);assert.equal(s.turn,1.50);
 assert.deepEqual(ATTACK_RANGES.sentinel,{laser:477,missile:605});
 assert.equal(SHIP_SKILLS.sentinel,BARRIER_RULES);
 assert.equal(BARRIER_RULES.duration,3);assert.equal(BARRIER_RULES.cooldown,45);
});
test('Sentinel laser salvo delivers the new total damage in the shared simulation',()=>{
 const w=makeWorld();w.disableHazards=true;
 const p=spawn(w,'sentinel','Sentinel','sentinel');
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,anchored:true,protect:0});
 setInput(w,p,{fire:true});step(w,TICK);
 const shots=w.shots.filter(s=>s.owner===p.id&&!s.missile);
 assert.ok(shots.length>0);
 assert.equal(shots.reduce((sum,s)=>sum+s.damage,0),24);
});
