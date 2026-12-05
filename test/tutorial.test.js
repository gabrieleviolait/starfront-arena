import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,neutral} from '../public/sim.js';
import {createTutorial,TUTORIAL_LESSONS} from '../public/tutorial.js';
test('tutorial movement, weapon restrictions, stationary targets, duel and retry',()=>{
 const w=makeWorld();spawn(w,'local','Pilot','assault',false,'woodland');const tut=createTutorial(w,'local');
 const tick=(n,i)=>{for(let j=0;j<n;j++)tut.tick({...neutral(),throttle:-.32/.68,...i})};
 assert.equal(tut.phase,0);assert.equal(w.players.size,1);
 tick(14,{throttle:1});tick(14,{throttle:-1});tick(14,{yaw:1});tick(14,{pitch:1});assert.equal(tut.phase,1);
 assert.equal(w.players.get('local').livery,'woodland');
 let drone=w.players.get('tutorial-target'),initial=[...drone.pos];tick(20,{fire:true});assert.equal(tut.phase,1);assert.equal(w.shots.length,0);assert.ok(drone.pos.every((v,i)=>Math.abs(v-initial[i])<1e-8));
 for(let i=0;i<60&&tut.phase===1;i++)tick(1,{missile:true});
 assert.equal(tut.phase,2);assert.ok(w.events.some(e=>e.type==='hit'&&e.missile&&e.amount>0));
 tick(25,{missile:true});assert.equal(tut.phase,2);assert.equal(w.shots.length,0);
 for(let i=0;i<65&&tut.phase===2;i++)tick(1,{fire:true});
 assert.equal(tut.phase,3);assert.ok(w.events.some(e=>e.type==='hit'&&!e.missile&&e.amount>0));
 let p=w.players.get('local'),hp=p.hp;tick(1,{repairShield:true});assert.equal(tut.phase,3);tick(1,{repairHp:true});assert.ok(p.hp>hp);assert.equal(p.hpCd,27);tick(25,{});assert.equal(tut.phase,4);p=w.players.get('local');const shield=p.shield;tick(1,{repairHp:true});assert.equal(tut.phase,4);tick(1,{repairShield:true});assert.ok(p.shield>shield);assert.equal(p.shieldCd,18);tick(25,{});assert.equal(tut.phase,5);
 assert.equal(w.players.get('local').ship,'assault');tick(1,{skill:true});
 for(let j=0;j<90&&tut.phase===5;j++)tick(1,{});
 assert.equal(tut.phase,6);assert.equal(w.players.get('local').ship,'interceptor');
 tick(1,{skill:true});assert.equal(w.players.get('local').stealthActive,true);
 tick(34,{});tick(1,{skill:true});assert.equal(w.players.get('local').stealthActive,false);
 tick(25,{});assert.equal(tut.phase,7);assert.equal(w.players.get('local').ship,'sentinel');
 const defended=w.players.get('local'),before=[defended.hp,defended.shield];tick(1,{skill:true});
 assert.ok(defended.barrierUntil>w.time);tick(40,{});assert.deepEqual([defended.hp,defended.shield],before);assert.ok(w.events.some(e=>e.type==='barrierBlock'));
 for(let j=0;j<120&&tut.phase===7;j++)tick(1,{});
 assert.equal(tut.phase,8);assert.equal(w.players.get('local').ship,'assault');
 // The scripted drones demonstrate acquisition, retention and reacquisition, then wait for F.
 const pilot=w.players.get('local');
 for(let j=0;j<90;j++)tick(1,{});
 assert.equal(tut.phase,8);assert.equal(pilot.lockId,'tutorial-target');assert.equal(pilot.lockRetained,true);
 tick(1,{changeLock:true});tick(10,{});assert.equal(pilot.lockId,'tutorial-target-b');assert.equal(pilot.manualLockId,'tutorial-target-b');
 tick(1,{changeLock:true});assert.equal(pilot.lockId,null);
 for(let j=0;j<160&&tut.phase===8;j++)tick(1,{});
 assert.equal(tut.phase,9);const target=w.players.get('tutorial-target');assert.equal(target.bot,true);
 // Isolate duel completion: the live opponent now repairs and maneuvers autonomously.
 // Freeze only this fixture and put its recovery kits on cooldown; real projectiles must still kill it.
 Object.assign(target,{pos:[0,0,-24],vel:[0,0,0],yaw:Math.PI,hp:1,shield:0,protect:0,anchored:true,hpCd:27,shieldCd:18,damageAgo:0});Object.assign(w.players.get('local'),{pos:[0,0,0],yaw:0,pitch:0,vel:[0,0,0]});
 for(let j=0;j<14&&!tut.done;j++)tick(1,{fire:true});assert.ok(w.events.some(e=>e.type==='hit'&&e.owner==='local'&&e.id===target.id));assert.equal(tut.done,true);assert.equal(tut.phase,TUTORIAL_LESSONS);tut.retry();assert.equal(tut.phase,0);assert.equal(tut.done,false);assert.equal(w.players.get('local').livery,'woodland');
});
