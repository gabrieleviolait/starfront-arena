import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,snapshot,SHIPS,SHIP_SKILLS,BARRIER_RULES,barrierActive,TICK} from '../public/sim.js';
const classes=['sentinel','heavy','turtle'];
function setup(ship){const w=makeWorld();w.disableHazards=true;const p=spawn(w,'p','P',ship);Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,anchored:true,protect:0,damageAgo:0});return {w,p};}
function activate(w,p){setInput(w,p,{skill:true});setInput(w,p,{});step(w);}
test('Energy Barrier belongs only to Sentinel Titan Turtle and starts cooldown after 4 seconds',()=>{
 assert.equal(BARRIER_RULES.duration,4);assert.equal(BARRIER_RULES.cooldown,45);
 for(const id of Object.keys(SHIPS))assert.equal(SHIP_SKILLS[id]===BARRIER_RULES,classes.includes(id));
 for(const ship of classes){const {w,p}=setup(ship);activate(w,p);assert.ok(barrierActive(p,w.time));assert.equal(p.skillCd,0);assert.equal(w.shots.length,0);
  assert.equal(snapshot(w).players[0].barrierUntil,p.barrierUntil);
  const end=p.barrierUntil;assert.ok(Math.abs(end-w.time-4)<1e-8);activate(w,p);assert.equal(p.barrierUntil,end);
  while(w.time+TICK<end-1e-8)step(w);
  assert.ok(barrierActive(p,w.time));step(w);assert.equal(barrierActive(p,w.time),false);assert.equal(p.skillCd,45);
  activate(w,p);assert.equal(barrierActive(p,w.time),false);
 }
});
function shot(w,p,missile=false,skill){w.shots.push({id:w.nextShot++,owner:'enemy',pos:[0,0,10],vel:[0,0,-300],life:1,speed:300,damage:50,missile,target:null,...(skill?{skill}:{}),bornAt:w.time-1});}
test('Barrier absorbs laser missile and barrage hits without losing ordinary shield or hull',()=>{
 for(const ship of classes){const {w,p}=setup(ship);activate(w,p);const before=[p.hp,p.shield];
  for(const [missile,skill] of [[false,undefined],[true,undefined],[true,'barrage']]){shot(w,p,missile,skill);step(w);assert.deepEqual([p.hp,p.shield],before);assert.ok(w.events.some(e=>e.type==='barrierBlock'));assert.equal(w.shots.length,0);}
  while(barrierActive(p,w.time))step(w);shot(w,p);step(w);assert.ok(p.shield<before[1]);
 }
});
test('Barrier prevents otherwise fatal environmental collision and permits firing',()=>{
 for(const ship of classes){const {w,p}=setup(ship);activate(w,p);w.disableHazards=false;
  w.hazards.objects.push({id:1,kind:'comet',pos:[0,0,0],vel:[0,0,0],radius:10,age:2,life:20,seed:.5});
  const before=[p.hp,p.shield];setInput(w,p,{fire:true});step(w);assert.ok(w.shots.some(s=>s.owner===p.id));assert.deepEqual([p.hp,p.shield],before);
  while(barrierActive(p,w.time))step(w);assert.ok(p.dead>0);
 }
});
