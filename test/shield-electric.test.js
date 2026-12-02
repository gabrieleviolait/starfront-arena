import test from 'node:test';
import assert from 'node:assert/strict';
import {shieldEnvelope,shieldArcs,shieldArcVertices,trackShieldCharge} from '../public/shield-electric.js';
import {SHIPS} from '../public/sim.js';
test('all seven shields have finite branching bolts that remain on the envelope',()=>{
 for(const type of Object.keys(SHIPS)){
  const arcs=shieldArcs(type,4.1,'pilot',1,true,1),size=shieldEnvelope(type);
  assert.equal(arcs.length,15);assert.ok(arcs.some(a=>a.branch));
  for(const a of arcs)for(const p of a.points){
   assert.ok(p.every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(...p.map((v,i)=>v/size[i]))-1)<.05);
  }
  assert.deepEqual(arcs,shieldArcs(type,4.1,'pilot',1,true,1));
  assert.notDeepEqual(arcs,shieldArcs(type,4.3,'pilot',1,true,1));
  const v=shieldArcVertices(arcs);
  assert.ok(v.length>0&&v.length%27===0&&v.every(Number.isFinite));
  assert.ok(v.length/9<4000);
 }
 assert.equal(shieldArcs('raptor',1,'p',1,true,.6).length,6);
 assert.equal(shieldArcs('raptor',1,'p',.3,false,1).length,4);
 assert.deepEqual(shieldArcs('raptor',1,'p',0),[]);
});
test('passive regeneration is distinct from manual recharge, damage and respawn',()=>{
 const cache=new Map(),p={id:'p',ship:'raptor',shield:30,shieldFx:0};
 assert.equal(trackShieldCharge(cache,[p],0).size,0);
 p.shield=31;
 assert.equal(trackShieldCharge(cache,[p],.1).get('p').manual,false);
 assert.equal(trackShieldCharge(cache,[p],.5).size,0);
 p.shieldFx=1.35;p.shield=50;
 assert.deepEqual(trackShieldCharge(cache,[p],.6).get('p'),{strength:1,manual:true});
 p.shieldFx=0;p.shield=20;
 assert.equal(trackShieldCharge(cache,[p],.7).size,0);
 p.dead=1;trackShieldCharge(cache,[p],.8);
 p.dead=0;p.shield=70;
 assert.equal(trackShieldCharge(cache,[p],.9).size,0);
 trackShieldCharge(cache,[],1);assert.equal(cache.size,0);
});
