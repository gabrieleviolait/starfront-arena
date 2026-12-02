import test from 'node:test';
import assert from 'node:assert/strict';
import {cockpitWarning} from '../public/audio.js';

test('cockpit warnings distinguish tracking, hostile lock and incoming missile',()=>{
 const track=cockpitWarning('locking',.5),lock=cockpitWarning('locked'),missile=cockpitWarning('incoming');
 assert.ok(track.interval>lock.interval&&lock.interval>missile.interval);
 assert.equal(track.tones.length,1);
 assert.equal(lock.tones.length,2);
 assert.ok(missile.tones[0].from>lock.tones[0].from);
 assert.ok(cockpitWarning('incoming',0,1).tones[0].from<missile.tones[0].from);
});
test('missile warning urgency follows proximity without overlapping pulses',()=>{
 const distant=cockpitWarning('incoming',0,0,500),near=cockpitWarning('incoming',0,0,10);
 assert.ok(near.interval<distant.interval);
 assert.ok(near.tones[0].amplitude>distant.tones[0].amplitude);
 for(const kind of ['locking','locked','incoming'])for(let i=0;i<100;i++){
  const pattern=cockpitWarning(kind,i/99,i%2,i*4);
  for(const t of pattern.tones){
   assert.ok(t.delay+t.duration<pattern.interval);
   assert.ok(t.amplitude>0&&t.amplitude<.4);
   assert.ok(t.from>=400&&t.from<=1600&&t.to>=400&&t.to<=1600);
  }
 }
 assert.equal(cockpitWarning(null).tones.length,0);
});
