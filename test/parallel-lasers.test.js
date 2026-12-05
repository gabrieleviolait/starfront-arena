import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,setInput,step,TICK,basis,laserMuzzleOrigins,laserAim,sub,mul,add,length} from '../public/sim.js';
import {LASER_MUZZLES} from '../public/laser-mounts.js';
test('all eight classes fire parallel bolts from physical muzzles with unchanged total damage',()=>{
 for(const ship of Object.keys(SHIPS)){
  const w=makeWorld();w.disableHazards=true;const p=spawn(w,'a','A',ship);
  Object.assign(p,{pos:[0,0,0],yaw:.2,pitch:.1,roll:.3,anchored:true,protect:0});
  setInput(w,p,{fire:true});step(w,TICK);const mounts=laserMuzzleOrigins(p);
  assert.equal(w.shots.length,ship==='turtle'?6:['heavy','renegade'].includes(ship)?4:2);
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
