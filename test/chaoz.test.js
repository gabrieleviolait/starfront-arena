import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,flightStats,makeWorld,makeMatch,spawn,drive,neutral,length,joinMatch,leaveMatch,stepMatch,matchSnapshot} from '../public/sim.js';
test('CHAOZ doubles all flight speed limits without changing base ship stats; boost never drains',()=>{
 for(const ship of Object.keys(SHIPS)){
  const p=spawn(makeWorld('space',true),'p','P',ship);
  const normal=SHIPS[ship];const stats=flightStats(p);
  for(const key of ['minSpeed','speed','boost'])assert.equal(stats[key],normal[key]*2);
  assert.equal(stats.hp,normal.hp);assert.equal(stats.turn,normal.turn);
  Object.assign(p,{yaw:0,pitch:0,roll:0,vel:[0,0,0],energy:0,boostOverheat:3});
  for(let i=0;i<300;i++){p.pos=[0,0,0];drive(p,{...neutral(),boost:true},.05);assert.equal(p.energy,100);assert.equal(p.boostOverheat,0);assert.equal(p.boosting,true);}
  assert.ok(Math.abs(length(p.vel)-stats.boost)<.3);
  for(const [input,speed] of [[{throttle:-1},stats.minSpeed],[{throttle:1},stats.speed]]){for(let i=0;i<300;i++){p.pos=[0,0,0];drive(p,{...neutral(),...input},.05);}assert.ok(Math.abs(length(p.vel)-speed)<.3);}
  const n=spawn(makeWorld(),'n','N',ship);assert.equal(flightStats(n),normal);n.energy=.5;n.pos=[0,0,0];drive(n,{...neutral(),boost:true},.05);assert.equal(n.boostOverheat,3);
 }
});
test('CHAOZ remains isolated and persists through rounds and empty room resets',()=>{
 for(const mode of ['ffa','tdm']){const w=makeMatch('space',4,mode,true),normal=makeMatch('space',4,mode);joinMatch(w,'p','P','assault','base',0);assert.ok([...w.players.values()].every(p=>p.chaoz));assert.equal(normal.chaoz,false);assert.equal(matchSnapshot(w,0).match.chaoz,true);assert.ok(matchSnapshot(w,0).players.every(p=>p.chaoz));stepMatch(w,w.match.endsAt);stepMatch(w,w.match.endsAt);assert.ok([...w.players.values()].every(p=>p.chaoz));leaveMatch(w,'p',w.match.endsAt-1);assert.equal(w.chaoz,true);assert.equal(w.match.phase,'waiting');}
});
