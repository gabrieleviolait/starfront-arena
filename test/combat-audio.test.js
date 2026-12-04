import test from 'node:test';
import assert from 'node:assert/strict';
import {COMBAT_SOUND_KINDS,COMBAT_SOUND_LIMITS,synthesizeCombatSound,createCombatSamples} from '../public/combat-audio.js';
import {readFileSync} from 'node:fs';
const rate=24000;
const peak=p=>p.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
const rms=p=>Math.sqrt(p.reduce((a,x)=>a+x*x,0)/p.length);
test('all original combat samples are finite, bounded, decaying and reproducible with subtle variations',()=>{
 for(const kind of COMBAT_SOUND_KINDS){
  const a=synthesizeCombatSound(kind,rate,9),b=synthesizeCombatSound(kind,rate,10);
  assert.ok(a.length>rate*.1&&a.length<rate*2,kind);
  assert.ok(a.every(Number.isFinite)&&peak(a)<1&&peak(a)>.4,kind);
  assert.equal(a[0],0);assert.equal(a.at(-1),0);
  assert.ok(rms(a.slice(-Math.floor(rate*.025)))<rms(a.slice(0,Math.floor(rate*.06))),kind);
  assert.deepEqual(a,synthesizeCombatSound(kind,rate,9));
  assert.notDeepEqual(a,b);assert.ok(COMBAT_SOUND_LIMITS[kind]>0);
 }
});
test('missile, hull impact and own destruction are more substantial than standard hit; enemy kill is separate',()=>{
 const sounds=Object.fromEntries(COMBAT_SOUND_KINDS.map(k=>[k,synthesizeCombatSound(k,rate,7)]));
 const energy=a=>a.reduce((s,x)=>s+x*x,0);
 assert.ok(sounds.hitMissile.length>sounds.hit.length*2);
 assert.ok(peak(sounds.damage)>peak(sounds.hit));
 assert.ok(peak(sounds.death)>peak(sounds.kill)&&sounds.death.length>sounds.kill.length);
 assert.ok(energy(sounds.hitMissile)>energy(sounds.hit));
 assert.ok(sounds.remoteExplosion.length<sounds.death.length);
 assert.notDeepEqual(sounds.shieldHit,sounds.damage);
});
test('combat sample pool reuses precomputed buffers and gives critical local damage priority',()=>{
 let allocations=0;const sources=[];
 const ac={sampleRate:24000,createBuffer(ch,n){allocations++;const a=new Float32Array(n);return {getChannelData:()=>a};},
 createBufferSource(){const s={connect(){},disconnect(){},start(){},stop(){this.stopped=true;this.onended?.();}};sources.push(s);return s;},
 createGain(){return {gain:{value:0},connect(){},disconnect(){}};}};
 const pool=createCombatSamples(ac,{});pool.preload();assert.equal(allocations,COMBAT_SOUND_KINDS.length*2);
 assert.equal(pool.play('unknown',0),false);
 for(let i=0;i<12;i++)assert.equal(pool.play('hit',i*.01),true);
 assert.equal(sources.length,12);
 assert.equal(pool.play('hit',.13),true);assert.equal(sources.length,12);
 assert.equal(pool.play('death',.14),true);assert.equal(sources.length,13);
 assert.ok(sources[0].stopped);assert.equal(allocations,COMBAT_SOUND_KINDS.length*2);
 sources[12].onended();pool.play('damage',.2);assert.equal(sources.length,14);
});
test('game distinguishes local destruction, confirmed kills and nearby explosions; no legacy musical kill jingle',()=>{
 const audio=readFileSync(new URL('../public/audio.js',import.meta.url),'utf8'),game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(audio,/combatSamples\?\.play\(kind,t,v\)/);
 assert.doesNotMatch(audio,/\[392,523,659\]/);
 assert.match(game,/if\(local\)sound.play\('death'\);else if\(own\)sound.play\('kill'\);else if\(near>.15\)sound.play\('remoteExplosion'/);
});
