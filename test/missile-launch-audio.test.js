import test from 'node:test';
import assert from 'node:assert/strict';
import {missileLaunchPattern} from '../public/audio.js';
import {makeWorld,spawn,setInput,step,TICK} from '../public/sim.js';
test('distinct twin rocket ignition pattern, with a single pulse for blocked hardpoints',()=>{
 const one=missileLaunchPattern(1),two=missileLaunchPattern(2);
 assert.equal(one.pulses.length,1);assert.equal(two.pulses.length,2);
 assert.ok(two.pulses[1].delay>.05&&two.pulses[1].delay<.1);
 assert.ok(two.tailDuration>.4&&two.tailDuration<.7);
});
test('authoritative missile fire event reports the number of launched missiles',()=>{
 const w=makeWorld();w.disableHazards=true;const a=spawn(w,'a','A','assault'),b=spawn(w,'b','B','heavy');
 Object.assign(a,{pos:[0,0,0],yaw:0,pitch:0,roll:0,anchored:true,lockId:'b',lockTime:1,protect:0});
 Object.assign(b,{pos:[0,0,-200],anchored:true,protect:0});
 setInput(w,a,{missile:true});step(w,TICK);
 const fire=w.events.find(e=>e.type==='fire'&&e.missile);
 assert.equal(fire.launchCount,2);
});
