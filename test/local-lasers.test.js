import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalLasers} from '../public/local-lasers.js';
import {SHIPS,laserMuzzleOrigins,laserSpeed,length,sub,basis,dot} from '../public/sim.js';
const pilot=(ship='interceptor')=>({id:'local',ship,chaoz:true,pos:[0,0,0],vel:[0,0,-SHIPS[ship].boost*2],yaw:0,pitch:0,roll:0,bank:0,rollCd:0,deaths:0});
test('OVERDRIVE local lasers appear immediately at each visible muzzle without waiting for a network state',()=>{
 for(const ship of Object.keys(SHIPS)){
  const p=pilot(ship),fx=createLocalLasers(),shots=fx.frame(p,true,.016,1);
  const origins=laserMuzzleOrigins(p);
  assert.equal(shots.length,origins.length);
  for(let i=0;i<shots.length;i++){
   assert.ok(length(sub(shots[i].pos,origins[i]))<1e-8);
   assert.equal(shots[i].travel,0);
   assert.ok(Math.abs(dot(shots[i].vel,basis(p.yaw,p.pitch).f)-length(p.vel)-1000)<1e-8);
  }
  assert.equal(laserSpeed({...p,chaoz:false}),500);
 }
});
test('continuous render cadence produces consistent near-muzzle salvos under irregular frame timing',()=>{
 const p=pilot(),fx=createLocalLasers(),seen=new Set();let time=0,count=0;
 for(let i=0;i<250;i++){
  const dt=[.009,.023,.016,.012,.028][i%5];time+=dt;p.pos[2]+=p.vel[2]*dt;
  const shots=fx.frame(p,true,dt,time);
  for(const s of shots)if(!seen.has(s.id)){
   seen.add(s.id);count++;
   assert.ok(s.travel<=length(s.vel)*dt+1e-7);
   assert.ok(length(sub(s.pos,p.pos))<40);
  }
 }
 assert.ok(count>40);
 assert.ok(Math.abs(count/2-time/SHIPS.interceptor.rate)<2);
});
test('visual projectiles are bounded by walls and clear on reset or death',()=>{
 const p=pilot(),fx=createLocalLasers();
 assert.equal(fx.frame(p,true,.016,1,()=>.5).length,0);
 fx.reset();assert.equal(fx.frame(p,true,.016,1).length,2);
 assert.equal(fx.frame(p,false,.016,1.016,()=>.5).length,0);
 fx.reset();fx.frame(p,true,.016,2);assert.equal(fx.frame({...p,dead:1},true,.016,2.016).length,0);
});
