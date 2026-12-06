import test from 'node:test';
import assert from 'node:assert/strict';
import {retainCombatParticles,sortedIncomingMissiles,createFloatStaging} from '../public/effect-workspace.js';
import {advanceParticles} from '../public/ship-destruction.js';
import {wallHit} from '../public/maps.js';
import {add,sub,mul} from '../public/sim.js';
function referenceAdvance(particles,dt,map){
  const indoors=map==='carrier';
  return particles.filter(p=>{
    p.age+=dt;
    if(p.age>=p.life)return false;
    const next=add(p.pos,mul(p.vel,dt));
    if(indoors&&(p.kind==='metal'||p.kind==='spark')){
      const hit=wallHit(p.pos,next);
      if(hit<1){
        if(p.kind==='spark')return false;
        p.pos=add(p.pos,mul(sub(next,p.pos),Math.max(0,hit-.01)));
        p.vel=[0,0,0];
        p.rise=0;
        p.life=Math.min(p.life,p.age+.38);
        return true;
      }
    }
    const drag=Math.exp(-p.drag*dt);
    p.pos=next;
    p.vel=mul(p.vel,drag);
    if(indoors)p.vel[1]+=p.rise*dt;
    return true;
  });
}
test('combat budget retains exact order and identity',()=>{
 for(const size of [0,1,16,240,256,1000]){
  const players=[{id:'a',dead:0},{id:'b',dead:1}];
  const particles=Array.from({length:size},(_,i)=>({id:i,kind:i%4===0?'storm':'fire',owner:i%3===0?'b':'a'}));
  const expected=[...particles.filter(p=>p.kind!=='storm').slice(-240),...particles.filter(p=>p.kind==='storm'&&players.some(q=>q.id===p.owner&&!q.dead)).slice(-16)];
  assert.equal(retainCombatParticles(particles,players),particles);
  assert.deepEqual(particles,expected);assert.ok(particles.every((p,i)=>p===expected[i]));
 }
});
test('particle compaction preserves exact coordinates and lifetimes',()=>{
 for(const map of ['space','carrier','arctic','jungle']){
  const source=Array.from({length:256},(_,i)=>({id:i,kind:['metal','spark','smoke','fire','storm'][i%5],pos:[i-128,-190+i%13,210+i%30],vel:[i%31-15,2-i%8,i%15-7],age:0,life:.05+(i%13)*.11,drag:i%5*.25,rise:i%4-2}));
  let ref=structuredClone(source),allocated=structuredClone(source),owned=structuredClone(source);
  for(let i=0;i<100;i++){
   const dt=[1/180,1/60,.035,.1][i%4];
   ref=referenceAdvance(ref,dt,map);allocated=advanceParticles(allocated,dt,map);
   assert.equal(advanceParticles(owned,dt,map,true),owned);
   assert.deepEqual(allocated,ref);assert.deepEqual(owned,ref);
  }
 }
});
test('incoming missile order unchanged including ties',()=>{
 const me=[1,2,3],shots=Array.from({length:100},(_,i)=>({id:i,missile:i%3!==0,target:i%4===0?'other':'me',pos:[i%11-6,i%7,3-i%13]}));
 shots.push({id:'tie1',missile:true,target:'me',pos:[2,2,3]},{id:'tie2',missile:true,target:'me',pos:[0,2,3]});
 const expected=shots.filter(s=>s.missile&&s.target==='me').sort((a,b)=>Math.hypot(...sub(a.pos,me))-Math.hypot(...sub(b.pos,me)));
 assert.deepEqual(sortedIncomingMissiles(shots,'me',me),expected);
});
test('staging retains exact Float32 contents and reuses storage',()=>{
 const stage=createFloatStaging(),values=Array.from({length:290},(_,i)=>Math.sin(i)*17),first=stage.copy(values);
 assert.deepEqual(first,new Float32Array(values));
 const second=stage.copy(values.slice(0,50));assert.equal(second.buffer,first.buffer);assert.deepEqual(second,new Float32Array(values.slice(0,50)));
 const third=stage.copy(values.concat(values));assert.notEqual(third.buffer,first.buffer);assert.deepEqual(third,new Float32Array(values.concat(values)));
 assert.equal(stage.copy([]).length,0);
});
