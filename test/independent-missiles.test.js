import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,setInput,step,TICK,basis,missileLaunchOrigins,snapshot} from '../public/sim.js';
import {guideMissile} from '../public/missile-guidance.js';
import {mapLineClear, mapWallHit} from '../public/maps.js';
import {createMissileTrails,TRAIL_LIMIT} from '../public/missile-trails.js';
import {MISSILE_FACES,MISSILE_NOZZLE,MISSILE_EXHAUST_LENGTH} from '../public/missile-visual.js';
test('every ship launches two distinct wing missiles with the original total damage',()=>{
 for(const ship of Object.keys(SHIPS)){
  const w=makeWorld();w.disableHazards=true;const a=spawn(w,'a','A',ship),b=spawn(w,'b','B','heavy');
  Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,lockId:'b',lockTime:1,protect:0});
  Object.assign(b,{pos:[0,0,-200],anchored:true,protect:0});
  const mounts=missileLaunchOrigins(a,basis(0,0,0));assert.equal(mounts.length,2);
  setInput(w,a,{missile:true});step(w,TICK);
  assert.equal(w.shots.length,2);assert.ok(w.shots[0].pos[0]*w.shots[1].pos[0]<0);
  assert.ok(w.shots[0].vel[0]*w.shots[1].vel[0]<0);
  assert.equal(w.shots.reduce((n,s)=>n+s.damage,0),SHIPS[ship].missileDamage);
  assert.notEqual(w.shots[0].id,w.shots[1].id);
  assert.deepEqual(snapshot(w).shots.map(s=>s.side),[-1,1]);
 }
});
test('individual seeker loses target outside its own angular limit without affecting the other missile',()=>{
 const target={id:'b',pos:[0,0,-100],vel:[0,0,0],protect:0,dead:0};
 const a={pos:[-5,0,0],vel:[0,0,150],speed:150,target:'b'},b={pos:[5,0,0],vel:[0,0,-150],speed:150,target:'b'};
 for(let i=0;i<12;i++){guideMissile(a,target,.05);guideMissile(b,target,.05);}
 assert.equal(a.target,null);assert.equal(b.target,'b');
});
test('trail independently persists after missile removal, is bounded and clears at scene change',()=>{
 const t=createMissileTrails(),a={id:1,owner:'a',pos:[-5,0,0],vel:[0,0,-200],missile:true},b={...a,id:2,pos:[5,0,0]};
 t.update([a,b],.05,'city',1);a.pos=[-5,0,-21];b.pos=[5,0,-21];
 const q=t.update([a,b],.05,'city',1.05);assert.equal(q.length,6);assert.ok(q.every(p=>p.a[0]===p.b[0]));
 assert.equal(t.update([],.05,'city',1.1).length,6);
 assert.equal(t.update([],.05,'space',0).length,0);
 const points=MISSILE_FACES.flatMap(f=>f.points);assert.ok(Math.max(...points.map(p=>p[2]))-MISSILE_NOZZLE>11);
 assert.ok(MISSILE_EXHAUST_LENGTH>12&&TRAIL_LIMIT<=500);
});
