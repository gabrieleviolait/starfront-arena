import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,step,ATTACK_RANGES,SHIPS} from '../public/sim.js';

function setup(distance){
 const w=makeWorld('space');w.disableHazards=true;
 const bot=spawn(w,'bot','Bot','assault',true);
 const target=spawn(w,'enemy','Enemy','heavy');
 Object.assign(bot,{pos:[0,0,0],yaw:0,pitch:0,roll:0,vel:[0,0,0],anchored:true,protect:0,skillCd:100});
 Object.assign(target,{pos:[0,0,-distance],yaw:0,pitch:0,roll:0,vel:[0,0,0],anchored:true,protect:0,skillCd:100});
 return {w,bot,target};
}
test('bots open fire beyond the previous 65 percent threshold without exceeding laser range',()=>{
 const {w,bot}=setup(ATTACK_RANGES.assault.laser*.77);
 step(w);
 assert.ok(w.events.some(e=>e.type==='fire'&&e.id===bot.id&&!e.missile));
});
test('offensive bots still respect protected targets and laser range',()=>{
 for(const protect of [true,false]){
  const {w,bot,target}=setup(ATTACK_RANGES.assault.laser*(protect?.75:1.05));
  if(protect)target.protect=100;
  step(w);
  assert.ok(!w.events.some(e=>e.type==='fire'&&e.id===bot.id&&!e.missile));
 }
});
test('bots may counterattack during an ordinary evasion when their aim remains clear',()=>{
 const {w,bot}=setup(200);
 w.shots.push({id:w.nextShot++,owner:'enemy',target:bot.id,pos:[0,0,100],vel:[0,0,-180],speed:180,life:1,damage:35,missile:true});
 step(w);
 assert.ok(w.events.some(e=>e.type==='fire'&&e.id===bot.id&&!e.missile));
});
test('healthy shielded bots do not abandon an aligned target merely due to mild damage',()=>{
 const {w,bot}=setup(200);
 bot.hp=SHIPS.assault.hp*.7;bot.shield=SHIPS.assault.shield*.8;bot.damageAgo=0;
 step(w);
 assert.ok(w.events.some(e=>e.type==='fire'&&e.id===bot.id&&!e.missile));
});

test('bots continue firing at a critically damaged hostile near the edge of laser range',()=>{
 const {w,bot,target}=setup(ATTACK_RANGES.assault.laser*.94);
 target.hp=SHIPS.heavy.hp*.12;target.shield=0;
 step(w);
 assert.ok(w.events.some(e=>e.type==='fire'&&e.id===bot.id&&!e.missile));
});
test('bots favor finishing their existing vulnerable target over a nearby fresh opponent',()=>{
 const {w,bot,target}=setup(170);
 bot.cd=100;step(w);
 target.hp=SHIPS.heavy.hp*.12;target.shield=0;
 const alternative=spawn(w,'alternative','Alternative','heavy');
 Object.assign(alternative,{pos:[65,0,-75],yaw:0,pitch:0,vel:[0,0,0],anchored:true,protect:0});
 bot.cd=0;step(w);
 assert.ok(w.events.some(e=>e.type==='fire'&&e.id===bot.id&&!e.missile));
});
