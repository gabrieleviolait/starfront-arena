import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameLimiter,FPS_LIMITS} from '../public/frame-limiter.js';
import {readFileSync} from 'node:fs';
test('unlimited renders every callback with its unchanged delta',()=>{
 const f=createFrameLimiter();
 for(let i=0;i<100;i++)assert.equal(f.sample(i*5.5,.0055),.0055);
 assert.equal(f.limit,0);
});
test('caps presentation at fractional refresh ratios without losing accumulated elapsed time',()=>{
 for(const refresh of [60,120,144,180,240])for(const cap of FPS_LIMITS.slice(1)){
  const f=createFrameLimiter(cap),seconds=10,dt=1/refresh;let count=0,total=0;
  for(let i=0;i<seconds*refresh;i++){const value=f.sample(i*1000/refresh,dt);if(value!==null){count++;total+=value;}}
  assert.ok(Math.abs(count-Math.min(cap,refresh)*seconds)<=2,refresh+' Hz / '+cap+' FPS: '+count);
  assert.ok(total<=seconds+1e-8&&total>=seconds-.04,refresh+' / '+cap+' time '+total);
 }
});
test('reset and invalid selections do not introduce a backlog',()=>{
 const f=createFrameLimiter(60);
 assert.equal(f.sample(0,.01),.01);assert.equal(f.sample(5,.005),null);
 f.reset();assert.equal(f.sample(10000,.016),.016);
 f.setLimit('invalid');assert.equal(f.limit,0);assert.equal(f.sample(10005,.005),.005);
});
test('presentation cap is downstream of simulation, input and effects and not used as physics dt',()=>{
 const g=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),loop=g.slice(g.indexOf('function frame(t)'));
 for(const marker of ['stepMatch(world,matchNow)','ws.send(JSON.stringify','sound.updateEngine(activeFlight','fx=advanceParticles'])assert.ok(loop.indexOf(marker)>=0&&loop.indexOf(marker)<loop.indexOf('frameLimiter.sample(t,dt)'),marker);
 assert.match(loop,/renderer\.render\(me,ps,shots,now,renderDt,/);
 assert.match(loop,/drawThreats\(me,contacts,shots,hazards,v,activeFlight,mapTime\)/);
 assert.match(loop,/drive\(pred,localInput,dt,/);
});
