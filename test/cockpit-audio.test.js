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
  assert.ok(p.amplitude*(1-p.depth)>.25&&p.amplitude*(1+p.depth)<.55);
  assert.equal(p.frequency,790);
 }
 for(const kind of ['locking','locked'])for(let i=0;i<100;i++){
  const pattern=cockpitWarning(kind,i/99);
  for(const t of pattern.tones)assert.ok(t.delay+t.duration<pattern.interval);
 }
 assert.equal(cockpitWarning(null).tones.length,0);
});

test('continuous inbound lifecycle preserves user volume and releases all oscillators',async()=>{
 const nodes=[];
 class Param{
  constructor(){this.value=0}
  setTargetAtTime(v){this.value=v}
  cancelScheduledValues(){}
  setValueAtTime(v){this.value=v}
  linearRampToValueAtTime(v){this.value=v}
  exponentialRampToValueAtTime(v){this.value=v}
 }
 class Node{
  constructor(kind){this.kind=kind;this.gain=new Param();this.frequency=new Param();this.Q=new Param();this.threshold=new Param();this.ratio=new Param();this.stops=[];nodes.push(this)}
  connect(){}
  disconnect(){this.disconnected=true}
  start(){this.started=true}
  stop(t){this.stops.push(t)}
 }
 class Context{
  constructor(){this.currentTime=1;this.state='running';this.sampleRate=16;this.destination=new Node('destination')}
  createGain(){return new Node('gain')}
  createOscillator(){return new Node('osc')}
  createBiquadFilter(){return new Node('filter')}
  createDynamicsCompressor(){return new Node('compressor')}
  createBufferSource(){return new Node('buffer')}
  createBuffer(){return {getChannelData:()=>new Float32Array(32)}}
 }
 const oldWindow=globalThis.window,oldDocument=globalThis.document;
 globalThis.window={AudioContext:Context};globalThis.document={hidden:false,addEventListener(){}};
 try{
  const {createAudio}=await import('../public/audio.js');
  const audio=createAudio();await audio.enable(true);
  const initial=nodes.length;
  audio.updateMissiles(true,0,null,0,500);
  const fresh=nodes.slice(initial),osc=fresh.filter(n=>n.kind==='osc');
  assert.equal(osc.length,3);
  assert.deepEqual(osc.map(n=>n.frequency.value),[790,1580,4.8]);
  const count=nodes.length;
  audio.updateMissiles(true,0,null,0,10);
  assert.equal(nodes.length,count);
  assert.ok(osc[2].frequency.value>4.8);
  audio.updateMissiles(false);
  assert.ok(osc.every(n=>n.stops.length===1));
  assert.equal(fresh[0].gain.value,0);
  osc[0].onended();
  assert.ok(fresh.every(n=>n.disconnected));
 }finally{
  globalThis.window=oldWindow;globalThis.document=oldDocument;
 }
});
