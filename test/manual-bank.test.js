import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_BANK,makeWorld,spawn,drive,neutral,cleanInput,bankHull,SHIPS,moveShipOnMap,updateBank,snapshot} from '../public/sim.js';
import {touchFlightAxes} from '../public/flight-controls.js';
import {mapFlightClear} from '../public/maps.js';

test('manual bank holds near vertical without turning and smoothly levels on release',()=>{
 for(const type of Object.keys(SHIPS)){
  const w=makeWorld(),p=spawn(w,'p','P',type);
  Object.assign(p,{pos:[0,0,0],vel:[0,0,0],yaw:0,pitch:0,roll:0,bank:0});
  for(let i=0;i<40;i++)drive(p,{...neutral(),bank:1,throttle:-1},.05);
  assert.ok(p.roll<-MAX_BANK+.01);
  assert.equal(p.yaw,0);assert.equal(p.pitch,0);assert.ok(Math.abs(p.pos[0])<1e-8);
  assert.ok(snapshot(w).players[0].bank>.99);
  const hull=bankHull(p);
  assert.equal(hull.offsets.length,3);
  assert.ok(hull.radius+Math.max(...hull.offsets.map(o=>Math.abs(o[0])))<SHIPS[type].radius*.72);
  for(let i=0;i<50;i++)drive(p,neutral(),.05);
  assert.ok(Math.abs(p.roll)<.01);assert.equal(p.bank,0);
 }
 assert.equal(cleanInput({bank:22}).bank,1);
 assert.equal(cleanInput({bank:'1'}).bank,0);
});
test('outer touch zone banks, inner zone aims, vertical gestures never bank',()=>{
 assert.equal(touchFlightAxes(20,0,40,60).bank,0);
 assert.equal(touchFlightAxes(60,0,40,60).bank,1);
 assert.equal(touchFlightAxes(-60,0,40,60).bank,-1);
 assert.equal(touchFlightAxes(0,-60,40,60).bank,0);
 assert.equal(touchFlightAxes(60,0,40,60).aim[0],0);
 assert.ok(touchFlightAxes(50,0,40,60).bank>.4);
});
test('banked map sweep still blocks a solid wall and never permits a wing through it',()=>{
 const p=spawn(makeWorld('jungle'),'p','P','assault');
 Object.assign(p,{pos:[0,-38,-104],yaw:0,pitch:0,roll:-MAX_BANK,bank:1});
 const moved=moveShipOnMap(p,p.pos,[100,0,0],1,0);
 assert.ok(moved.hit);
 const hull=bankHull(p);
 for(const offset of hull.offsets){
  const point=moved.pos.map((v,i)=>v+offset[i]);
  assert.ok(mapFlightClear(p.map,point,point,hull.radius,0));
 }
 assert.ok(moved.pos[0]<26);
});
