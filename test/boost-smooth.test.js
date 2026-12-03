import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,drive,neutral,length,SHIPS} from '../public/sim.js';
import {engineTarget} from '../public/audio.js';
test('boost fades smoothly during release and overheat',()=>{for(const ship of Object.keys(SHIPS)){const p=spawn(makeWorld(),'p','P',ship);Object.assign(p,{pos:[0,0,0],yaw:0,pitch:0,vel:[0,0,0]});const i={...neutral(),boost:true};for(let n=0;n<40;n++)drive(p,i,.05);assert.ok(p.boostBlend>.95);const before=length(p.vel);drive(p,neutral(),.05);assert.ok(p.boostBlend>.8&&p.boostBlend<1);assert.ok(length(p.vel)>before*.90);let prev=length(p.vel);for(let n=0;n<40;n++){drive(p,neutral(),.05);assert.ok(length(p.vel)<=prev+1e-6);prev=length(p.vel)}assert.ok(p.boostBlend<.01);p.energy=.5;drive(p,i,.05);assert.equal(p.boostOverheat,3);assert.equal(p.boosting,false);assert.equal(p.energy,0)}});
test('boost adds airflow while lowering the cruise hum',()=>{
 const cruise=engineTarget(true,false,30,72,138);
 const boost=engineTarget(true,true,80,72,138);
 const fast=engineTarget(true,true,138,72,138);
 const inactive=engineTarget(false,true,138,72,138);
 assert.equal(cruise.windGain,0);
 assert.ok(boost.gain<cruise.gain&&boost.windGain>0);
 assert.ok(fast.windGain>boost.windGain&&fast.windCutoff>boost.windCutoff);
 assert.equal(inactive.gain,0);
 assert.equal(inactive.windGain,0);
});

test('booster alone is equivalent to W plus booster, including vertical ascent',()=>{
 for(const ship of Object.keys(SHIPS))for(const pitch of [0,Math.PI/2]){
  const a=spawn(makeWorld(),'a','A',ship),b=spawn(makeWorld(),'b','B',ship);
  for(const p of [a,b])Object.assign(p,{pos:[0,0,0],yaw:0,pitch,roll:0,vel:[0,0,0]});
  for(let n=0;n<100;n++){
   for(const p of [a,b])p.pos=[0,0,0];
   drive(a,{...neutral(),boost:true},.05);drive(b,{...neutral(),boost:true,throttle:1},.05);
   assert.deepEqual(a.vel,b.vel);
  }
  assert.ok(Math.abs(length(a.vel)-SHIPS[ship].boost)<.3);
  drive(a,{...neutral(),throttle:-1,boost:true},.05);assert.equal(a.boosting,false);
 }
});
