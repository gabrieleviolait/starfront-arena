import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWorld,spawn,setInput,step,snapshot,findLock,laserAim,SHIP_SKILLS,TICK,SHIPS} from '../public/sim.js';
import {STEALTH_RULES as R,isStealthed,stealthAmount,stealthHullOpacity,snapshotForViewer,createSnapshotSerializer} from '../public/stealth.js';
function setup(){const w=makeWorld();w.disableHazards=true;const p=spawn(w,'v','Viper','interceptor'),q=spawn(w,'q','Raven','assault');Object.assign(p,{pos:[0,0,-100],yaw:0,pitch:0,anchored:true,protect:0});Object.assign(q,{pos:[0,0,0],yaw:0,pitch:0,anchored:true,protect:0});return {w,p,q};}
function toggle(w,p){setInput(w,p,{skill:true});setInput(w,p,{});step(w);}
test('Viper cloak is exclusive, drops current and manual locks but preserves existing missile guidance and remains damageable',()=>{
 const {w,p,q}=setup();assert.deepEqual(SHIP_SKILLS.interceptor,R);assert.equal(findLock(w.players.values(),q),p);
 q.lockId=p.id;q.manualLockId=p.id;q.lockTime=1;
 setInput(w,q,{missile:true});step(w);setInput(w,q,{});assert.ok(w.shots.some(s=>s.target===p.id));
 toggle(w,p);assert.ok(w.shots.some(s=>s.target===p.id));assert.ok(isStealthed(p));assert.equal(q.lockId,p.id);assert.equal(findLock(w.players.values(),q),p);
 const before=p.shield;for(let i=0;i<Math.ceil(R.transition/TICK)+1;i++)step(w);
 assert.equal(q.lockId,null);assert.equal(q.manualLockId,null);assert.equal(findLock(w.players.values(),q),null);assert.equal(laserAim(q,w.players.values()).target,null);
 assert.ok(p.shield<before);assert.ok(isStealthed(p));
 assert.ok(w.events.some(e=>e.type==='hit'&&e.id===p.id&&e.missile));
});
test('Stealth ends on actual fire, toggling or timeout; cooldown starts only at exit',()=>{
 for(const exit of ['fire','toggle','timeout','missile']){
  const {w,p,q}=setup();toggle(w,p);assert.equal(p.skillCd,0);
  if(exit==='fire'){setInput(w,p,{fire:true});step(w);}
  else if(exit==='toggle')toggle(w,p);
  else if(exit==='timeout'){for(let i=0;i<Math.round(R.duration/TICK);i++)step(w);}
  else {p.yaw=Math.PI;p.lockId=q.id;p.lockTime=1;setInput(w,p,{missile:true});step(w);}
  assert.equal(isStealthed(p),false,exit);assert.ok(Math.abs(p.skillCd-40)<1e-7,exit);
  toggle(w,p);assert.equal(isStealthed(p),false);assert.ok(p.skillCd>39);
 }
});
test('Stealth wipe starts at rear, reverses toward rear and owner retains translucent hull',()=>{
 const {w,p}=setup();toggle(w,p);
 const half=stealthAmount(p,w.time+R.transition/2);assert.ok(Math.abs(half-.5)<1e-8);
 assert.equal(stealthHullOpacity(-4,half),0);assert.equal(stealthHullOpacity(4,half),1);
 assert.equal(stealthHullOpacity(0,1,true),R.ownOpacity);assert.equal(stealthHullOpacity(0,1,false),0);
 for(let i=0;i<Math.ceil(R.transition/TICK)+1;i++)step(w);toggle(w,p);
 assert.ok(stealthAmount(p,w.time)>.99);
 assert.ok(stealthAmount(p,w.time+.4)<.51);assert.equal(stealthAmount(p,w.time+1),0);
});
test('Per-viewer snapshots do not disclose fully cloaked coordinates but retain score roster',()=>{
 const {w,p,q}=setup();toggle(w,p);for(let i=0;i<Math.ceil(R.transition/TICK)+1;i++)step(w);
 const state=snapshot(w),owner=snapshotForViewer(state,p.id),enemy=snapshotForViewer(state,q.id);
 assert.ok(owner.players.some(x=>x.id===p.id));assert.ok(!enemy.players.some(x=>x.id===p.id));
 assert.ok(enemy.roster.some(x=>x.id===p.id&&!Object.hasOwn(x,'pos')));
 toggle(w,p);const revealed=snapshotForViewer(snapshot(w),q.id);assert.ok(revealed.players.some(x=>x.id===p.id));assert.equal(findLock(w.players.values(),q),p);
});

test('Viper stays the fastest class with restored cruise and boost speed',()=>{
 assert.equal(SHIPS.interceptor.speed,106);assert.equal(SHIPS.interceptor.boost,197);assert.equal(SHIPS.interceptor.turn,2.45);
 for(const [id,s] of Object.entries(SHIPS))if(id!=='interceptor'){assert.ok(SHIPS.interceptor.speed>s.speed);assert.ok(SHIPS.interceptor.boost>s.boost);}
 assert.equal(R.cooldown,40);assert.equal(R.duration,12);
});

test('broadcast serialization shares public frames once, but private frames remain byte-identical to original views',()=>{
 const {w,p,q}=setup();
 let count=0;const encode=x=>{count++;return JSON.stringify(x);};
 let state=snapshot(w),serialize=createSnapshotSerializer(state,encode);
 for(const viewer of [p.id,q.id,'observer'])assert.equal(serialize(viewer),JSON.stringify(snapshotForViewer(state,viewer)));
 assert.equal(count,1);
 toggle(w,p);for(let i=0;i<Math.ceil(R.transition/TICK)+1;i++)step(w);
 state=snapshot(w);state.events.push({type:'hit',id:p.id,owner:q.id,pos:[1,2,3]},{type:'hit',id:p.id,owner:'observer',pos:[4,5,6]});
 serialize=createSnapshotSerializer(state);
 for(const viewer of [p.id,q.id,'observer'])assert.equal(serialize(viewer),JSON.stringify(snapshotForViewer(state,viewer)));
 const enemy=JSON.parse(serialize(q.id));
 assert.ok(!enemy.players.some(x=>x.id===p.id));assert.ok(enemy.events.some(e=>e.type==='hit'&&e.owner===q.id&&!Object.hasOwn(e,'pos')));
});
