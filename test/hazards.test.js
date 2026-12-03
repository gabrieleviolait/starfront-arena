import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,step,setInput,snapshot,TICK,SHIPS} from '../public/sim.js';
import {spawnHazard,sweptImpact,HAZARD_CONFIG} from '../public/hazards.js';
import {turnTowards,guideMissile,MISSILE_RULES} from '../public/missile-guidance.js';
import {SPACE_RADIUS} from '../public/maps.js';
test('hazards enter and leave through the enlarged arena boundary',()=>{
 const w=makeWorld();
 const p=spawn(w,'p','P');
 p.pos=[0,0,0];
 const h=spawnHazard(w,'meteor',()=>.5);
 assert.ok(Math.hypot(h.pos[0],h.pos[2])-h.radius>SPACE_RADIUS);
 const end=h.pos.map((v,i)=>v+h.vel[i]*h.life);
 assert.ok(Math.hypot(end[0],end[2])-h.radius>SPACE_RADIUS);
});
test('hazards spawn safely, respect class speed, cadence, cap and map',()=>{const w=makeWorld();const p=spawn(w,'p','P');p.pos=[0,0,0];assert.ok(w.hazards.meteorAt>=18&&w.hazards.meteorAt<=35);assert.ok(w.hazards.cometAt>=45&&w.hazards.cometAt<=90);const a=spawnHazard(w,'meteor',()=>.5),b=spawnHazard(w,'comet',()=>.5);assert.ok(a&&b);assert.ok(Math.hypot(...a.pos)>=HAZARD_CONFIG.safeRadiusFromPlayers);assert.ok(Math.hypot(...a.vel)>=55&&Math.hypot(...a.vel)<=80);assert.ok(Math.hypot(...b.vel)>=35&&Math.hypot(...b.vel)<=55);assert.equal(spawnHazard(w,'meteor'),null);assert.equal(snapshot(w).hazards.length,2);const carrier=makeWorld('carrier');spawn(carrier,'p','P');assert.equal(spawnHazard(carrier,'meteor'),null);w.disableHazards=true;w.hazards.objects=[];assert.equal(spawnHazard(w,'comet'),null)});
test('swept collision detects fast crossings, respects warning and spawn protection, kills through full shield',()=>{assert.ok(sweptImpact([-20,0,0],[20,0,0],[0,-20,0],[0,20,0],2));assert.ok(!sweptImpact([-20,0,0],[20,0,0],[0,-20,20],[0,20,20],2));const w=makeWorld(),p=spawn(w,'p','P','heavy');Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,vel:[0,0,0],protect:0});const h={id:1,kind:'comet',pos:[0,0,0],vel:[0,0,0],radius:10,age:0,life:20,seed:.5};w.hazards.objects.push(h);step(w,TICK);assert.equal(p.dead,0);h.age=2;p.protect=1;step(w,TICK);assert.equal(p.dead,0);p.protect=0;step(w,TICK);assert.ok(p.dead>0);assert.equal(p.hp,0);assert.equal(p.shield,0);const impact=snapshot(w).events.find(e=>e.type==='hazardHit'&&e.id==='p'&&e.kind==='comet');assert.ok(impact);assert.equal(impact.amount,SHIPS.heavy.hp+SHIPS.heavy.shield)});
test('missile has a bounded turn rate, loses its target outside seeker cone and never reacquires automatically',()=>{const a=turnTowards([0,0,1],[1,0,0],.1);assert.ok(Math.abs(Math.acos(a[2])-.1)<1e-8);const s={pos:[0,0,0],vel:[0,0,100],speed:100,target:'p'},p={pos:[0,0,-10],vel:[0,0,0],protect:0,dead:0};for(let elapsed=0;elapsed<=MISSILE_RULES.lostAfter;elapsed+=.05)guideMissile(s,p,.05);assert.equal(s.target,null);assert.ok(s.vel[2]>100);p.pos=[100,0,100];guideMissile(s,p,.05);assert.equal(s.target,null);assert.ok(Math.abs(s.vel[0])<1e-9);const m={pos:[0,0,0],vel:[0,0,100],speed:100,target:'p'};p.pos=[80,0,200];guideMissile(m,p,.05);const angle=Math.acos(m.vel[2]/Math.hypot(...m.vel));assert.ok(angle<=MISSILE_RULES.turnRate*.05+1e-8&&angle>0)});
test('successful repairs publish red/blue effect timers that decay, blocked repairs do not trigger them',()=>{const w=makeWorld(),p=spawn(w,'p','P');p.hp-=40;p.shield-=40;setInput(w,p,{repairHp:true,repairShield:true});step(w,TICK);let state=snapshot(w).players[0];assert.ok(state.hpFx>0&&state.shieldFx>0);for(let i=0;i<32;i++)step(w,TICK);state=snapshot(w).players[0];assert.equal(state.hpFx,0);assert.equal(state.shieldFx,0);setInput(w,p,{repairHp:true,repairShield:true});step(w,TICK);assert.equal(p.hpFx,0);assert.equal(p.shieldFx,0)});
