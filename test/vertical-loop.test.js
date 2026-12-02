import test from 'node:test';
import assert from 'node:assert/strict';
import {SHIPS,makeWorld,spawn,drive,neutral,basis,dot,length,angleDelta,wrapAngle} from '../public/sim.js';
import {chaseFrame} from '../public/render.js';

test('all six classes complete vertical loops in both directions with continuous orientation',()=>{
 for(const type of Object.keys(SHIPS))for(const direction of [-1,1]){
  const p=spawn(makeWorld(),'loop','Loop',type);
  Object.assign(p,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,bank:0});
  const dt=2*Math.PI/SHIPS[type].turn/240;
  let previous=basis(0,0),turned=0,inverted=false,backwards=false,down=false,up=false;
  for(let i=0;i<240;i++){
   const prior=p.pitch;
   const b=drive(p,{...neutral(),pitch:direction,throttle:-1},dt);
   turned+=angleDelta(p.pitch,prior);
   assert.ok(dot(previous.f,b.f)>.99&&dot(previous.u,b.u)>.99);
   assert.ok(dot(p.vel,b.f)>=SHIPS[type].minSpeed-1e-8);
   inverted ||= b.u[1]<-.99;
   backwards ||= b.f[2]>.99;
   down ||= b.f[1]<-.99;
   up ||= b.f[1]>.99;
   previous=b;
  }
  assert.ok(inverted&&backwards&&down&&up);
  assert.ok(Math.abs(turned-direction*2*Math.PI)<1e-7);
  assert.ok(Math.abs(p.pitch)<1e-7);
 }
});
test('neutral input holds inverted pitch and network correction uses shortest arc',()=>{
 const p=spawn(makeWorld(),'loop','Loop','assault');
 Object.assign(p,{pos:[0,0,0],yaw:0,pitch:Math.PI,roll:0,bank:0,vel:[0,0,0]});
 drive(p,neutral(),.05);
 assert.ok(Math.abs(angleDelta(p.pitch,Math.PI))<1e-9);
 assert.ok(basis(p.yaw,p.pitch,p.roll).u[1]<-.99);
 assert.ok(Math.abs(angleDelta(-Math.PI+.02,Math.PI-.02)-.04)<1e-9);
 assert.ok(Math.abs(wrapAngle(2*Math.PI+.2)-.2)<1e-9);
});
test('camera axes stay finite and orthonormal throughout a loop, including clipped sight',()=>{
 for(let i=0;i<=360;i++){
  const b=basis(.2,i*Math.PI/180,.1);
  for(const focus of [b.f,b.u,[0,0,0]]){
   const c=chaseFrame(b,focus,[0,0,0]);
   for(const axis of [c.forward,c.right,c.up])assert.ok(Math.abs(length(axis)-1)<1e-8);
   assert.ok(Math.abs(dot(c.forward,c.right))<1e-8&&Math.abs(dot(c.forward,c.up))<1e-8);
  }
 }
});
