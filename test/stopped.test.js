import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,TICK,SHIPS,snapshot,drive,cleanInput} from '../public/sim.js';
import {readFileSync} from 'node:fs';
test('STOPPED decelerates to zero, persists through input timeout and disables steering, weapons and roll',()=>{
 const w=makeWorld(),p=spawn(w,'p','P','raptor');w.disableHazards=true;
 Object.assign(p,{pos:[0,0,0],vel:[0,0,-74],yaw:0,pitch:0,roll:0,protect:0});
 setInput(w,p,{stopFlight:true,yaw:1,pitch:1,bank:1,fire:true,missile:true,evasiveRoll:true});
 for(let i=0;i<40;i++){setInput(w,p,{yaw:1,pitch:1,fire:true,missile:true,evasiveRoll:true});step(w,TICK);}
 assert.equal(p.stopped,true);assert.deepEqual(p.vel,[0,0,0]);
 assert.equal(p.yaw,0);assert.equal(p.pitch,0);assert.equal(p.roll,0);
 assert.equal(p.lockId,null);assert.equal(p.rollCd,0);assert.equal(w.nextShot,1);
 const pos=[...p.pos];for(let i=0;i<25;i++)step(w,TICK);
 assert.deepEqual(p.pos,pos);assert.equal(snapshot(w).players[0].stopped,true);
 setInput(w,p,{resumeFlight:true});step(w,TICK);assert.equal(p.stopped,false);assert.ok(Math.hypot(...p.vel)>0);
});
test('stopped pilots can repair hull and shield, regenerate passively and resume by W or boost',()=>{
 for(const resume of [{throttle:1},{boost:true}]){
  const w=makeWorld(),p=spawn(w,'p','P','raptor');w.disableHazards=true;
  Object.assign(p,{pos:[0,0,0],hp:30,shield:10,damageAgo:0,protect:0});
  setInput(w,p,{stopFlight:true,repairHp:true,repairShield:true});step(w,TICK);
  assert.equal(p.stopped,true);assert.ok(p.hp>30&&p.shield>10);
  const shield=p.shield;p.damageAgo=6;setInput(w,p,{});step(w,TICK);assert.ok(p.shield>shield);
  setInput(w,p,resume);step(w,TICK);assert.equal(p.stopped,false);
 }
});
test('stopped is not invulnerability: hostile laser hits and destroys a stopped ship',()=>{
 const w=makeWorld();w.disableHazards=true;
 const target=spawn(w,'target','Target','raptor'),attacker=spawn(w,'enemy','Enemy','heavy');
 Object.assign(target,{pos:[0,0,-60],vel:[0,0,0],yaw:0,pitch:0,hp:1,shield:0,protect:0,damageAgo:0});
 Object.assign(attacker,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,protect:0,cd:0,anchored:true});
 setInput(w,target,{stopFlight:true});
 for(let i=0;i<20&&!target.dead;i++){setInput(w,attacker,{fire:true});step(w,TICK);}
 assert.ok(target.dead>0);assert.equal(target.stopped,false);assert.equal(attacker.kills,1);
});
test('stop command is strictly boolean and both dialogs and keyboard are wired',()=>{
 assert.equal(cleanInput({stopFlight:'true'}).stopFlight,false);
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 for(const id of ['stop-prompt','confirm-stop','cancel-stop','tutorial-complete','complete-hangar','complete-retry','touch-stop'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(js,/e.code==='KeyK'/);
});
