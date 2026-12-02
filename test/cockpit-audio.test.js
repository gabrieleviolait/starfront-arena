import test from 'node:test';
import assert from 'node:assert/strict';
import {cockpitWarning} from '../public/audio.js';

test('hostile lock pulses and incoming missiles use the same sustained carrier family',()=>{
 const track=cockpitWarning('locking',.5),lock=cockpitWarning('locked'),missile=cockpitWarning('incoming');
 assert.ok(track.interval>lock.interval);
 assert.equal(track.tones.length,1);
 assert.equal(lock.tones.length,2);
 assert.equal(missile.tones.length,0);
 assert.equal(missile.interval,Infinity);
 assert.equal(missile.continuous.frequency,lock.tones[0].from);
 assert.ok(missile.continuous.amplitude>lock.tones[0].amplitude);
});
test('continuous missile alarm grows more urgent but never falls silent',()=>{
 const distant=cockpitWarning('incoming',0,0,500).continuous,near=cockpitWarning('incoming',0,0,10).continuous;
 assert.ok(near.flutter>distant.flutter&&near.amplitude>distant.amplitude);
 for(let i=0;i<100;i++){
  const p=cockpitWarning('incoming',0,i%2,i*4).continuous;
  assert.ok(p.amplitude-p.depth>.20&&p.amplitude+p.depth<.5);
  assert.ok(p.frequency>=790&&p.frequency<=880);
 }
 for(const kind of ['locking','locked'])for(let i=0;i<100;i++){
  const pattern=cockpitWarning(kind,i/99);
  for(const t of pattern.tones)assert.ok(t.delay+t.duration<pattern.interval);
 }
 assert.equal(cockpitWarning(null).tones.length,0);
});
