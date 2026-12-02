import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,neutral} from '../public/sim.js';
import {createTutorial} from '../public/tutorial.js';
test('tutorial movement, weapon restrictions, stationary targets, duel and retry',()=>{
 const w=makeWorld();spawn(w,'local','Pilot','assault');const tut=createTutorial(w,'local');
 const tick=(n,i)=>{for(let j=0;j<n;j++)tut.tick({...neutral(),throttle:-.32/.68,...i})};
 assert.equal(tut.phase,0);assert.equal(w.players.size,1);
 tick(14,{throttle:1});tick(14,{throttle:-1});tick(14,{yaw:1});tick(14,{pitch:1});assert.equal(tut.phase,1);
 let drone=w.players.get('tutorial-target'),initial=[...drone.pos];tick(20,{fire:true});assert.equal(tut.phase,1);assert.equal(w.shots.length,0);assert.ok(drone.pos.every((v,i)=>Math.abs(v-initial[i])<1e-8));
 tick(60,{missile:true});assert.equal(tut.phase,2);tick(25,{missile:true});assert.equal(tut.phase,2);assert.equal(w.shots.length,0);
 tick(65,{fire:true});assert.equal(tut.phase,3);let p=w.players.get('local'),hp=p.hp;tick(1,{repairShield:true});assert.equal(tut.phase,3);tick(1,{repairHp:true});assert.ok(p.hp>hp);assert.equal(p.hpCd,30);tick(25,{});assert.equal(tut.phase,4);p=w.players.get('local');const shield=p.shield;tick(1,{repairHp:true});assert.equal(tut.phase,4);tick(1,{repairShield:true});assert.ok(p.shield>shield);assert.equal(p.shieldCd,20);tick(25,{});assert.equal(tut.phase,5);const target=w.players.get('tutorial-target');assert.equal(target.bot,true);
 // Deterministic near-death fixture verifies that a real projectile kill advances the duel.
 Object.assign(target,{pos:[0,0,-24],vel:[0,0,0],yaw:Math.PI,hp:1,shield:0,protect:0});Object.assign(w.players.get('local'),{pos:[0,0,0],yaw:0,pitch:0,vel:[0,0,0]});
 tick(14,{fire:true});assert.equal(tut.done,true);assert.equal(tut.phase,6);tut.retry();assert.equal(tut.phase,0);assert.equal(tut.done,false);
});
