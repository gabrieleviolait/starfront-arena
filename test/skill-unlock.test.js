import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,makeMatch,spawn,setInput,step,skillUnlocked,SKILL_UNLOCK_KILLS,barrierActive,isStealthed,SHIP_SKILLS,TICK,joinMatch,stepMatch} from '../public/sim.js';
function press(w,p){setInput(w,p,{skill:true});setInput(w,p,{});step(w);}
function active(w,p){return isStealthed(p)||barrierActive(p,w.time)||w.shots.some(s=>s.owner===p.id&&s.skill==='barrage');}
test('all classes need five personal kills in a match, not assists or deaths',()=>{
 assert.equal(SKILL_UNLOCK_KILLS,5);
 for(const ship of Object.keys(SHIP_SKILLS)){
  const w=makeMatch('space');w.match.phase='playing';w.disableHazards=true;
  const p=spawn(w,'p','P',ship);Object.assign(p,{pos:[0,0,0],anchored:true,protect:0,kills:4,assists:20,deaths:3});
  assert.equal(skillUnlocked(p),false);press(w,p);assert.equal(active(w,p),false);assert.equal(p.skillCd,0);
  p.kills=5;step(w);assert.equal(active(w,p),false,'locked press is not queued');
  press(w,p);assert.equal(skillUnlocked(p),true);assert.ok(active(w,p),ship);
 }
});
test('tutorial and free world are exempt; bots share the same personal threshold',()=>{
 const w=makeWorld();w.disableHazards=true;const p=spawn(w,'p','P','heavy');Object.assign(p,{anchored:true,protect:0});
 press(w,p);assert.ok(barrierActive(p,w.time));
 const bot=spawn(makeMatch('space'),'bot','Bot','heavy',true);
 bot.kills=4;assert.equal(skillUnlocked(bot),false);bot.kills=5;assert.equal(skillUnlocked(bot),true);
});
test('respawn retains kills and a new round resets the unlock',()=>{
 const w=makeMatch('space',2);w.disableHazards=true;const p=joinMatch(w,'p','P','heavy','base',0);
 Object.assign(p,{kills:5,dead:TICK,anchored:true});step(w);assert.equal(p.kills,5);assert.equal(skillUnlocked(p),true);
 stepMatch(w,w.match.endsAt+1);stepMatch(w,w.match.endsAt+1);
 assert.equal(w.players.get('p').kills,0);assert.equal(skillUnlocked(w.players.get('p')),false);
});
