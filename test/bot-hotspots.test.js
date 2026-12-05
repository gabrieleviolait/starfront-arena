import test from 'node:test';
import assert from 'node:assert/strict';
import {botPursuitPenalty,makeWorld,spawn,step,TICK} from '../public/sim.js';
test('small combat clusters are cheaper but crowding becomes progressively expensive',()=>{
 for(const carrier of [false,true]){
  const old=carrier?85:150;
  const costs=Array.from({length:7},(_,n)=>botPursuitPenalty(n,carrier));
  assert.equal(costs[0],0);
  assert.ok(costs[1]<old&&costs[2]<old*2);
  assert.ok(costs[3]>old*2&&costs[4]>old*4);
  for(let n=2;n<costs.length-1;n++)assert.ok(costs[n+1]-costs[n]>costs[n]-costs[n-1]);
  // One extra nearby pursuer is acceptable; a fourth is redirected to an available alternative.
  assert.ok(100+costs[1]<200);
  assert.ok(100+costs[3]>200);
 }
 assert.equal(botPursuitPenalty(-1),0);
});
test('existing bot tracking is not forcibly broken by the crowding policy',()=>{
 const w=makeWorld('space');w.disableHazards=true;
 const target=spawn(w,'target','Target','heavy');
 const other=spawn(w,'other','Other','heavy');
 Object.assign(target,{pos:[0,0,-100],anchored:true,protect:0});
 Object.assign(other,{pos:[0,0,-180],anchored:true,protect:0});
 for(let n=0;n<3;n++){
  const p=spawn(w,'bot'+n,'Bot','assault',true);
  Object.assign(p,{pos:[n*8,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0,cd:100,missileCd:100,skillCd:100,lockId:target.id,lockRetained:true,lockTime:1});
 }
 step(w,TICK);
 for(const p of w.players.values())if(p.bot)assert.equal(p.lockId,target.id);
});
