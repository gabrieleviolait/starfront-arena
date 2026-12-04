import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudio} from '../public/audio.js';

test('soundtracks rotate, loop and switch back to the original score',async()=>{
 const plays=[];
 let media,oscillators=0;
 class Audio extends EventTarget{
  constructor(){super();media=this;}
  set src(url){this.url=url;this.ended=false;this.error=null;}
  get src(){return this.url;}
  play(){this.paused=false;plays.push(this.src.split('/').at(-1));return Promise.resolve();}
  pause(){this.paused=true;}
  end(){this.ended=true;this.dispatchEvent(new Event('ended'));}
  fail(){this.error={code:4};this.dispatchEvent(new Event('error'));}
 }
 function audioNode(){
  const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
  return {gain:param(),frequency:param(),Q:param(),threshold:param(),ratio:param(),connect(){},start(){},stop(){}};
 }
 class AudioContext{
  state='running';
  sampleRate=16;
  currentTime=1;
  createGain=audioNode;
  createOscillator(){oscillators++;return audioNode();}
  createBiquadFilter=audioNode;
  createBufferSource=audioNode;
  createDynamicsCompressor=audioNode;
  createMediaElementSource=audioNode;
  createBuffer(){return {getChannelData:()=>new Float32Array(32)};}
 }
 const previous={window:globalThis.window,document:globalThis.document,Audio:globalThis.Audio,fetch:globalThis.fetch};
 const document=new EventTarget();
 document.hidden=false;
 Object.assign(globalThis,{window:{AudioContext},document,Audio,fetch:async()=>({ok:false})});
 try{
  const audio=createAudio('space');
  audio.setSoundtrackMap();
  await audio.enable(true);
  audio.tick();
  assert.equal(media,undefined);
  assert.ok(oscillators>2);

  audio.setSoundtrackMap('space');
  audio.tick('space');
  assert.equal(media.loop,true);
  assert.deepEqual(plays,['freesound_community-space-traveller-62973.mp3']);

  audio.tick('carrier');
  assert.equal(media.loop,false);
  media.end();
  media.end();
  assert.deepEqual(plays.slice(1),[
   'the_mountain-sci-fi-inspiring-158082.mp3',
   'the_mountain-sci-fi-512284.mp3',
   'the_mountain-sci-fi-inspiring-158082.mp3'
  ]);

  audio.tick('city');
  document.hidden=true;
  document.dispatchEvent(new Event('visibilitychange'));
  media.end();
  assert.equal(plays.length,5);
  document.hidden=false;
  document.dispatchEvent(new Event('visibilitychange'));
  media.end();
  assert.deepEqual(plays.slice(4),[
   'yevhenastafiev-futuristic-sci-fi-music-639260.mp3',
   'leberch-sci-fi-documentary-262608.mp3',
   'yevhenastafiev-futuristic-sci-fi-music-639260.mp3'
  ]);

  audio.tick('arctic');
  assert.equal(media.loop,true);
  assert.equal(plays.at(-1),'kulakovka-sci-fi-281087.mp3');

  audio.tick('special-chaoz');
  assert.equal(media.loop,false);
  media.end();media.end();media.end();
  assert.deepEqual(plays.slice(-4),['paragonx9-chaoz-lyth3ro.mp3','avizura-chaoz-mirage.mp3','paragonx9-chaoz-fantasy.mp3','paragonx9-chaoz-lyth3ro.mp3']);
  media.fail();
  assert.equal(plays.at(-1),'avizura-chaoz-mirage.mp3');
  media.end();
  assert.equal(plays.at(-1),'paragonx9-chaoz-fantasy.mp3');
  media.end();
  assert.equal(plays.at(-1),'avizura-chaoz-mirage.mp3');
  audio.tick('arctic');
  assert.equal(plays.at(-1),'kulakovka-sci-fi-281087.mp3');

  audio.setSoundtrackMap();
  assert.equal(media.paused,true);
  const played=plays.length;
  audio.tick();
  assert.equal(plays.length,played);
  audio.setSoundtrackMap('arctic');
  assert.equal(media.paused,false);
  assert.equal(plays.length,played+1);
 }finally{
  Object.assign(globalThis,previous);
 }
});
