import test from 'node:test';
import assert from 'node:assert/strict';
import {createMissileSample} from '../public/audio.js';
function setup(){
 const sources=[],gains=[],bus={},decoded={duration:2.136};let requests=0;
 const ac={decodeAudioData:async()=>decoded,createBufferSource(){const s={connect(){},disconnect(){this.closed=true},start(t){this.time=t}};sources.push(s);return s},createGain(){const g={gain:{value:0},connect(target){this.target=target},disconnect(){this.closed=true}};gains.push(g);return g}};
 const player=createMissileSample(ac,bus,async()=>{requests++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}});
 return {player,sources,gains,bus,decoded,requests:()=>requests,ac};
}
test('missile recording loads once and uses the effects bus without doubling the salvo',async()=>{
 const {player,sources,gains,bus,decoded,requests}=setup();
 assert.equal(player.play(0,1,2),false);
 await Promise.all([player.preload(),player.preload()]);assert.equal(requests(),1);
 assert.equal(player.play(2,1,2),true);assert.equal(sources.length,1);assert.equal(sources[0].buffer,decoded);assert.equal(gains[0].target,bus);assert.equal(gains[0].gain.value,.9);
 player.play(3,.5,1);assert.equal(gains[1].gain.value,.36);
 sources[0].onended();assert.equal(sources[0].closed,true);assert.equal(gains[0].closed,true);
});
test('failed decoding keeps the procedural fallback and voice cap stays bounded',async()=>{
 const {player,sources,ac,bus}=setup();await player.preload();
 for(let i=0;i<20;i++)player.play(i,1,2);
 assert.equal(sources.length,8);sources[0].onended();player.play(21,1,2);assert.equal(sources.length,9);
 const bad=createMissileSample(ac,bus,async()=>({ok:false}));assert.equal(await bad.preload(),false);assert.equal(bad.play(0,1,2),false);
});
