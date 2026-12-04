import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,step,SHIPS,TICK,REPAIR_HP,REPAIR_SHIELD,HP_COOLDOWN,SHIELD_COOLDOWN,BARRIER_RULES,barrierActive,isStealthed,BARRAGE_RULES,ROLL_COOLDOWN} from '../public/sim.js';
function setup(ship){
 const w=makeWorld('space');w.disableHazards=true;
 const p=spawn(w,'bot','Bot',ship,true);
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,vel:[0,0,0],anchored:true,protect:0});
 return {w,p};
}
function enemy(w,pos=[0,0,-160]){
 const p=spawn(w,'enemy','Enemy','heavy');
 Object.assign(p,{pos,yaw:0,pitch:0,vel:[0,0,0],anchored:true,protect:0});
 return p;
}
function inbound(w,p,distance=55){
 w.shots.push({id:w.nextShot++,owner:'enemy',target:p.id,pos:[0,0,distance],vel:[0,0,-180],speed:180,life:1,damage:35,missile:true});
}
test('AI uses both repair kits only for meaningful damage and obeys cooldowns',()=>{
 const {w,p}=setup('raptor'),s=SHIPS[p.ship];
 step(w);assert.equal(p.hpCd,0);assert.equal(p.shieldCd,0);
 p.hp=Math.floor(s.hp*.45);p.shield=Math.floor(s.shield*.3);p.damageAgo=0;
 const hp=p.hp,shield=p.shield;
 step(w);
 assert.equal(p.hp,hp+Math.round(s.hp*REPAIR_HP));
 assert.equal(p.shield,shield+Math.round(s.shield*REPAIR_SHIELD));
 assert.equal(p.hpCd,HP_COOLDOWN);assert.equal(p.shieldCd,SHIELD_COOLDOWN);
 p.hp=hp;p.shield=shield;
 step(w);assert.equal(p.hp,hp);assert.equal(p.shield,shield);
 assert.equal(w.events.filter(e=>e.type==='repair').length,2);
});
test('AI Viper cloaks against incoming missiles and respects stealth expiry',()=>{
 const {w,p}=setup('interceptor');enemy(w);inbound(w,p);
 step(w);assert.ok(isStealthed(p));assert.equal(p.skillCd,0);
 assert.ok(w.shots.every(s=>s.target!==p.id));
 assert.ok(!w.events.some(e=>e.type==='fire'&&e.id===p.id));
 w.players.delete('enemy');w.shots=[];
 const until=p.stealthUntil;
 while(w.time+TICK<until-1e-8)step(w);
 assert.ok(isStealthed(p));step(w);
 assert.ok(!isStealthed(p));assert.equal(p.skillCd,30);
});
test('AI guardians use Energy Barrier against imminent missiles, not on spawn or cooldown',()=>{
 for(const ship of ['heavy','sentinel','turtle']){
  const {w,p}=setup(ship);enemy(w);
  step(w);assert.ok(!barrierActive(p,w.time));
  inbound(w,p);step(w);assert.ok(barrierActive(p,w.time));assert.equal(p.skillCd,0);
  const end=p.barrierUntil;w.players.delete('enemy');w.shots=[];
  while(w.time+TICK<end-1e-8)step(w);
  assert.ok(barrierActive(p,w.time));step(w);
  assert.ok(!barrierActive(p,w.time));assert.equal(p.skillCd,BARRIER_RULES.cooldown);
  inbound(w,p);step(w);assert.ok(!barrierActive(p,w.time));
 }
});
test('AI strike classes launch Missile Storm only with a clear close firing opportunity',()=>{
 for(const ship of ['assault','raptor','falcon','renegade']){
  const {w,p}=setup(ship);const q=enemy(w,[0,0,-400]);
  step(w);assert.equal(p.skillCd,0);
  q.pos=[0,0,-160];step(w);
  assert.equal(p.skillCd,BARRAGE_RULES.cooldown);
  assert.equal(w.shots.filter(s=>s.owner===p.id&&s.skill==='barrage').length,BARRAGE_RULES.count);
  step(w);assert.equal(w.events.filter(e=>e.type==='fire'&&e.id===p.id&&e.skill==='barrage').length,1);
 }
});
test('AI without a defensive skill uses a normal evasive roll on imminent missile danger',()=>{
 const {w,p}=setup('raptor');p.anchored=false;enemy(w);inbound(w,p);
 step(w);assert.equal(p.rollCd,ROLL_COOLDOWN);
 step(w);assert.ok(p.rollCd<ROLL_COOLDOWN);
});
