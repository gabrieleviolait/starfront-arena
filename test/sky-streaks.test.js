import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleSkyStreak,SKY_STREAK_PERIOD,sampleSkyStreaks,SKY_TRAIL_LANES} from '../public/sky-streaks.js';
const sun=[2600,1850,-3400];
test('decorative trails are rare, deterministic, distant and predominantly solar',()=>{
 let active=0,near=0,events=0;
 for(let cycle=0;cycle<160;cycle++){
  let seen=false;
  for(let i=0;i<220;i++){
   const t=cycle*SKY_STREAK_PERIOD+i*.05,s=sampleSkyStreak(t,sun);
   if(!s)continue;
   active++;
   assert.deepEqual(s,sampleSkyStreak(t,sun));
   assert.ok(Math.hypot(...s.center)>5800);
   assert.ok(s.alpha>0&&s.alpha<=.56&&s.length>0&&s.length<=185);
   if(!seen){seen=true;events++;if(s.nearSun)near++;}
  }
 }
 assert.equal(events,160);
 assert.ok(active/35200>.05&&active/35200<.13);
 assert.ok(near/events>.60&&near/events<.90);
});
test('each streak translates smoothly in world space and fades without crossing the solar disk at origin',()=>{
 for(let cycle=0;cycle<60;cycle++){
  let prev=null;
  for(let i=0;i<1100;i++){
   const s=sampleSkyStreak(cycle*11+i*.01,sun);
   if(!s){prev=null;continue;}
   if(prev){const d=Math.hypot(...s.head.map((v,k)=>v-prev.head[k]));assert.ok(d>2&&d<4);}
   if(s.nearSun){
    const dot=s.head.reduce((n,v,k)=>n+v*sun[k],0)/Math.hypot(...s.head)/Math.hypot(...sun);
    assert.ok(Math.acos(Math.min(1,dot))>.10);
   }
   prev=s;
  }
 }
 assert.equal(sampleSkyStreak(-1,sun),null);
});

test('live sky streaks are distributed across the sphere, short, fast and deterministic on both maps',()=>{
 for(const seed of [44321,9182]){
  const sectors=new Set(),events=new Set();let frames=0,active=0,prev=new Map(),peak=0;
  for(let i=0;i<2400;i++){
   const time=i*.05,streaks=sampleSkyStreaks(time,sun,seed);frames++;active+=streaks.length;peak=Math.max(peak,streaks.length);
   if(i%100===0)assert.deepEqual(streaks,sampleSkyStreaks(time,sun,seed));
   const next=new Map();
   for(const s of streaks){
    const id=s.lane+':'+s.cycle;events.add(id);next.set(id,s);
    assert.ok(Math.hypot(...s.center)>5800&&Math.hypot(...s.center)<6600);
    assert.ok(s.alpha>0&&s.alpha<=.90&&s.width>=12&&s.length<=345);
    const angle=(Math.atan2(s.center[2],s.center[0])+2*Math.PI)%(2*Math.PI);sectors.add(Math.floor(angle/(Math.PI/4)));
    if(prev.has(id)){const d=Math.hypot(...s.head.map((v,k)=>v-prev.get(id).head[k]));assert.ok(d>30&&d<53);}
   }
   prev=next;
  }
  assert.equal(SKY_TRAIL_LANES,8);assert.equal(sectors.size,8);assert.ok(events.size>100);
  assert.ok(active/frames>.8&&active/frames<1.6);assert.ok(peak<=4);
 }
 assert.deepEqual(sampleSkyStreaks(-1,sun),[]);
});
