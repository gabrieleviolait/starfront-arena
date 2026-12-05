import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,setInput,step,TICK,basis,laserMuzzleOrigins,laserAim,sub,mul,add,length} from '../public/sim.js';
import {LASER_MUZZLES} from '../public/laser-mounts.js';
test('all eight classes fire parallel bolts from every physical muzzle',()=>{
 for(const ship of Object.keys(SHIPS)){
  const w=makeWorld();w.disableHazards=true;const p=spawn(w,'a','A',ship);
  Object.assign(p,{pos:[0,0,0],yaw:.2,pitch:.1,roll:.3,anchored:true,protect:0});
  setInput(w,p,{fire:true});step(w,TICK);const mounts=laserMuzzleOrigins(p);
  const expectedCount={heavy:6,turtle:8,renegade:4}[ship]??2;
  assert.equal(w.shots.length,expectedCount);
  for(const side of [-1,1])assert.equal(LASER_MUZZLES[ship].filter(([x])=>Math.sign(x)===side).length,expectedCount/2);
  assert.equal(w.shots.reduce((n,s)=>n+s.damage,0),SHIPS[ship].damage);
  for(let i=0;i<mounts.length;i++){
   const shot=w.shots[i];assert.deepEqual(shot.vel,w.shots[0].vel);
   assert.ok(length(sub(sub(shot.pos,mul(shot.vel,TICK)),mounts[i]))<1e-8);
  }
 }
});
test('a centered small target can avoid some wide battery bolts; an aligned barrel can hit on its own',()=>{
 const w=makeWorld();w.disableHazards=true;const a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','interceptor');
 Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0});
 const [left]=laserMuzzleOrigins(a);
 Object.assign(b,{pos:add(left,[0,0,-100]),anchored:true,protect:0});
 assert.equal(laserAim(a,w.players.values()).target,b);
 setInput(w,a,{fire:true});step(w,TICK);setInput(w,a,{});
 for(let i=0;i<12;i++)step(w,TICK);
 assert.equal(b.shield,SHIPS.interceptor.shield-SHIPS.assault.damage/2);
});

test('a small target in the new dorsal coverage takes damage from just the aligned rear bolt',()=>{
 for(const ship of ['heavy','turtle']){
  const w=makeWorld();w.disableHazards=true;
  const attacker=spawn(w,'a','A',ship),target=spawn(w,'b','B','interceptor');
  Object.assign(attacker,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,protect:0});
  const rearMuzzle=laserMuzzleOrigins(attacker).at(-1);
  Object.assign(target,{pos:add(rearMuzzle,[0,SHIPS.interceptor.radius-.2,-100]),anchored:true,protect:0});
  assert.deepEqual(laserAim(attacker,w.players.values()).rays.filter(ray=>ray.target===target).map(ray=>ray.origin),[rearMuzzle]);
  setInput(w,attacker,{fire:true});step(w,TICK);setInput(w,attacker,{});
  for(let i=0;i<12;i++)step(w,TICK);
  assert.equal(target.shield,SHIPS.interceptor.shield-8);
  assert.equal(w.events.filter(event=>event.type==='hit'&&event.id===target.id).length,1);
 }
});

test('one obstructed laser barrel does not cancel the clear barrel',()=>{
 const w=makeWorld('carrier');w.disableHazards=true;const a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[-300.9,-196.5,215],yaw:Math.PI,pitch:0,roll:0,anchored:true,protect:0});
 const [left]=laserMuzzleOrigins(a);
 Object.assign(b,{pos:add(left,[0,0,50]),anchored:true,protect:0});
 setInput(w,a,{fire:true});step(w,TICK);assert.equal(w.shots.length,1);
 setInput(w,a,{});for(let i=0;i<10;i++)step(w,TICK);
 assert.equal(b.shield,SHIPS.heavy.shield-SHIPS.assault.damage/2);
 assert.ok(w.events.some(e=>e.type==='wallhit'&&!e.missile));
});
