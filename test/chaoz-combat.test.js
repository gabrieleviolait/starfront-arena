import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,TICK,SHIPS,laserMuzzleOrigins,laserSpeed,length,sub,dot,basis,snapshot} from '../public/sim.js';
import {missileRules,guideMissile} from '../public/missile-guidance.js';
import {projectShot,laserLength} from '../public/projectile-presentation.js';

test('CHAOZ lasers start at the actual post-movement muzzles and travel at twice normal speed',()=>{
 for(const ship of Object.keys(SHIPS)){
  const w=makeWorld('space',true);w.disableHazards=true;const p=spawn(w,'a','A',ship);
  Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,vel:[0,0,-SHIPS[ship].boost*2],boostBlend:1,protect:0});
  setInput(w,p,{boost:true,fire:true});step(w,TICK);
  const mounts=laserMuzzleOrigins(p);assert.equal(w.shots.length,mounts.length);
  for(let i=0;i<mounts.length;i++){const shot=w.shots[i];assert.ok(length(sub(shot.pos,mounts[i]))<1e-8);assert.ok(Math.abs(length(shot.vel)-laserSpeed(p))<1e-8);assert.equal(shot.travel,0);}
  setInput(w,p,{});step(w,TICK);assert.ok(w.shots.every(s=>Math.abs(s.travel-length(s.vel)*TICK)<1e-8));
  assert.equal(laserSpeed({}),500);
 }
});
test('CHAOZ missile guidance supports doubled acceleration and top speed',()=>{
 const rules=missileRules({chaoz:true});assert.equal(rules.maxSpeed,600);assert.equal(rules.acceleration,470);
 const normal=missileRules({});assert.equal(normal.maxSpeed,300);
 const s={chaoz:true,vel:[0,0,-rules.launchSpeed],speed:rules.launchSpeed,pos:[0,0,0]};
 for(let i=0;i<100;i++)guideMissile(s,null,TICK);
 assert.ok(Math.abs(length(s.vel)-600)<1e-8);
});
test('CHAOZ missile leaves both wing mounts ahead of a boosted Viper',()=>{
 const w=makeWorld('space',true);w.disableHazards=true;
 const p=spawn(w,'a','A','interceptor'),t=spawn(w,'b','B','heavy');
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,vel:[0,0,-394],boostBlend:1,lockId:'b',lockTime:1,protect:0});
 Object.assign(t,{pos:[0,0,-400],anchored:true,protect:0});
 setInput(w,p,{boost:true,missile:true});step(w);
 assert.equal(w.shots.length,2);
 for(const s of w.shots){assert.ok(dot(s.vel,basis(p.yaw,p.pitch).f)>length(p.vel));assert.equal(s.chaoz,true);}
 assert.deepEqual(snapshot(w).shots.map(s=>s.side),[-1,1]);
});
test('CHAOZ bolt tail never extends behind the launch point; prediction respects walls',()=>{
 const s={chaoz:true,pos:[0,0,0],vel:[0,0,-1000],travel:0};
 assert.equal(laserLength(s,true),0);
 const p=projectShot(s,.01,()=>.5);assert.deepEqual(p.pos,[0,0,-5]);assert.equal(laserLength(p,true),5);
 assert.equal(laserLength(projectShot(s,.05),true),15);
});
test('bots engage boost during safe long pursuit in normal and CHAOZ worlds',()=>{
 for(const chaoz of [false,true]){
  const w=makeWorld('space',chaoz);w.disableHazards=true;
  const p=spawn(w,'bot','Bot','assault',true),t=spawn(w,'target','Target','heavy');
  Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,roll:0,vel:[0,0,-24],protect:100});
  Object.assign(t,{pos:[0,0,-450],anchored:true,vel:[0,0,0],protect:100});
  step(w);assert.equal(p.boosting,true);assert.equal(p.energy,chaoz?100:99.5);
 }
});
