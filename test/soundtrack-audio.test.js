import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudio} from '../public/audio.js';

test('soundtracks rotate in order and single tracks loop',async()=>{
 const plays=[];
 let media;
 class Audio extends EventTarget{
  constructor(){super();media=this;}
  set src(url){this.url=url;this.ended=false;}
  get src(){return this.url;}
  play(){plays.push(this.src.split('/').at(-1));return Promise.resolve();}
  pause(){}
  end(){this.ended=true;this.dispatchEvent(new Event('ended'));}
 }
 function audioNode(){
  const param=()=>({value:0,setTargetAtTime(){}});
  return {gain:param(),frequency:param(),Q:param(),threshold:param(),ratio:param(),connect(){},start(){}};
 }
 class AudioContext{
  state='running';
  sampleRate=16;
  currentTime=1;
  createGain=audioNode;
  createOscillator=audioNode;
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
  await audio.enable(true);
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
 }finally{
  Object.assign(globalThis,previous);
 }
});
