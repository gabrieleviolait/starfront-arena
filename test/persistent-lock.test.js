import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,snapshot,ATTACK_RANGES,LOCK_TRACK_RANGE,LOCK_TRACK_SECONDS,LOCK_TIME,TICK} from '../public/sim.js';
import {missileLocked} from '../public/contact-colors.js';
function setup(bot=false){
 const w=makeWorld('space');w.disableHazards=true;
 const p=spawn(w,'p','P','assault',bot),a=spawn(w,'a','A','heavy'),b=spawn(w,'b','B','heavy');
 for(const [q,pos] of [[p,[0,0,0]],[a,[0,-.2,-90]],[b,[90,0,0]]])Object.assign(q,{pos,yaw:0,pitch:0,roll:0,vel:[0,0,0],anchored:true,protect:0,skillCd:100,cd:100,missileCd:100});
 return {w,p,a,b};
}
const ticks=(w,n)=>{for(let i=0;i<n;i++)step(w);};
const acquire=(w,p)=>{ticks(w,Math.ceil(LOCK_TIME/TICK));assert.equal(p.lockTime,1);assert.equal(p.lockRetained,true);};
const pressF=(w,p)=>{setInput(w,p,{changeLock:true});setInput(w,p,{});step(w);};
test('automatic acquisition persists when another enemy becomes better centered; F switches to that enemy',()=>{
 const {w,p,a,b}=setup();acquire(w,p);
 a.pos=[20,-.2,-90];b.pos=[0,-.2,-100];step(w);
 assert.equal(p.lockId,a.id);assert.equal(p.manualLockId,null);
 pressF(w,p);assert.equal(p.lockId,b.id);assert.equal(p.manualLockId,b.id);assert.ok(p.lockTime<.2);
 b.pos=[90,0,0];a.pos=[-90,0,0];
 pressF(w,p);assert.equal(p.lockId,null);assert.equal(p.manualLockId,null);assert.equal(p.lockRetained,false);
 a.pos=[0,-.2,-90];acquire(w,p);assert.equal(p.lockId,a.id);assert.equal(p.manualLockId,null);
});
test('target memory survives loss of firing cone but missiles cannot fire until reacquired',()=>{
 const {w,p,a,b}=setup();acquire(w,p);
 p.missileCd=0;a.pos=[100,0,0];b.pos=[0,-.2,-90];
 for(let i=0;i<20;i++){setInput(w,p,{missile:true});step(w);}
 assert.equal(p.lockId,a.id);assert.equal(p.lockTime,0);assert.ok(p.lockLostTime>0);assert.ok(!missileLocked(p,a));
 assert.ok(!w.shots.some(s=>s.owner===p.id&&s.missile));
 const wire=snapshot(w).players.find(q=>q.id===p.id);assert.equal(wire.lockRetained,true);assert.ok(wire.lockLostTime>0);
 a.pos=[0,-.2,-110];b.pos=[90,0,0];setInput(w,p,{});step(w);
 assert.equal(p.lockId,a.id);assert.equal(p.lockLostTime,0);assert.ok(p.lockTime<.2);
 ticks(w,Math.ceil(LOCK_TIME/TICK));assert.equal(p.lockTime,1);
 setInput(w,p,{missile:true});step(w);assert.ok(w.shots.some(s=>s.owner===p.id&&s.missile&&s.target===a.id));
});
test('tracking expires after five continuous seconds outside view and auto acquires the next candidate',()=>{
 const {w,p,a,b}=setup();acquire(w,p);a.pos=[100,0,0];b.pos=[0,-.2,-90];
 const n=Math.round(LOCK_TRACK_SECONDS/TICK);
 ticks(w,n-1);assert.equal(p.lockId,a.id);assert.equal(p.lockTime,0);
 step(w);assert.equal(p.lockId,b.id);assert.equal(p.manualLockId,null);assert.ok(p.lockTime<.2);
});
test('peripheral visible enemy resets lost timer even outside missile firing cone',()=>{
 const {w,p,a}=setup();acquire(w,p);a.pos=[100,0,0];ticks(w,60);assert.ok(p.lockLostTime>2.9);
 a.pos=[55,0,-100];step(w);assert.equal(p.lockId,a.id);assert.equal(p.lockLostTime,0);assert.equal(p.lockTime,0);
 a.pos=[100,0,0];ticks(w,60);assert.equal(p.lockId,a.id);
});
test('range, death, completed stealth and spawn protection invalidate tracking immediately',()=>{
 for(const why of ['range','death','cloak','protect']){
  const {w,p,a,b}=setup();acquire(w,p);b.pos=[0,-.2,-100];
  if(why==='range')a.pos=[0,0,-(ATTACK_RANGES[p.ship].missile*LOCK_TRACK_RANGE+1)];
  if(why==='death'){a.dead=10;a.hp=0;}
  if(why==='cloak'){a.ship='interceptor';a.stealthActive=true;a.stealthHidden=true;a.stealthSince=w.time-2;a.stealthUntil=w.time+10;}
  if(why==='protect')a.protect=10;
  step(w);assert.equal(p.lockId,b.id,why);assert.equal(p.manualLockId,null,why);
 }
});
test('bot also preserves a completed lock and cannot fire at a different centered target',()=>{
 const {w,p,a,b}=setup(true);
 // Start with an already confirmed lock: this test exercises retention, not the bot approach phase.
 Object.assign(p,{lockId:a.id,lockTime:1,lockRetained:true,lockLostTime:0});
 a.pos=[100,0,0];b.pos=[0,-.2,-100];p.missileCd=0;
 ticks(w,10);assert.equal(p.lockId,a.id);assert.equal(p.lockTime,0);
 assert.ok(!w.shots.some(s=>s.owner===p.id&&s.missile));
});
