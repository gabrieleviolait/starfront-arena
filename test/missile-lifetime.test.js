import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSILE_RULES,missileRules} from '../public/missile-guidance.js';
import {makeWorld,spawn,setInput,step,TICK,SHIPS} from '../public/sim.js';
test('standard and Overdrive guided missile lifetimes are 7.5 seconds with unchanged speeds',()=>{
 assert.equal(MISSILE_RULES.life,7.5);
 assert.equal(missileRules({chaoz:true}).life,7.5);
 assert.equal(MISSILE_RULES.launchSpeed,132);
 assert.equal(MISSILE_RULES.acceleration,235);
 assert.equal(MISSILE_RULES.maxSpeed,300);
 assert.equal(missileRules({chaoz:true}).maxSpeed,600);
});
test('a standard missile survives its old lifetime but expires at the new limit',()=>{
 const w=makeWorld();w.disableHazards=true;
 // Isolate projectile lifetime from target guidance and arena boundaries.
 const p=spawn(w,'p','Pilot','assault');Object.assign(p,{pos:[0,0,0],anchored:true,protect:0});
 w.shots.push({id:w.nextShot++,owner:p.id,pos:[0,0,0],vel:[0,0,0],speed:0,life:MISSILE_RULES.life,damage:20,missile:true,target:null});
 // The projectile advances normally; reposition each tick to isolate lifetime.
 for(let i=0;i<132;i++){if(w.shots[0])w.shots[0].pos=[0,0,0];step(w,TICK);}
 assert.equal(w.shots.length,1);
 for(let i=0;i<19;i++){if(w.shots[0])w.shots[0].pos=[0,0,0];step(w,TICK);}
 assert.equal(w.shots.length,0);
});
